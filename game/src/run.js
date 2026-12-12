// Run structure: the rail map of rooms, keepsakes (relics), events and shop stock.
import { CARDS } from './cards.js';
export const NODE_STYLE = {
  battle: { icon: '⚔', label: 'Yard Fight', color: '#e0524d' },
  elite: { icon: '♛', label: 'Elite', color: '#e8b93e' },
  rest: { icon: '✚', label: 'Repair Shed', color: '#7fd08a' },
  shop: { icon: '◉', label: 'Night Market', color: '#4d9de0' },
  event: { icon: '?', label: 'Strange Signal', color: '#b48fe0' },
  boss: { icon: '☠', label: 'CONDUCTOR PRIME', color: '#ffd94d' },
  start: { icon: '⌂', label: 'Departure', color: '#c8d2e8' },
};

export const FLOORS = 8; // columns 0..7, boss in the last

// Branching rail map: 3 lanes, each node links forward to lane-1..lane+1.
export function generateMap(rng) {
  const nodes = [];
  const byId = {};
  let id = 0;
  const add = (floor, lane, type) => {
    const node = { id: id++, floor, lane, type, next: [], done: false };
    nodes.push(node); byId[node.id] = node;
    return node;
  };
  const start = add(-1, 1, 'start'); start.done = true;
  const columns = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const col = [];
    if (floor === FLOORS - 1) {
      col.push(add(floor, 1, 'boss'));
    } else {
      for (let lane = 0; lane < 3; lane++) {
        let type = 'battle';
        if (floor === 2) type = rng.pick(['rest', 'shop', 'event', 'battle']);
        else if (floor === 3) type = rng.pick(['battle', 'battle', 'elite', 'event']);
        else if (floor === 4) type = rng.pick(['battle', 'shop', 'event', 'battle']);
        else if (floor === 5) type = rng.pick(['elite', 'battle', 'battle', 'rest']);
        else if (floor === 6) type = rng.pick(['rest', 'battle', 'shop']);
        col.push(add(floor, lane, type));
      }
      // Guarantee at least one elite and one rest on the road, and never a
      // column of three identical fights past the opening stretch.
      if (floor === 5 && !col.some((n) => n.type === 'elite')) col[rng.int(0, 2)].type = 'elite';
      if (floor === 6 && !col.some((n) => n.type === 'rest')) col[rng.int(0, 2)].type = 'rest';
      if (floor >= 1 && col.every((n) => n.type === 'battle')) {
        col[rng.int(0, 2)].type = rng.pick(['event', 'shop', 'rest', 'elite']);
      }
      if (floor === 1 && !col.some((n) => n.type !== 'battle')) col[1].type = 'event';
    }
    columns.push(col);
  }
  const link = (from, toCol) => {
    const options = toCol.filter((n) => Math.abs(n.lane - from.lane) <= 1);
    const first = rng.pick(options);
    from.next.push(first.id);
    for (const n of options) if (n.id !== first.id && rng.chance(0.45)) from.next.push(n.id);
  };
  link(start, columns[0]);
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    for (const node of columns[floor]) link(node, columns[floor + 1]);
    // No orphan rooms: every node ahead needs a track leading into it.
    for (const target of columns[floor + 1]) {
      if (!columns[floor].some((n) => n.next.includes(target.id))) {
        const donors = columns[floor].filter((n) => Math.abs(n.lane - target.lane) <= 1);
        rng.pick(donors).next.push(target.id);
      }
    }
  }
  return { nodes, byId, startId: start.id };
}

export const KEEPSAKES = {
  whistle: { name: 'Brass Whistle', icon: '♪', text: '+1 Steam on turn 1 of each fight.' },
  cab: { name: 'Padded Cab', icon: '✚', text: '+8 max HP, heal 8 now.' },
  grease: { name: 'Greased Couplers', icon: '⚙', text: 'Start each fight with 2 Momentum.' },
  punch: { name: 'Ticket Punch', icon: '✂', text: 'Your first Strike each fight deals +5.' },
  coal: { name: 'Bottomless Coal Sack', icon: '▣', text: 'Draw 6 cards on turn 1 instead of 5.' },
  mirror: { name: 'Signal Mirror', icon: '◐', text: 'Start each fight with 9 Plating.' },
  bell: { name: 'Station Bell', icon: '♫', text: 'Heal 4 HP after every fight.' },
  ledger: { name: 'Fare Ledger', icon: '▤', text: 'Earn 40% more gold from fights.' },
};

export const EVENTS = [
  {
    title: 'A Passenger With No Face',
    body: 'It offers a fistful of old coins for "one memory of daylight". The coins are warm.',
    options: [
      { label: 'Sell the memory (+45 gold, lose 6 HP)', apply: 'coins' },
      { label: 'Refuse politely (heal 8)', apply: 'heal' },
    ],
  },
  {
    title: 'The Lost Luggage Car',
    body: 'Suitcases stacked to the roof, all ticking at different speeds. One is labelled with your name.',
    options: [
      { label: 'Open yours (gain a random card)', apply: 'card' },
      { label: 'Open a stranger\'s (+30 gold)', apply: 'gold30' },
    ],
  },
  {
    title: 'A Shrine of Timetables',
    body: 'Every departure board shows the same time: 00:00. A slot accepts offerings of steam and resolve.',
    options: [
      { label: 'Offer resolve (+6 max HP)', apply: 'maxhp' },
      { label: 'Study the boards (upgrade a random card)', apply: 'upgrade' },
    ],
  },
];

export function shopStock(rng, rollCards) {
  return rollCards(rng, 3).map((inst) => ({
    inst,
    price: { common: 45, uncommon: 75, rare: 130 }[priceTier(inst)] + rng.int(-5, 10),
    sold: false,
  }));
}

function priceTier(inst) { return CARDS[inst.id].rarity; }
