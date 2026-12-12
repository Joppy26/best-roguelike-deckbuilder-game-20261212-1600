// Midnight Freight — boot, run state, input and screen routing.
// A roguelike deckbuilder: ride the rail map room by room, couple cards onto
// your train in combat (alternating types builds Momentum), draft new cars,
// and derail the Conductor Prime. Seeded runs; ?seed=N and ?shot=NAME supported.
import { makeRng, seedFromText } from './rng.js';
import { STARTER_DECK, CARDS, rollRewardCards } from './cards.js';
import { generateMap, KEEPSAKES, EVENTS, shopStock } from './run.js';
import { startCombat, playCard, endTurn, needsTarget, aliveEnemies } from './combat.js';
import { spawnEnemy } from './enemies.js';
import * as R from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const G = {
  screen: 'title', seed: 0, rng: null,
  hp: 72, maxHp: 72, gold: 60, deck: [], keepsakes: [],
  map: null, currentNodeId: 0, currentNode: null,
  combat: null, reward: null, shop: [], shopMode: 'buy', event: null,
  restMode: 'choose', restChoices: [],
  hits: [], floaters: [], mouse: { x: -99, y: -99 },
  message: '', messageUntil: 0, playerShake: 0, muted: false,
  deckOpen: false, stats: null, sfx,
  enemyPos(e) {
    const list = G.combat ? G.combat.enemies : [e];
    const i = Math.max(0, list.indexOf(e));
    if (list.length === 1) return { x: 952, y: e.boss ? 158 : 154 };
    if (list.length === 2) return { x: 828 + i * 248, y: 154 };
    return { x: 742 + i * 216, y: 154 };
  },
  availableNodes() {
    if (!G.currentNode) return [];
    return G.currentNode.next.slice();
  },
  onCombatEnd(won) { onCombatEnd(won); },
};

function say(msg, seconds = 2.6) {
  G.message = msg;
  G.messageUntil = performance.now() / 1000 + seconds;
  if (statusEl) statusEl.textContent = msg;
}

function newRun(seed) {
  G.seed = seed >>> 0;
  G.rng = makeRng(G.seed);
  G.hp = 72; G.maxHp = 72; G.gold = 60;
  G.deck = STARTER_DECK.map((id) => ({ id, up: false }));
  G.keepsakes = [];
  G.map = generateMap(G.rng);
  G.currentNodeId = G.map.startId;
  G.currentNode = G.map.byId[G.currentNodeId];
  G.combat = null; G.reward = null; G.deckOpen = false;
  G.floaters = [];
  G.stats = { rooms: 0, fights: 0, kills: 0, cardsPlayed: 0 };
  G.screen = 'map';
  say('Choose your first room on the night line.');
}

function enterNode(nodeId) {
  const node = G.map.byId[nodeId];
  if (!node || !G.availableNodes().includes(nodeId)) return;
  G.currentNodeId = nodeId;
  G.currentNode = node;
  node.done = true;
  G.stats.rooms += 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(G, node.type);
    G.screen = 'combat';
    sfx.whistle();
  } else if (node.type === 'rest') {
    G.restMode = 'choose';
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    G.shop = shopStock(G.rng, rollRewardCards);
    G.shopMode = 'buy';
    G.screen = 'shop';
  } else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.screen = 'event';
  }
}

function onCombatEnd(won) {
  const type = G.combat.nodeType;
  if (!won) {
    G.screen = 'lose';
    sfx.lose();
    return;
  }
  G.stats.fights += 1;
  if (type === 'boss') {
    G.screen = 'win';
    sfx.win();
    return;
  }
  if (G.keepsakes.includes('bell')) G.hp = Math.min(G.maxHp, G.hp + 4);
  let gold = type === 'elite' ? G.rng.int(55, 75) : G.rng.int(18, 32);
  if (G.keepsakes.includes('ledger')) gold = Math.round(gold * 1.4);
  G.gold += gold;
  sfx.coin();
  if (type === 'elite') {
    const pool = Object.keys(KEEPSAKES).filter((k) => !G.keepsakes.includes(k));
    G.reward = {
      title: '♛ ELITE DERAILED', keepsakes: G.rng.sample(pool, Math.min(2, pool.length)),
      subtitle: `+${gold} gold. Take a keepsake from the wreck:`,
    };
  } else {
    G.reward = {
      title: '⚔ TRACK CLEARED', cards: rollRewardCards(G.rng, 3),
      subtitle: `+${gold} gold. Couple a new car to your deck, or skip:`,
    };
  }
  G.screen = 'reward';
}

