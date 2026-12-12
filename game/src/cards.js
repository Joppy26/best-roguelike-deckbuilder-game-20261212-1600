// Card pool for Midnight Freight. Types matter: alternating Strike / Guard / Trick
// as you couple cars onto the train builds Momentum, which fattens every number.
export const TYPE_STYLE = {
  strike: { label: 'STRIKE', color: '#e0524d', dark: '#5e1f22', icon: '⚔' },
  guard: { label: 'GUARD', color: '#4d9de0', dark: '#1d3a5e', icon: '⛨' },
  trick: { label: 'TRICK', color: '#e8b93e', dark: '#5e4712', icon: '✦' },
};

// fx fields: dmg, hits, all, block, draw, energy, rust, exposed, weak, strength,
// heal, momentum, platingKeep, exhaust, selfDmg, gold
export const CARDS = {
  rivet:    { name: 'Rivet Jab', cost: 1, type: 'strike', rarity: 'starter', fx: { dmg: 6 }, text: 'Deal 6 damage.' },
  plating:  { name: 'Iron Plating', cost: 1, type: 'guard', rarity: 'starter', fx: { block: 5 }, text: 'Gain 5 Plating.' },
  shriek:   { name: 'Whistle Shriek', cost: 1, type: 'trick', rarity: 'starter', fx: { dmg: 4, all: true, exposed: 1 }, text: 'Deal 4 to ALL. Apply 1 Exposed.' },
  stoke:    { name: 'Stoke the Boiler', cost: 0, type: 'trick', rarity: 'starter', fx: { momentum: 1, draw: 1, exhaust: true }, text: '+1 Momentum. Draw 1. Exhaust.' },

  coupler:  { name: 'Coupler Slam', cost: 1, type: 'strike', rarity: 'common', fx: { dmg: 8 }, text: 'Deal 8 damage.' },
  brake:    { name: 'Emergency Brake', cost: 1, type: 'guard', rarity: 'common', fx: { block: 8 }, text: 'Gain 8 Plating.' },
  coal:     { name: 'Shovel Coal', cost: 0, type: 'trick', rarity: 'common', fx: { energy: 1, exhaust: true }, text: 'Gain 1 Steam. Exhaust.' },
  timetable:{ name: 'Burn the Timetable', cost: 0, type: 'trick', rarity: 'common', fx: { draw: 2, exhaust: true }, text: 'Draw 2. Exhaust.' },
  rusty:    { name: 'Rusty Spike', cost: 1, type: 'strike', rarity: 'common', fx: { dmg: 5, rust: 3 }, text: 'Deal 5. Apply 3 Rust.' },
  sandbag:  { name: 'Sandbag Car', cost: 1, type: 'guard', rarity: 'common', fx: { block: 6, draw: 1 }, text: 'Gain 6 Plating. Draw 1.' },
  switch:   { name: 'Throw the Switch', cost: 1, type: 'trick', rarity: 'common', fx: { weak: 2, draw: 1 }, text: 'Apply 2 Weak. Draw 1.' },
  piston:   { name: 'Piston Punch', cost: 2, type: 'strike', rarity: 'common', fx: { dmg: 14 }, text: 'Deal 14 damage.' },
  signal:   { name: 'Signal Flare', cost: 1, type: 'trick', rarity: 'common', fx: { exposed: 2, dmg: 3 }, text: 'Deal 3. Apply 2 Exposed.' },
  bulkhead: { name: 'Bulkhead Door', cost: 2, type: 'guard', rarity: 'common', fx: { block: 13 }, text: 'Gain 13 Plating.' },
  ticket:   { name: 'Punch Their Ticket', cost: 1, type: 'strike', rarity: 'common', fx: { dmg: 4, hits: 2 }, text: 'Deal 4 damage twice.' },
  tea:      { name: 'Conductor Tea', cost: 1, type: 'guard', rarity: 'common', fx: { block: 4, heal: 3 }, text: 'Gain 4 Plating. Heal 3.' },

  derail:   { name: 'Derailment', cost: 2, type: 'strike', rarity: 'uncommon', fx: { dmg: 10, all: true, selfDmg: 3 }, text: 'Deal 10 to ALL. Lose 3 HP.' },
  overdrive:{ name: 'Overdrive', cost: 1, type: 'trick', rarity: 'uncommon', fx: { strength: 2 }, text: 'Gain 2 Strength for this fight.' },
  grease:   { name: 'Greased Axles', cost: 1, type: 'trick', rarity: 'uncommon', fx: { momentum: 2, draw: 1 }, text: '+2 Momentum. Draw 1.' },
  vault:    { name: 'Mail Vault', cost: 1, type: 'guard', rarity: 'uncommon', fx: { block: 7, platingKeep: true }, text: 'Gain 7 Plating. Plating stays next turn.' },
  freight:  { name: 'Full Freight', cost: 2, type: 'strike', rarity: 'uncommon', fx: { dmg: 9, momentumHit: true }, text: 'Deal 9, +3 per Momentum.' },
  ghost:    { name: 'Ghost Passenger', cost: 1, type: 'trick', rarity: 'uncommon', fx: { dmg: 7, heal: 4 }, text: 'Deal 7. Heal 4.' },
  corrode:  { name: 'Acid Tanker', cost: 1, type: 'trick', rarity: 'uncommon', fx: { rust: 6 }, text: 'Apply 6 Rust.' },
  caboose:  { name: 'Caboose Guard', cost: 1, type: 'guard', rarity: 'uncommon', fx: { block: 5, energy: 1 }, text: 'Gain 5 Plating. Gain 1 Steam.' },
  express:  { name: 'Express Line', cost: 0, type: 'strike', rarity: 'uncommon', fx: { dmg: 4, draw: 1 }, text: 'Deal 4. Draw 1.' },
  bribe:    { name: 'Bribe the Brakeman', cost: 1, type: 'trick', rarity: 'uncommon', fx: { weak: 2, exposed: 2 }, text: 'Apply 2 Weak and 2 Exposed.' },

  avalanche:{ name: 'Coal Avalanche', cost: 3, type: 'strike', rarity: 'rare', fx: { dmg: 24 }, text: 'Deal 24 damage.' },
  fortress: { name: 'Rolling Fortress', cost: 2, type: 'guard', rarity: 'rare', fx: { block: 18, strength: 1 }, text: 'Gain 18 Plating. Gain 1 Strength.' },
  midnight: { name: 'The Midnight Run', cost: 2, type: 'trick', rarity: 'rare', fx: { draw: 3, energy: 2 }, text: 'Draw 3. Gain 2 Steam.' },
  reaper:   { name: 'Reaper Coupling', cost: 2, type: 'strike', rarity: 'rare', fx: { dmg: 12, rust: 4, heal: 5 }, text: 'Deal 12, apply 4 Rust, heal 5.' },
  perfect:  { name: 'Perfect Coupling', cost: 1, type: 'trick', rarity: 'rare', fx: { momentum: 3, exhaust: true }, text: '+3 Momentum. Exhaust.' },
};

export const STARTER_DECK = ['rivet', 'rivet', 'rivet', 'rivet', 'rivet', 'plating', 'plating', 'plating', 'plating', 'shriek', 'stoke'];

export function cardDef(inst) { return CARDS[inst.id]; }

// Effective numbers for an instance (upgraded cards hit harder / guard thicker).
export function cardFx(inst) {
  const fx = { ...CARDS[inst.id].fx };
  if (inst.up) {
    if (fx.dmg) fx.dmg += 3;
    if (fx.block) fx.block += 3;
    if (fx.rust) fx.rust += 2;
    if (fx.heal) fx.heal += 2;
    if (!fx.dmg && !fx.block && !fx.rust && !fx.heal) fx.draw = (fx.draw || 0) + 1;
  }
  return fx;
}

export function cardName(inst) { return CARDS[inst.id].name + (inst.up ? '+' : ''); }

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}

export function rollRewardCards(rng, count = 3) {
  const pool = rewardPool();
  const weighted = [];
  for (const id of pool) {
    const r = CARDS[id].rarity;
    const w = r === 'rare' ? 1 : r === 'uncommon' ? 3 : 5;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const id = rng.pick(weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => ({ id, up: false }));
}
