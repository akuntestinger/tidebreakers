[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuntestinger/tidebreakers/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuntestinger/tidebreakers/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# TIDEBREAKERS — Hold the Broken Causeway

A complete turn-based tactics game in the browser. A storm drowned the causeway
to the lighthouse, and the tide brought back the drowned as **Husks**. Lead five
lighthouse crew across three causeway maps, defeat every Husk, and relight the
beacon — but mind the Drowned Captain on the Beacon Steps.

## How to play

- **Goal:** defeat all Husks on each of the 3 maps. Lose if all crew fall.
- **Turn order:** units act one by one in the initiative ribbon at the top —
  crew and Husks interleaved, re-rolled every round.
- **Your activation:** move once + act once, in any order. Blue tiles are
  movement, red corner-brackets are attack range.
- **Damage preview:** hover a Husk to see damage, hit chance and the full
  arithmetic (`90 base −30 reef cover +10 high ground = 70%`) before you
  click to confirm. Misses tell you why.
- **Combos:** Sela **Soaks** Husks so Pip's **Shock** chains through them;
  Pip coats tiles in **Oil** for Ivo to **Ignite**; Mara **Shoves** and Sela
  **Pulls** Husks into the shallows to drown; Wren **Marks** targets so the
  whole crew crits them.
- **Terrain:** high ground (+10% hit, +1 range), reef cover (−30% to be hit),
  shallows (slow, soaks, drowns the pushed), oil slicks, burning tiles,
  deep water only Wren can fly over.
- **Threat check:** hover any Husk to see its move + range threat zone.
- **Controls:** mouse click/hover; arrows or WASD move the cursor, Enter
  confirms, Tab inspects crew, 1–3 pick abilities, Space ends the turn,
  H help, M mute, R restarts the map.

The crew: Mara the Anchor Warden, Ivo the Lantern Arbalist, Sela the
Tidecaller, Pip the Spark Sapper, and Wren the Gull Scout. The Husks:
Brutes, Skitters, Spitters, and the Drowned Captain, who drags crew with his
harpoon and summons a Skitter when wounded.

## Run it

Static files, no build step, no network requests. Serve the `game/` folder
with any static server and open it in a desktop browser, for example:

```sh
python3 -m http.server 8080 --directory game
# then open the local address it prints
```

Add `?shot=1` … `?shot=4` to the address to stage the four screenshot scenes.

## Hand-in program

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` using
`buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/` — one module per job: config, maps, units, state, pathfinding,
  combat, abilities, ai, render-board, render-units, render-ui, animation,
  audio (procedural WebAudio, no audio files), input, shots, main
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the competition kit library, unchanged

All art is procedural canvas vector drawing; all sound is synthesized.
Original game, names, and fiction.
