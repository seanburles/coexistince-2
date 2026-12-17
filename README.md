# COEXISTENCE

A website for Mot Lopez's COEXISTENCE: bodies of bone, tissue and gel that are formed by real
places and live by what those places are doing now.

- **Exhibition** (`/exhibition`): two bodies in one room, any two of the fourteen. Real rain, a
  real tide, the moon, the sun, the wind and the ground decide whether they draw back, pass a
  little, exchange, join into one skeleton, leave a bud, or, now and then, whether one empties
  the other and it dies. Museum mode is a guided tour of it: see below.
- **Specimens** (`/specimens`): each named body, with the reading it lives by. A visitor chooses
  any two there and is taken to see them meet (`/exhibition?pair=<one>-<other>`).
- **About** (`/about`): how a reading becomes a movement, and where every reading comes from.
- **Dashboard** (`/dashboard`, behind a sign-in, and not linked from the public pages): where
  the makers make bodies in the **Creator**, keep them while they work, publish them as
  specimens, take them off again, and download a skeleton to print. See *The dashboard* below.

## Run it

Needs Node 22.23.4 or newer (there is an `.nvmrc`).

```sh
nvm use
npm install
npm run dev        # http://localhost:4321
npx astro check    # types
npm run build      # static public pages, plus server routes for live readings and the dashboard
```

On your own machine the dashboard stands open at `/dashboard` with nobody signed in, keeps
what you save in `.data/` (not committed), and publishes by writing the specimen's two files
into the working folder for you to commit. Nothing needs setting up to try it.

## How it is put together