function afterReward() {
  G.reward = null;
  G.screen = 'map';
  say('Back to the night line. Choose the next room.');
}

function applyEvent(kind) {
  if (kind === 'coins') { G.gold += 45; G.hp = Math.max(1, G.hp - 6); say('+45 gold. The memory is gone; the coins stay warm.'); }
  else if (kind === 'heal') { G.hp = Math.min(G.maxHp, G.hp + 8); say('It nods, and the carriage feels warmer. +8 HP.'); }
  else if (kind === 'card') {
    const inst = rollRewardCards(G.rng, 1)[0];
    G.deck.push(inst);
    say(`Inside: ${CARDS[inst.id].name}, coupled to your deck.`);
  } else if (kind === 'gold30') { G.gold += 30; say('+30 gold, and somebody else\'s wedding photos.'); }
  else if (kind === 'maxhp') { G.maxHp += 6; G.hp += 6; say('+6 max HP. The boards all read 00:01 now.'); }
  else if (kind === 'upgrade') {
    const candidates = G.deck.filter((c) => !c.up);
    if (candidates.length) {
      const inst = G.rng.pick(candidates);
      inst.up = true;
      say(`${CARDS[inst.id].name} refitted to ${CARDS[inst.id].name}+.`);
    }
  }
  sfx.coin();
  G.screen = 'map';
}

const actions = {
  start() { newRun(G.seed || ((Math.random() * 1e9) | 0)); },
  restart() { newRun((Math.random() * 1e9) | 0); say(`New run. Seed ${G.seed}.`); },
  mute() { G.muted = toggleMute(); say(G.muted ? 'Sound off.' : 'Sound on.'); },
  deck() { G.deckOpen = true; },
  closeDeck() { G.deckOpen = false; },
  node(id) { enterNode(id); },
  card(i) {
    const c = G.combat;
    if (!c || c.over) return;
    const inst = c.hand[i];
    if (!inst) return;
    if (CARDS[inst.id].cost > c.energy) { say('Not enough Steam for that car.'); return; }
    if (needsTarget(inst) && aliveEnemies(G).length > 1) {
      c.selected = c.selected === i ? -1 : i;
      sfx.card();
    } else {
      const target = c.enemies.findIndex((e) => !e.dead);
      playCard(G, i, target);
    }
  },
  enemy(i) {
    const c = G.combat;
    if (c && c.selected >= 0) playCard(G, c.selected, i);
  },
  endTurn() { endTurn(G); },
  rewardCard(i) {
    const inst = G.reward.cards[i];
    G.deck.push({ ...inst });
    say(`${CARDS[inst.id].name} coupled to your deck (${G.deck.length} cars).`);
    sfx.couple();
    afterReward();
  },
  skipReward() { say('You roll on, deck unchanged.'); afterReward(); },
  keepsake(k) {
    G.keepsakes.push(k);
    if (k === 'cab') { G.maxHp += 8; G.hp = Math.min(G.maxHp, G.hp + 8); }
    say(`${KEEPSAKES[k].name}: ${KEEPSAKES[k].text}`);
    sfx.whistle();
    afterReward();
  },
  restHeal() {
    const amount = Math.round(G.maxHp * 0.3);
    G.hp = Math.min(G.maxHp, G.hp + amount);
    say(`Patched up. +${amount} HP.`);
    G.screen = 'map';
  },
  restUpgrade() {
    const idx = G.deck.map((c, i) => i).filter((i) => !G.deck[i].up);
    G.restChoices = G.rng.sample(idx, Math.min(6, idx.length));
    G.restMode = 'upgrade';
  },
  restBack() { G.restMode = 'choose'; },
  upgradeCard(deckIdx) {
    G.deck[deckIdx].up = true;
    say(`${CARDS[G.deck[deckIdx].id].name} refitted.`);
    sfx.couple();
    G.screen = 'map';
  },
  buyCard(i) {
    const item = G.shop[i];
    if (!item || item.sold || G.gold < item.price) return;
    G.gold -= item.price;
    item.sold = true;
    G.deck.push({ ...item.inst });
    say(`Bought ${CARDS[item.inst.id].name}.`);
    sfx.coin();
  },
  buyHeal() {
    if (G.gold < 50 || G.hp >= G.maxHp) return;
    G.gold -= 50;
    G.hp = Math.min(G.maxHp, G.hp + 20);
    say('A bowl of something hot. +20 HP.');
    sfx.coin();
  },
  shopRemove() { G.shopMode = 'remove'; },
  shopBack() { G.shopMode = 'buy'; },
  removeCard(i) {
    if (G.gold < 60) return;
    const [gone] = G.deck.splice(i, 1);
    G.gold -= 60;
    say(`${CARDS[gone.id].name} scrapped for parts.`);
    G.shopMode = 'buy';
  },
  leaveNode() { G.screen = 'map'; },
  eventOption(i) { applyEvent(G.event.options[i].apply); },
};

