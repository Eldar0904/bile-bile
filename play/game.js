'use strict';

const moves = [
  { name: 'Оңға · солға', instruction: 'Оңға қадам, аяқты тигіз. Солға қайтала.', icon: '↔' },
  { name: 'Өкше', instruction: 'Оң және сол өкшені кезекпен алға тигіз.', icon: '⇢' },
  { name: 'V-қадам', instruction: 'Алға екі жаққа ашыл. Артқа жинал.', icon: '∨' },
  { name: 'Алақан', instruction: 'Орныңда адымда. Алақаныңды оңға, сосын солға аш.', icon: '✦' }
];
const beatSeconds = 60 / 136;
const prepBeats = 4;
const totalBeats = 64;
const hitWindow = .15;
const recordingFirstBeat = 20.266;
let firstBeat = .05 + prepBeats * beatSeconds;
const segmentStart = () => firstBeat - prepBeats * beatSeconds;
const segmentEnd = () => firstBeat + totalBeats * beatSeconds;

const $ = id => document.getElementById(id);
const audio = $('track-audio');
const draw = createDancer($('dancer'));
const beatDots = Array.from({ length: 8 }, () => $('beats').appendChild(document.createElement('span')));
const modes = [$('follow'), $('rhythm')];
let mode = 'follow';
let state = 'ready';
let generation = 0;
let frame = 0;
let shownBeat = null;
let fileUrl = null;
let score = 0;
let streak = 0;
let resolvedBeat = -1;
let feedback = '';
let feedbackUntil = 0;

