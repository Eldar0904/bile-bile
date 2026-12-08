"use strict";
const phrases = [
  {
    name: "Оңға · Солға",
    detail: "Оңға қадам, сол аяқты қасына тигіз. Солға қадам, оң аяқты қасына тигіз. Қайтала.",
    steps: [
      "Оң аяқ оңға",
      "Сол аяқ қасына тиеді",
      "Сол аяқ солға",
      "Оң аяқ қасына тиеді",
      "Оң аяқ оңға",
      "Сол аяқ қасына тиеді",
      "Сол аяқ солға",
      "Оң аяқ қасына тиеді",
    ],
  },
  {
    name: "Өкше",
    detail: "Оң өкшені алға тигіз, аяқты орнына қой. Сол өкшемен қайтала. Қол еркін, дене тік.",
    steps: [
      "Оң өкше алға",
      "Оң аяқ орнына",
      "Сол өкше алға",
      "Сол аяқ орнына",
      "Оң өкше алға",
      "Оң аяқ орнына",
      "Сол өкше алға",
      "Сол аяқ орнына",
    ],
  },
  {
    name: "V-қадам",
    detail:
      "Оң аяқпен қиғаш алға, сол аяқпен қиғаш алға. Оң аяқты артқа, сол аяқты қасына жина. Қайтала.",
    steps: [
      "Оң аяқ қиғаш алға",
      "Сол аяқ қиғаш алға",
      "Оң аяқ артқа",
      "Сол аяқ қасына",
      "Оң аяқ қиғаш алға",
      "Сол аяқ қиғаш алға",
      "Оң аяқ артқа",
      "Сол аяқ қасына",
    ],
  },
  {
    name: "Алақан",
    detail:
      "Орныңда жеңіл адымда. 1–2-де алақанды оңға аш, 3–4-те ортаға жина; 5–6-да солға аш, 7–8-де ортаға жина.",
    steps: [
      "Оң аяқ: алақан оңға",
      "Сол аяқ: алақан оңға",
      "Оң аяқ: қол ортаға",
      "Сол аяқ: қол ортаға",
      "Оң аяқ: алақан солға",
      "Сол аяқ: алақан солға",
      "Оң аяқ: қол ортаға",
      "Сол аяқ: қол ортаға",
    ],
  },
];
const $ = (id) => document.getElementById(id),
  beatNodes = [];
for (let i = 1; i <= 8; i++) {
  const node = document.createElement("span");
  node.textContent = i;
  $("beats").append(node);
  beatNodes.push(node);
}
let state = "idle",
  elapsed = 0,
  anchor = 0,
  frame = 0,
  lastBeat = null,
  selected = 0,
  objectURL = null,
  hasAudio = false,
  audioContext;
const bpm = () => Number($("bpm").value),
  interval = () => 60000 / bpm();
