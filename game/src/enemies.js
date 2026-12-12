// Enemies of the night line: yard spirits with readable, patterned intents.
// Intent kinds: attack (dmg x hits), guard (gain plating), buff (strength),
// curse (player Weak), expose (player Exposed), summon is boss-only flavour via buff.
export const ENEMIES = {
  husk: {
    name: 'Brakeman Husk', hp: [30, 38], scale: 1.0, hue: '#8fa3bf',
    pattern: [
      { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 9 }, { kind: 'guard', amount: 8 },
      { kind: 'attack', dmg: 6, hits: 2 },
    ],
  },
  imp: {
    name: 'Boiler Imp', hp: [24, 30], scale: 0.85, hue: '#e07a4d',
    pattern: [
      { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'buff', amount: 2 }, { kind: 'attack', dmg: 8 },
      { kind: 'attack', dmg: 5, hits: 3 },
    ],
  },
  signalman: {
    name: 'Signalman Shade', hp: [34, 42], scale: 1.0, hue: '#7fd08a',
    pattern: [
      { kind: 'expose', amount: 1 }, { kind: 'attack', dmg: 11 }, { kind: 'guard', amount: 10 },
      { kind: 'attack', dmg: 13 },
    ],
  },
  golem: {
    name: 'Coal Golem', hp: [52, 64], scale: 1.15, hue: '#5a5f73',
    pattern: [
      { kind: 'guard', amount: 12 }, { kind: 'attack', dmg: 14 }, { kind: 'attack', dmg: 8, hits: 2 },
      { kind: 'buff', amount: 3 },
    ],
  },
  wraith: {
    name: 'Ticket Wraith', hp: [36, 44], scale: 1.0, hue: '#b48fe0',
    pattern: [
      { kind: 'curse', amount: 1 }, { kind: 'attack', dmg: 10 }, { kind: 'attack', dmg: 7, hits: 2 },
      { kind: 'guard', amount: 9 },
    ],
  },
  porter: {
    name: 'Headless Porter', hp: [44, 54], scale: 1.1, hue: '#d0c07f',
    pattern: [
      { kind: 'attack', dmg: 12 }, { kind: 'attack', dmg: 6, hits: 3 }, { kind: 'guard', amount: 11 },
      { kind: 'attack', dmg: 16 },
    ],
  },
  baron: {
    name: 'The Boiler Baron', hp: [90, 98], scale: 1.28, hue: '#e0524d', elite: true,
    pattern: [
      { kind: 'attack', dmg: 13 }, { kind: 'buff', amount: 3 }, { kind: 'attack', dmg: 8, hits: 3 },
      { kind: 'guard', amount: 16 }, { kind: 'attack', dmg: 20 },
    ],
  },
  prime: {
    name: 'CONDUCTOR PRIME', hp: [138, 138], scale: 1.22, hue: '#ffd94d', boss: true,
    pattern: [
      { kind: 'expose', amount: 1 }, { kind: 'attack', dmg: 15 }, { kind: 'attack', dmg: 9, hits: 3 },
      { kind: 'buff', amount: 3 }, { kind: 'guard', amount: 20 }, { kind: 'attack', dmg: 24 },
    ],
  },
};

export const ENCOUNTERS = {
  early: [['husk'], ['imp', 'imp'], ['husk', 'imp'], ['signalman']],
  mid: [['wraith', 'imp'], ['golem'], ['porter', 'imp'], ['signalman', 'husk'], ['wraith', 'wraith']],
  late: [['golem', 'imp'], ['porter', 'signalman'], ['golem', 'wraith'], ['porter', 'porter']],
  elite: [['baron']],
  boss: [['prime']],
};

export function spawnEnemy(rng, kind, floor) {
  const def = ENEMIES[kind];
  const scaleHp = def.boss || def.elite ? 1 : 1 + floor * 0.06;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scaleHp);
  return {
    kind, name: def.name, hue: def.hue, scale: def.scale,
    hp, maxHp: hp, plating: 0, strength: 0,
    rust: 0, exposed: 0, weak: 0,
    pattern: def.pattern, step: rng.int(0, def.pattern.length - 1),
    intent: null, shake: 0, flash: 0, dead: false, elite: !!def.elite, boss: !!def.boss,
  };
}

export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return intent.hits > 1 ? `⚔ ${intent.dmg}×${intent.hits}` : `⚔ ${intent.dmg}`;
    case 'guard': return `⛨ +${intent.amount}`;
    case 'buff': return `▲ +${intent.amount} STR`;
    case 'curse': return '✦ Weak you';
    case 'expose': return '✦ Expose you';
    default: return intent.kind;
  }
}
