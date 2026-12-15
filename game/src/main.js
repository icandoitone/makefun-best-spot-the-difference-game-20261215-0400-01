// Lantern Row — Spot the Difference.
//
// Two near-identical paintings side by side; find every difference before
// the lanterns burn down. Three scenes of rising difficulty (5, 7 and 9
// differences), a countdown with real teeth (a wrong tap costs five
// seconds), combo scoring for quick successive finds, three hints a scene
// that pulse a ring around one unfound difference, and full keyboard play
// with a crosshair for anyone who would rather not use the mouse.
//
// Structure: scenes.js is the catalogue of scenes and differences,
// paint.js draws the pictures procedurally, audio.js synthesises every
// sound, and this file owns game state, input and the HUD. The pictures
// are pre-rendered once per scene to offscreen canvases; each frame only
// blits them and draws markers, particles and interface on top.

import { SCENES, TOTAL_DIFFS } from './scenes.js';
import { paintScene, PICTURE } from './paint.js';
import {
  unlockAudio, toggleMute, isMuted,
  playFound, playWrong, playHint, playTick, playFanfare, playTimeUp, playBlip,
} from './audio.js';

const VIEW_W = 1280;
const VIEW_H = 800;
const PANEL = 596;                 // each picture on screen, square
const PANEL_Y = 114;
const PANEL_X = [28, VIEW_W - 28 - PANEL];
const WRONG_TIME_PENALTY = 5;      // seconds lost per wrong tap
const HINT_SCORE_COST = 100;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // screenshot staging, see stageShot()

// ------------------------------------------------------------------ state
const game = {
  screen: 'title',        // title | playing | paused | roundDone | gameOver | victory
  sceneIndex: 0,
  found: new Set(),       // difference ids found this scene
  foundAt: new Map(),     // id -> timestamp, for the marker pop animation
  score: 0,
  combo: 0,
  bestCombo: 0,
  hintsLeft: 0,
  hintId: null,           // difference currently ringed by a hint
  hintUntil: 0,
  timeLeft: 0,
  timeTotal: 0,
  lastTickSecond: -1,
  wrongMarks: [],         // {side, x, y, at} fading red crosses
  particles: [],          // spark bursts on a find
  floaters: [],           // rising "+125" score labels
  toast: '',
  toastUntil: 0,
  shakeUntil: 0,
  cursor: { side: 0, x: 0.5, y: 0.5, visible: false },
  buttons: [],            // clickable rects rebuilt every frame
  roundBonus: 0,
  totalFound: 0,
};

let panelCanvases = [null, null]; // pre-rendered pictures for this scene

function scene() {
  return SCENES[game.sceneIndex];
}

function remaining() {
  return scene().diffs.length - game.found.size;
}

function announce(text) {
  statusLine.textContent = text;
}

function toast(text, seconds = 2.6) {
  game.toast = text;
  game.toastUntil = performance.now() + seconds * 1000;
  announce(text);
}

// ------------------------------------------------------------- scene flow
function renderPanels() {
  const s = scene();
  panelCanvases = [new Set(), new Set(s.diffs.map((d) => d.id))].map((active) => {
    const c = document.createElement('canvas');
    c.width = PICTURE;
    c.height = PICTURE;
    paintScene(c.getContext('2d'), s.id, active);
    return c;
  });
}

function startScene(index, keepScore = true) {
  game.sceneIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.combo = 0;
  game.hintsLeft = scene().hints;
  game.hintId = null;
  game.timeLeft = scene().timeLimit;
  game.timeTotal = scene().timeLimit;
  game.lastTickSecond = -1;
  game.wrongMarks = [];
  game.particles = [];
  game.floaters = [];
  game.roundBonus = 0;
  if (!keepScore) {
    game.score = 0;
    game.bestCombo = 0;
    game.totalFound = 0;
  }
  renderPanels();
  game.screen = 'playing';
  toast(`${scene().name} — find ${scene().diffs.length} differences!`, 3);
}

function startGame() {
  unlockAudio();
  playBlip();
  startScene(0, false);
}

