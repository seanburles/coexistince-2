# COEXISTENCE

A website for Mot Lopez's COEXISTENCE: bodies of bone, tissue and gel that are formed by real
places and live by what those places are doing now.

- **Exhibition** (`/exhibition`): two bodies in one room, any two of the fourteen. Real rain, a
  real tide, the moon, the sun, the wind and the ground decide whether they draw back, pass a
  little, exchange, join into one skeleton, leave a bud, or, now and then, whether one empties
  the other and it dies. Museum mode is a guided tour of it: see below.
- **Specimens** (`/specimens`): each named body, with the reading it lives by. The first five are
  lattices; the nine after them each have one of the Creator's other kinds of skeleton, and a
  link on their page grows another of that kind (`/creator?place=<id>&build=<kind>`).
- **Creator** (`/creator`): choose one of twenty places on Earth and see the body its weather,
  ground, sea, air and river make this hour.
- **About** (`/about`): how a reading becomes a movement, and where every reading comes from.

## Run it

Needs Node 22.23.4 or newer (there is an `.nvmrc`).

```sh
nvm use
npm install
npm run dev        # http://localhost:4321
npx astro check    # types
npm run build      # static pages, plus two server routes for live readings
```

## How it is put together

| Where | What |
|---|---|
| `src/body/` | How a body is grown: the shell (sites on a sphere, a Voronoi lattice, a distance field, a mesh), the bone finish, tissue, strands, the soft inner bodies, and the smaller things that grow on them |
| `src/stage/` | The room: lights and camera, one body on a stage, the encounter between two, and the bridge they build when they join |
| `src/model/creature.ts` | The rules that turn a place's readings into a body, each with its reason in words, and the chance that settles what the readings leave open (`?seed=` has the same body again; 0 is the plain one) |
| `src/model/individual.ts` | A named specimen grown for a visitor is one of its kind, and not the same one twice |
| `src/signals/` | The sources, read on the server, and the invented levels made from them |
| `src/pages/api/` | `signals.json` (the exhibition's readings) and `place/[id].json` (one place's readings) |
| `src/content/` | The named bodies and the About text, as files |
| `src/data/places.json` | The twenty places, with a year of climate and their ground. Written by the scripts |
| `scripts/` | `climate.mjs` (the year, from the Open-Meteo archive) then `land.mjs` (tree cover and greenness from NASA MODIS, height from the Copernicus model). Run by hand when places change |

There is no database. Content is files in this repository.

## What a body does

The bodies are held to the six priorities of Montse's Visual DNA atlas. In the code:

| Priority | Where it lives |
|---|---|
| Transformation | A body of chambers has two states: lying back behind its wall, and in bloom, standing in every pore (`Tissue.bloom`, timed in `Body.tick` by how damp the air is). Growth is the other: `Body.sprout` |
| Transparency | Tissue stretched thin can be seen into, and what is inside is a deeper body with lit vessels and vesicles adrift (`src/body/tissue.ts`). Lying back it is solid |
| Colour | Touched, a body pales where it was touched and flushes behind the front; each cell of its skin answers in its own moment (`lit` in `src/body/light.ts`) |
| Movement | Bone never moves or scales. Tissue, hairs, hanging threads, gel and vesicles each keep their own time |
| Reaction | `Body.stir(at, power)`: a touch, its answer there, its travel through the body, and its passing. The pointer does it; so does another body's reach |
| Unexpected form | Builds chosen by chance and loaded by the place, among them the lopsided, the horn and the spire (`Form.lop`, `Form.coil` in `src/body/shell.ts`) |

A skeleton is not always a net of cells. `Recipe.plan` lays its wall out as hoops joined by a rail, or as slats between rails; `Recipe.needles` stands a straight spine on its junctions. Nine more follow rules that living shells follow:

- `plan: 'plates'`: one plate to a cell, as an urchin's test or a tortoise's shell is, with a seam between plates and a tie under every place where three meet. A large plate is laid in rims one within another, as a scute is.
- `plan: 'scales'`: scales a golden angle (137.5°) apart, as a cone's are. That one rule lays them in two sets of crossing spirals whose counts are neighbouring Fibonacci numbers; the net that carries them is those spirals and nothing else.
- `plan: 'bands'`: arched bands over the back, each lapping the one behind, on a keel and two rails; the belly is open.
- A chambered coil (`form.coil` with `coilRise: 0`, and `septa`): a tube wound flat on itself, each turn φ² ≈ 2.6 times as wide as the last, as a nautilus is, its narrow part walled into chambers with one thread through them all.
- `wings`: veined sails, each a golden angle round the body from the last, so no two mirror each other; their cells are smaller toward the tip.
- `plan: 'blades'`: a cage of thin fins standing on edge round a spindle, as rings that all lean one way or (`helix`) as one fin or two wound the whole length, closer together toward one end. Two wires wound opposite ways over their tips and a keel under them hold each fin in three places.
- `plan: 'pleats'`: a fat tube wound a little over once round, each turn about three times as wide as the last, its wall folded as a fan is. The folds are deepest on its outer side, where a slit shows down each valley; its inner side is open, with a lip over every fold.
- `valves`: a pillbox, as a diatom is. Each lid is a lace of 89 or 144 cells a golden angle apart, with 13 ribs sweeping from a ring at its middle and 21 spines round its shoulder; the second lid is the first turned a golden angle. `form.drum` squares the body's shoulders.
- `petals`: a low dome in five like parts, as a sand dollar is. A flower of five petals, each two rows of pores; five slots clean through it, each with a lip and pillars; a fringe of spines under its edge. Its back is nearly whole (`solid`) and its sole (`form.sole`, which flattens it) an open net.

Each has a study on the bench (`/lab/shell`), and each is one of the builds a place may throw in the Creator (`src/model/creature.ts`). Every plan goes through the same field and skin, so each skeleton is one closed piece, with nothing thinner than the field can hold: that is what makes it printable. A crumb left joined to nothing, or a bubble shut inside the bone, is dropped from the skin before it is used. While a body grows, its skin is a membrane that thins and clears as it swells, and the ribs that rise from it are milk-white until they harden (`src/body/embryo.ts`).

What passes between two bodies is seen on them (`Body.take`, `Body.spend` in `src/stage/stage.ts`; the drawing of it is in `lit` in `src/body/light.ts`). The giver's colour comes into the taker where they touched and spreads from there, and drains from the giver. What it was does its own work on the taker's skeleton: water glazes it glossy, food dyes it, a charge lights it, spores turn it clear. What harms it raises blisters on the bone (`growBoils`) and bleaches it to chalk. Under black light the taker glows in the giver's colour as far as that has spread. Each wears off in its own time, a few minutes at most.

While a body is still a balloon, the skeleton it is about to grow is already marked on its skin (`src/body/embryo.ts`): pale veins lie where each rib will rise, widen and stand a little proud as the growing nears them, and the rib comes up out of its vein. The other, chance markings of the skin are still there, fainter.

The nine later specimens (`src/content/specimens/lamiria.md` to `clipea.md`) are bodies the Creator made, one of each of its nine later builds, written down as specimens so that they can be met in the Exhibition. Their names are working names, each from the Latin for its rule, and are one line to change. Each answers to a reading of its own, read in the same two places as the first five's: the week's rain, the height of the sun (worked out from the hour, in `src/signals/sun.ts`), the water in the soil, cloud, wind, gusts, temperature, the length of the day, and the height of the tide. `drive()` in `src/signals/drive.ts` turns each into the body's own variable, and the archived hours in `src/signals/replays.ts` carry the real figures for them.

