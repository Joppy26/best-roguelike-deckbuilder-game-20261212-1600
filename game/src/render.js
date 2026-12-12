// Every screen of Midnight Freight, drawn on one 1280x480 canvas.
// Rendering also registers click hitboxes into G.hits for main.js input.
import { W, H, rr, text, wrapText, drawBackdrop, drawLocomotive, drawChainCar, drawEnemy, drawHpBar, drawCard } from './art.js';
import { CARDS, TYPE_STYLE } from './cards.js';
import { intentText } from './enemies.js';
import { NODE_STYLE, KEEPSAKES } from './run.js';
import { MAX_MOMENTUM } from './combat.js';

export function button(G, ctx, x, y, w, h, label, action, data = null, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? '#232c4a' : hover ? (opts.color || '#e8b93e') : (opts.fill || '#2a3a63');
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#3a4568' : (opts.color || '#e8b93e');
  ctx.lineWidth = 2; rr(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.disabled ? '#7d89a8' : hover ? '#141a2e' : '#ffffff');
  if (!opts.disabled) G.hits.push({ x, y, w, h, action, data });
  return hover;
}

export function panel(ctx, x, y, w, h, fill = 'rgba(13,19,40,0.92)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,185,62,0.45)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawTopBar(G, ctx) {
  ctx.fillStyle = 'rgba(7,10,22,0.92)';
  ctx.fillRect(0, 0, W, 38);
  ctx.fillStyle = '#e8b93e'; ctx.fillRect(0, 38, W, 2);
  text(ctx, '🚂 MIDNIGHT FREIGHT', 16, 20, 17, '#ffd94d', 'left');
  text(ctx, `♥ ${G.hp}/${G.maxHp}`, 262, 20, 17, G.hp <= G.maxHp * 0.3 ? '#ff5a4d' : '#ff8fa3', 'left');
  text(ctx, `◉ ${G.gold} gold`, 372, 20, 16, '#ffd94d', 'left');
  const floor = G.currentNode && G.currentNode.floor >= 0 ? G.currentNode.floor + 1 : 0;
  text(ctx, `Room ${floor}/8`, 486, 20, 16, '#c8d2e8', 'left');
  // Keepsakes as icon chips.
  G.keepsakes.forEach((k, i) => {
    const x = 580 + i * 38;
    ctx.fillStyle = '#2a3a63'; rr(ctx, x, 6, 32, 27, 7); ctx.fill();
    ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 1.5; rr(ctx, x, 6, 32, 27, 7); ctx.stroke();
    text(ctx, KEEPSAKES[k].icon, x + 16, 21, 16, '#ffd94d');
  });
  text(ctx, `seed ${G.seed}`, 1010, 20, 13, '#7d89a8', 'right', '600');
  button(G, ctx, 1022, 5, 84, 29, `Deck ${G.deck.length} (D)`, 'deck', null, { size: 13.5 });
  button(G, ctx, 1114, 5, 72, 29, G.muted ? 'Sound off' : 'Sound on', 'mute', null, { size: 13 });
  button(G, ctx, 1194, 5, 74, 29, 'New run', 'restart', null, { size: 13.5 });
}

export function drawTitle(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawLocomotive(ctx, 300, 268, 1.55, 0, time);
  text(ctx, 'MIDNIGHT FREIGHT', 640, 86, 64, '#ffd94d');
  text(ctx, 'a roguelike deckbuilder about coupling cars in the dark', 640, 128, 20, '#c8d2e8', 'center', '600');
  panel(ctx, 690, 168, 520, 196);
  wrapText(ctx, 'Every card you play couples onto your ghost train as a car. Alternate Strike, Guard and Trick to build MOMENTUM: each point adds +2 to your damage and Plating. Repeat a type and the train stalls.', 950, 196, 470, 21, 16, '#e8ecf7');
  wrapText(ctx, 'Read enemy intents, choose your track on the rail map, draft new cars, and derail the Conductor Prime at the end of the line.', 950, 278, 470, 21, 16, '#c8d2e8');
  button(G, ctx, 810, 384, 280, 54, '▶  DEPART  (Enter)', 'start', null, { size: 22 });
  text(ctx, `seed ${G.seed} · mouse or keys 1-9 · Space ends turn · D deck`, 950, 458, 14, '#7d89a8', 'center', '600');
  // A fan of starter cards on the left.
  const fan = [{ id: 'rivet', up: false }, { id: 'plating', up: false }, { id: 'shriek', up: false }];
  fan.forEach((inst, i) => drawCard(ctx, inst, 84 + i * 118, 300 - (i === 1 ? 14 : 0), 128, 158));
}

