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

function createDancer(canvas, selectedCharacter) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let ratio = 1;
  let lastFrame = [neutral, 0];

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

  // Ink, sky, horizon, distant terrain, ground and sun for each poster.
  const palettes = [
    ['#401b30','#ffdb89','#ffe8ac','#ce6540','#f2ac31','#ff6322'],
    ['#16263f','#9ed6cc','#d7efdc','#559ea9','#a6d8cb','#ffa36b'],
    ['#401937','#d5afd1','#ffbfaf','#b68cb4','#e3b2d2','#ffebbb'],
    ['#47142a','#ffa888','#ffcfaa','#d05632','#ffb13d','#f94919'],
    ['#083927','#eae992','#cbebb5','#7fab83','#b1d99b','#fffbca']
  ];
  function backdrop(id) {
    const [, sky, light, ridge, ground, sun] = palettes[id];
    ctx.save();
    const gradient = ctx.createLinearGradient(0,0,0,height*.7);
    gradient.addColorStop(0,sky);
    gradient.addColorStop(1,light);
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,width,height);
    const radius = Math.min(width,height) * [.21,.075,.15,.18,.07][id];
    oval(width * [ .17,.8,.79,.19,.78 ][id],height * [.31,.19,.68,.27,.2][id],radius,radius,sun);
    ctx.scale(width,height);
    if (id === 1) {
      polygon([[0,.61],[.12,.52],[.2,.6],[.31,.48],[.51,.68],[.73,.57],[.82,.61],[.94,.49],[1,.55],[1,.75],[0,.75]],ridge);
      polygon([[.24,.557],[.31,.48],[.39,.56],[.31,.52],[.3,.55]],light);
    } else if (id === 3) {
      polygon([[0,.42],[.1,.42],[.1,.49],[.16,.49],[.2,.63],[.4,.71],[.68,.71],[.84,.59],[.84,.49],[.92,.49],[.92,.44],[1,.43],[1,.76],[0,.76]],ridge);
    } else if (id === 2) {
      ctx.fillStyle = ridge;
      ctx.fillRect(0,.68,1,.06);
      oval(.79,.697,.16,.005,sun);
      oval(.77,.717,.09,.003,light);
    } else {
      oval(.14,.75,.42,id === 4 ? .17 : .09,ridge);
      oval(.87,.75,.4,.12,ridge);
      if (id === 4) {
        for (const x of [.06,.1,.145,.87,.91]) {
          polygon([[x-.025,.72],[x,.52+x%0.09],[x+.025,.72]],'#4a896b');
        }
      }
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0,.73,1,.27);
    ctx.restore();
  }

  function paint(pose, pulse) {
    const id = selectedCharacter();
    const ink = palettes[id][0];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    backdrop(id);
    const scale = Math.min(height / 440, width / 320);
    const [hip, footL, footR, handL, handLY, handR, handRY, depthL, depthR] = pose;
    const hips = -107 + pulse * 7;
    const torso = hip * .88;
    const shoulder = hips - 78;
    const broad = id < 2;
    const waist = broad ? 24 : 19;
    const jacket = [30,35,24,31,30][id];
    ctx.save();
    ctx.translate(width / 2, height * .765);
    ctx.scale(scale,scale);
    oval(hip*.65,5,87,7,ink+'40');

    function leg(side,foot,lift) {
      const knee = (foot + hip)*.5 + side*11;
      const bend = -54-lift*.55;
      const ankle = -10-lift;
      const pocket = id === 1 || id === 3;
      stroke([[hip+side*13,hips+5],[knee,bend],[foot,ankle]],ink,pocket ? 33 : 29);
      if (pocket) {
        stroke([[knee+side*11,bend-23],[knee+side*15,bend-7]],ink,12);
      }
      if (id === 2) {
        polygon([[knee-14,bend],[knee+14,bend],[foot+19,ankle],[foot-19,ankle]],ink);
      }
      oval(foot+side*6,ankle+9,18,6,ink);
    }
    leg(-1,footL,-depthL);
    leg(1,footR,-depthR);

    function arm(side,x,y) {
      const sx = torso + side*(jacket-4);
      const ex = (x+sx)*.5 + side*14;
      const ey = (y+shoulder)*.5 + 15;
      stroke([[sx,shoulder],[ex,ey],[x,y]],ink,13);
      const sleeve = id === 3 ? .08 : id === 2 ? .25 : .78;
      stroke([[sx,shoulder],[ex,ey],[ex+(x-ex)*sleeve,ey+(y-ey)*sleeve]],ink,id === 4 ? 26 : 22);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(y-ey,x-ex));
      oval(3,0,9,6,ink);
      for (let f=-1; f<=1; f++) stroke([[6,f*3],[16-Math.abs(f)*2,f*5]],ink,2.8);
      ctx.restore();
    }
    arm(-1,handL,handLY);
    arm(1,handR,handRY);
    const hem = hips - [0,9,27,15,18][id];
    oval(hip,hips,waist+6,17,ink);
    stroke([[hip,hips],[torso,shoulder]],ink,waist*2);
    polygon([[torso-jacket,shoulder-7],[torso-9,shoulder-16],[torso+9,shoulder-16],
      [torso+jacket,shoulder-7],[hip+jacket+3,hem],[hip-jacket-3,hem]],ink);
    stroke([[torso,shoulder-33],[torso,shoulder-8]],ink,15);

    ctx.translate(torso,shoulder-38);
    ctx.rotate(hip*.0025);
    oval(0,0,17,21,ink);
    if (id === 3) {
      oval(0,-10,20,14,ink);
      oval(15,-9,17,4,ink);
      for(let i=0;i<8;i++) oval(-19-i*6,-3+i*5+Math.sin(i*.65)*5+hip*i*.05,6,6,ink);
    } else if (id === 2) {
      oval(-2,-7,19,18,ink);
      ctx.beginPath();
      ctx.moveTo(-10,-16);
      ctx.bezierCurveTo(-43,-33,-30,19,-62,17+hip*.2);
      ctx.bezierCurveTo(-24,32,-33,1,-10,-7);
      ctx.fillStyle=ink;
      ctx.fill();
    } else if (id === 4) {
      oval(0,-6,23,19,ink);
      for (const side of [-1,1]) {
        oval(side*18,4,8,13,ink);
        oval(side*23,9,7,6,ink);
      }
    } else {
      oval(0,-11,19,14,ink);
      for(let i=-2;i<=2;i++) oval(i*7,-18+Math.abs(i)*2,7,id===0 ? 10 : 7,ink);
      if(id===1) polygon([[-17,-12],[-23,-25],[2,-20],[14,-28],[19,-9]],ink);
    }
    ctx.restore();
  }

  function draw(beat) {
    if (beat === null) {
      lastFrame = [neutral, 0];
    } else {
      const whole = Math.floor(beat);
      const fraction = beat - whole;
      const current = poseAt(whole);
      const upcoming = poseAt(whole + 1);
      const t = Math.max(0, (fraction - .22) / .78);
      const ease = t * t * (3 - 2 * t);
      const tween = neutral.map((_, i) => {
        const value = current[i] ?? 0;
        return value + ((upcoming[i] ?? 0)-value)*ease;
      });
      lastFrame = [tween, Math.exp(-fraction*7)];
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