// ---- Input: mouse (scaled to the 1280x480 stage) and keyboard. ----
function stagePos(ev) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 480);
  const ox = (rect.width - 1280 * scale) / 2;
  const oy = (rect.height - 480 * scale) / 2;
  return { x: (ev.clientX - rect.left - ox) / scale, y: (ev.clientY - rect.top - oy) / scale };
}

canvas.addEventListener('pointermove', (ev) => { G.mouse = stagePos(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  G.mouse = stagePos(ev);
  const hit = G.hits.slice().reverse().find((h) =>
    G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h);
  if (hit && actions[hit.action]) actions[hit.action](hit.data);
});
canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  if (G.combat) G.combat.selected = -1;
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'd') { G.deckOpen = !G.deckOpen; return; }
  if (G.deckOpen) { if (key === 'escape') G.deckOpen = false; return; }
  if (key === 'r' && (G.screen === 'win' || G.screen === 'lose')) { actions.restart(); return; }
  if (G.screen === 'title' && (key === 'enter' || key === ' ')) { ev.preventDefault(); actions.start(); return; }
  if (G.screen === 'combat') {
    if (key === ' ' || key === 'e') { ev.preventDefault(); actions.endTurn(); }
    else if (key === 'escape' && G.combat) G.combat.selected = -1;
    else if (/^[1-9]$/.test(key)) actions.card(Number(key) - 1);
    else if ((key === 'enter' || key === 'tab') && G.combat.selected >= 0) {
      ev.preventDefault();
      const alive = G.combat.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
      const cur = alive.indexOf(G.combat.targetIdx);
      G.combat.targetIdx = alive[(cur + 1) % alive.length];
      playCard(G, G.combat.selected, G.combat.targetIdx);
    }
  } else if (G.screen === 'map') {
    const avail = G.availableNodes();
    if (/^[1-9]$/.test(key) && avail[Number(key) - 1] !== undefined) enterNode(avail[Number(key) - 1]);
  } else if (G.screen === 'reward') {
    if (/^[1-3]$/.test(key) && G.reward.cards) actions.rewardCard(Number(key) - 1);
    else if (key === 's' && G.reward.cards) actions.skipReward();
    else if (/^[1-2]$/.test(key) && G.reward.keepsakes) actions.keepsake(G.reward.keepsakes[Number(key) - 1]);
  } else if (G.screen === 'rest') {
    if (key === '1') actions.restHeal();
    else if (key === '2') actions.restUpgrade();
    else if (key === 'escape' && G.restMode === 'upgrade') actions.restBack();
  } else if (G.screen === 'shop' && key === 'escape') {
    if (G.shopMode === 'remove') actions.shopBack(); else actions.leaveNode();
  } else if (G.screen === 'event' && /^[1-2]$/.test(key)) {
    actions.eventOption(Number(key) - 1);
  }
});

