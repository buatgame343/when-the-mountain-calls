# When the Mountain Calls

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