function completeScene() {
  game.roundBonus = Math.ceil(game.timeLeft) * 10;
  game.score += game.roundBonus;
  const last = game.sceneIndex === SCENES.length - 1;
  game.screen = last ? 'victory' : 'roundDone';
  playFanfare(last);
  announce(last ? 'You found every difference. Victory!' : `${scene().name} complete.`);
}

function timeUp() {
  game.screen = 'gameOver';
  playTimeUp();
  announce(`Time up. ${remaining()} differences were still hidden.`);
}

// ---------------------------------------------------------------- guessing
function guess(side, fx, fy) {
  if (game.screen !== 'playing') return;
  unlockAudio();
  const px = fx * PICTURE;
  const py = fy * PICTURE;
  const hit = scene().diffs.find((d) => {
    if (game.found.has(d.id)) return false;
    const dx = px - d.x * PICTURE;
    const dy = py - d.y * PICTURE;
    return dx * dx + dy * dy <= d.r * d.r;
  });
  const now = performance.now();
  if (hit) {
    game.found.add(hit.id);
    game.foundAt.set(hit.id, now);
    game.totalFound++;
    const gained = 100 + game.combo * 25;
    game.score += gained;
    game.combo++;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    if (game.hintId === hit.id) game.hintId = null;
    playFound(game.combo - 1);
    burst(hit.x, hit.y);
    game.floaters.push({ x: hit.x, y: hit.y, text: `+${gained}`, at: now, side });
    toast(remaining() > 0
      ? `${hit.label} — ${remaining()} to go!`
      : `${hit.label} — that was the last one!`);
    if (remaining() === 0) completeScene();
  } else {
    game.combo = 0;
    game.timeLeft = Math.max(0, game.timeLeft - WRONG_TIME_PENALTY);
    game.wrongMarks.push({ side, x: fx, y: fy, at: now });
    game.shakeUntil = now + 320;
    playWrong();
    toast(`Nothing there — minus ${WRONG_TIME_PENALTY} seconds!`, 1.8);
    if (game.timeLeft <= 0) timeUp();
  }
}

function burst(fx, fy) {
  const now = performance.now();
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 40 + Math.random() * 90;
      game.particles.push({
        side, x: fx, y: fy,
        vx: Math.cos(a) * speed / PICTURE,
        vy: Math.sin(a) * speed / PICTURE - 0.05,
        at: now, life: 650 + Math.random() * 350,
        colour: ['#ffd166', '#ff8fa3', '#8ecae6', '#fff3c4'][i % 4],
      });
    }
  }
}

function useHint() {
  if (game.screen !== 'playing') return;
  unlockAudio();
  const unfound = scene().diffs.filter((d) => !game.found.has(d.id));
  if (unfound.length === 0) return;
  if (game.hintsLeft <= 0) {
    toast('No hints left in this scene!', 1.8);
    playWrong();
    return;
  }
  game.hintsLeft--;
  game.score = Math.max(0, game.score - HINT_SCORE_COST);
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintId = pick.id;
  game.hintUntil = performance.now() + 2800;
  playHint();
  toast(`Hint: look inside the pulsing ring (−${HINT_SCORE_COST} pts)`, 2.8);
}

// ------------------------------------------------------------------- input
function toView(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}