export function nodePos(node) {
  if (node.type === 'start') return { x: 66, y: 240 };
  return { x: 168 + node.floor * 132, y: 132 + node.lane * 110 };
}

export function drawMap(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawTopBar(G, ctx);
  text(ctx, 'THE NIGHT LINE — choose your next room', 640, 66, 26, '#ffd94d');
  text(ctx, 'Every track ends at the Conductor Prime. Elites guard keepsakes; sheds repair; markets sell cars.', 640, 92, 15, '#c8d2e8', 'center', '600');
  const available = new Set(G.availableNodes());
  // Tracks first.
  for (const node of G.map.nodes) {
    const a = nodePos(node);
    for (const nextId of node.next) {
      const b = nodePos(G.map.byId[nextId]);
      const live = node.id === G.currentNodeId && available.has(nextId);
      ctx.strokeStyle = live ? '#ffd94d' : 'rgba(120,140,190,0.4)';
      ctx.lineWidth = live ? 4 : 2.5;
      ctx.setLineDash(live ? [] : [7, 7]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, a.y, b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const node of G.map.nodes) {
    const p = nodePos(node);
    const style = NODE_STYLE[node.type];
    const isAvail = available.has(node.id);
    const isCurrent = node.id === G.currentNodeId;
    const r = node.type === 'boss' ? 42 : 31;
    if (isAvail) {
      ctx.strokeStyle = `rgba(255,217,77,${0.6 + 0.4 * Math.sin(time * 5)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 8 + Math.sin(time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = node.done && !isCurrent ? '#1a2342' : '#141f42';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : style.color;
    ctx.lineWidth = isCurrent ? 4 : 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    text(ctx, node.done && !isCurrent ? '✓' : style.icon, p.x, p.y + 1, node.type === 'boss' ? 34 : 26, node.done && !isCurrent ? '#7fd08a' : style.color);
    text(ctx, style.label, p.x, p.y + r + 15, node.type === 'boss' ? 14 : 12.5, isAvail ? '#ffd94d' : '#9fb0d0');
    if (isAvail) G.hits.push({ x: p.x - r - 6, y: p.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', data: node.id });
  }
  if (G.currentNode) {
    const p = nodePos(G.currentNode);
    drawLocomotive(ctx, p.x + 4, p.y - 50, 0.38, 0, time);
  }
  // Legend.
  panel(ctx, 66, 414, 1148, 52);
  const legend = ['battle', 'elite', 'rest', 'shop', 'event', 'boss'];
  const legendLabel = { boss: 'Boss' };
  legend.forEach((t, i) => {
    const x = 128 + i * 182;
    text(ctx, NODE_STYLE[t].icon, x, 441, 22, NODE_STYLE[t].color);
    text(ctx, legendLabel[t] || NODE_STYLE[t].label, x + 24, 441, 14.5, '#c8d2e8', 'left', '600');
  });
}

function intentPill(G, ctx, e, x, y) {
  const intent = e.intent;
  if (!intent) return;
  const label = intentText(intent);
  const danger = intent.kind === 'attack' && intent.dmg * (intent.hits || 1) >= 14;
  const color = intent.kind === 'attack' ? (danger ? '#ff5a4d' : '#e8b93e') : '#b48fe0';
  ctx.font = '800 19px "Trebuchet MS", system-ui, sans-serif';
  const w = Math.max(86, ctx.measureText(label).width + 34);
  ctx.fillStyle = 'rgba(7,10,22,0.92)';
  rr(ctx, x - w / 2, y - 17, w, 34, 17); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  rr(ctx, x - w / 2, y - 17, w, 34, 17); ctx.stroke();
  text(ctx, label, x, y + 1, 19, color);
}

function statusChips(ctx, e, x, y) {
  const chips = [];
  if (e.rust) chips.push([`Rust ${e.rust}`, '#e07a4d']);
  if (e.exposed) chips.push([`Exposed ${e.exposed}`, '#b48fe0']);
  if (e.weak) chips.push([`Weak ${e.weak}`, '#8fa3bf']);
  if (e.strength) chips.push([`STR +${e.strength}`, '#e8b93e']);
  let cx = x - (chips.length * 84) / 2;
  for (const [label, color] of chips) {
    ctx.fillStyle = 'rgba(7,10,22,0.88)';
    rr(ctx, cx, y - 11, 80, 22, 11); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; rr(ctx, cx, y - 11, 80, 22, 11); ctx.stroke();
    text(ctx, label, cx + 40, y + 1, 12, color);
    cx += 84;
  }
}

export function drawCombat(G, ctx, time) {
  const c = G.combat;
  drawBackdrop(ctx, time, c.nodeType === 'boss' ? 'boss' : 'yard');
  drawTopBar(G, ctx);

  // Combat log, top centre-left.
  panel(ctx, 352, 48, 392, 62, 'rgba(7,10,22,0.72)');
  c.log.slice(-3).forEach((line, i) => text(ctx, line, 366, 64 + i * 18, 13, i === c.log.length - 1 ? '#e8ecf7' : '#8fa3bf', 'left', '600'));

  // The player train.
  drawLocomotive(ctx, 196, 196, 1.12, G.playerShake, time);
  text(ctx, 'YOUR TRAIN', 196, 252, 13, '#c8d2e8');
  drawHpBar(ctx, 196, 272, 210, G.hp, G.maxHp, c.plating);
  const pChips = [];
  if (c.strength) pChips.push(`STR +${c.strength}`);
  if (c.weak) pChips.push(`Weak ${c.weak}`);
  if (c.exposed) pChips.push(`Exposed ${c.exposed}`);
  if (c.keepPlating) pChips.push('Plating keeps');
  if (pChips.length) text(ctx, pChips.join(' · '), 196, 312, 13, '#e8b93e');
  // Momentum gauge under the train: pips fill as alternating cars couple.
  text(ctx, c.momentum ? `MOMENTUM +${c.momentum * 2}` : 'MOMENTUM', 92, 293, 13, c.momentum ? '#7fd08a' : '#7d89a8', 'left');
  for (let i = 0; i < MAX_MOMENTUM; i++) {
    const x = 212 + i * 24;
    ctx.fillStyle = i < c.momentum ? '#7fd08a' : '#232c4a';
    ctx.beginPath(); ctx.arc(x, 293, 10, 0, Math.PI * 2); ctx.fill();
    if (i < c.momentum) text(ctx, '⚡', x, 294, 12, '#0b2413');
  }

  // Enemies with intents.
  c.enemies.forEach((e, i) => {
    const p = G.enemyPos(e);
    if (e.dead) {
      ctx.globalAlpha = 0.25;
      drawEnemy(ctx, e, p.x, p.y + 26, time);
      ctx.globalAlpha = 1;
      text(ctx, 'DERAILED', p.x, p.y + 40, 15, '#7fd08a');
      return;
    }
    drawEnemy(ctx, e, p.x, p.y, time);
    intentPill(G, ctx, e, p.x, 64);
    const nameY = Math.min(234, p.y + 64 * e.scale + 16);
    text(ctx, e.name, p.x, nameY, e.boss ? 19 : 15.5, e.boss ? '#ffd94d' : '#e8ecf7');
    drawHpBar(ctx, p.x, nameY + 21, e.boss ? 240 : 168, e.hp, e.maxHp, e.plating);
    statusChips(ctx, e, p.x, nameY + 44);
    if (c.selected >= 0) {
      ctx.strokeStyle = `rgba(255,90,77,${0.65 + 0.35 * Math.sin(time * 6)})`;
      ctx.lineWidth = 3.5;
      rr(ctx, p.x - 62 * e.scale, p.y - 92 * e.scale, 124 * e.scale, 168 * e.scale, 16); ctx.stroke();
      G.hits.push({ x: p.x - 66 * e.scale, y: p.y - 96 * e.scale, w: 132 * e.scale, h: 176 * e.scale, action: 'enemy', data: i });
    }
  });

  // Coupling chain strip: the signature mechanic, cars in play order.
  panel(ctx, 336, 246, 404, 46, 'rgba(7,10,22,0.85)');
  text(ctx, 'COUPLED CARS', 352, 269, 12, '#7d89a8', 'left');
  if (c.chain.length === 0) text(ctx, 'play a card to couple it — alternate types!', 560, 269, 13.5, '#9fb0d0', 'center', '600');
  c.chain.slice(-5).forEach((type, i) => {
    const x = 482 + i * 54;
    if (i > 0) { ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 32, 269); ctx.lineTo(x - 26, 269); ctx.stroke(); }
    drawChainCar(ctx, x, 266, type);
  });

  // Steam energy orb, draw and discard piles.
  const orb = ctx.createRadialGradient(92, 368, 6, 104, 382, 46);
  orb.addColorStop(0, '#fff3b0'); orb.addColorStop(1, '#e8b93e');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(104, 382, 43, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, 104, 376, 27, '#3a2a05');
  text(ctx, 'STEAM', 104, 400, 13, '#3a2a05');
  text(ctx, `▤ Draw ${c.drawPile.length}`, 104, 442, 15, '#c8d2e8');
  text(ctx, `Discard ${c.discardPile.length} ▤`, 1176, 442, 15, '#c8d2e8');

  // Hand of cards.
  const hand = c.hand;
  const cw = 134, ch = 166;
  const totalW = hand.length * cw + Math.max(0, hand.length - 1) * 10;
  const startX = 640 - totalW / 2;
  hand.forEach((inst, i) => {
    const def = CARDS[inst.id];
    const x = startX + i * (cw + 10);
    const hover = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= 306 && G.mouse.y <= 472;
    const y = 306 - (c.selected === i ? 26 : hover ? 14 : 0);
    drawCard(ctx, inst, x, y, cw, ch, {
      dim: def.cost > c.energy, selected: c.selected === i,
      momentum: c.momentum, key: String(i + 1),
    });
    G.hits.push({ x, y: 300, w: cw, h: 172, action: 'card', data: i });
  });
  if (c.selected >= 0) text(ctx, 'Choose a target — click an enemy (Esc cancels)', 640, 296, 15, '#ff8fa3');

  button(G, ctx, 1092, 352, 168, 58, 'END TURN ⏭', 'endTurn', null, { size: 20 });
  text(ctx, `Turn ${c.turn} · Space`, 1176, 426, 13, '#7d89a8', 'center', '600');
}

export function drawReward(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawTopBar(G, ctx);
  const r = G.reward;
  text(ctx, r.title, 640, 82, 34, '#ffd94d');
  text(ctx, r.subtitle, 640, 114, 17, '#c8d2e8', 'center', '600');
  if (r.keepsakes) {
    r.keepsakes.forEach((k, i) => {
      const x = 330 + i * 340;
      panel(ctx, x, 150, 300, 190);
      text(ctx, KEEPSAKES[k].icon, x + 150, 196, 52, '#ffd94d');
      text(ctx, KEEPSAKES[k].name, x + 150, 244, 21, '#ffffff');
      wrapText(ctx, KEEPSAKES[k].text, x + 150, 278, 260, 20, 15, '#c8d2e8');
      button(G, ctx, x + 60, 356, 180, 46, 'Take it', 'keepsake', k, { size: 18 });
    });
  } else {
    r.cards.forEach((inst, i) => {
      const x = 300 + i * 240;
      const hover = G.mouse.x >= x && G.mouse.x <= x + 200 && G.mouse.y >= 140 && G.mouse.y <= 390;
      drawCard(ctx, inst, x, hover ? 132 : 140, 200, 250);
      G.hits.push({ x, y: 140, w: 200, h: 250, action: 'rewardCard', data: i });
      text(ctx, `press ${i + 1}`, x + 100, 406, 13, '#7d89a8', 'center', '600');
    });
    button(G, ctx, 545, 420, 190, 44, 'Skip (S)', 'skipReward', null, { size: 17 });
  }
}

export function drawRest(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawTopBar(G, ctx);
  text(ctx, '✚ THE REPAIR SHED', 640, 84, 32, '#7fd08a');
  if (G.restMode === 'upgrade') {
    text(ctx, 'Choose a car to refit (+3 damage / Plating):', 640, 122, 18, '#c8d2e8', 'center', '600');
    G.restChoices.forEach((deckIdx, i) => {
      const inst = G.deck[deckIdx];
      const x = 190 + i * 156;
      drawCard(ctx, { ...inst, up: true }, x, 150, 142, 212);
      G.hits.push({ x, y: 150, w: 142, h: 212, action: 'upgradeCard', data: deckIdx });
    });
    button(G, ctx, 545, 396, 190, 46, 'Back', 'restBack', null, { size: 17 });
    return;
  }
  const healAmt = Math.round(G.maxHp * 0.3);
  panel(ctx, 240, 140, 360, 210);
  text(ctx, '♥', 420, 196, 54, '#ff8fa3');
  text(ctx, 'Patch the boiler', 420, 248, 22, '#ffffff');
  text(ctx, `Heal ${healAmt} HP (30%)`, 420, 280, 16, '#c8d2e8', 'center', '600');
  button(G, ctx, 330, 372, 180, 48, 'Rest (1)', 'restHeal', null, { size: 18 });
  panel(ctx, 680, 140, 360, 210);
  text(ctx, '⚙', 860, 196, 54, '#e8b93e');
  text(ctx, 'Refit a car', 860, 248, 22, '#ffffff');
  text(ctx, 'Upgrade one card in your deck', 860, 280, 16, '#c8d2e8', 'center', '600');
  button(G, ctx, 770, 372, 180, 48, 'Refit (2)', 'restUpgrade', null, { size: 18 });
}

export function drawShop(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawTopBar(G, ctx);
  text(ctx, '◉ THE NIGHT MARKET', 640, 78, 32, '#4d9de0');
  text(ctx, '"Fresh cars, barely haunted. No refunds, no questions."', 640, 108, 15, '#9fb0d0', 'center', '600');
  G.shop.forEach((item, i) => {
    const x = 250 + i * 230;
    drawCard(ctx, item.inst, x, 126, 176, 232, { dim: item.sold || G.gold < item.price });
    if (item.sold) text(ctx, 'SOLD', x + 88, 242, 30, '#ff5a4d');
    button(G, ctx, x + 18, 368, 140, 42, `◉ ${item.price}`, 'buyCard', i,
      { size: 18, disabled: item.sold || G.gold < item.price });
  });
  if (G.shopMode === 'remove') {
    panel(ctx, 90, 120, 1100, 300);
    text(ctx, 'Choose a card to scrap forever:', 640, 152, 20, '#ffffff');
    G.deck.slice(0, 14).forEach((inst, i) => {
      const x = 120 + (i % 7) * 152;
      const y = 176 + Math.floor(i / 7) * 116;
      ctx.fillStyle = TYPE_STYLE[CARDS[inst.id].type].dark;
      rr(ctx, x, y, 142, 104, 10); ctx.fill();
      ctx.strokeStyle = TYPE_STYLE[CARDS[inst.id].type].color; ctx.lineWidth = 2;
      rr(ctx, x, y, 142, 104, 10); ctx.stroke();
      wrapText(ctx, CARDS[inst.id].name + (inst.up ? '+' : ''), x + 71, y + 30, 130, 17, 14, '#ffffff');
      text(ctx, CARDS[inst.id].type.toUpperCase(), x + 71, y + 78, 11, TYPE_STYLE[CARDS[inst.id].type].color);
      G.hits.push({ x, y, w: 142, h: 104, action: 'removeCard', data: i });
    });
    button(G, ctx, 545, 428, 190, 42, 'Back', 'shopBack', null, { size: 16 });
    return;
  }
  button(G, ctx, 120, 368, 190, 42, '♥ Heal 20 · ◉50', 'buyHeal', null, { size: 15, disabled: G.gold < 50 || G.hp >= G.maxHp });
  button(G, ctx, 970, 368, 210, 42, 'Scrap a card · ◉60', 'shopRemove', null, { size: 15, disabled: G.gold < 60 });
  button(G, ctx, 545, 424, 190, 44, 'Leave (Esc)', 'leaveNode', null, { size: 17 });
}

export function drawEvent(G, ctx, time) {
  drawBackdrop(ctx, time);
  drawTopBar(G, ctx);
  const ev = G.event;
  panel(ctx, 290, 96, 700, 300);
  text(ctx, '?', 640, 140, 44, '#b48fe0');
  text(ctx, ev.title, 640, 188, 28, '#ffffff');
  wrapText(ctx, ev.body, 640, 228, 620, 22, 17, '#c8d2e8');
  ev.options.forEach((opt, i) => {
    button(G, ctx, 390, 292 + i * 56, 500, 46, `${i + 1}. ${opt.label}`, 'eventOption', i, { size: 16 });
  });
}

export function drawEnd(G, ctx, time, won) {
  drawBackdrop(ctx, time, won ? 'yard' : 'boss');
  drawLocomotive(ctx, 640, 240, 1.7, 0, time);
  text(ctx, won ? '🏆 END OF THE LINE — YOU WIN' : '☠ DERAILED', 640, 84, 46, won ? '#ffd94d' : '#ff5a4d');
  text(ctx, won
    ? 'The Conductor Prime punches his own ticket and steps off into the dark. Dawn, eventually.'
    : 'The night line keeps another train. Your cars rust in the yard, waiting for the next conductor.',
    640, 126, 17, '#c8d2e8', 'center', '600');
  const s = G.stats;
  panel(ctx, 440, 330, 400, 84);
  text(ctx, `Rooms cleared ${s.rooms} · Fights won ${s.fights} · Kills ${s.kills}`, 640, 356, 16, '#e8ecf7');
  text(ctx, `Cards played ${s.cardsPlayed} · Deck ${G.deck.length} cars · Seed ${G.seed}`, 640, 384, 16, '#c8d2e8');
  button(G, ctx, 500, 428, 280, 46, '↻ New run (R)', 'restart', null, { size: 19 });
}

export function drawDeckOverlay(G, ctx) {
  ctx.fillStyle = 'rgba(4,6,14,0.88)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 56, 1100, 392);
  text(ctx, `YOUR DECK — ${G.deck.length} cars`, 640, 88, 24, '#ffd94d');
  const sorted = G.deck.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  sorted.forEach((inst, i) => {
    const col = Math.floor(i / 9);
    const row = i % 9;
    const x = 150 + col * 330;
    const y = 126 + row * 34;
    const style = TYPE_STYLE[CARDS[inst.id].type];
    ctx.fillStyle = style.color;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(CARDS[inst.id].cost), x, y + 1, 12, '#10182e');
    text(ctx, `${CARDS[inst.id].name}${inst.up ? '+' : ''}`, x + 20, y, 15.5, '#e8ecf7', 'left', '600');
    text(ctx, style.label, x + 250, y, 11, style.color, 'left');
  });
  if (G.keepsakes.length) {
    text(ctx, 'Keepsakes: ' + G.keepsakes.map((k) => `${KEEPSAKES[k].icon} ${KEEPSAKES[k].name}`).join('   '), 640, 424, 14, '#e8b93e', 'center', '600');
  }
  button(G, ctx, 1090, 66, 84, 36, 'Close ✕', 'closeDeck', null, { size: 14 });
}

export function drawFloaters(G, ctx) {
  for (const f of G.floaters) {
    const t = f.age / f.life;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    text(ctx, f.text, f.x, f.y - t * 46, f.big ? 27 : 20, f.color);
  }
  ctx.globalAlpha = 1;
}

export function drawMessage(G, ctx) {
  if (!G.message) return;
  ctx.font = '700 17px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(G.message).width + 44;
  ctx.fillStyle = 'rgba(7,10,22,0.92)';
  rr(ctx, 640 - w / 2, 424, w, 40, 20); ctx.fill();
  ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 2;
  rr(ctx, 640 - w / 2, 424, w, 40, 20); ctx.stroke();
  text(ctx, G.message, 640, 445, 17, '#ffd94d');
}
