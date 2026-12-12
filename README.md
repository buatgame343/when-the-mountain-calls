# When the Mountain Calls

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) [![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/buatgame343/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) [![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/buatgame343/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike for the desktop browser, by Arsip Langit Studio.

Nine seeded, connected regions; one `@` adventurer on keyboard turns; exactly one
quest per seed (recover the Star Relic, break the Curse Heart, or slay the Echo
Beast); `?` signs always give a true clue; `&` gear found in the pass opens
danger gates; backtracking regenerates a region with shifted paths, foes and
caches; ordinary encounters offer four tactics (Attack, Feint, Guard/counter,
Flee) that change how they end; death ends the run and reports its outcome.

Play: serve `game/` with any static server (`node serve.ts`, then
http://localhost:8080) or open `game/index.html`. WASD/arrows move and bump,
Space waits, Q drinks a potion, E reads a sign, R restarts, 1-4 pick a tactic.
The seed can be set in the seed box or with `?seed=...`.

Credits: original ASCII art and code; no external art pack, library, or network
asset is used. Hand-in program: `main.ts` (Node 22) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`, unchanged.

Built for the [make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).
