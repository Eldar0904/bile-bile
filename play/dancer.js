'use strict';

// Hip travel, shoe x positions, hand coordinates, and optional shoe depth.
const poses = [
  [[28,-18,63,-78,-115,104,-135],[40,14,62,-63,-111,106,-111],
   [-28,-63,18,-104,-135,78,-115],[-40,-62,-14,-106,-111,63,-111]],
  [[-12,-37,51,-72,-132,75,-105,0,14],[0,-32,32,-72,-112,72,-112],
   [12,-51,37,-75,-105,72,-132,14,0],[0,-32,32,-72,-112,72,-112]],
  [[19,-29,78,-65,-104,111,-155,0,21],[0,-78,78,-119,-157,119,-157,21,21],
   [-13,-68,32,-101,-154,59,-114,21,0],[0,-32,32,-58,-105,58,-105]],
  [[22,-37,48,37,-143,121,-167,0,-8],[24,-33,47,34,-145,120,-174,-8,0],
   [4,-32,36,-32,-132,35,-132,0,-8],[0,-33,32,-35,-125,35,-125,-8,0],
   [-22,-48,37,-121,-167,-37,-143,0,-8],[-24,-47,33,-120,-174,-34,-145,-8,0],
   [-4,-36,32,-35,-132,32,-132,0,-8],[0,-32,33,-35,-125,35,-125,-8,0]]
];
const neutral = [0,-35,35,-62,-122,83,-148,0,0];

function poseAt(beat) {
  if (beat < 0 || beat >= 64) return neutral;
  const phrase = poses[Math.floor(beat / 8) % poses.length];
  return phrase[beat % 8 % phrase.length];
}