// A soft magnifier ring follows the mouse over the pictures, so players can
// line a guess up precisely before committing to the click.
const hover = { side: -1, x: 0, y: 0 };
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toView(event);
  hover.side = -1;
  for (let side = 0; side < 2; side++) {
    const fx = (x - PANEL_X[side]) / PANEL;
    const fy = (y - PANEL_Y) / PANEL;
    if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1) {
      hover.side = side;
      hover.x = fx;
      hover.y = fy;
    }
  }
});
canvas.addEventListener('pointerleave', () => { hover.side = -1; });

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toView(event);
  for (const b of game.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (game.screen !== 'playing') return;
  for (let side = 0; side < 2; side++) {
    const fx = (x - PANEL_X[side]) / PANEL;
    const fy = (y - PANEL_Y) / PANEL;
    if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1) {
      game.cursor = { side, x: fx, y: fy, visible: false };
      guess(side, fx, fy);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  unlockAudio();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  if (key === 'm') { toast(toggleMute() ? 'Sound off' : 'Sound on', 1.2); return; }
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) { startGame(); return; }
  if (game.screen === 'roundDone' && (key === 'enter' || key === ' ')) {
    playBlip(); startScene(game.sceneIndex + 1); return;
  }
  if ((game.screen === 'gameOver' || game.screen === 'victory') && (key === 'enter' || key === ' ')) {
    startGame(); return;
  }
  if (key === 'p' || key === 'escape') {
    if (game.screen === 'playing') { game.screen = 'paused'; playBlip(); }
    else if (game.screen === 'paused') { game.screen = 'playing'; playBlip(); }
    return;
  }
  if (game.screen !== 'playing') return;
  if (key === 'h') { useHint(); return; }
  if (key === 'r') { playBlip(); startScene(game.sceneIndex); return; }
  const step = event.shiftKey ? 0.012 : 0.035;
  const c = game.cursor;
  if (key === 'arrowleft') { c.x = Math.max(0, c.x - step); c.visible = true; }
  else if (key === 'arrowright') { c.x = Math.min(1, c.x + step); c.visible = true; }
  else if (key === 'arrowup') { c.y = Math.max(0, c.y - step); c.visible = true; }
  else if (key === 'arrowdown') { c.y = Math.min(1, c.y + step); c.visible = true; }
  else if (key === 'tab' || key === 'q' || key === 'e') {
    event.preventDefault();
    c.side = 1 - c.side;
    c.visible = true;
  } else if (key === 'enter' || key === ' ') {
    c.visible = true;
    guess(c.side, c.x, c.y);
  }
});