function showPhrase(index) {
  selected = index;
  const p = phrases[index];
  $("move-mark").textContent = "ABCD"[index];
  $("move-name").textContent = p.name;
  $("move-detail").textContent = p.detail;
  $("next").textContent = phrases[(index + 1) % 4].name;
  document
    .querySelector(".stage")
    .style.setProperty("--accent", ["#ddf57a", "#ee77af", "#ddf57a", "#ee77af"][index]);
  document
    .querySelectorAll("[data-phrase]")
    .forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
}
function status(message) {
  $("status").textContent = message;
}
function lockControls(locked) {
  $("bpm").disabled = locked;
  $("offset").disabled = locked;
  $("audio-file").disabled = locked;
  document.querySelectorAll("[data-bpm]").forEach((b) => (b.disabled = locked));
}
function updateTempo() {
  const speed = bpm();
  $("bpm-value").textContent = speed + " BPM";
  $("duration").textContent =
    "64 есеп ≈ " + Math.round((64 * 60) / speed) + " секунд. Дайындық: 8 есеп.";
  document
    .querySelectorAll("[data-bpm]")
    .forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.bpm) === speed)));
}
function clickSound(accent) {
  if (!$("click").checked || !audioContext || audioContext.state !== "running") return;
  const o = audioContext.createOscillator(),
    g = audioContext.createGain(),
    now = audioContext.currentTime;
  o.frequency.value = accent ? 880 : 600;
  g.gain.setValueAtTime(0.06, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  o.connect(g);
  g.connect(audioContext.destination);
  o.start();
  o.stop(now + 0.05);
}
function audioPosition(beatTime) {
  return Number($("offset").value || 0) + Math.max(0, beatTime - 8 * interval()) / 1000;
}
function playAudio(position) {
  if (!hasAudio) return;
  const audio = $("audio");
  if (!Number.isFinite(position) || position < 0 || position >= audio.duration) {
    pause();
    status("Аудионың басталу уақыты файл ұзақтығынан қысқа болуы керек.");
    return;
  }
  audio.currentTime = position;
  audio.play().catch(() => {
    if (state === "running") {
      pause();
      status("Аудионы ойнату мүмкін болмады. Файлды немесе браузер рұқсатын тексер.");
    }
  });
}
function render(t) {
  const beat = Math.floor(t / interval());
  if (beat >= 72) {
    finish();
    return;
  }
  if (beat === lastBeat) return;
  const previous = lastBeat;
  lastBeat = beat;
  beatNodes.forEach((n, i) => n.classList.toggle("active", i === beat % 8));
  $("count").textContent = (beat % 8) + 1;
  clickSound(beat % 8 === 0);
  if (beat < 8) {
    $("phase").textContent = "ДАЙЫНДЫҚ · 8 ЕСЕП";
    $("move-kicker").textContent = "БІРІНШІ ҚИМЫЛҒА ДАЙЫНДАЛ";
    $("step").textContent = "Орныңды тап. Ырғақты ұста.";
    $("round").textContent = "ДАЙЫНДЫҚ";
    $("next").textContent = phrases[0].name;
  } else {
    if (previous === null || previous < 8) playAudio(audioPosition(t));
    const n = beat - 8;
    showPhrase(Math.floor(n / 8) % 4);
    $("phase").textContent = "БІРГЕ БИЛЕ";
    $("round").textContent = Math.floor(n / 32) + 1 + " / 2 АЙНАЛЫМ";
    $("move-kicker").textContent =
      "ABCD"[Math.floor(n / 8) % 4] + " · " + ((n % 8) + 1) + " / 8 ЕСЕП";
    $("step").textContent = phrases[Math.floor(n / 8) % 4].steps[n % 8];
    $("progress").value = n + 1;
    if (beat === 71) $("next").textContent = "Аяқтау";
  }
}
function tick(now) {
  if (state !== "running") return;
  elapsed = now - anchor;
  render(elapsed);
  if (state === "running") frame = requestAnimationFrame(tick);
}
function pause() {
  if (state !== "running") return;
  elapsed = performance.now() - anchor;
  state = "paused";
  cancelAnimationFrame(frame);
  $("audio").pause();
  $("start").textContent = "Жалғастыру";
  $("phase").textContent = "КІДІРТІЛДІ";
  status("Кідіртілді. Жалғастыруға болады.");
}
function reset() {
  cancelAnimationFrame(frame);
  state = "idle";
  elapsed = 0;
  lastBeat = null;
  $("audio").pause();
  if (hasAudio) $("audio").currentTime = 0;
  showPhrase(0);
  $("count").textContent = "—";
  $("progress").value = 0;
  beatNodes.forEach((n) => n.classList.remove("active"));
  $("phase").textContent = "ЖАТТЫҒУҒА ДАЙЫН";
  $("round").textContent = "2 АЙНАЛЫМ · 64 ЕСЕП";
  $("move-kicker").textContent = "ҚИМЫЛДАРДЫ АЛДЫН АЛА ҚАРА";
  $("step").textContent = "Алдымен қимылдарды қарап шық.";
  $("start").textContent = "Жаттығуды бастау";
  lockControls(false);
  status("Дайын болғанда баста.");
}
function finish() {
  state = "done";
  cancelAnimationFrame(frame);
  $("audio").pause();
  $("progress").value = 64;
  $("phase").textContent = "ЖАРАЙСЫҢ!";
  $("count").textContent = "✓";
  $("round").textContent = "2 АЙНАЛЫМ АЯҚТАЛДЫ";
  $("step").textContent = "Қай қимыл қиын болды?";
  $("next").textContent = "Тағы бір рет";
  $("start").textContent = "Тағы билеу";
  lockControls(false);
  status("Жаттығу аяқталды. Екінші айналым жеңілірек болды ма?");
}
function start() {
  if (state === "running") {
    pause();
    return;
  }
  if (
    hasAudio &&
    (!Number.isFinite($("audio").duration) ||
      Number($("offset").value) < 0 ||
      Number($("offset").value) >= $("audio").duration)
  ) {
    status("Алдымен аудио жүктелсін. Басталу уақыты файл ішінде болуы керек.");
    return;
  }
  if (state === "done") reset();
  if ($("click").checked) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) {
      audioContext ??= new Context();
      audioContext.resume().catch(() => {});
    }
  }
  const resuming = state === "paused";
  if (!resuming) {
    showPhrase(0);
    $("audio").pause();
  }
  state = "running";
  anchor = performance.now() - elapsed;
  lockControls(true);
  $("start").textContent = "Кідірту";
  $("phase").textContent = elapsed < 8 * interval() ? "ДАЙЫНДЫҚ · 8 ЕСЕП" : "БІРГЕ БИЛЕ";
  if (resuming && elapsed >= 8 * interval()) playAudio(audioPosition(elapsed));
  status("Жаттығу жүріп жатыр. Қимылды өзіңе ыңғайлы ауқымда орында.");
  frame = requestAnimationFrame(tick);
}
$("start").addEventListener("click", start);
$("reset").addEventListener("click", reset);
$("bpm").addEventListener("input", updateTempo);
document.querySelectorAll("[data-bpm]").forEach((b) =>
  b.addEventListener("click", () => {
    $("bpm").value = b.dataset.bpm;
    updateTempo();
  }),
);
document.querySelectorAll("[data-phrase]").forEach((b) =>
  b.addEventListener("click", () => {
    reset();
    showPhrase(Number(b.dataset.phrase));
    $("step").textContent = phrases[selected].steps[0];
    status("Таңдалған сегіздікті қарап шық. Бастау батырмасы толық биді A қимылынан бастайды.");
  }),
);
$("audio-file").addEventListener("change", () => {
  reset();
  if (objectURL) URL.revokeObjectURL(objectURL);
  const file = $("audio-file").files[0];
  hasAudio = !!file;
  if (!file) {
    $("audio").removeAttribute("src");
    $("audio").load();
    return;
  }
  objectURL = URL.createObjectURL(file);
  $("audio").src = objectURL;
  status("Аудио таңдалды. Қайырманың басталу уақытын белгіле.");
});
$("audio").addEventListener("error", () => {
  if (hasAudio) {
    pause();
    status("Бұл аудио файл ойнатылмайды. Басқа файл таңда.");
  }
});
$("remove-audio").addEventListener("click", () => {
  reset();
  hasAudio = false;
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = null;
  $("audio-file").value = "";
  $("audio").removeAttribute("src");
  $("audio").load();
  status("Аудио өшірілді. Дыбыссыз жаттығуға болады.");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "running") pause();
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && event.target === document.body) {
    event.preventDefault();
    start();
  }
});
updateTempo();
showPhrase(0);

$("click").addEventListener("change", () => {
  if ($("click").checked) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) {
      audioContext ??= new Context();
      audioContext.resume().catch(() => {});
    }
  }
});
