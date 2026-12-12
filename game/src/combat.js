// Combat rules: steam, hand, coupling Momentum, intents, statuses, win/lose.
// The signature rule: cards you play couple onto the train as cars. Playing a card
// whose type differs from the previous car gains +1 Momentum (max 5); every point
// of Momentum adds +2 to damage and Plating numbers. Repeating a type stalls it.
import { CARDS, cardFx, cardName } from './cards.js';
import { ENCOUNTERS, spawnEnemy } from './enemies.js';

export const MAX_MOMENTUM = 5;

export function log(G, text) {
  G.combat.log.push(text);
  if (G.combat.log.length > 4) G.combat.log.shift();
}

export function floater(G, x, y, text, color = '#ffd94d', big = false) {
  G.floaters.push({ x, y, text, color, big, age: 0, life: 1.15 });
}

export function startCombat(G, nodeType) {
  const floor = G.currentNode ? G.currentNode.floor : 0;
  let kinds;
  if (nodeType === 'boss') kinds = ENCOUNTERS.boss[0];
  else if (nodeType === 'elite') kinds = ENCOUNTERS.elite[0];
  else {
    const band = floor <= 1 ? 'early' : floor <= 4 ? 'mid' : 'late';
    kinds = G.rng.pick(ENCOUNTERS[band]);
  }
  const has = (k) => G.keepsakes.includes(k);
  G.combat = {
    nodeType, floor,
    enemies: kinds.map((k) => spawnEnemy(G.rng, k, floor)),
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 0,
    plating: has('mirror') ? 9 : 0, keepPlating: false,
    momentum: has('grease') ? 2 : 0, chain: [],
    strength: 0, weak: 0, exposed: 0,
    firstStrikeUsed: false, selected: -1, targetIdx: 0,
    log: [], over: false,
  };
  for (const e of G.combat.enemies) rollIntent(G, e);
  startPlayerTurn(G, true);
  log(G, nodeType === 'boss' ? 'The Conductor Prime checks your ticket. It is punched through.' :
    nodeType === 'elite' ? 'The Boiler Baron blocks the track!' : 'Something haunts this stretch of track.');
}

export function rollIntent(G, enemy) {
  enemy.intent = { ...enemy.pattern[enemy.step % enemy.pattern.length] };
  enemy.step += 1;
  if (enemy.intent.kind === 'attack') {
    enemy.intent.dmg += enemy.strength + Math.floor(G.combat.floor / 2);
    if (enemy.weak > 0) enemy.intent.dmg = Math.floor(enemy.intent.dmg * 0.75);
  }
}

function drawCards(G, n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = G.rng.shuffle(c.discardPile);
      c.discardPile = [];
      log(G, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 9) c.hand.push(c.drawPile.pop());
  }
}

export function startPlayerTurn(G, first = false) {
  const c = G.combat;
  c.turn += 1;
  c.energy = c.maxEnergy + (first && G.keepsakes.includes('whistle') ? 1 : 0);
  if (!c.keepPlating) c.plating = first ? c.plating : 0;
  c.keepPlating = false;
  c.chain = [];
  if (!first) c.momentum = Math.max(0, c.momentum - 1); // Momentum cools between turns
  drawCards(G, first && G.keepsakes.includes('coal') ? 6 : 5);
  c.selected = -1;
}

export function aliveEnemies(G) { return G.combat.enemies.filter((e) => !e.dead); }

export function needsTarget(inst) {
  const fx = cardFx(inst);
  return !fx.all && (fx.dmg || fx.rust || fx.exposed || fx.weak);
}

export function damageEnemy(G, enemy, raw, x, y) {
  if (enemy.dead) return;
  let dmg = raw;
  if (enemy.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.plating, dmg);
  enemy.plating -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  enemy.shake = 0.35; enemy.flash = 0.25;
  floater(G, x, y, blocked && !dmg ? `⛨ ${blocked}` : `-${dmg}`, dmg >= 15 ? '#ff5a4d' : '#ffd94d', dmg >= 15);
  G.sfx.hit();
  if (enemy.hp <= 0) {
    enemy.dead = true; enemy.hp = 0;
    floater(G, x, y - 34, 'DERAILED!', '#7fd08a', true);
    log(G, `${enemy.name} is derailed.`);
    G.stats.kills += 1;
  }
}

export function damagePlayer(G, raw, source) {
  const c = G.combat;
  let dmg = raw;
  if (c.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.plating, dmg);
  c.plating -= blocked;
  dmg -= blocked;
  G.hp -= dmg;
  G.playerShake = 0.35;
  floater(G, 190, 150, dmg > 0 ? `-${dmg} HP` : '⛨ BLOCKED', dmg > 0 ? '#ff5a4d' : '#4d9de0', dmg >= 12);
  if (dmg > 0) G.sfx.hurt(); else G.sfx.block();
  log(G, `${source} hits for ${raw}${blocked ? ` (${blocked} soaked by Plating)` : ''}.`);
}