// ------------------------------------------------------------------ drawing
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(x, y, w, h, label, action, accent = false) {
  game.buttons.push({ x, y, w, h, action });
  ctx.fillStyle = accent ? '#e8a33d' : 'rgba(38,30,64,0.92)';
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = accent ? '#ffd98c' : 'rgba(255,217,140,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = accent ? '#2c1a08' : '#f6e3c5';
  ctx.font = `700 ${accent ? 21 : 17}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawBackdrop(now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#191233');
  g.addColorStop(0.55, '#241845');
  g.addColorStop(1, '#170f2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Drifting lantern bokeh behind the panels.
  for (let i = 0; i < 26; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % VIEW_W;
    const y = ((seed * 3.1 + now * 0.006 * (1 + (i % 3))) % (VIEW_H + 60)) - 30;
    const r = 7 + (i % 5) * 5;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 2.4);
    glow.addColorStop(0, i % 3 ? 'rgba(255,180,90,0.16)' : 'rgba(255,143,163,0.14)');
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  }
}

function drawHud(now) {
  ctx.textBaseline = 'middle';
  // Scene name, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98c';
  ctx.font = '800 27px Georgia, "Times New Roman", serif';
  ctx.fillText('Lantern Row', 30, 34);
  ctx.fillStyle = 'rgba(246,227,197,0.85)';
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Scene ${game.sceneIndex + 1} of ${SCENES.length} · ${scene().name}`, 30, 64);
  // Remaining counter, big in the middle: the number the whole game is about.
  const left = remaining();
  ctx.textAlign = 'center';
  ctx.fillStyle = left <= 2 && game.screen === 'playing' ? '#ff8fa3' : '#fff3c4';
  ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(left), VIEW_W / 2 - 118, 42);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(left === 1 ? 'DIFFERENCE' : 'DIFFERENCES', VIEW_W / 2 - 82, 30);
  ctx.fillText('LEFT TO FIND', VIEW_W / 2 - 82, 54);
  // Found / unfound dots under the counter.
  const total = scene().diffs.length;
  const dotGap = 26;
  const startX = VIEW_W / 2 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    const x = startX + i * dotGap;
    const found = i < game.found.size;
    ctx.beginPath();
    ctx.arc(x, 86, found ? 8 : 6.5, 0, Math.PI * 2);
    if (found) {
      ctx.fillStyle = '#7ee08a';
      ctx.fill();
      ctx.strokeStyle = '#17301c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 3.6, 86);
      ctx.lineTo(x - 1, 89.4);
      ctx.lineTo(x + 4, 82.4);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,217,140,0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // Score, combo and hints, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.score.toLocaleString('en-US'), VIEW_W - 30, 36);
  ctx.fillStyle = 'rgba(246,227,197,0.85)';
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  const comboText = game.combo >= 2 ? `COMBO ×${game.combo}  ·  ` : '';
  ctx.fillText(`${comboText}SCORE`, VIEW_W - 30, 66);
  // Hint lamps.
  for (let i = 0; i < scene().hints; i++) {
    const x = VIEW_W - 42 - i * 34;
    const lit = i < game.hintsLeft;
    ctx.beginPath();
    ctx.ellipse(x, 88, 9, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffb703' : 'rgba(90,80,110,0.55)';
    ctx.fill();
    ctx.strokeStyle = lit ? '#ffe9b8' : 'rgba(160,150,180,0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(246,227,197,0.75)';
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HINTS', VIEW_W - 42 - scene().hints * 34 - 8, 89);
  // Countdown bar across the top of the pictures.
  const frac = Math.max(0, game.timeLeft / game.timeTotal);
  const urgent = game.timeLeft <= 10 && game.screen === 'playing';
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(28, 100, VIEW_W - 56, 9, 4.5);
  ctx.fill();
  const barColour = urgent
    ? (Math.floor(now / 260) % 2 ? '#ff5d5d' : '#ffb703')
    : frac > 0.35 ? '#7ee08a' : '#ffb703';
  ctx.fillStyle = barColour;
  if (frac > 0) {
    roundRect(28, 100, Math.max(9, (VIEW_W - 56) * frac), 9, 4.5);
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = urgent ? '#ff8fa3' : '#f6e3c5';
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  const secs = Math.ceil(game.timeLeft);
  ctx.fillText(`⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 30, 89);
}

function drawPanels(now) {
  const shaking = now < game.shakeUntil;
  const shakeX = shaking ? Math.sin(now / 18) * 5 : 0;
  for (let side = 0; side < 2; side++) {
    const x = PANEL_X[side] + shakeX;
    // Frame and drop shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(x + 5, PANEL_Y + 8, PANEL, PANEL, 16);
    ctx.fill();
    ctx.save();
    roundRect(x, PANEL_Y, PANEL, PANEL, 14);
    ctx.clip();
    ctx.drawImage(panelCanvases[side], x, PANEL_Y, PANEL, PANEL);
    // Found markers: glowing rings on both pictures.
    for (const d of scene().diffs) {
      if (!game.found.has(d.id)) continue;
      const mx = x + d.x * PANEL;
      const my = PANEL_Y + d.y * PANEL;
      const age = now - (game.foundAt.get(d.id) || 0);
      const pop = age < 380 ? 1 + Math.sin((age / 380) * Math.PI) * 0.45 : 1;
      const r = 30 * pop + Math.sin(now / 420 + d.x * 9) * 1.6;
      ctx.beginPath();
      ctx.arc(mx, my, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(126,224,138,0.35)';
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#7ee08a';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Little tick badge at the ring's shoulder.
      ctx.beginPath();
      ctx.arc(mx + r * 0.72, my - r * 0.72, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#7ee08a';
      ctx.fill();
      ctx.strokeStyle = '#17301c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mx + r * 0.72 - 4.4, my - r * 0.72);
      ctx.lineTo(mx + r * 0.72 - 1.2, my - r * 0.72 + 3.6);
      ctx.lineTo(mx + r * 0.72 + 4.8, my - r * 0.72 - 3.8);
      ctx.stroke();
    }
    // Hint ring: expanding pulses around one unfound difference.
    if (game.hintId && now < game.hintUntil) {
      const d = scene().diffs.find((dd) => dd.id === game.hintId);
      if (d && !game.found.has(d.id)) {
        const mx = x + d.x * PANEL;
        const my = PANEL_Y + d.y * PANEL;
        for (let i = 0; i < 3; i++) {
          const phase = ((now / 750) + i / 3) % 1;
          ctx.beginPath();
          ctx.arc(mx, my, 16 + phase * 52, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,209,102,${0.95 * (1 - phase)})`;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(mx, my, 15, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3.4;
        ctx.stroke();
      }
    }
    // Wrong-tap crosses.
    for (const mark of game.wrongMarks) {
      if (mark.side !== side) continue;
      const age = now - mark.at;
      if (age > 900) continue;
      const mx = x + mark.x * PANEL;
      const my = PANEL_Y + mark.y * PANEL;
      const s = 17;
      ctx.strokeStyle = `rgba(255,77,77,${1 - age / 900})`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - s, my - s);
      ctx.lineTo(mx + s, my + s);
      ctx.moveTo(mx + s, my - s);
      ctx.lineTo(mx - s, my + s);
      ctx.stroke();
    }
    // Spark bursts.
    for (const p of game.particles) {
      if (p.side !== side) continue;
      const age = now - p.at;
      if (age > p.life) continue;
      const t = age / 1000;
      const mx = x + (p.x + p.vx * t) * PANEL;
      const my = PANEL_Y + (p.y + p.vy * t + 0.12 * t * t) * PANEL;
      ctx.globalAlpha = 1 - age / p.life;
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Mouse magnifier ring.
    if (hover.side === side && game.screen === 'playing' && !game.cursor.visible) {
      const mx = x + hover.x * PANEL;
      const my = PANEL_Y + hover.y * PANEL;
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,243,196,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, my, 26, -0.4, 0.9);
      ctx.strokeStyle = 'rgba(255,209,102,0.95)';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    // Keyboard crosshair.
    if (game.cursor.visible && game.cursor.side === side && game.screen === 'playing') {
      const mx = x + game.cursor.x * PANEL;
      const my = PANEL_Y + game.cursor.y * PANEL;
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
        ctx.moveTo(mx + dx * 0.75, my + dy * 0.75);
        ctx.lineTo(mx + dx, my + dy);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,217,140,0.55)';
    ctx.lineWidth = 2.4;
    roundRect(x, PANEL_Y, PANEL, PANEL, 14);
    ctx.stroke();
    // Panel caption chip, tucked inside the top corner of each picture.
    const caption = side === 0 ? 'ORIGINAL' : 'CHANGED · click either picture';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    const chipW = ctx.measureText(caption).width + 24;
    const chipX = side === 0 ? x + 12 : x + PANEL - chipW - 12;
    ctx.fillStyle = 'rgba(16,10,34,0.72)';
    roundRect(chipX, PANEL_Y + 12, chipW, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,140,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f6e3c5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, chipX + chipW / 2, PANEL_Y + 26);
  }
  // Rising score labels above everything.
  for (const f of game.floaters) {
    const age = now - f.at;
    if (age > 1100) continue;
    const x = PANEL_X[f.side] + f.x * PANEL;
    const y = PANEL_Y + f.y * PANEL - 44 - age * 0.045;
    ctx.globalAlpha = 1 - age / 1100;
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 27px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
}

function drawFooter(now) {
  const y = PANEL_Y + PANEL + 14;
  // Toast line, centred.
  if (now < game.toastUntil && game.toast) {
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(game.toast).width + 44;
    ctx.fillStyle = 'rgba(24,17,48,0.92)';
    roundRect(VIEW_W / 2 - w / 2, y, w, 42, 21);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.toast, VIEW_W / 2, y + 22);
  }
  if (game.screen === 'playing' || game.screen === 'paused') {
    button(28, y, 168, 44, `💡 Hint (${game.hintsLeft})`, useHint);
    button(208, y, 128, 44, game.screen === 'paused' ? '▶ Resume' : '⏸ Pause', () => {
      game.screen = game.screen === 'paused' ? 'playing' : 'paused';
      playBlip();
    });
    button(VIEW_W - 156, y, 128, 44, '↻ Restart', () => { playBlip(); startScene(game.sceneIndex); });
    button(VIEW_W - 292, y, 124, 44, isMuted() ? '🔇 Muted' : '🔊 Sound', () => {
      toast(toggleMute() ? 'Sound off' : 'Sound on', 1.2);
    });
  }
  ctx.fillStyle = 'rgba(246,227,197,0.55)';
  ctx.font = '600 13.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a difference on either picture · H hint · P pause · R restart · arrows + Enter to play by keyboard · Tab switches picture',
    VIEW_W / 2, VIEW_H - 16);
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,7,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(30,21,58,0.97)';
  roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  return { x, y };
}

function drawTitle() {
  const { x, y } = overlayCard(640, 520);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = '900 58px Georgia, "Times New Roman", serif';
  ctx.fillText('Lantern Row', VIEW_W / 2, y + 78);
  ctx.fillStyle = '#ff8fa3';
  ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('S P O T   T H E   D I F F E R E N C E', VIEW_W / 2, y + 118);
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '600 18.5px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'Two paintings hang side by side in the night market —',
    'almost identical. Almost. Find every difference before',
    'the lanterns burn down.',
    '',
    '🏮  3 scenes · 5, then 7, then 9 differences',
    '⏱  A wrong tap costs 5 seconds — look before you click!',
    '💡  3 hints a scene ring one hiding place (−100 pts)',
    '🔥  Quick finds in a row build your combo bonus',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 162 + i * 30));
  button(VIEW_W / 2 - 150, y + 428, 300, 58, '▶  Start hunting', startGame, true);
  ctx.fillStyle = 'rgba(246,227,197,0.6)';
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Mouse or keyboard (arrows + Enter) · sound on for the chimes', VIEW_W / 2, y + 502);
  void x;
}

