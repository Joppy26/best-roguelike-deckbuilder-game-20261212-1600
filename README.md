# Midnight Freight — best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Joppy26/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Joppy26/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Midnight Freight** is a roguelike deckbuilder about driving a ghost freight train down the night line. Every card you play couples onto your train as a car, shown in the coupled-cars strip above your hand. Alternate **Strike**, **Guard** and **Trick** cards to build **Momentum** — each point adds +2 to your damage and Plating numbers — while repeating a type stalls the train. Read enemy intents, choose your track room by room on the rail map (yard fights, elites, repair sheds, night markets, strange signals), draft new cars after every fight, collect keepsakes from elites, and derail the **Conductor Prime** at the end of the line.

Entered in the make.fun competition: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no dependencies, no network requests: `game/index.html` plus its ES modules under `game/src/` are the whole game, all art drawn with canvas paths and all sound synthesized with WebAudio. Add `?seed=anything` for a reproducible run.

## Controls

- **Mouse:** click a card to play it (click an enemy to target when asked), click rooms on the map, click buttons.
- **Keys 1-9:** play the card in that hand slot; **Enter** confirms a target.
- **Space / E:** end turn. **D:** deck view. **Esc:** cancel targeting / leave.
- **1-3** pick rewards and rooms, **S** skips a reward, **R** starts a new run after a win or derailment.

## The run

Eight rooms of branching track end at the boss. You start with 72 HP, 60 gold and an 11-car starter deck; Steam (3 per turn) pays for cards, Plating soaks hits, Rust eats enemies over time, Exposed makes them take half again as much damage, and Weak blunts their attacks. Elites guard keepsakes that bend the rules (extra Steam, starting Momentum, a bell that heals after fights...). Repair sheds heal or refit a card, markets sell cars and scrap the ones you regret, and strange signals offer bargains. Win and the Prime punches his own ticket; lose and the yard keeps another train.

## Layout

- `game/src/main.js` — boot, run state, input, screen routing, screenshot staging
- `game/src/combat.js` — Steam, hand, coupling Momentum, intents, statuses
- `game/src/cards.js` — the 31-card pool and reward rolls
- `game/src/enemies.js` — yard spirits and their intent patterns
- `game/src/run.js` — rail map generation, keepsakes, events, shop stock
- `game/src/render.js` — every screen and its click targets
- `game/src/art.js` — all canvas art: locomotive, enemies, cards, backdrop
- `game/src/audio.js`, `game/src/rng.js` — synthesized sound, seeded RNG
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=cdbpxsta&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