// Play hand[handIdx] at enemies[targetIdx]. Returns true if it resolved.
export function playCard(G, handIdx, targetIdx) {
  const c = G.combat;
  const inst = c.hand[handIdx];
  if (!inst || c.over) return false;
  const def = CARDS[inst.id];
  if (def.cost > c.energy) { log(G, 'Not enough Steam.'); return false; }
  const fx = cardFx(inst);
  const target = c.enemies[targetIdx] && !c.enemies[targetIdx].dead
    ? c.enemies[targetIdx] : aliveEnemies(G)[0];
  if (needsTarget(inst) && !target) return false;

  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  c.selected = -1;

  // Coupling: alternating types stokes Momentum before this card's numbers land.
  const prev = c.chain[c.chain.length - 1];
  if (prev && prev !== def.type && c.momentum < MAX_MOMENTUM) {
    c.momentum += 1;
    floater(G, 640, 238, `COUPLED! Momentum ${c.momentum}`, '#7fd08a', true);
    G.sfx.couple();
  } else {
    G.sfx.card();
  }
  c.chain.push(def.type);
  const bonus = c.momentum * 2;

  const pos = (e) => G.enemyPos(e);
  if (fx.momentum) c.momentum = Math.min(MAX_MOMENTUM, c.momentum + fx.momentum);
  if (fx.strength) { c.strength += fx.strength; floater(G, 190, 120, `+${fx.strength} STR`, '#e8b93e'); }
  if (fx.block) {
    const amount = fx.block + bonus;
    c.plating += amount;
    floater(G, 190, 150, `+${amount} ⛨`, '#4d9de0');
    G.sfx.block();
  }
  if (fx.platingKeep) c.keepPlating = true;
  if (fx.heal) { G.hp = Math.min(G.maxHp, G.hp + fx.heal); floater(G, 190, 180, `+${fx.heal} HP`, '#7fd08a'); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.selfDmg) { G.hp -= fx.selfDmg; floater(G, 190, 150, `-${fx.selfDmg} HP`, '#ff5a4d'); }

  const targets = fx.all ? aliveEnemies(G) : (target ? [target] : []);
  if (fx.dmg) {
    let per = fx.dmg + bonus + c.strength;
    if (fx.momentumHit) per += c.momentum * 3;
    if (def.type === 'strike' && !c.firstStrikeUsed && G.keepsakes.includes('punch')) per += 5;
    if (def.type === 'strike') c.firstStrikeUsed = true;
    if (c.weak > 0) per = Math.floor(per * 0.75);
    for (const e of targets) {
      const p = pos(e);
      for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(G, e, per, p.x, p.y - 70 - h * 22);
    }
  }
  for (const e of targets) {
    const p = pos(e);
    if (fx.rust) { e.rust += fx.rust; floater(G, p.x, p.y - 96, `Rust ${e.rust}`, '#e07a4d'); }
    if (fx.exposed) { e.exposed += fx.exposed; floater(G, p.x, p.y - 96, `Exposed ${e.exposed}`, '#b48fe0'); }
    if (fx.weak) { e.weak += fx.weak; floater(G, p.x, p.y - 96, `Weak ${e.weak}`, '#8fa3bf'); }
  }
  if (fx.draw) drawCards(G, fx.draw);
  log(G, `Played ${cardName(inst)}${c.momentum ? ` at Momentum ${c.momentum}` : ''}.`);
  G.stats.cardsPlayed += 1;

  if (fx.exhaust) c.exhaustPile.push(inst); else c.discardPile.push(inst);
  checkCombatEnd(G);
  return true;
}

export function endTurn(G) {
  const c = G.combat;
  if (!c || c.over) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  G.sfx.turn();

  // Enemies act on their shown intents; Rust bites first.
  for (const e of c.enemies) {
    if (e.dead) continue;
    const p = G.enemyPos(e);
    if (e.rust > 0) {
      e.hp -= e.rust;
      floater(G, p.x, p.y - 80, `Rust -${e.rust}`, '#e07a4d');
      e.rust = Math.max(0, e.rust - 1);
      if (e.hp <= 0) { e.dead = true; e.hp = 0; log(G, `${e.name} rusts through and collapses.`); G.stats.kills += 1; continue; }
    }
    const intent = e.intent;
    if (!intent) continue;
    if (intent.kind === 'attack') {
      for (let h = 0; h < (intent.hits || 1); h++) damagePlayer(G, intent.dmg, e.name);
    } else if (intent.kind === 'guard') {
      e.plating += intent.amount;
      floater(G, p.x, p.y - 80, `+${intent.amount} ⛨`, '#4d9de0');
      log(G, `${e.name} plates up (+${intent.amount}).`);
    } else if (intent.kind === 'buff') {
      e.strength += intent.amount;
      floater(G, p.x, p.y - 80, `+${intent.amount} STR`, '#e8b93e', true);
      log(G, `${e.name} stokes itself (+${intent.amount} Strength).`);
    } else if (intent.kind === 'curse') {
      c.weak += intent.amount;
      floater(G, 190, 150, 'WEAKENED', '#b48fe0', true);
      log(G, `${e.name} curses your boiler: Weak ${c.weak}.`);
    } else if (intent.kind === 'expose') {
      c.exposed += intent.amount;
      floater(G, 190, 150, 'EXPOSED', '#b48fe0', true);
      log(G, `${e.name} marks your cab: Exposed ${c.exposed}.`);
    }
    if (e.exposed > 0) e.exposed -= 1;
    if (e.weak > 0) e.weak -= 1;
    e.plating = intent.kind === 'guard' ? e.plating : e.plating;
    rollIntent(G, e);
    if (G.hp <= 0) break;
  }
  if (c.weak > 0) c.weak -= 1;
  if (c.exposed > 0) c.exposed -= 1;
  if (checkCombatEnd(G)) return;
  startPlayerTurn(G);
  log(G, `Turn ${c.turn}. Read the intents, then couple your cars.`);
}

export function checkCombatEnd(G) {
  const c = G.combat;
  if (!c || c.over) return true;
  if (G.hp <= 0) {
    G.hp = 0; c.over = true;
    G.onCombatEnd(false);
    return true;
  }
  if (aliveEnemies(G).length === 0) {
    c.over = true;
    G.onCombatEnd(true);
    return true;
  }
  return false;
}