function drawRoundDone() {
  const { y } = overlayCard(560, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee08a';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(`${scene().name} — clear!`, VIEW_W / 2, y + 76);
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`All ${scene().diffs.length} differences found with ${Math.ceil(game.timeLeft)}s to spare.`, VIEW_W / 2, y + 126);
  ctx.fillText(`Time bonus  +${game.roundBonus} pts`, VIEW_W / 2, y + 164);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Score ${game.score.toLocaleString('en-US')}`, VIEW_W / 2, y + 222);
  ctx.fillStyle = 'rgba(246,227,197,0.85)';
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  const next = SCENES[game.sceneIndex + 1];
  ctx.fillText(`Next: ${next.name} — ${next.diffs.length} differences, ${next.timeLimit} seconds.`, VIEW_W / 2, y + 264);
  button(VIEW_W / 2 - 150, y + 296, 300, 56, `▶  ${next.name}`, () => { playBlip(); startScene(game.sceneIndex + 1); }, true);
}

function drawGameOver() {
  const { y } = overlayCard(560, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fa3';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('The lanterns went out…', VIEW_W / 2, y + 78);
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${remaining()} difference${remaining() === 1 ? ' was' : 's were'} still hiding in ${scene().name}.`, VIEW_W / 2, y + 130);
  // Reveal the missed ones in words, so the player learns where to look.
  ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(246,227,197,0.85)';
  const missed = scene().diffs.filter((d) => !game.found.has(d.id)).slice(0, 4);
  missed.forEach((d, i) => ctx.fillText(`· ${d.label}`, VIEW_W / 2, y + 168 + i * 27));
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Score ${game.score.toLocaleString('en-US')}`, VIEW_W / 2, y + 168 + missed.length * 27 + 26);
  button(VIEW_W / 2 - 150, y + 318, 300, 56, '↻  Try again', startGame, true);
}

function drawVictory() {
  const { y } = overlayCard(600, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = '900 50px Georgia, serif';
  ctx.fillText('🏮 Sharp eyes! 🏮', VIEW_W / 2, y + 80);
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Every one of the ${TOTAL_DIFFS} differences across all three scenes — found.`, VIEW_W / 2, y + 132);
  ctx.fillText(`Best combo ×${game.bestCombo} · finished with ${Math.ceil(game.timeLeft)}s to spare`, VIEW_W / 2, y + 168);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Final score ${game.score.toLocaleString('en-US')}`, VIEW_W / 2, y + 238);
  const rank = game.score >= 4200 ? 'Master of Lantern Row'
    : game.score >= 3400 ? 'Lantern Keeper'
    : game.score >= 2600 ? 'Night Market Regular' : 'Wandering Guest';
  ctx.fillStyle = '#ff8fa3';
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Rank: ${rank}`, VIEW_W / 2, y + 284);
  button(VIEW_W / 2 - 150, y + 322, 300, 56, '▶  Play again', startGame, true);
}