function createDancer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let ratio = 1;
  let lastFrame = [neutral, 0, 0];

  const polygon = (points, color, outline) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  };
  const stroke = (points, color, size) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const oval = (x, y, rx, ry, fill) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  function backdrop(pulse, variant) {
    const palettes = [
      ['#263cbd', '#172780', '#ff83bf'],
      ['#5230bb', '#2f1e80', '#ffc379'],
      ['#183caa', '#192779', '#a6c7ff'],
      ['#91245f', '#4c2267', '#f98d89']
    ];
    const [top, bottom, floor] = palettes[variant];
    const horizon = height * .70;
    const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = .14 + pulse * .10;
    polygon([[width*.07,0],[width*.22,0],[width*.60,horizon],[width*.37,horizon]], '#e5dfff');
    polygon([[width*.79,0],[width*.93,0],[width*.64,horizon],[width*.43,horizon]], '#ff8fd0');
    const center = width / 2;
    const glow = ctx.createRadialGradient(center,height*.36,0,center,height*.40,Math.min(width*.55,height*.57));
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, horizon);
    ctx.restore();
    const floorShade = ctx.createLinearGradient(0, horizon, 0, height);
    floorShade.addColorStop(0, floor);
    floorShade.addColorStop(1, '#331950');
    ctx.fillStyle = floorShade;
    ctx.fillRect(0, horizon, width, height - horizon);
    for (let i = -9; i <= 9; i++) {
      stroke([[center+i*width*.055,horizon],[center+i*width*.17,height]], '#ffffff35', 1);
    }
    for (const row of [.08,.21,.4,.68,1]) {
      const y = horizon + row * (height-horizon);
      stroke([[0,y],[width,y]], '#ffffff38', 1);
    }
    const sparkle = Math.min(width,height);
    [[.19,.33,.019],[.81,.41,.026],[.74,.24,.012],[.27,.53,.010]].forEach(([x,y,s], i) => {
      const radius = s * sparkle * (1 + pulse * .30);
      const cx = x * width;
      const cy = y * height;
      polygon([[cx,cy-radius],[cx+radius*.21,cy-radius*.18],[cx+radius,cy],[cx+radius*.21,cy+radius*.18],
        [cx,cy+radius],[cx-radius*.21,cy+radius*.18],[cx-radius,cy],[cx-radius*.21,cy-radius*.18]], i%2 ? '#fba1d5' : '#e2fc72');
    });
  }

  function paint(pose, pulse, variant) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    backdrop(pulse, variant);
    const scale = Math.min(height / 440, width / 335);
    const [hip, footL, footR, handL, handLY, handR, handRY, depthL, depthR] = pose;
    const hips = -102 + pulse * 7;
    const torso = hip * .90;
    const shoulder = hips - 79;
    const dark = '#171630';
    const skin = '#b35a45';
    ctx.save();
    ctx.translate(width / 2, height * .785);
    ctx.scale(scale, scale);
    oval(hip*.65+9,11,87,13,'#20133b75');

    function leg(side, foot, lift) {
      const knee = [(foot + hip)*.5+side*13,-52-lift*.55];
      const path = [[hip+side*16,hips+4],knee,[foot,-9-lift]];
      stroke(path,dark,32);
      stroke(path,side<0 ? '#40584b' : '#5a7460',25);
      stroke([[knee[0]+side*4,knee[1]-10],[knee[0]+side*5,knee[1]+6]],'#829579',9);
      polygon([[foot-13,-16-lift],[foot+11,-16-lift],[foot+side*18,-4-lift],
        [foot+side*18,3-lift],[foot-side*13,3-lift],[foot-side*14,-8-lift]], '#f9f3e8', dark);
      stroke([[foot-11,-1-lift],[foot+12,-1-lift]],'#c8d4a6',2);
    }
    leg(-1,footL,-depthL);
    leg(1,footR,-depthR);

    function arm(side, x, y) {
      const sx = torso+side*32;
      const elbow = [(x+sx)*.5+side*14,(y+shoulder)*.5+15];
      const reach = [[sx,shoulder],elbow,[x,y]];
      stroke(reach,dark,24);
      stroke(reach,side<0 ? '#ee5c25' : '#ff7936',18);
      stroke([[x+(elbow[0]-x)*.14,y+(elbow[1]-y)*.14],[x,y]],'#e2fc72',12);
      oval(x,y,8.5,9,dark);
      oval(x,y-1,6.7,7.3,skin);
    }
    arm(-1,handL,handLY);
    arm(1,handR,handRY);
    polygon([[torso-30,shoulder-8],[torso-12,shoulder-17],[torso+13,shoulder-17],[torso+32,shoulder-8],
      [hip+29,hips+8],[hip-29,hips+8]],'#ff7135',dark);
    polygon([[torso-10,shoulder-14],[torso+13,shoulder-14],[hip+10,hips+7],[hip-9,hips+7]],'#fff4d6');
    stroke([[hip-29,hips+7],[hip-10,hips+7]],'#e2fc72',6);
    stroke([[hip+10,hips+7],[hip+29,hips+7]],'#e2fc72',6);
    stroke([[torso+20,shoulder+28],[torso+30,shoulder+20]],'#ae3a2a',3);
    stroke([[torso-20,shoulder+28],[torso-30,shoulder+20]],'#ae3a2a',3);
    stroke([[torso,shoulder-26],[torso,shoulder-13]],skin,14);
    oval(torso,shoulder-39,23,26,dark);
    oval(torso,shoulder-38,19.5,22,skin);
    polygon([[torso-23,shoulder-42],[torso-23,shoulder-59],[torso-13,shoulder-67],
      [torso+11,shoulder-70],[torso+25,shoulder-59],[torso+25,shoulder-50],[torso-7,shoulder-49]],dark);
    stroke([[torso-10,shoulder-51],[torso+33,shoulder-51]],'#e2fc72',5);
    stroke([[torso-12,shoulder-41],[torso-6,shoulder-42]],dark,3);
    stroke([[torso+5,shoulder-42],[torso+11,shoulder-42]],dark,3);
    stroke([[torso-3,shoulder-28],[torso+6,shoulder-28]],'#ffd6b6',2);
    ctx.restore();
  }

  function draw(beat) {
    if (beat === null) {
      lastFrame = [neutral, 0, 0];
    } else {
      const whole = Math.floor(beat);
      const fraction = beat - whole;
      const variant = Math.floor(Math.max(0, whole) / 8) % poses.length;
      const current = poseAt(whole);
      const upcoming = poseAt(whole + 1);
      const t = Math.max(0, (fraction - .22) / .78);
      const ease = t * t * (3 - 2 * t);
      const tween = neutral.map((_, i) => {
        const value = current[i] ?? 0;
        return value + ((upcoming[i] ?? 0)-value)*ease;
      });
      lastFrame = [tween, Math.exp(-fraction*7), variant];
    }
    if (width && height) paint(...lastFrame);
  }

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (width && height) paint(...lastFrame);
  }).observe(canvas);
  return draw;
}