| Where | What |
|---|---|
| `src/body/` | How a body is grown: the shell (sites on a sphere, a Voronoi lattice, a distance field, a mesh), the bone finish, tissue, strands, the soft inner bodies, and the smaller things that grow on them |
| `src/stage/` | The room: lights and camera, one body on a stage, the encounter between two, and the bridge they build when they join |
| `src/model/creature.ts` | The rules that turn a place's readings into a body, each with its reason in words, and the chance that settles what the readings leave open (`?seed=` has the same body again; 0 is the plain one) |
| `src/model/individual.ts` | A named specimen grown for a visitor is one of its kind, and not the same one twice |
| `src/signals/` | The sources, read on the server, and the invented levels made from them |
| `src/pages/api/` | `signals.json` (the exhibition's readings) and `place/[id].json` (the readings at one place or station) |
| `src/model/design.ts`, `schema.ts` | What a maker asks for in the Creator (pushes, nudges, temperament, what it answers to), and the one shape every saved body and specimen is checked against |
| `src/dash/creator.ts` | The Creator's page: the stage, the weights, the live readings, saving and publishing |
| `src/dash/atlas.ts` | The map a reading is chosen on |
| `src/signals/spots.ts`, `src/data/stations.json` | Everywhere a reading can be taken at: the twenty places and the stations, and where each falls on the map |
| `src/data/land.json` | The outline of the world's land for that map, as one path |
| `src/server/` | The dashboard's server side: who may come in (`auth.ts`), where bodies are kept (`store.ts`), the rules for a saved body and the writing of a specimen's file (`animals.ts`), and how a file reaches the repository (`publish.ts`, `github.ts`) |
| `src/middleware.ts` | The door: everything under `/dashboard` and `/api/dashboard` needs a signed-in maker |
| `src/signals/bind.ts`, `src/stage/bound.ts` | A body answering to a reading while it is shown: the rule, and the public pages' use of it |
| `src/export/stl.ts` | The skeleton as a file for a printer, and the check that it is one closed piece |
| `src/content/` | The named bodies and the About text, as files |
| `src/data/places.json` | The twenty places, with a year of climate and their ground. Written by the scripts |
| `scripts/` | `climate.mjs` (the year, from the Open-Meteo archive) then `land.mjs` (tree cover and greenness from NASA MODIS, height from the Copernicus model). Run by hand when places change. `maker.mjs` names a maker who may sign in |

Every public page carries a title, a description and a picture for wherever its link is shared (`src/layouts/Site.astro`): `public/og.jpg` for most, and a specimen's own still for its page. The addresses in those tags need the site's own address, which is `site` in `astro.config.mjs`: `SITE_URL` if it is set, or else the address Vercel gives the project. The mark in the browser tab is `public/favicon.svg` (with `favicon.ico` and `apple-touch-icon.png` drawn from it).

There is no database. Everything the public site shows is files in this repository: a specimen
is `src/content/specimens/<name>.md` and `public/stills/<name>.jpg`, whoever or whatever wrote
them. The site can be moved with its repository alone. Only bodies still being worked on live
elsewhere (see below), and losing them would lose no published specimen.

## The dashboard

**Who may come in.** There are no accounts in a database. Each maker is named in one setting,
with a password kept only as a salted scrypt hash; signing in gives a signed cookie that lasts
thirty days. `node scripts/maker.mjs <name>` asks for a password and prints what to set.

| Setting | What it is |
|---|---|
| `DASHBOARD_USERS` | `name:salt:hash`, with a comma between makers. Made by `scripts/maker.mjs` |
| `DASHBOARD_SECRET` | Forty or more random characters (the script offers one). Changing it signs everybody out |
| `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` | Set by Vercel when a Blob store is joined to the project (one or the other, by how the store is joined). Bodies being made are kept there, privately |
| `GITHUB_TOKEN` | A fine-grained token that may read and write *Contents* of this one repository, and nothing else |
| `GITHUB_REPO` | `owner/name` of this repository |
| `GITHUB_BRANCH` | Left out, `main` |

On the deployed site, with the first two missing the dashboard is shut; with no Blob store
nothing can be saved; with no GitHub token bodies can be saved but not published. Each of these
is said on the dashboard's own page.

**Making a body.** A body begins with a place, as it always did (`creature()` in
`src/model/creature.ts`). Which build it is, is thrown by the place and the number of the throw
alone: no weight throws it again. The maker may name its *shape* and its *wall* outright (two
lists on the Skeleton tab), which is how two kinds come to be in one skeleton: a spire that is
banded, a star that is slatted. Everything else is an *amount*, 0 to 1, laid over the body that
was thrown, and each moves the geometry by degrees with no threshold anywhere:

| Weight | What it does |
|---|---|
| Wound | Winds the body up, from nothing to a tube coiled several times round |
| Twisted | Wrings it about its length; its bulbs, flutes, fins and whatever stands off it are swept round with it |
| Long, Flat | Draws it out, presses it down |
| Bulbed | Draws it in across its length at even steps, so it stands in beads with true necks between them, and draws it out a little so the beads are round |
| Limbed | Draws arms out of it, sharper and longer the further it is pushed |
| Spiky | Draws junctions out into spines, then stands needles on them (nets, hoops and slats) |
| Thorny | Stands solid cones on its junctions, stout at the foot and hooked toward the top: thorns and horns. On every wall |
| Lacy, Armoured | Opens the wall, closes it |
| Finned | Lengthens its blades, or stands sails on a net |

Four *nudges* (size, folds, openness, ribs) move what the place gave either way. A weight that
has nothing to act on (spines on a body of scales) says so beside its slider and stands back. A
body made by hand is `steady` (`Recipe.steady` in `src/body/shell.ts`): every choice of chance in
its wall is drawn from its own run of numbers and every junction has its own lot, so more of one
thing only adds, and never moves what was already there. With nothing asked for it is exactly
the body the place makes.

The inner animal, its hue and its bone can be chosen or left to the place. *Its arms* are added
by hand and are one of three kinds (`src/body/arms.ts`):

| Kind | What it is | Grown by |
|---|---|---|
| Tendrils | Long and fine, with lit knots along them. They give light of their own, in beats that travel from root to tip | Strands, a core |
| Tentacles | Muscle: thick at the root, curled at the end, with two rows of cups down the inside of the curl | Chambers |
| Clubs | Fingers that keep their width and end in a knob | A mantle, a ferrofluid |

Each life grows its own kind unless the maker names another. Three weights move them, and none
moves another: how many, how long, how thick. *What else reaches out from it* adds to or takes
from the hairs, vines and hanging threads its place gave; under each slider the page says how
many the place gave and how many there are now. All of it still grows and draws in by the
readings, with two rules so that a weight can always be seen: a vine drawn back as far as it
goes is still out of its pore and lying on its first rib, and whatever was added by hand has a
least it is out by (`Element.least`), however its reading stands. Two sliders of temperament
(bold to shy, hardy to fragile) decide whether it hunts and what harms it. The *Why* tab gives
the figure behind every decision, by hand or by the place.

Every shape was grown with every wall and checked for being one closed piece. Two pairings came
out in more than one piece or with open edges: plates on a tube wound more than once round, and
bands on a screw, a lopsided body or a string of beads. Asked for, they are left a net and the
page says why (`unfit` in `creature.ts`). Bulbed at its fullest was grown with every shape and
every wall: bands decline it (they gape at a neck) and say so, and a tube wound more than once
round is necked less deeply, since it parts at its narrow end otherwise. Bands are the weakest
wall: on a body drawn out with Long they can still come out with gaps, which the print check
reports. Bodies of strands and mantles keep a net and their own shapes: a
shell, armour or fins need chambers, a core or ferrofluid.

**The season and the week.** Nothing grows on a body because of its place alone. Outside the
tropics, where the year swings by more than 7 °C, a place has seasons, taken from the day its
weather was read on and the side of the equator it is on. Moss hangs from a body by how wet the
last week was, more in leaf than out of it, and not at all after a dry spell. Leaves and moss
are light green in spring, deep in summer, amber and rust in autumn, dull in winter, by as much
as the place's own greenness changes over its year. Fungi come up after rain in autumn and not
in frost; fog thickens what drifts round it; icicles hang where it is freezing; a desert body's
hairs double and bead after rain it rarely gets. These are in the body as it is made: a specimen keeps the
season it was made in.

**What it answers to.** Its body and its tendrils (hairs, vines, hanging threads) can each be
bound to a reading of their own: tide, waves, sustained wind, gusts, rain, river flow, water in
the soil, temperature, humidity, the moon, or earthquakes anywhere. A reading may be taken at
any of the twenty places or at one of forty-two *stations* (`src/data/stations.json`), each
chosen for the one thing it is known for: the tide in the Bay of Fundy, the swell at Nazaré, the
wind at Cape Horn, the Amazon at Óbidos. *Choose on the map* opens the world with all of them on
it; choosing one asks what can be read there now, and choosing a reading binds it. A station is
only somewhere to listen: a body can be made from the twenty places alone, since only they have
a year and a ground on file. A river station stands on the cell of the river model its river
runs through, found by looking at the cells round the town (the cell beside it is a side
stream), so it can be a few kilometres from the town it is named for. The rule is in `src/signals/bind.ts`: the reading's own mean over what led up to now
is the body's rest; above it the body swells out through its skeleton (or its tendrils reach
out), below it it draws back inside, measured against the most and least the reading has been
in the same span. An earthquake is not a level but a thing that happens: each is a shock,
harder the greater it was. In the Creator the real two days (or month) can be played back in
under a minute. On its own page and in the Exhibition a published body lives by its own place and
its own readings (`src/stage/bound.ts`), and the page shows them.

