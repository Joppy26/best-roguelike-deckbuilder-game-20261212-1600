// All art is drawn with canvas paths at runtime: night sky, rails, the ghost
// locomotive, yard-spirit enemies and card faces. No image files at all.
import { CARDS, TYPE_STYLE, cardFx, cardName } from './cards.js';

export const W = 1280;
export const H = 480;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size = 16, color = '#e8ecf7', align = 'center', weight = '700') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size = 14, color = '#dfe6f5') {
  ctx.font = `600 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, 'center', '600'));
  return lines.length;
}

// Deterministic starfield / skyline so screenshots are stable frame to frame.
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 137.5) % W, y: (i * 53.3) % 190, r: (i % 3) * 0.6 + 0.7,
}));
const TOWERS = Array.from({ length: 16 }, (_, i) => ({
  x: i * 84 - 20, w: 46 + (i * 29) % 40, h: 60 + (i * 47) % 110,
}));

export function drawBackdrop(ctx, time, mood = 'yard') {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mood === 'boss' ? '#241226' : '#101736');
  sky.addColorStop(0.55, mood === 'boss' ? '#3a1a33' : '#1b2a52');
  sky.addColorStop(1, '#0b0e1a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 1.7 + s.x);
    ctx.fillStyle = '#cdd9ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with a punched ticket hole.
  ctx.fillStyle = '#f4ead0';
  ctx.beginPath(); ctx.arc(1168, 74, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mood === 'boss' ? '#2c1730' : '#16224a';
  ctx.beginPath(); ctx.arc(1152, 62, 30, 0, Math.PI * 2); ctx.fill();
  // Distant yard towers and signal gantries.
  ctx.fillStyle = '#0d1330';
  for (const t of TOWERS) ctx.fillRect(t.x, 252 - t.h, t.w, t.h);
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i < 40; i++) {
    if ((i * 7) % 3) ctx.fillRect((i * 97) % W, 150 + ((i * 41) % 80), 4, 5);
  }
  // Ground and rails.
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(0, 252, W, H - 252);
  ctx.strokeStyle = '#3a4568'; ctx.lineWidth = 3;
  for (const y of [262, 272]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#232c4a';
  for (let x = -((time * 30) % 44); x < W; x += 44) ctx.fillRect(x, 256, 26, 20);
}

export function drawLocomotive(ctx, x, y, scale = 1, shake = 0, time = 0) {
  ctx.save();
  ctx.translate(x + (shake > 0 ? Math.sin(time * 70) * 4 * shake : 0), y);
  ctx.scale(scale, scale);
  // Steam puffs.
  ctx.fillStyle = 'rgba(220,230,255,0.5)';
  for (let i = 0; i < 4; i++) {
    const p = ((time * 0.7 + i * 0.25) % 1);
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.beginPath(); ctx.arc(-58 - p * 46, -86 - p * 44, 9 + p * 17, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Boiler and cab.
  const body = ctx.createLinearGradient(0, -70, 0, 10);
  body.addColorStop(0, '#3d5a80'); body.addColorStop(1, '#1d2c47');
  ctx.fillStyle = body;
  rr(ctx, -96, -52, 128, 46, 20); ctx.fill();
  ctx.fillStyle = '#27405f';
  rr(ctx, 26, -84, 62, 78, 8); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 38, -72, 38, 34, 5); ctx.fill();
  ctx.fillStyle = '#1d2c47';
  ctx.beginPath(); ctx.arc(57, -55, 10, 0, Math.PI * 2); ctx.fill(); // conductor silhouette
  ctx.fillRect(44, -46, 26, 10);
  // Chimney, dome, cowcatcher, headlamp.
  ctx.fillStyle = '#16233c';
  ctx.fillRect(-74, -84, 22, 36);
  ctx.fillRect(-80, -90, 34, 10);
  ctx.beginPath(); ctx.arc(-22, -54, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e0524d';
  ctx.beginPath(); ctx.moveTo(-96, -6); ctx.lineTo(-132, 26); ctx.lineTo(-84, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(-98, -34, 9, 0, Math.PI * 2); ctx.fill();
  const beam = ctx.createLinearGradient(-98, 0, -230, 0);
  beam.addColorStop(0, 'rgba(255,243,176,0.35)'); beam.addColorStop(1, 'rgba(255,243,176,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(-98, -42); ctx.lineTo(-235, -66); ctx.lineTo(-235, -2); ctx.closePath(); ctx.fill();
  // Gold trim, number plate, wheels with spokes.
  ctx.fillStyle = '#e8b93e'; ctx.fillRect(-96, -18, 184, 5);
  ctx.fillStyle = '#0f1830'; ctx.beginPath(); ctx.arc(-40, -32, 13, 0, Math.PI * 2); ctx.fill();
  text(ctx, '00', -40, -31, 13, '#ffd94d');
  for (const [wx, wr] of [[-66, 19], [-18, 24], [48, 24]]) {
    ctx.fillStyle = '#10182e';
    ctx.beginPath(); ctx.arc(wx, 22, wr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0524d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(wx, 22, wr - 3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8fa3bf'; ctx.lineWidth = 3;
    for (let s = 0; s < 3; s++) {
      const a = time * 2.2 + (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * (wr - 5), 22 - Math.sin(a) * (wr - 5));
      ctx.lineTo(wx + Math.cos(a) * (wr - 5), 22 + Math.sin(a) * (wr - 5));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// One coupled car in the chain above the hand.
export function drawChainCar(ctx, x, y, type) {
  const style = TYPE_STYLE[type];
  ctx.fillStyle = style.dark;
  rr(ctx, x - 26, y - 15, 52, 30, 6); ctx.fill();
  ctx.strokeStyle = style.color; ctx.lineWidth = 2.5; rr(ctx, x - 26, y - 15, 52, 30, 6); ctx.stroke();
  text(ctx, style.icon, x, y - 1, 17, style.color);
  ctx.fillStyle = '#10182e';
  for (const dx of [-15, 15]) { ctx.beginPath(); ctx.arc(x + dx, y + 17, 6, 0, Math.PI * 2); ctx.fill(); }
}

// Yard-spirit enemies, one silhouette family with per-kind props.
export function drawEnemy(ctx, e, x, y, time) {
  const s = e.scale;
  const bob = Math.sin(time * 2 + x * 0.01) * 4;
  ctx.save();
  ctx.translate(x + (e.shake > 0 ? Math.sin(time * 80) * 7 * e.shake : 0), y + bob);
  ctx.scale(s, s);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 58 - bob, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  const bodyGrad = ctx.createLinearGradient(0, -70, 0, 55);
  bodyGrad.addColorStop(0, e.flash > 0 ? '#ffffff' : e.hue);
  bodyGrad.addColorStop(1, '#141a2e');
  ctx.fillStyle = bodyGrad;
  // Cloak body with a tattered hem.
  ctx.beginPath();
  ctx.moveTo(-38, 52);
  ctx.quadraticCurveTo(-46, -20, -24, -52);
  ctx.quadraticCurveTo(0, -74, 24, -52);
  ctx.quadraticCurveTo(46, -20, 38, 52);
  for (let i = 0; i < 5; i++) ctx.lineTo(38 - (i + 0.5) * 15.2, 38 + (i % 2) * 10);
  ctx.closePath(); ctx.fill();
  // Arms.
  ctx.strokeStyle = e.flash > 0 ? '#fff' : e.hue; ctx.lineWidth = 11; ctx.lineCap = 'round';
  const sway = Math.sin(time * 2.4 + x) * 6;
  ctx.beginPath(); ctx.moveTo(-30, -18); ctx.lineTo(-56, 14 + sway); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -18); ctx.lineTo(56, 14 - sway); ctx.stroke();
  // Face: glowing eyes and a stitched mouth.
  ctx.fillStyle = '#0b0e1a';
  ctx.beginPath(); ctx.ellipse(0, -38, 24, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.boss ? '#ffd94d' : '#ffdf6b';
  for (const dx of [-9, 9]) { ctx.beginPath(); ctx.arc(dx, -44, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#c8d2e8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(10, -26); ctx.stroke();
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 7, -30); ctx.lineTo(i * 7, -22); ctx.stroke(); }

  // Per-kind props.
  ctx.lineWidth = 4;
  if (e.kind === 'husk' || e.kind === 'porter') { // flat cap + wrench / suitcase
    ctx.fillStyle = '#22304f'; rr(ctx, -26, -72, 52, 12, 5); ctx.fill();
    ctx.fillRect(-34, -62, 68, 6);
    if (e.kind === 'porter') { ctx.fillStyle = '#7a5a2e'; rr(ctx, 38, 6, 40, 30, 4); ctx.fill(); ctx.strokeStyle = '#e8b93e'; rr(ctx, 38, 6, 40, 30, 4); ctx.stroke(); }
    else { ctx.strokeStyle = '#c8d2e8'; ctx.beginPath(); ctx.moveTo(-56, 14); ctx.lineTo(-74, -12); ctx.stroke(); }
  } else if (e.kind === 'imp') { // horns and a coal shovel
    ctx.fillStyle = '#ffd94d';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 16, -62); ctx.lineTo(d * 34, -88); ctx.lineTo(d * 30, -56); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#7a5a2e'; ctx.beginPath(); ctx.moveTo(56, 14); ctx.lineTo(80, -20); ctx.stroke();
    ctx.fillStyle = '#8fa3bf'; ctx.beginPath(); ctx.ellipse(84, -26, 12, 8, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'signalman') { // signal lamp, red over green
    ctx.strokeStyle = '#22304f'; ctx.beginPath(); ctx.moveTo(56, 14); ctx.lineTo(66, -34); ctx.stroke();
    ctx.fillStyle = '#10182e'; rr(ctx, 54, -66, 26, 40, 6); ctx.fill();
    ctx.fillStyle = '#ff5a4d'; ctx.beginPath(); ctx.arc(67, -54, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7fd08a'; ctx.beginPath(); ctx.arc(67, -36, 7, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'golem') { // coal chunks and furnace chest
    ctx.fillStyle = '#23283d';
    for (const [cx, cy, r] of [[-28, -58, 16], [24, -64, 19], [0, -74, 14], [-44, -16, 15], [44, -16, 15]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    const glow = 0.65 + 0.35 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(255,140,60,${glow})`;
    rr(ctx, -16, -12, 32, 30, 6); ctx.fill();
    ctx.fillStyle = '#141a2e';
    for (let i = 0; i < 3; i++) ctx.fillRect(-16, -6 + i * 10, 32, 4);
  } else if (e.kind === 'wraith') { // oversized punched ticket
    ctx.save(); ctx.rotate(-0.14);
    ctx.fillStyle = '#f4ead0'; rr(ctx, 30, -52, 62, 38, 5); ctx.fill();
    ctx.fillStyle = '#5e4712'; text(ctx, 'ADMIT', 61, -40, 12, '#5e4712');
    text(ctx, 'ONE SOUL', 61, -25, 11, '#5e4712');
    ctx.fillStyle = '#241a3a'; ctx.beginPath(); ctx.arc(61, -33, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (e.kind === 'baron' || e.kind === 'prime') { // crown / conductor cap, gold chain
    if (e.kind === 'baron') {
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath();
      ctx.moveTo(-28, -64); ctx.lineTo(-28, -92); ctx.lineTo(-14, -76); ctx.lineTo(0, -98);
      ctx.lineTo(14, -76); ctx.lineTo(28, -92); ctx.lineTo(28, -64); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#10182e'; rr(ctx, -30, -84, 60, 24, 8); ctx.fill();
      ctx.fillStyle = '#e8b93e'; ctx.fillRect(-38, -64, 76, 7);
      ctx.beginPath(); ctx.arc(0, -74, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, '00', 0, -73, 10, '#10182e');
    }
    ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -6, 26, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(0, 22, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawHpBar(ctx, x, y, w, hp, maxHp, plating = 0) {
  ctx.fillStyle = 'rgba(5,8,18,0.85)';
  rr(ctx, x - w / 2 - 2, y - 11, w + 4, 22, 7); ctx.fill();
  ctx.fillStyle = '#3a2030';
  rr(ctx, x - w / 2, y - 8, w, 16, 5); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.45 ? '#d64550' : '#ff7a3d';
  if (frac > 0) { rr(ctx, x - w / 2, y - 8, Math.max(10, w * frac), 16, 5); ctx.fill(); }
  text(ctx, `${hp} / ${maxHp}`, x, y + 1, 13, '#ffffff');
  if (plating > 0) {
    ctx.fillStyle = '#4d9de0';
    ctx.beginPath(); ctx.arc(x - w / 2 - 16, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(plating), x - w / 2 - 16, y + 1, 13, '#081426');
  }
}

const RARITY_COLOR = { starter: '#8fa3bf', common: '#c8d2e8', uncommon: '#4dd0c4', rare: '#ffd94d' };

// A full card face at (x,y) top-left, w x h. momentumBonus shows live numbers.
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = CARDS[inst.id];
  const style = TYPE_STYLE[def.type];
  const fx = cardFx(inst);
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, style.dark); grad.addColorStop(1, '#10182e');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffffff' : style.color;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  // Art window with a type emblem scene.
  ctx.fillStyle = 'rgba(8,12,26,0.75)';
  rr(ctx, x + 9, y + 34, w - 18, h * 0.34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
  rr(ctx, x + 9, y + 34, w - 18, h * 0.34, 8); ctx.stroke();
  text(ctx, style.icon, x + w / 2, y + 34 + h * 0.17, h * 0.22, style.color);
  // Steam cost orb.
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.arc(x + 19, y + 19, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(def.cost), x + 19, y + 20, 18, '#3a2a05');
  // Name (shrunk to fit between cost orb and card edge) and type line.
  let nameSize = Math.min(16, w * 0.115);
  ctx.font = `700 ${nameSize}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(cardName(inst)).width > w - 52 && nameSize > 10) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  }
  text(ctx, cardName(inst), x + w / 2 + 14, y + 19, nameSize, '#ffffff');
  text(ctx, `${style.label} · ${def.rarity.toUpperCase()}`, x + w / 2, y + 42 + h * 0.34, 11, RARITY_COLOR[def.rarity]);
  // Rules text, with live Momentum bonus noted when it changes the numbers.
  let body = def.text;
  if (inst.up && fx.dmg) body = body.replace(/Deal \d+/, `Deal ${fx.dmg}`);
  if (inst.up && fx.block) body = body.replace(/Gain \d+/, `Gain ${fx.block}`);
  wrapText(ctx, body, x + w / 2, y + 62 + h * 0.34, w - 20, 16, 13.5, '#e8ecf7');
  if (opts.momentum > 0 && (fx.dmg || fx.block)) {
    text(ctx, `Momentum +${opts.momentum * 2}`, x + w / 2 + 10, y + h - 15, 12.5, '#7fd08a');
  }
  if (opts.key) {
    ctx.fillStyle = 'rgba(8,12,26,0.9)';
    rr(ctx, x + 7, y + h - 27, 20, 20, 5); ctx.fill();
    text(ctx, opts.key, x + 17, y + h - 16, 13, '#c8d2e8');
  }
  ctx.restore();
}