function drawPaused() {
  const { y } = overlayCard(440, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('Paused', VIEW_W / 2, y + 84);
  ctx.fillStyle = '#f6e3c5';
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('The lanterns wait for you. No peeking!', VIEW_W / 2, y + 130);
  button(VIEW_W / 2 - 130, y + 168, 260, 54, '▶  Resume', () => { game.screen = 'playing'; playBlip(); }, true);
  button(VIEW_W / 2 - 130, y + 234, 260, 48, '↻  Restart scene', () => { playBlip(); startScene(game.sceneIndex); });
}

// -------------------------------------------------------------------- loop
let lastFrame = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.screen === 'playing' && !shotMode) {
    game.timeLeft -= dt;
    const secs = Math.ceil(game.timeLeft);
    if (secs <= 10 && secs >= 1 && secs !== game.lastTickSecond) {
      game.lastTickSecond = secs;
      playTick(secs <= 3);
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      timeUp();
    }
  }
  game.wrongMarks = game.wrongMarks.filter((m) => now - m.at < 950);
  game.particles = game.particles.filter((p) => now - p.at < p.life);
  game.floaters = game.floaters.filter((f) => now - f.at < 1150);

  game.buttons = [];
  drawBackdrop(now);
  drawHud(now);
  drawPanels(now);
  drawFooter(now);
  if (game.screen === 'title') drawTitle();
  else if (game.screen === 'paused') drawPaused();
  else if (game.screen === 'roundDone') drawRoundDone();
  else if (game.screen === 'gameOver') drawGameOver();
  else if (game.screen === 'victory') drawVictory();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VIEW_W * scale * dpr);
  canvas.height = Math.round(VIEW_H * scale * dpr);
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}
window.addEventListener('resize', fitCanvas);