// ---- Screenshot staging: ?shot=combat|map|reward|boss builds a real mid-run state. ----
function stageShot(name) {
  newRun(20261212);
  G.message = '';
  // Walk two rooms in so the map shows a road already travelled.
  const first = G.availableNodes()[0];
  G.currentNodeId = first; G.currentNode = G.map.byId[first]; G.currentNode.done = true;
  G.deck.push({ id: 'coupler', up: true }, { id: 'grease', up: false }, { id: 'derail', up: false });
  G.keepsakes = ['whistle', 'grease'];
  G.gold = 137; G.hp = 54;
  if (name === 'map') { G.screen = 'map'; return; }
  if (name === 'reward') {
    G.reward = {
      title: '⚔ TRACK CLEARED',
      cards: [{ id: 'freight', up: false }, { id: 'vault', up: false }, { id: 'avalanche', up: false }],
      subtitle: '+27 gold. Couple a new car to your deck, or skip:',
    };
    G.screen = 'reward';
    return;
  }
  const node = G.map.nodes.find((n) => n.type === (name === 'boss' ? 'boss' : 'battle') && n.floor >= 3)
    || G.map.nodes.find((n) => n.type === 'boss');
  G.currentNode = node; G.currentNodeId = node.id;
  startCombat(G, name === 'boss' ? 'boss' : 'battle');
  const c = G.combat;
  if (name === 'combat') {
    // Stage a two-enemy yard fight so both intents read in the cover shot.
    c.enemies = [spawnEnemy(G.rng, 'wraith', 3), spawnEnemy(G.rng, 'imp', 3)];
    c.enemies[0].intent = { kind: 'attack', dmg: 10 };
    c.enemies[1].intent = { kind: 'attack', dmg: 6, hits: 2 };
  }
  if (name === 'boss' && c.enemies[0]) c.enemies[0].intent = { kind: 'attack', dmg: 9, hits: 3 };
  c.hand = [
    { id: 'coupler', up: true }, { id: 'brake', up: false }, { id: 'grease', up: false },
    { id: 'ticket', up: false }, { id: 'plating', up: false },
  ];
  c.chain = ['strike', 'guard', 'trick'];
  c.momentum = 3;
  c.energy = 2; c.plating = 11; c.turn = 3;
  c.log = ['Whistle Shriek exposed the whole yard.', 'Coupled! Momentum 3 — numbers fatten.'];
  if (c.enemies[0]) { c.enemies[0].rust = 4; c.enemies[0].exposed = 1; c.enemies[0].hp = Math.round(c.enemies[0].maxHp * 0.62); }
  if (c.enemies[1]) { c.enemies[1].plating = 8; c.enemies[1].hp = Math.round(c.enemies[1].maxHp * 0.8); }
  G.screen = 'combat';
  G.message = '';
}

// ---- Boot and frame loop. ----
const seedParam = params.get('seed');
G.seed = seedParam ? seedFromText(seedParam) : (20261212 >>> 0);
G.rng = makeRng(G.seed);
G.deck = STARTER_DECK.map((id) => ({ id, up: false }));
G.stats = { rooms: 0, fights: 0, kills: 0, cardsPlayed: 0 };
G.map = generateMap(makeRng(G.seed));
G.currentNode = G.map.byId[G.map.startId];
G.currentNodeId = G.map.startId;
const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;
  // Fit the 1280x480 stage into the window, letterboxed.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== innerWidth * dpr || canvas.height !== innerHeight * dpr) {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  }
  const scale = Math.min(canvas.width / 1280, canvas.height / 480);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0e1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - 1280 * scale) / 2, (canvas.height - 480 * scale) / 2);

  G.hits = [];
  if (G.playerShake > 0) G.playerShake = Math.max(0, G.playerShake - dt);
  if (G.combat) for (const e of G.combat.enemies) {
    if (e.shake > 0) e.shake = Math.max(0, e.shake - dt);
    if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
  }
  G.floaters = G.floaters.filter((f) => (f.age += dt) < f.life);
  if (G.message && time > G.messageUntil) G.message = '';

  if (G.screen === 'title') R.drawTitle(G, ctx, time);
  else if (G.screen === 'map') R.drawMap(G, ctx, time);
  else if (G.screen === 'combat') R.drawCombat(G, ctx, time);
  else if (G.screen === 'reward') R.drawReward(G, ctx, time);
  else if (G.screen === 'rest') R.drawRest(G, ctx, time);
  else if (G.screen === 'shop') R.drawShop(G, ctx, time);
  else if (G.screen === 'event') R.drawEvent(G, ctx, time);
  else if (G.screen === 'win') R.drawEnd(G, ctx, time, true);
  else if (G.screen === 'lose') R.drawEnd(G, ctx, time, false);
  if (G.deckOpen) R.drawDeckOverlay(G, ctx);
  R.drawFloaters(G, ctx);
  R.drawMessage(G, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
