# COEXISTENCE

A website for Mot Lopez's COEXISTENCE: bodies of bone, tissue and gel that are formed by real
places and live by what those places are doing now.

- **Exhibition** (`/exhibition`): two bodies in one room. Real rain, a real tide and the moon
  decide whether they draw back, pass a little, exchange, join into one skeleton, or leave a bud.
- **Specimens** (`/specimens`): each named body, with the readings it lives by.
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
- The fifth body, Éntara, which is to answer to earthquakes.
