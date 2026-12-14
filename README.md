# Ledger of the Lake

A seven-day 3D fishing contest on a mountain lake. Old Marta fished this dock for
forty summers and closed her ledger at **2,900 coins**. You have seven days, dawn
to dusk, to write a better book before the ice comes.

Every fish you land is entered in the ledger on the left of the screen — species,
weight, and what the lake counts it at — and paid into your purse. Spend the
catch in the tackle shop on better lures and stronger rods, then go back out for
the deep hole, where the rare ones sleep.

## How to play

- **Mouse** aims the golden cast ring. Reed shallows bite fast and small, open
  water holds trout and bass, the far deep hole hides catfish, sturgeon, the
  Gilded Koi, the Moon Eel — and, once in a long while, the Ledger Fish itself.
- **Hold SPACE (or mouse button)** to charge the cast; release in the gold zone
  to reach deep water. Overcharge and the cast scatters.
- When the bobber dives, **press SPACE to strike**. Then **hold to reel, release
  when line tension nears the break point** — fish run in surges, and a snapped
  line writes nothing in the ledger. Too much slack and the hook slips out.
- **Keys 1–4** buy/equip lures, **5–7** rods (or click the shop). Lures change
  which species find you; rods raise the tension your line survives.
- **B** species book · **H** help · **P** pause · **M** mute · **R** restart.

Weather turns each dawn — golden calm, bright sun, breeze, overcast, soft rain —
and rain, dawn and dusk wake the rare species. A day runs 06:00–19:00 in about
five and a half minutes; the full contest is roughly forty minutes, or a few
good casts if you only want to see the lake.

## What's in it

- A real-time 3D lake (three.js, vendored): animated shader water with sun
  glitter, a wooden dock with an angler, rowboat, lantern and tackle, pine
  shores, snow-capped peaks, clouds, birds, reeds, lily pads, fish shadows
  cruising under the surface, splash particles and rain.
- 12 species with rarity tiers, depth preferences, weights, lengths and coin
  values; 4 lures; 3 rods; 5 weathers; a 7-day contest arc with day-end and
  final result screens.
- Procedural WebAudio sound (splashes, reel clicks, coin chimes) — no audio
  files, no network requests, system fonts only. Everything runs offline from
  `game/index.html`.

## Running it

Serve the `game/` folder with any static file server and open `index.html`,
for example `python3 -m http.server -d game 8080`, then visit
`http://localhost:8080`. Add `?shot=1` … `?shot=4` to see the four staged
screenshot moments (cast, fight, counted catch, dusk shop).

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library in `vendor/`.

## Honest limits

The angler and fish are stylised low-poly figures built from primitives, not
sculpted models. The camera is fixed (with a gentle breathing sway) so the
dock, line and lake always read clearly. Fish behaviour is a surge-and-tension
model rather than a full swimming simulation, and the contest balance favours
a relaxed win for players who buy Marta's lure early.
