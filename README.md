# Comet Courier

A 2D canvas arcade game: pilot a little courier skiff under a night sky, catch falling
star-parcels in three colours, and deliver each one to the matching coloured dock on
the screen's edge. Same-colour deliveries in a row build a combo multiplier; golden
comets are worth 5x but fall fast; meteor shards and dropped parcels cost a life.
Wind gusts shove parcels sideways, waves get faster and denser, and power-ups —
Shield, Magnet, Slow-Time, Extra Hold — drop from time to time.

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jrdrwn/comet-courier-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jrdrwn/comet-courier-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network —
the game is plain static files under `game/`, and all sound is synthesised in code.

## Controls

- **Move** — Arrow keys / WASD, or move the mouse (the skiff follows it)
- **Deliver** — `Space` beside a matching dock, or click the dock
- **Pause** — `P`
- **Mute** — `M`
- **Restart** — `R` (instant, from anywhere)

## Rules in short

- Catch parcels in your hold (max 3). Deliver each to the dock of the same colour:
  amber and violet on the left edge, teal on the right.
- Consecutive same-colour deliveries raise the combo multiplier, up to 5x.
- Golden comets score 5x. A dead-centre catch pays a perfect bonus; a meteor that
  whizzes past pays a near-miss bonus.
- A meteor hit or a parcel hitting the ground costs one of your 3 lives. A shield
  eats one hit for free.
- Finish a wave's quota to earn a wave bonus and move on — each wave is faster.

<sub>Entered on [make.fun](https://make.fun/?ref=jrdrwn&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
