// Procedural paintings for Lantern Row.
//
// Every scene is drawn from code on a 600x600 picture canvas — no image
// files anywhere. paintScene(ctx, sceneId, active) draws the picture with
// the differences in `active` (a Set of ids from scenes.js) switched on;
// the left panel passes an empty set, the right panel passes them all, and
// everything else — stars, cobblestones, plank grain, blossom scatter —
// comes from a seeded generator that is reset on every call, so the two
// pictures are pixel-identical except where a difference says otherwise.
//
// Drawing helpers are deliberately small and named after what they paint
// (lantern, awning, crate, gull...) so the scene functions read like a
// description of the picture.

export const PICTURE = 600;

/** Deterministic little generator; same seed, same scatter, every paint. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PICTURE);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PICTURE, PICTURE);
}

function stars(ctx, rand, count, maxY, colour = 'rgba(255,244,214,') {
  for (let i = 0; i < count; i++) {
    const x = rand() * PICTURE;
    const y = rand() * maxY;
    const r = 0.7 + rand() * 1.7;
    ctx.fillStyle = `${colour}${0.35 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A four-point sparkle star, the kind that twinkles in picture books. */
function sparkle(ctx, x, y, r, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function moon(ctx, x, y, r, colour = '#ffe9b8') {
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(255,233,184,0.5)');
  glow.addColorStop(1, 'rgba(255,233,184,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,178,110,0.35)';
  for (const [dx, dy, cr] of [[-0.3, -0.15, 0.16], [0.25, 0.3, 0.12], [0.05, -0.45, 0.09]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A round paper lantern with ribs, caps, a tassel and a warm halo. */
function lantern(ctx, x, y, r, body, rib = 'rgba(90,20,10,0.35)') {
  const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
  halo.addColorStop(0, 'rgba(255,196,96,0.42)');
  halo.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm core and a soft highlight so the paper looks lit from inside.
  const core = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r * 1.05);
  core.addColorStop(0, 'rgba(255,236,190,0.55)');
  core.addColorStop(0.55, 'rgba(255,200,120,0.12)');
  core.addColorStop(1, 'rgba(60,10,0,0.22)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rib;
  ctx.lineWidth = 1.6;
  for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * Math.sqrt(1 - f * f) * 0.98), r * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(x - r * 0.34, y - r * 0.98, r * 0.68, r * 0.16);
  ctx.fillRect(x - r * 0.34, y + r * 0.82, r * 0.68, r * 0.16);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.98);
  ctx.lineTo(x, y + r * 1.3);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.13, y + r * 1.3);
  ctx.lineTo(x + r * 0.13, y + r * 1.3);
  ctx.lineTo(x, y + r * 1.62);
  ctx.closePath();
  ctx.fill();
}

/** A sagging string of small glowing bulbs between two points. */
function bulbString(ctx, x1, y1, x2, y2, sag, count, palette, rand) {
  ctx.strokeStyle = 'rgba(20,14,30,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    const colour = palette[Math.floor(rand() * palette.length)];
    const halo = ctx.createRadialGradient(x, y + 7, 1, x, y + 7, 17);
    halo.addColorStop(0, 'rgba(255,210,120,0.55)');
    halo.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 17, y - 10, 34, 34);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y + 7, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Striped market awning with a scalloped front edge. */
function awning(ctx, x, y, w, h, colourA, colourB) {
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colourA : colourB;
    const sx = x + (w / stripes) * i;
    ctx.beginPath();
    ctx.moveTo(sx, y + h * 0.45);
    ctx.lineTo(sx + w / stripes, y + h * 0.45);
    ctx.lineTo(sx + w / stripes + 7, y + h);
    ctx.lineTo(sx - 7, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + w / stripes / 2, y + h, w / stripes / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - 7, y + h - 3, w + 14, 5);
}

function crate(ctx, x, y, w, h, tone = '#8a5a33') {
  ctx.fillStyle = tone;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(46,26,12,0.8)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.beginPath();
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x, y + h);
  ctx.stroke();
}

function jar(ctx, x, y, w, h, body, lid = '#6e4525') {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.32, y - h);
  ctx.bezierCurveTo(x - w * 0.62, y - h * 0.72, x - w * 0.55, y - h * 0.18, x - w * 0.4, y);
  ctx.lineTo(x + w * 0.4, y);
  ctx.bezierCurveTo(x + w * 0.55, y - h * 0.18, x + w * 0.62, y - h * 0.72, x + w * 0.32, y - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.22, y - h * 0.55, w * 0.1, h * 0.3, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lid;
  ctx.fillRect(x - w * 0.38, y - h - 7, w * 0.76, 9);
}

/** Simple seated cat silhouette with a curled tail and ear tufts. */
function sittingCat(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.beginPath(); // haunch and chest
  ctx.ellipse(x, y - s * 0.32, s * 0.42, s * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - s * 0.05, y - s * 0.62, s * 0.3, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // head
  ctx.arc(x - s * 0.08, y - s * 1.02, s * 0.27, 0, Math.PI * 2);
  ctx.fill();
  for (const dir of [-1, 1]) { // ears
    ctx.beginPath();
    ctx.moveTo(x - s * 0.08 + dir * s * 0.2, y - s * 1.2);
    ctx.lineTo(x - s * 0.08 + dir * s * 0.26, y - s * 1.48);
    ctx.lineTo(x - s * 0.08 + dir * s * 0.02, y - s * 1.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = s * 0.13; // tail curling round the front
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + s * 0.18, y - s * 0.16, s * 0.34, Math.PI * 0.15, Math.PI * 1.05);
  ctx.stroke();
  ctx.fillRect(x - s * 0.3, y - s * 0.42, s * 0.13, s * 0.42); // front leg
}

/** Standing shopper silhouette with a basket, for foreground life. */
function shopper(ctx, x, y, s, colour, flip = 1) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.92, s * 0.14, 0, Math.PI * 2); // head
  ctx.fill();
  ctx.beginPath(); // coat
  ctx.moveTo(x - s * 0.2, y);
  ctx.quadraticCurveTo(x - s * 0.24, y - s * 0.55, x - s * 0.1, y - s * 0.78);
  ctx.lineTo(x + s * 0.12, y - s * 0.78);
  ctx.quadraticCurveTo(x + s * 0.24, y - s * 0.5, x + s * 0.2, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colour; // arm to basket
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + flip * s * 0.14, y - s * 0.68);
  ctx.lineTo(x + flip * s * 0.34, y - s * 0.42);
  ctx.stroke();
  ctx.fillStyle = '#7a4e28'; // basket
  ctx.beginPath();
  ctx.moveTo(x + flip * s * 0.2, y - s * 0.42);
  ctx.lineTo(x + flip * s * 0.5, y - s * 0.42);
  ctx.lineTo(x + flip * s * 0.44, y - s * 0.2);
  ctx.lineTo(x + flip * s * 0.26, y - s * 0.2);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- scene 1
function paintLanternRow(ctx, on) {
  const rand = seeded(20261215);
  sky(ctx, [[0, '#171233'], [0.42, '#33205e'], [0.68, '#7a3560'], [0.86, '#c65f3d'], [1, '#e88a4a']]);
  stars(ctx, rand, 90, 300);
  if (on('bright-star')) sparkle(ctx, 120, 70, 17, '#fff3c4');
  sparkle(ctx, 250, 52, 8, 'rgba(255,243,196,0.8)');
  sparkle(ctx, 420, 96, 7, 'rgba(255,243,196,0.7)');
  moon(ctx, 512, 78, 33);

  // Rooftop skyline behind the stalls.
  const roofs = [[-10, 268, 150, 120], [128, 238, 130, 150], [246, 282, 120, 110], [356, 232, 140, 160], [486, 272, 130, 120]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillStyle = '#241640';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#170d2e';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 6);
    ctx.lineTo(x + w / 2, y - 34);
    ctx.lineTo(x + w + 8, y + 6);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 6; i++) { // lit windows
      const wx = x + 14 + rand() * (w - 34);
      const wy = y + 22 + rand() * (h - 52);
      ctx.fillStyle = rand() > 0.35 ? 'rgba(255,196,96,0.95)' : 'rgba(70,52,110,0.9)';
      ctx.fillRect(wx, wy, 13, 17);
      ctx.fillStyle = 'rgba(23,13,46,0.9)';
      ctx.fillRect(wx + 5.5, wy, 2, 17);
    }
  }

  // Hanging shop sign on the right-hand building; its painted arrow flips.
  ctx.strokeStyle = '#120a24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(408, 150);
  ctx.lineTo(478, 150);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(438, 150); ctx.lineTo(438, 166);
  ctx.moveTo(472, 150); ctx.lineTo(472, 166);
  ctx.stroke();
  ctx.fillStyle = '#f3dfae';
  ctx.fillRect(425, 166, 60, 46);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.strokeRect(425, 166, 60, 46);
  ctx.save();
  ctx.translate(455, 189);
  if (on('shop-sign')) ctx.scale(-1, 1);
  ctx.fillStyle = '#b23a2e';
  ctx.beginPath(); // arrow pointing at the market
  ctx.moveTo(-18, -5); ctx.lineTo(4, -5); ctx.lineTo(4, -13);
  ctx.lineTo(20, 0); ctx.lineTo(4, 13); ctx.lineTo(4, 5); ctx.lineTo(-18, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Strings of bulbs criss-crossing the lane.
  const palette = ['#ffd166', '#ff8fa3', '#8ecae6', '#ffb703', '#f4a261'];
  bulbString(ctx, -6, 196, 300, 150, 66, 11, palette, rand);
  bulbString(ctx, 300, 150, 606, 204, 62, 11, palette, rand);
  bulbString(ctx, -6, 286, 606, 262, 84, 15, palette, rand);

  // The grand lantern hanging over the middle of the lane.
  ctx.strokeStyle = 'rgba(18,10,36,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(300, 128);
  ctx.lineTo(300, 176);
  ctx.stroke();
  lantern(ctx, 300, 210, 36, on('grand-lantern') ? '#1f9e9a' : '#d93b2b');

  // Two market stalls with striped awnings and laden counters.
  const stalls = [
    { x: 26, awningA: '#c73e54', awningB: '#f6e3c5', goods: 'jars' },
    { x: 336, awningA: '#2a7f8f', awningB: '#f6e3c5', goods: 'fruit' },
  ];
  for (const stall of stalls) {
    const { x } = stall;
    ctx.fillStyle = '#3a2140'; // stall shadow-box
    ctx.fillRect(x + 6, 372, 226, 128);
    const warm = ctx.createLinearGradient(0, 372, 0, 500);
    warm.addColorStop(0, 'rgba(255,178,84,0.5)');
    warm.addColorStop(1, 'rgba(255,140,60,0.08)');
    ctx.fillStyle = warm;
    ctx.fillRect(x + 6, 372, 226, 128);
    awning(ctx, x, 322, 238, 58, stall.awningA, stall.awningB);
    ctx.fillStyle = '#5a3418'; // posts
    ctx.fillRect(x + 4, 372, 9, 168);
    ctx.fillRect(x + 225, 372, 9, 168);
    ctx.fillStyle = '#7a4e28'; // counter
    ctx.fillRect(x - 4, 492, 246, 16);
    ctx.fillStyle = '#5f3c1f';
    ctx.fillRect(x + 2, 508, 234, 42);
    ctx.strokeStyle = 'rgba(30,17,8,0.55)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 2 + i * 39, 508);
      ctx.lineTo(x + 2 + i * 39, 550);
      ctx.stroke();
    }
    lantern(ctx, x + 34, 408, 15, '#e85d3d');
    lantern(ctx, x + 204, 408, 15, '#f2a541');
  }
  // Left counter: rows of spice jars (one of them is a difference).
  jar(ctx, 62, 492, 34, 44, '#c75146');
  if (!on('counter-jar')) jar(ctx, 110, 492, 38, 56, '#2a9d8f');
  jar(ctx, 158, 492, 32, 40, '#e9c46a');
  jar(ctx, 202, 492, 36, 50, '#7b5ea7');
  jar(ctx, 86, 492, 26, 30, '#f4a261');
  jar(ctx, 134, 492, 26, 28, '#e76f51');
  jar(ctx, 182, 492, 24, 26, '#43aa8b');
  // Right counter: fruit pyramids and hanging dried goods.
  for (const [cx, colour] of [[392, '#f28c28'], [452, '#d93b2b'], [512, '#8ac926']]) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(cx - 24 + i * 17 + row * 8.5, 484 - row * 14, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(cx - 27 + i * 17 + row * 8.5, 480 - row * 14, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    crate(ctx, cx - 38, 492, 76, 26, '#96683a');
  }
  for (let i = 0; i < 5; i++) { // hanging strings of peppers/garlic
    const hx = 366 + i * 46;
    ctx.strokeStyle = 'rgba(18,10,36,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, 384);
    ctx.lineTo(hx, 452);
    ctx.stroke();
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = i % 2 ? '#f1e3c6' : '#c73e2e';
      ctx.beginPath();
      ctx.ellipse(hx + (j % 2 ? 5 : -5), 396 + j * 15, 6, 9, j % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The cat that lives on the right awning.
  sittingCat(ctx, 420, 348, 40, on('awning-cat') ? '#e07b2a' : '#221631');
  if (on('awning-cat')) { // tabby stripes on the ginger coat
    ctx.strokeStyle = 'rgba(120,52,10,0.7)';
    ctx.lineWidth = 3;
    for (const dy of [0, 9, 18]) {
      ctx.beginPath();
      ctx.arc(416, 322 + dy, 12, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
  }
  // Crates and sacks at the stall feet.
  crate(ctx, 282, 506, 44, 44);
  crate(ctx, 288, 468, 36, 36, '#96683a');
  crate(ctx, 36, 552, 40, 40, '#7a4e28');
  ctx.fillStyle = '#b08954';
  ctx.beginPath();
  ctx.ellipse(540, 566, 30, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a3e';
  ctx.fillRect(528, 536, 24, 10);

  // Cobblestone lane and foreground shoppers.
  ctx.fillStyle = '#2c1a3e';
  ctx.fillRect(0, 550, PICTURE, 50);
  for (let i = 0; i < 46; i++) {
    const x = rand() * PICTURE;
    const y = 556 + rand() * 40;
    ctx.fillStyle = `rgba(255,190,120,${0.05 + rand() * 0.13})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + rand() * 18, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  shopper(ctx, 96, 600, 108, '#170d2e', 1);
  shopper(ctx, 508, 602, 96, '#1d1136', -1);
  shopper(ctx, 306, 604, 74, '#140b28', 1);
}

// ---------------------------------------------------------------- scene 2
function gull(ctx, x, y, s, colour = 'rgba(38,26,48,0.9)') {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - s * 0.5, y, s * 0.5, Math.PI * 1.08, Math.PI * 1.72);
  ctx.arc(x + s * 0.5, y, s * 0.5, Math.PI * 1.28, Math.PI * 1.92);
  ctx.stroke();
}

function sailBoat(ctx, x, y, s, hull, sail, trim) {
  ctx.strokeStyle = '#2c1a12';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.55);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = sail; // main sail
  ctx.beginPath();
  ctx.moveTo(x + 3, y - s * 1.5);
  ctx.quadraticCurveTo(x + s * 0.62, y - s * 0.8, x + s * 0.52, y - s * 0.08);
  ctx.lineTo(x + 3, y - s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = trim; // jib
  ctx.beginPath();
  ctx.moveTo(x - 3, y - s * 1.34);
  ctx.quadraticCurveTo(x - s * 0.44, y - s * 0.72, x - s * 0.4, y - s * 0.08);
  ctx.lineTo(x - 3, y - s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hull; // hull
  ctx.beginPath();
  ctx.moveTo(x - s * 0.72, y);
  ctx.lineTo(x + s * 0.72, y);
  ctx.lineTo(x + s * 0.48, y + s * 0.34);
  ctx.lineTo(x - s * 0.48, y + s * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x - s * 0.72, y, s * 1.44, 4);
}

function paintHarbour(ctx, on) {
  const rand = seeded(777001);
  sky(ctx, [[0, '#2b2350'], [0.34, '#6d3a63'], [0.52, '#c65f4a'], [0.62, '#f2a65a'], [0.63, '#3d6e8f'], [1, '#1d3f5e']]);
  stars(ctx, rand, 46, 170);
  for (const [cx, cy, cw, tone] of [[130, 210, 210, 'rgba(255,170,140,0.20)'], [330, 262, 260, 'rgba(255,150,120,0.16)'], [90, 300, 170, 'rgba(255,190,150,0.14)'], [430, 196, 190, 'rgba(240,160,170,0.13)']]) {
    ctx.fillStyle = tone;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(cx - cw / 2 + (i * cw) / 4, cy + Math.sin(i * 1.7) * 6, cw / 4.4, 13 - Math.abs(i - 2) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Low sun with a glitter path on the water.
  const sun = ctx.createRadialGradient(212, 372, 6, 212, 372, 130);
  sun.addColorStop(0, 'rgba(255,214,140,0.95)');
  sun.addColorStop(0.25, 'rgba(255,170,90,0.55)');
  sun.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(60, 230, 310, 290);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath();
  ctx.arc(212, 372, 34, 0, Math.PI * 2);
  ctx.fill();
  // Distant headland.
  ctx.fillStyle = '#3a2a52';
  ctx.beginPath();
  ctx.moveTo(0, 378);
  ctx.quadraticCurveTo(120, 322, 268, 366);
  ctx.quadraticCurveTo(360, 392, 470, 378);
  ctx.lineTo(600, 378);
  ctx.lineTo(600, 392);
  ctx.lineTo(0, 392);
  ctx.closePath();
  ctx.fill();
  // Sea sparkle.
  for (let i = 0; i < 130; i++) {
    const x = rand() * PICTURE;
    const y = 392 + rand() * 200;
    const nearSun = Math.max(0, 1 - Math.abs(x - 212) / 190);
    ctx.fillStyle = `rgba(255,${190 + Math.floor(rand() * 50)},130,${0.08 + nearSun * 0.5 * rand()})`;
    ctx.fillRect(x, y, 8 + rand() * 26 * (0.4 + nearSun), 2.2);
  }
  // Gulls.
  gull(ctx, 96, 96, 26);
  gull(ctx, 150, 132, 20);
  gull(ctx, 330, 84, 24);
  gull(ctx, 392, 128, 17);
  gull(ctx, 262, 150, 15);
  if (on('extra-gull')) gull(ctx, 180, 108, 23);
  // Boats at anchor.
  sailBoat(ctx, 128, 414, 44, '#274156', '#e8dcc0', '#c9b48a');
  sailBoat(ctx, 252, 440, 62, '#5e2f28', on('boat-sail') ? '#1f9e9a' : '#f3e9cf', '#d9c9a3');
  sailBoat(ctx, 392, 420, 40, '#31456b', '#e2d4b4', '#b7a37e');
  sailBoat(ctx, 486, 452, 30, '#3c2a4a', '#dcc9a8', '#a98f66');
  for (const [x, y, w] of [[128, 436, 70], [252, 466, 96], [392, 438, 62]]) { // reflections
    ctx.fillStyle = 'rgba(20,30,60,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, w / 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Buoy bobbing left of the boats.
  if (!on('harbour-buoy')) {
    ctx.fillStyle = '#c73e2e';
    ctx.beginPath();
    ctx.moveTo(352, 510);
    ctx.lineTo(336, 528);
    ctx.lineTo(368, 528);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e9cf';
    ctx.fillRect(342, 518, 20, 6);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(352, 506, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,180,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(352, 532, 30, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lighthouse on its rock, right side.
  ctx.fillStyle = '#241a38';
  ctx.beginPath();
  ctx.moveTo(428, 600);
  ctx.quadraticCurveTo(470, 470, 540, 452);
  ctx.quadraticCurveTo(592, 470, 600, 520);
  ctx.lineTo(600, 600);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(462 + rand() * 130, 500 + rand() * 90, 16 + rand() * 22, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const lx = 492;
  ctx.fillStyle = '#f0e6d2'; // tower, gently tapered
  ctx.beginPath();
  ctx.moveTo(lx - 30, 462);
  ctx.lineTo(lx - 21, 150);
  ctx.lineTo(lx + 21, 150);
  ctx.lineTo(lx + 30, 462);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = on('lighthouse-band') ? '#2a6fb5' : '#c73e2e'; // the painted band
  ctx.beginPath();
  ctx.moveTo(lx - 27.4, 262);
  ctx.lineTo(lx + 27.4, 262);
  ctx.lineTo(lx + 25.6, 198);
  ctx.lineTo(lx - 25.6, 198);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a3324';
  ctx.beginPath();
  ctx.moveTo(lx - 28.6, 396);
  ctx.lineTo(lx + 28.6, 396);
  ctx.lineTo(lx + 30, 462);
  ctx.lineTo(lx - 30, 462);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2140'; // gallery and lamp room
  ctx.fillRect(lx - 30, 134, 60, 14);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(lx - 15, 104, 30, 30);
  ctx.strokeStyle = '#2c2140';
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 15, 104, 30, 30);
  ctx.beginPath();
  ctx.moveTo(lx, 104);
  ctx.lineTo(lx, 134);
  ctx.stroke();
  ctx.fillStyle = '#2c2140';
  ctx.beginPath();
  ctx.moveTo(lx - 24, 104);
  ctx.lineTo(lx, 76);
  ctx.lineTo(lx + 24, 104);
  ctx.closePath();
  ctx.fill();
  const beam = ctx.createLinearGradient(lx, 119, 120, 60); // light beam
  beam.addColorStop(0, 'rgba(255,224,150,0.4)');
  beam.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx - 12, 108);
  ctx.lineTo(110, 36);
  ctx.lineTo(150, 128);
  ctx.lineTo(lx - 12, 132);
  ctx.closePath();
  ctx.fill();
  // Keeper's cottage at the tower foot, on its own rocky islet.
  ctx.fillStyle = '#241a38';
  ctx.beginPath();
  ctx.ellipse(414, 478, 58, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.ellipse(398, 466, 30, 9, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6d7ba';
  ctx.fillRect(382, 420, 64, 46);
  ctx.fillStyle = '#6d3a4a';
  ctx.beginPath();
  ctx.moveTo(374, 422);
  ctx.lineTo(414, 394);
  ctx.lineTo(454, 422);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = on('keeper-window') ? '#3a3350' : '#ffd166';
  ctx.fillRect(402, 432, 18, 20);
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(402, 432, 18, 20);
  ctx.beginPath();
  ctx.moveTo(411, 432);
  ctx.lineTo(411, 452);
  ctx.stroke();
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(428, 436, 13, 30);
  // Timber pier sweeping in from the lower left, with flag, crates, barrels.
  ctx.fillStyle = '#4a3020';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(0, 452);
  ctx.lineTo(238, 420);
  ctx.lineTo(330, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,6,0.6)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 470 + i * 20);
    ctx.lineTo(252 + i * 12, 436 + i * 24);
    ctx.stroke();
  }
  for (const px of [26, 96, 170, 238]) { // pier posts into the water
    ctx.fillStyle = '#33200f';
    ctx.fillRect(px, 428 - px * 0.12, 11, 74);
  }
  ctx.strokeStyle = '#241708'; // flag pole
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(64, 452);
  ctx.lineTo(64, 318);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(64, 314, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.save(); // pennant; the wind turns it in the altered picture
  ctx.translate(64, 326);
  if (on('pier-flag')) ctx.scale(-1, 1);
  ctx.fillStyle = '#c73e54';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.quadraticCurveTo(30, -16, 52, -4);
  ctx.quadraticCurveTo(30, 4, 0, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f6e3c5';
  ctx.beginPath();
  ctx.arc(15, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  crate(ctx, 104, 452, 46, 46);
  crate(ctx, 112, 412, 38, 38, '#96683a');
  crate(ctx, 196, 486, 52, 52, '#7a4e28');
  const barrel = (x, y) => {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.ellipse(x, y, 19, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,18,8,0.8)';
    ctx.lineWidth = 3;
    for (const dy of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(x, y + dy, 19 - Math.abs(dy) * 0.18, 5, 0, 0, Math.PI);
      ctx.stroke();
    }
  };
  barrel(66, 512);
  if (!on('pier-barrel')) barrel(144, 426);
  barrel(226, 556);
  // Coiled rope and a lantern on a post.
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (const r of [16, 11, 6]) {
    ctx.beginPath();
    ctx.ellipse(268, 540, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#241708';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(292, 520);
  ctx.lineTo(292, 448);
  ctx.stroke();
  lantern(ctx, 292, 434, 15, '#e85d3d');
}

// ---------------------------------------------------------------- scene 3
function paintMoonGarden(ctx, on) {
  const rand = seeded(424242);
  sky(ctx, [[0, '#0e1a33'], [0.45, '#1b2f4a'], [0.72, '#2c4a5e'], [1, '#17352f']]);
  stars(ctx, rand, 110, 330);
  moon(ctx, 96, 82, 30, '#f4ecd2');
  sparkle(ctx, 300, 60, 8, 'rgba(244,236,210,0.85)');
  sparkle(ctx, 520, 130, 7, 'rgba(244,236,210,0.7)');
  // Far pine silhouettes.
  ctx.fillStyle = '#12283a';
  for (const [x, h] of [[20, 150], [86, 190], [300, 140], [366, 176], [560, 160]]) {
    ctx.beginPath();
    ctx.moveTo(x - 34, 400);
    ctx.lineTo(x, 400 - h);
    ctx.lineTo(x + 34, 400);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 24, 400 - h * 0.42);
    ctx.lineTo(x, 400 - h * 1.18);
    ctx.lineTo(x + 24, 400 - h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  // Tea house, left.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(56, 262, 176, 138);
  ctx.strokeStyle = 'rgba(90,64,40,0.7)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(56 + i * 44, 262);
    ctx.lineTo(56 + i * 44, 400);
    ctx.stroke();
  }
  ctx.fillStyle = '#31456b'; // tiled roof with lifted eaves
  ctx.beginPath();
  ctx.moveTo(28, 272);
  ctx.quadraticCurveTo(144, 196, 262, 272);
  ctx.quadraticCurveTo(238, 252, 216, 258);
  ctx.lineTo(74, 258);
  ctx.quadraticCurveTo(50, 252, 28, 272);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,230,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(58 + i * 22, 262);
    ctx.quadraticCurveTo(70 + i * 20, 232, 96 + i * 13, 216);
    ctx.stroke();
  }
  // Glowing shoji window with the hanging scroll inside it.
  ctx.fillStyle = '#ffd98c';
  ctx.fillRect(84, 292, 72, 84);
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 3.4;
  ctx.strokeRect(84, 292, 72, 84);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 334); ctx.lineTo(156, 334);
  ctx.moveTo(120, 292); ctx.lineTo(120, 376);
  ctx.stroke();
  ctx.fillStyle = '#f6efdc'; // scroll
  ctx.fillRect(104, 300, 32, 58);
  ctx.save();
  ctx.translate(120, 329);
  if (on('hanging-scroll')) ctx.scale(-1, 1);
  ctx.strokeStyle = '#2c2c3a'; // brush-stroke glyph
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -18); ctx.lineTo(9, -18);
  ctx.moveTo(0, -18); ctx.lineTo(0, 14);
  ctx.moveTo(-9, -2); ctx.quadraticCurveTo(0, 6, 10, -4);
  ctx.moveTo(-6, 16); ctx.lineTo(8, 20);
  ctx.stroke();
  ctx.fillStyle = '#c73e2e'; // seal stamp
  ctx.fillRect(4, 12, 8, 8);
  ctx.restore();
  ctx.fillStyle = '#7a4e28'; // door
  ctx.fillRect(180, 306, 38, 94);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(210, 356, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Lantern under the eave.
  ctx.strokeStyle = 'rgba(10,16,28,0.9)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(207, 150);
  ctx.lineTo(207, 168);
  ctx.stroke();
  lantern(ctx, 207, 183, 17, on('eave-lantern') ? '#7b5ea7' : '#e85d3d');
  // Cherry tree, right, with blossom clouds.
  ctx.strokeStyle = '#2c1c22';
  ctx.lineCap = 'round';
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(512, 430);
  ctx.quadraticCurveTo(496, 330, 516, 252);
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(508, 320);
  ctx.quadraticCurveTo(452, 272, 404, 262);
  ctx.moveTo(514, 282);
  ctx.quadraticCurveTo(556, 238, 588, 236);
  ctx.stroke();
  const blossom = (x, y, r, colour) => {
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, 9 + rand() * 13, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  blossom(428, 238, 62, 'rgba(244,164,190,0.92)');
  blossom(560, 214, 56, 'rgba(247,183,205,0.92)');
  blossom(492, 168, 66, on('blossom-cluster') ? 'rgba(250,248,240,0.95)' : 'rgba(244,164,190,0.92)');
  blossom(392, 292, 40, 'rgba(238,143,175,0.9)');
  for (let i = 0; i < 34; i++) { // falling petals
    ctx.fillStyle = `rgba(247,195,215,${0.5 + rand() * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(340 + rand() * 250, 240 + rand() * 220, 4.5, 2.6, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground and pond.
  ctx.fillStyle = '#1d3a2e';
  ctx.fillRect(0, 400, PICTURE, 200);
  for (let i = 0; i < 60; i++) { // grass tufts
    const x = rand() * PICTURE;
    const y = 408 + rand() * 60;
    ctx.strokeStyle = `rgba(90,160,110,${0.35 + rand() * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 9 - rand() * 7);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 6, y - 8 - rand() * 7);
    ctx.stroke();
  }
  const pond = ctx.createLinearGradient(0, 452, 0, 600);
  pond.addColorStop(0, '#24506b');
  pond.addColorStop(1, '#122f47');
  ctx.fillStyle = pond;
  ctx.beginPath();
  ctx.ellipse(300, 540, 330, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 60; i++) { // water glints and moon path
    const x = rand() * PICTURE;
    const y = 478 + rand() * 112;
    const nearMoon = Math.max(0, 1 - Math.abs(x - 130) / 150);
    ctx.fillStyle = `rgba(220,238,255,${0.06 + nearMoon * 0.4 * rand()})`;
    ctx.fillRect(x, y, 10 + rand() * 24, 2);
  }
  // Arched bridge over the pond's narrow waist.
  ctx.strokeStyle = '#8a3324';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(330, 478, 128, Math.PI * 1.14, Math.PI * 1.86);
  ctx.stroke();
  ctx.strokeStyle = '#a8432f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(330, 462, 128, Math.PI * 1.14, Math.PI * 1.86);
  ctx.stroke();
  for (let i = 0; i < 7; i++) { // rail posts; one goes missing
    if (i === 4 && on('bridge-post')) continue;
    const a = Math.PI * (1.18 + i * 0.107);
    const x = 330 + Math.cos(a) * 128;
    const y = 470 + Math.sin(a) * 128;
    ctx.strokeStyle = '#7a2c1e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, y - 24);
    ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(x, y - 27, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stone lantern by the path; its flame is a difference.
  ctx.fillStyle = '#5c6672';
  ctx.fillRect(84, 404, 24, 10); // cap
  ctx.beginPath();
  ctx.moveTo(78, 404);
  ctx.lineTo(96, 384);
  ctx.lineTo(114, 404);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(82, 414, 28, 26); // fire box
  ctx.fillRect(90, 440, 12, 34); // pillar
  ctx.fillRect(78, 474, 36, 10); // base
  if (!on('stone-lantern')) {
    const glow = ctx.createRadialGradient(96, 427, 2, 96, 427, 44);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(52, 383, 88, 88);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(89, 420, 14, 14);
  } else {
    ctx.fillStyle = '#232a33';
    ctx.fillRect(89, 420, 14, 14);
  }
  // Rocks, lily pads, koi and the frog.
  const rock = (x, y, w, h) => {
    ctx.fillStyle = '#4c5a66';
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.3, y - h * 0.55, w * 0.42, h * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fill();
  };
  rock(168, 486, 44, 30);
  rock(452, 500, 52, 34);
  rock(76, 540, 56, 36);
  for (const [x, y, r] of [[150, 548, 24], [330, 566, 28], [486, 552, 22], [252, 524, 17]]) {
    ctx.fillStyle = '#2e7d52';
    ctx.beginPath();
    ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.4);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f7b7cd'; // lotus
  for (const a of [-0.7, -0.25, 0.25, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(330 + Math.sin(a) * 12, 552 - Math.cos(a) * 8, 7, 13, a, 0, Math.PI * 2);
    ctx.fill();
  }
  const koi = (x, y, s, body, spot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, 0);
    ctx.lineTo(-s * 1.45, -s * 0.42);
    ctx.lineTo(-s * 1.45, s * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.ellipse(s * 0.25, 0, s * 0.34, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  koi(228, 504, 34, on('pond-koi') ? '#f2ede0' : '#e8722a', on('pond-koi') ? '#c73e2e' : '#f6e3c5');
  koi(404, 540, 24, '#e8e2d2', '#31456b');
  koi(118, 584, 20, '#d94f30', '#f2ede0');
  if (!on('pond-frog')) { // frog on the flat rock
    ctx.fillStyle = '#57a75a';
    ctx.beginPath();
    ctx.ellipse(168, 458, 17, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(168 + dir * 9, 447, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#17301c';
      ctx.beginPath();
      ctx.arc(168 + dir * 9, 446, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57a75a';
    }
    ctx.strokeStyle = '#2e6b34';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(168, 458, 9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Tea table under a paper umbrella, right foreground.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(468, 468);
  ctx.lineTo(468, 372);
  ctx.stroke();
  const umbrellaColours = on('garden-umbrella')
    ? ['#2a7f8f', '#f6e3c5']
    : ['#c73e54', '#f6e3c5'];
  for (let i = 0; i < 10; i++) { // umbrella canopy wedges
    const a1 = Math.PI + (i / 10) * Math.PI;
    const a2 = Math.PI + ((i + 1) / 10) * Math.PI;
    ctx.fillStyle = umbrellaColours[i % 2];
    ctx.beginPath();
    ctx.moveTo(468, 372);
    ctx.lineTo(468 + Math.cos(a1) * 92, 372 + Math.sin(a1) * 46);
    ctx.lineTo(468 + Math.cos(a2) * 92, 372 + Math.sin(a2) * 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#5a4028'; // low table
  ctx.fillRect(404, 452, 128, 10);
  ctx.fillRect(416, 462, 9, 30);
  ctx.fillRect(512, 462, 9, 30);
  ctx.fillStyle = '#31456b'; // teapot
  ctx.beginPath();
  ctx.ellipse(492, 440, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#31456b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(510, 438, 9, -1.1, 1.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(475, 436);
  ctx.lineTo(462, 428);
  ctx.stroke();
  const cup = (x) => {
    ctx.fillStyle = '#f2ede0';
    ctx.beginPath();
    ctx.moveTo(x - 11, 436);
    ctx.lineTo(x + 11, 436);
    ctx.lineTo(x + 8, 452);
    ctx.lineTo(x - 8, 452);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a9e43';
    ctx.fillRect(x - 9, 438, 18, 4);
  };
  cup(428);
  if (!on('tea-cup')) cup(468);
  // Fireflies drifting over the grass.
  for (let i = 0; i < 16; i++) {
    const x = 30 + rand() * 540;
    const y = 330 + rand() * 190;
    const glow = ctx.createRadialGradient(x, y, 0.5, x, y, 11);
    glow.addColorStop(0, 'rgba(255,240,160,0.95)');
    glow.addColorStop(1, 'rgba(255,240,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 11, y - 11, 22, 22);
  }
}

const PAINTERS = {
  'lantern-row': paintLanternRow,
  'harbour-dusk': paintHarbour,
  'moon-garden': paintMoonGarden,
};

/**
 * Paint one picture of a scene into a 600x600 context.
 * `active` is a Set of difference ids switched on for this picture.
 */
export function paintScene(ctx, sceneId, active) {
  const painter = PAINTERS[sceneId];
  if (!painter) throw new Error(`unknown scene ${sceneId}`);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PICTURE, PICTURE);
  ctx.clip();
  painter(ctx, (id) => active.has(id));
  ctx.restore();
}