One body can kill another (`draining` in `src/stage/rule.ts`). It is decided by the hour, as everything else is: where the one that takes is all but empty and the other has next to nothing to spare, or where a hunter's reach is nearly full out on a body that is nearly wholly slack, what is taken is not what can be spared. Left to themselves it comes to that about one such meeting in three; an archived hour that is played on purpose plays as the rule has it (try `/exhibition?pair=orilia-auliria&replay=dry-moon`, or `pair=lamiria-oniscia` for one that is nobody's intention). The body that is emptied dies (`Body.dead`): its colour goes out of it from where it was held, what is inside it dries and shrinks to half (`Body.girth`), what grows on it dies back, and what is left hangs, turns over, and goes down out of the light. Its bone never changes size. The other goes home swollen, stained through with the dead one's colour, and does not do it again for a quarter of an hour. Where the dead one lived, another of its kind begins from a bead.

Museum mode (`/exhibition?…&museum`, or the button) is a guided tour and explainer (the tour is in `src/pages/exhibition.astro`). It follows what the two bodies are doing and, for each thing worth seeing, turns to the light that shows it, says in a card what is happening and why with two or three figures, slows the room a little (`Stage.pace`) and brings the view in on the part that matters. While something passes between them it is the X-ray, so the particles are seen inside; afterwards the black light, which shows what was left in the one that took it; at rest it goes round the readings, the black light and the X-ray in turn. Leaving museum mode puts back the light, the pace and the view it found.

The bodies are drawn to read as a photograph of something small and alive, not as a drawing of one. Four things do most of it. The room they reflect (`src/body/studio.ts`) is lit as a specimen is photographed: a broken soft lamp overhead, two bright strips behind for the edges, a few small hard lamps for the points of light on anything wet; the stage keeps it turned to the viewer and lets it sway, so those lights travel. Light from the lamps behind comes through whatever is thin, and no living part is one flat colour (`lit` in `src/body/light.ts`: `userData.thin`, `userData.vary`). Bone is deepest in colour where it began and palest at the edge it grew last, banded the way it grew, flushed with one other colour, damp in patches; and not every skeleton is bone-like: four finishes are wet (`slime`, `opal`, `gristle`, `roe` in `src/body/bone.ts`), which some bodies of a place wear by chance where its year allows. And it is all seen through a lens (`src/stage/lens.ts`): the far side of a body is a little out of focus, the corners fall off, and there is a fine grain. The levels are kept low on purpose: a white skeleton must never burn out, or its structure is lost (the glow pass lets in only true highlights).

Nothing moves without something seen to move it (`src/stage/swim.ts`, `src/stage/encounter.ts`). A body swims by its soft parts: with each stroke, water leaves through the cells of its wall, its ports and its open ends, where the life inside can push it, and never from the bone. It turns in strokes too, and at each stroke water goes out sideways from an opening on either flank. When two meet, one that reaches with a strand, an arm, tendrils or a drop of gel first takes hold of the other's flank and brings it round, then lets go and reaches for the place it wants; a swarm cannot hold anything, and a hunter does not wait, so those two turn themselves.

## Data

Every source is free and needs no key. Only a place's latitude and longitude are sent.

| Source | Gives |
|---|---|
| Open-Meteo forecast, archive, marine, air quality and flood services | Weather this hour and for the last thirty days, the year's climate, waves and sea level, dust and fine particles, river flow |
| NOAA CO-OPS station 9435380 | The tide at South Beach, Oregon |
| USGS | Earthquakes, world-wide and within 300 km of each place |
| NASA MODIS (ORNL DAAC) and the Copernicus height model | Tree cover, greenness and relief about each place |
| Calculated | The moon |

A gauge's reading is shown as observed, a model's value as modelled, the moon as calculated.
Whatever the work makes from them (pressure, room, the growth levels) is its own invention and is
shown as simulated.

## Not here yet

- A content editor and approval route (Galley CMS is planned).
- Deployment. The build targets Vercel.
- Pellucida, whose soft body is far larger than its skeleton, and the clear membrane with pigment held inside that it needs.