**Left open.** A page may be left open in a room for days. Every reading is asked for again
every five minutes for as long as the page is open (`again` in `src/signals/read.ts`), and at
once when the page is looked at again, the machine wakes, or the network comes back, since a
browser lets the timers of a page nobody is looking at run slow. The Exhibition says, under what
the two are doing, when it last read. The server keeps what it read for five minutes (ten for a single
place), so that is how fresh a reading can be.

**Keeping and publishing.** *Save* keeps a body and a picture of it in the store (Vercel Blob
on the site, `.data/` on a developer's machine). *Publish* writes the specimen's two files: on
the site as one commit to the repository through GitHub's API, after which the site builds
itself again and the specimen is public a minute or two later; on a developer's machine into
the working folder. A specimen keeps the address it was first published at, however it is
renamed. *Take off the site* removes the two files the same way (they stay in the repository's
history) and leaves the body in the dashboard. A specimen from before the dashboard can be
opened and its words, meeting and readings changed; its skeleton is kept as it was unless a new
one is grown in its place.

**Printing.** *Download STL* gives the skeleton alone, in millimetres, standing on the bed,
its longest side as long as asked. Beside it the page says whether it is one piece and closed,
how large and how much material, and warns where its ribs would be under a millimetre thick.
A body whose skeleton is not one closed piece cannot be published.

## What a body does

The bodies are held to the six priorities of Montse's Visual DNA atlas. In the code:

| Priority | Where it lives |
|---|---|
| Transformation | A body of chambers has two states: lying back behind its wall, and in bloom, standing in every pore (`Tissue.bloom`, timed in `Body.tick` by how damp the air is). Growth is the other: `Body.sprout` |
| Transparency | Tissue stretched thin can be seen into, and what is inside is a deeper body with lit vessels and vesicles adrift (`src/body/tissue.ts`). Lying back it is solid |
| Colour | Touched, a body pales where it was touched and flushes behind the front; each cell of its skin answers in its own moment (`lit` in `src/body/light.ts`) |
| Movement | Bone never moves or scales. Everything soft in a body moves to one heart, each part a little after its neighbour (`src/body/pulse.ts`; see below) |
| Reaction | `Body.stir(at, power)`: a touch, its answer there, its travel through the body, and its passing. The pointer does it; so does another body's reach |
| Unexpected form | Builds chosen by chance and loaded by the place, among them the lopsided, the horn and the spire (`Form.lop`, `Form.coil` in `src/body/shell.ts`) |

Every body has one heart (`pulse()` in `src/body/pulse.ts`, made in `src/stage/stage.ts` and handed to whatever grows inside the skeleton and on it). A beat is two strokes and a rest, as a heart's is, about one every three seconds (`BEAT`). It begins at one place in the soft body and travels: each bladder, bead, fold, spine, hair, arm, cup and bud takes it a little later the further off it is (`Pulse.late`), so a swell is seen to cross the body, and nothing twitches on a clock of its own. The slow sways of hairs and arms are timed the same way, each following its neighbour. Colour goes with it: where the beat is, the soft part warms toward amber by the shorter way round and lightens a little, drawn in the shader from the same clock, so the swell and the flush are one thing (`lit` in `src/body/light.ts`; `now.z` and `now.w` in `pulse.ts` are how far it turns and how much it lightens). Bone takes no part. What already drives a body drives its heart: rain quickens a body of chambers, wind and the moon a soft one, the flow a body of strands; a touch or a knock makes it race for a few seconds; a body that ails beats faster and shallower, and one that is dying stops. With reduced motion asked for, the heart is still.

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
| Natural Earth, 1:110m land (public domain) | The outline of the land on the Creator's map (`src/data/land.json`), drawn in the Equal Earth projection |
| Calculated | The moon |

A gauge's reading is shown as observed, a model's value as modelled, the moon as calculated.
Whatever the work makes from them (pressure, room, the growth levels) is its own invention and is
shown as simulated.

## Not here yet

- Reordering the specimens from the dashboard (a new one stands last; `order` in its file is one line to change).
- Temperament in the room: bold and shy so far decide hunting and what harms a body, not yet how it moves.
- A body's own size in the Exhibition (`scale` is written in its file and not yet used there).
- River gauges. A river's flow is the river model's figure (GloFAS, by way of Open-Meteo) for a five-kilometre cell, at the stations for a named river and at the places for whichever river is nearest. No reading yet comes from a gauge standing in a river.
- Moving about the map. Pins that lie on each other (Forest Park and the Willamette) are offered by name beside the one that was chosen, and every place is listed under the map.
- A season that turns. A specimen keeps the season it was made in; it does not yet go from summer to autumn while it is shown.
- Pellucida, whose soft body is far larger than its skeleton, and the clear membrane with pigment held inside that it needs.