// ------------------------------------------------------- screenshot staging
// ?shot=cover|harbour|garden|title stages a representative moment for the
// entry screenshots: a scene mid-hunt with some differences already ringed,
// several still hiding, and the counter and countdown in plain view. The
// timer is frozen in shot mode so the staged moment holds still.
function stageShot(name) {
  const stages = {
    cover:  { scene: 0, found: 2, score: 275, combo: 2, timeLeft: 57, hints: 3 },
    harbour:{ scene: 1, found: 3, score: 1150, combo: 3, timeLeft: 44, hints: 2 },
    garden: { scene: 2, found: 4, score: 2350, combo: 2, timeLeft: 68, hints: 2, hint: true },
  };
  if (name === 'title') {
    game.sceneIndex = 0;
    game.timeLeft = game.timeTotal = SCENES[0].timeLimit;
    game.hintsLeft = SCENES[0].hints;
    renderPanels();
    game.screen = 'title';
    return;
  }
  const stage = stages[name] || stages.cover;
  startScene(stage.scene, false);
  game.score = stage.score;
  game.combo = stage.combo;
  game.bestCombo = stage.combo;
  game.timeLeft = stage.timeLeft;
  game.hintsLeft = stage.hints;
  const now = performance.now();
  scene().diffs.slice(0, stage.found).forEach((d, i) => {
    game.found.add(d.id);
    game.foundAt.set(d.id, now - 4000 - i * 1000);
    game.totalFound++;
  });
  if (stage.hint) {
    const unfound = scene().diffs.filter((d) => !game.found.has(d.id));
    game.hintId = unfound[1].id;
    game.hintUntil = now + 60000;
    toast('Hint: look inside the pulsing ring (−100 pts)', 60);
  } else {
    const lastFound = scene().diffs[stage.found - 1];
    toast(`${lastFound.label} — ${remaining()} to go!`, 60);
  }
}

// -------------------------------------------------------------------- boot
fitCanvas();
if (shotMode) {
  stageShot(shotMode);
} else {
  game.sceneIndex = 0;
  game.timeLeft = game.timeTotal = SCENES[0].timeLimit;
  game.hintsLeft = SCENES[0].hints;
  renderPanels();
  game.screen = 'title';
}
requestAnimationFrame(frame);