function practiceBeat() {
  const sampleRate = 16000;
  const samples = Math.ceil((segmentEnd() + .15) * sampleRate);
  const wav = new Uint8Array(44 + 2 * samples);
  const header = new DataView(wav.buffer);
  const label = (offset, string) => wav.set(new TextEncoder().encode(string), offset);
  label(0, 'RIFF');
  header.setUint32(4, wav.length - 8, true);
  label(8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  label(36, 'data');
  header.setUint32(40, samples * 2, true);
  for (let beat = -prepBeats; beat < totalBeats; beat++) {
    const start = Math.round((firstBeat + beat * beatSeconds) * sampleRate);
    const frequency = beat % 4 === 0 ? 850 : 540;
    for (let i = 0; i < sampleRate * .09; i++) {
      const seconds = i / sampleRate;
      const tone = Math.sin(2 * Math.PI * frequency * seconds) * Math.exp(-58 * seconds);
      header.setInt16(44 + 2 * (start + i), Math.round(9200 * tone), true);
    }
  }
  return new Blob([wav], { type: 'audio/wav' });
}

function scoreView() {
  $('points').textContent = score;
  $('streak').textContent = streak;
}

function phaseControls() {
  $('dancer').parentElement.dataset.state = state;
  const playable = state === 'playing' || state === 'loading';
  $('start').disabled = state === 'loading';
  $('start-label').textContent = {
    ready: 'Бастау', loading: 'Жүктелуде…', playing: 'Кідірту',
    paused: 'Жалғастыру', done: 'Тағы билеу'
  }[state];
  $('start').firstElementChild.textContent = state === 'playing' ? 'Ⅱ' : '▶';
  modes.forEach(button => { button.disabled = playable; });
  $('tap').disabled = state !== 'playing';
}

function nextMove(move) {
  $('next').textContent = move?.name ?? 'Аяқтау';
  $('next-icon').textContent = move?.icon ?? '✓';
}

function displayBeat(beat) {
  if (shownBeat === beat) return;
  shownBeat = beat;
  const prepping = beat < 0;
  const current = prepping ? 0 : Math.floor(beat / 8);
  const move = moves[current % moves.length];
  $('phase').textContent = prepping ? 'ДАЙЫНДЫҚ' : (beat < 32 ? '1 / 2 АЙНАЛЫМ' : '2 / 2 АЙНАЛЫМ');
  $('move').textContent = move.name;
  $('detail').textContent = move.instruction;
  nextMove(prepping ? moves[0] : beat < 56 ? moves[(current + 1) % moves.length] : null);
  $('progress').value = Math.max(0, beat + 1);
  beatDots.forEach((dot, i) => dot.classList.toggle('active', i === (prepping ? beat + prepBeats : beat % 8)));
}

function settleMisses(seconds) {
  const expired = Math.min(totalBeats - 1, Math.floor((seconds - firstBeat - hitWindow) / beatSeconds));
  if (expired <= resolvedBeat) return;
  resolvedBeat = expired;
  streak = 0;
  scoreView();
}

function finish() {
  audio.pause();
  state = 'done';
  cancelAnimationFrame(frame);
  $('progress').value = totalBeats;
  $('phase').textContent = 'БИ АЯҚТАЛДЫ';
  $('moment').textContent = 'Жарайсың!';
  $('status').textContent = mode === 'rhythm' ? `Жинаған ұпайың: ${score} / 6400.` : 'Екі айналым аяқталды.';
  beatDots.forEach(dot => dot.classList.remove('active'));
  draw(null);
  phaseControls();
}

function tick() {
  if (state !== 'playing') return;
  const now = audio.currentTime;
  if (now >= segmentEnd()) {
    finish();
    return;
  }
  const beat = Math.max(-prepBeats, (now - firstBeat) / beatSeconds);
  displayBeat(Math.floor(beat));
  if (mode === 'rhythm') settleMisses(now);
  $('moment').textContent = beat < 0 ? String(Math.ceil(-beat)) : now < feedbackUntil ? feedback : '';
  draw(beat);
  frame = requestAnimationFrame(tick);
}

function reset(message = 'Дайындыққа 4 есеп беріледі.') {
  generation++;
  cancelAnimationFrame(frame);
  audio.pause();
  state = 'ready';
  shownBeat = null;
  feedbackUntil = 0;
  resolvedBeat = -1;
  score = 0;
  streak = 0;
  scoreView();
  displayBeat(-prepBeats);
  beatDots.forEach(dot => dot.classList.remove('active'));
  $('phase').textContent = 'БИГЕ ДАЙЫН';
  $('moment').textContent = '';
  $('status').textContent = message;
  draw(null);
  phaseControls();
}

function pause() {
  generation++;
  cancelAnimationFrame(frame);
  audio.pause();
  state = 'paused';
  shownBeat = null;
  $('phase').textContent = 'КІДІРТІЛДІ';
  $('moment').textContent = '';
  $('status').textContent = 'Дайын болғанда жалғастыр.';
  phaseControls();
}

async function start() {
  if (state === 'playing') {
    pause();
    return;
  }
  if (state === 'loading') return;
  if (state === 'done') reset();
  const resume = state === 'paused';
  if (Number.isFinite(audio.duration) && audio.duration < segmentEnd()) {
    reset('Осы әннің толық MP3 нұсқасын таңда.');
    return;
  }
  const attempt = ++generation;
  state = 'loading';
  phaseControls();
  try {
    if (!audio.src) {
      fileUrl = URL.createObjectURL(practiceBeat());
      audio.src = fileUrl;
    }
    if (!resume) audio.currentTime = segmentStart();
    await audio.play();
    if (attempt !== generation) return;
    if (audio.duration < segmentEnd()) {
      reset('Осы әннің толық MP3 нұсқасын таңда.');
      return;
    }
    state = 'playing';
    $('status').textContent = mode === 'rhythm' ? 'Әр соққыда батырманы бас.' : 'Бишінің қимылына ілес.';
    phaseControls();
    tick();
  } catch {
    if (attempt === generation) reset('Аудио ашылмады. Бол жанымда MP3 файлын таңда.');
  }
}

function tap() {
  if (state !== 'playing' || mode !== 'rhythm') return;
  const seconds = audio.currentTime;
  settleMisses(seconds);
  const beat = Math.round((seconds - firstBeat) / beatSeconds);
  const difference = Math.abs(seconds - (firstBeat + beat * beatSeconds));
  if (beat < 0 || beat >= totalBeats || beat <= resolvedBeat || difference > hitWindow) return;
  resolvedBeat = beat;
  const perfect = difference <= .075;
  score += perfect ? 100 : 60;
  streak++;
  feedback = perfect ? 'Дәл!' : 'Жақсы!';
  feedbackUntil = seconds + .24;
  scoreView();
}

function setMode(next) {
  if (next === mode) return;
  mode = next;
  const rhythm = mode === 'rhythm';
  modes.forEach(button => button.setAttribute('aria-pressed', String(button.id === mode)));
  $('scoreboard').hidden = !rhythm;
  $('tap').hidden = !rhythm;
  $('instructions').textContent = rhythm ? 'Ырғақпен Space пернесін немесе батырманы бас.' : 'Экрандағы бишінің қимылын қайтала.';
  reset();
}

$('start').addEventListener('click', start);
$('reset').addEventListener('click', () => reset());
$('tap').addEventListener('click', tap);
$('follow').addEventListener('click', () => setMode('follow'));
$('rhythm').addEventListener('click', () => setMode('rhythm'));
$('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('status').textContent = 'Браузер толық экранды аша алмады.';
  }
});
$('audio-file').addEventListener('change', event => {
  const file = event.currentTarget.files[0];
  if (!file) return;
  reset('Аудио жүктелуде…');
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  firstBeat = recordingFirstBeat;
  fileUrl = URL.createObjectURL(file);
  audio.src = fileUrl;
  $('audio-source').textContent = file.name;
});
audio.addEventListener('loadedmetadata', () => {
  if (state === 'ready') {
    $('status').textContent = audio.duration < segmentEnd()
      ? 'Осы әннің толық MP3 нұсқасын таңда.'
      : 'Дайындыққа 4 есеп беріледі.';
  }
});
audio.addEventListener('ended', () => {
  if (state === 'playing') finish();
});
audio.addEventListener('error', () => reset('Аудио ашылмады. Бол жанымда MP3 файлын таңда.'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (state === 'playing' || state === 'loading')) pause();
});
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || state !== 'playing' || mode !== 'rhythm' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest('button:not(#tap):not(#start), input, a')) return;
  event.preventDefault();
  if (!event.repeat) tap();
});
reset();
