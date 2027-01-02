# COEXISTENCE

A website for Montserrat Lopez's COEXISTENCE: bodies of bone, tissue and gel that are formed by real
places and live by what those places are doing now.

- **Exhibition** (`/exhibition`): two bodies in one dark room, through three months of days. They grow side by
  side from the first day, go on changing for as long as the season lasts, and what each day was like at their two
  places decides whether they attract, hesitate or repel. It has five controls and no more: *Meet now*,
  *Conditions*, *Black light*, *X-ray* and *Museum mode*.
- **Specimens** (`/specimens`): each body, with the days that made it. First those that were grown (from the
  six places where the water is measured, from the rain of Portland, and from the Creator), and under them the older ones.
- **About** (`/about`): how a day becomes a body, what comes of two that meet, and where every reading comes from.
- **Dashboard** (`/dashboard`, behind a sign-in, and not linked from the public pages): where
  the makers grow bodies in the **Creator**, keep them while they work, publish them as
  specimens, take them off again, and save a skeleton for a printer. See *The Creator now*, and *The
  dashboard* below.

Since 28 December 2026 the site is being made calmer, by Mot's brief of that day: the bodies
first, fewer things to press, and each body from one real place. What was taken away is hidden and not
deleted (see *What is hidden*). Since the 29th the home page, the Exhibition, the Creator and the first
of the specimens are of **grown bodies** (see the section of that name). The older bodies, and the pages
that were made for them, are kept as they were. The rest of this file, from *What a body does* on, and most of *The
dashboard*, tells of those. It still tells truly how they work, also of what is hidden now, such as the
hunt, a death, the replays, the guided tour, or moss and fungi: that can be seen at `/lab/exhibition`.

## Run it

Needs Node 22.23.4 or newer (there is an `.nvmrc`).

```sh
nvm use
npm install
npm run dev        # http://localhost:4321
npx astro check    # types
npm run build      # static public pages, plus server routes for live readings and the dashboard
npm run water      # what the water did, from those who measure it (see A new month)
npm run pairs      # grows the seven specimens and all that meet in the Exhibition (the same)
npm run usual      # what is usual at each place in each month, out of ten years: takes an hour
```

After a change to the shape a specimen is checked against (`src/model/schema.ts` for the older ones,
`src/model/grown.ts` for the grown ones), start the dev server once with `npx astro dev --force`. It keeps what it
read of each specimen's file, and does not read a file again that has not changed: so a specimen written before
the change is drawn without whatever the old shape did not know, and nothing says so. (A server that is running
forgets what it kept when `src/content.config.ts` itself is changed.) A grown body that has lost some of its days in
that way no longer fits its own file, and is grown again in the page, which is slow. If that happens to all of them, this is why.

On your own machine the dashboard stands open at `/dashboard` with nobody signed in, keeps
what you save in `.data/` (not committed), and publishes by writing the specimen's files
into the working folder for you to commit. Nothing needs setting up to try it.

## Type and colour

One system for every page, at the head of `src/styles/site.css`.

- **Type.** Mona Sans and nothing else: wide for titles and figures, in its normal width for words and labels.
- **Colour.** Black (`--ground`), bone (`--paper`), a light grey for what is said second (`--soft`), and a dark one for thin
  lines and for what is still to come (`--edge`, never for words). A label is words and a line, never a filled shape.
- **Nothing but a body has colour.** Charts, marks and menus stay in bone and grey, and two lines in one chart are told
  apart by one being whole and the other dotted.

## What is hidden

`src/shown.ts` is the one place that says so. Set a line of it to `true` and that is back.

| Line | What it hides |
|---|---|
| `growths` | Whatever grows on top of a body: fungi, moss, hanging threads, hairs and cilia, vines, nuclei, cups, the mist about it. (Its arms and its sheets are its own tissue, and are shown.) They are still in every recipe, and are only not grown |
| `hunting` | Hunting, harm, wear and death |
| `simulated` | The figures the work makes up for itself: moisture, nutrients, charge and spores; pressure; room |
| `impulse` | *Test impulse*, on a specimen's page |
| `shapes` | The Creator's lists of shapes and of walls |

These lines are about the older bodies. A grown one has none of it.

A specimen is hidden by `hidden: true` in its own file (`src/model/listed.ts`). It is left out of
every list and of the Exhibition, and keeps its page for whoever has the address. One is: Purple guy.

Whole pages that something else has taken the place of:

| Address | What it is |
|---|---|
| `/lab/exhibition` | The Exhibition before the brief, with its list of pairs, its replays, its readouts, its hunt and its guided tour. Everything is on there, whatever the switches say |
| `/lab/exhibition-calm` | The older bodies in the calmer Exhibition of 28 December, by live readings. Two older specimens that a visitor chooses meet here |
| `/lab/home-before` | The home page before 29 December |
| `/dashboard/creator-before` | The Creator before 29 December, for the bodies that were made in it |

The older Creator has four steps too since the brief: choose a place; a body is born; try another, or
keep it; publish. Every slider it had is under *Advanced*, which is shut until it is opened.

Among the older bodies a meeting is told in three words now, *attract*, *hesitate* and *repel*. `endingOf` in
`src/stage/rule.ts` says which of the older outcomes each stands for, until it is settled what
makes two bodies compatible.

## Grown bodies

These are the bodies the site shows since 29 December 2026. Each is grown day by day from real readings at one place.

| Page | What is there now | What stood there before |
|---|---|---|
| Home | One body after another: it grows through its month and stands for a while, then the next is born. Below it all of them, each with its days | `/lab/home-before` |
| Exhibition | Two bodies through three months (see *Two that meet*) | `/lab/exhibition-calm` (of 28 December) and `/lab/exhibition` (before the brief) |
| Specimens | First the seven and whatever was published from the Creator, and under them the older bodies. A visitor may still choose two of the older ones: they meet at `/lab/exhibition-calm` | |
| Creator | Four steps, and a body that grows in view (see *The Creator now*) | `/dashboard/creator-before`. A body that was made there still opens there |
| About | The seven kinds of body, what comes of two that meet, with pictures of it, and what each reading does. The older text stands below it, under *The bodies before these* | `src/content/pages/before.md` has that text |

None of them is modelled. Each is bone that is laid down day by day, by a law of growth of its own, with soft tissue in it that is alive.
What has set stays as it set.

**None of them is a figure.** They are raw organisms. None has a head, arms or legs, and nothing on one may look like an eye, a face, a
beak or a skull: at no age, from no side that it is shown from, and in none of the three lights (see *No faces*).

### Its days, by one law

**A body is its days, one after another.** Its oldest part is the first day, and its edge is the last. What the water does at its place
decides by which law it grows, and how much the water did on a day is how far it went on then. On its page a scale lies under the body, a
line to a day, with the reading of the day it stands at.

**There are seven ways to grow,** unlike one another from the first days on. The laws of the first six are the artist's choice, one for each of
the six places where the water is measured. The seventh was added for the body that the rain makes.

| Kind, in the code | What it is, and its law | How it grows, and what its bone is | File |
|---|---|---|---|
| `rooms` | An open spiral: r = a·e^(b·θ) | It winds outward, a chamber at a time, with a neck between one and the next. A smooth white ridge without a pore runs along each of its two faces. All between them is lace: fine by a ridge and in a neck, with wide openings of every size in the midst of a flank. Where a chamber is broad horns go out of the wall itself, with its pores in their roots, and bend back like sickles. What lives in it fills its chambers in deep lobes, and is seen through the lace. It begins as a plain tip and ends in a round chamber | `coiled.ts` |
| `mantle` | A folded mantle: L = L0·e^(k·r) | Two bars of three strands each run side by side, and two more wind round what lives between them. Thin sheets are laid on at their edge, each row longer than the last, so that they have to fold. By its root a sheet is clear lace. Further out it gets thicker and milky, its holes close one after another, and its edge is smooth and white | `folded.ts`, `webs.ts` |
| `waist` | A branching stem: r³ = r1³ + r2³ | Streams, and nothing else. Eight of them lie round its middle and touch there by turns. At both ends they go on side by side and open to a bell. Each keeps to the middle between the two beside it, and divides where there is more room than it can fill; now and then the two that part meet again behind an island. It has no sheets and no thorns | `branched.ts` |
| `shield` | A shell of foam: dA/dt = k·(n − 6) | Thick borders where one bubble meets the next, and in each bubble a thin floor that is a sieve. Where pools lay the bubbles have burst: each is an oval opening with a rim, and what lives in it swells out there as froth. Three broad ridges wind round it. Its tail is blunt, and about its round front stands a crown of short thorns | `foamed.ts` |
| `slit` | A cracked shell: P ∝ \|∇φ\|^η | A bowl of clear ice, open to below, laid ring by ring. What is red in it runs as lightning does, from a star of three cracks in its middle out to its edge. The edge is rolled, with a few long horns where a branch ran far and many short ones between them | `cracked.ts` |
| `ledges` | A twisted shell: v = β(n)·σ | A thick wall with broad ridges that wind round it, and pores in the furrows. Crystals of salt sit on the ridges, nested squares from days when the water rose and open crosses from days when it fell. Both its ends are blunt, and salt has set round them: its ridges wind round them as the whorls of a shell do | `twisted.ts`, `salts.ts` |
| `basket` | An open net: one knot after another, a golden angle apart | Its strands wind round it in two families, one each way. It begins as a tuft of roots and ends in a hem that lies in waves. Crests stand on it, and out of them a thorn for each day of hard rain | `netted.ts` |

A body has one calendar month (a specimen) or three (in the Exhibition). It starts as a small drop, and what a day has laid stays as it was laid.
How a kind grows is written down as rules, the same for all of that kind. On a single body nothing is set by hand, nothing is matched to
a picture, and none was picked from several tries. Great Salt Lake still lies on its side, with each day over the same day of its chart. All the others
stand as they are best seen (`WOUND` in `frame.ts`).

**The foam, the twisted shell and the spiral grow as closed buds** (`flows` in `walled.ts`). What is still to come of their wall lies before its edge as one domed film, as clear as glass, and what lives in them goes ahead
into that. The borders and ridges set first and run on over the glass as white veins, and behind the edge it turns from glass to porcelain. In the foam the floors that are to burst stay clear windows. Froth gathers under
each, then its glass goes, and the froth wells up. So on no day is there an edge with holes in it, or an end that stands open. While a wall settles, a crystal goes along with the place that it stands on
(`rides` in `salts.ts`), so that none ever hangs free of it, and an open cross waits until the wall below it lies still. In the spiral what lives there fills its bud to the very end as long as that is soft, and a horn rises some days after its chamber. The ice ends in a thin edge while it grows.

**Every one of them begins as a drop** (`germ.ts`): a small ball of what lives in it, hardly larger than a speck, that swells for a day before there is any bone. Then it goes over into the
body, by a way of its own for each kind. Out of the skin of the ball come the first strands of the mantle, the stem and the net. In the foam, the twisted shell and the spiral it lies in the bud, and its glass
lifts off from it. And in the ice it drains into the first cracks,
that begin as fine as hairs, while the ice comes over it as clear glass and frosts afterwards. Nothing springs up, and at no time does a body get smaller. So a showing begins at the very first moment, with two drops on 1 October,
and so does a specimen's page.

**At six places somebody measures what the water does.** There a body is of the kind that this makes.

| Place | What was measured | What that does to the body | The colour inside, and whose it is |
|---|---|---|---|
| Axial Seamount | How the sea floor rises and falls: a pressure sensor of the Ocean Observatories Initiative. Within a month nearly all of that is the weight of the sea and not the volcano, so the page says that the sea floor breathes with the sea | Where it stood high a wide chamber is laid, with horns, and where it had sunk a neck. The further it moved on a day, the wider the spiral opens there | Blue, of the deep sea |
| Grand Prismatic | How much warmer than the air the Firehole River is: a USGS gauge | The warmer, the more each row of a sheet is longer than the one before it, and the more the sheet folds | Orange, of the mats of microbes round the hot water |
| Central Amazon | How high the Rio Negro stands: a gauge at Manaus, Agência Nacional de Águas | The higher, the further its streams run that day, the wider they open, and the sooner they fork | Green, of the forest |
| Dallol | How far the acid pools spread: their colour in the pictures of Sentinel-2 | The further, the longer the foam went on by its law, so that there are fewer bubbles and larger ones. Where a large pool lay they have burst | Golden yellow, of sulphur |
| Blood Falls | How large the red stain is: its colour in the pictures of Sentinel-2 | The larger, the denser the cracks. Where there was little of it a few thin ones run alone | Red, of iron that turns to rust |
| Great Salt Lake | How high the lake stands: a USGS gauge at Saltair | The further the shore moved on a day, the further the ridges turn there, and the larger the crystals on them | Pink, of the microbes that live in brine |

**The weather does the rest,** and the same at every place. Each day is set against the same month of ten years there
(`usual.json`), so that a calm place has its storms too.

| Reading | What it does |
|---|---|
| Wind | It sets the way a body leans. Its hardest days leave thorns on the mantle, the foam and the twisted shell, and make a horn of the spiral longer. It draws the bubbles of the foam out slantwise, and cuts the furrows of the ice deeper |
| Rain and snow | More pores, and wider ones. What sets in a drought dries shut (`openBy` in `raw.ts`) |
| Cold | Thicker bone, where it was laid in the cold |
| How damp the air is | How full the soft body is, and how much of it comes out (`fullBy`) |
| What the water is made of | Sour water makes the bone thinner, limy water stouter (`boneBy`). `src/data/water.json` has it for 24 of the 28 places, measured there or out of a map or a model, and each with its source. A body's page says it |
| Earthquakes within 300 km | A seam of stouter bone in whatever is setting that day. On the spiral they also stir the skin of what lives in it, as a squid's is stirred by a shock: dark shapes come up, run on and are gone, for some days (`skin.ts`) |

**They do not all grow at one speed** (`speed.ts`). Each day is so good for growing as these make it, one times the other:

| What counts | How much |
|---|---|
| How warm that is which it lives in: the sea, the river, or the air | Twice as much for every 22 °C, from about half to one and a half times |
| How damp the air is | From three quarters to one and a quarter |
| How sour its water is, or how limy | Sour water holds it back, and lime helps it on, by about a third at most |
| How high its own water stands, or how much there is of it | From four fifths to six fifths |
| How warm the day is for its time of the year there | From three quarters to one and a third |

What sets one place apart from another counts for less than that, and on the whole none grows at less than 0.7 or more than 1.2 times what is usual: so that none stays a crumb, and none outgrows
the room. A body has days of its own by that. On a good day of the calendar more than one of them goes by, and on a poor one less, and on each of them it lays the same, by the law of its kind. So where
its days were good it has come further by any date, with more forks, horns and openings, and through its season it hastens and holds still. Grand Prismatic and Axial Seamount are the fastest, and Blood Falls, in the cold, is
the slowest: it is still a drop when the others have opened. What can be told of a body is told of the day of the calendar all the same. A specimen's page has this as the chart *Growth*, and the Creator as the slider *Its growth*. That these five count,
and how much each does, is a rule of this work. It was not measured on anything that lives.

What the rules leave open is settled by chance, and the chance by a number made from the place's name (`seedOf` in
`places.ts`), so that the same days always grow the same body.

**What was not measured is never said to be nothing.** A gauge counts for a month if it was read on twenty days of it and on 64 in a
hundred. A month with less is not offered for a body from that place, and a day without a reading has that of the day before. In the
polar night no satellite sees Blood Falls. A body of those months has few cracks, they stay shut, and its page says *no image*.

**And one that the rain made.** The seventh kind, an open net, is not made at any of those six. So one body more is grown with them, as the Creator
would grow it: from Forest Park in Portland, in November 2026 (`MORE` in `scripts/pairs.ts`). That is the place of Véspora, one of the older bodies, whose
open basket this one goes back to. Whom it meets is settled by its own number: Great Salt Lake, and the two become one.

### Where nobody measures it

There are 28 places, and seven kinds of body. Everywhere but at the six the kind is weighed by what the water does there in that month,
all of it on one measure for the whole world (`weigh` in `kinds.ts`).

| What the water does | The kind | Weighed by |
|---|---|---|
| It rises and falls | An open spiral | The share of sea about the place, and how high that comes up with its tide and its waves |
| It is warmer than the air | A folded mantle | By how many degrees the water is warmer than the air, or the ground where there is none |
| It stands high | A branching stem | How much runs in the river, and how high that is against the rest of the year |
| It falls as rain | An open net | How much fell in the month |
| It dries away | A shell of foam | How much more the air took than fell |
| It is frozen | A cracked shell | How far below nought it was |
| Its shore moves | A twisted shell | Where about as much falls as the air takes |

So wet makes a body porous and dry makes it a shell. What the water is made of leans on the weights a little: shells are built
of lime in nature, which sour water takes away. The first body of a month is of the kind that weighs most. Every other one (*Try another*
in the Creator) is dealt its kind by the weights (at the six, what is measured there weighs as much as all the readings together), so that kinds cross over where the weather of two places is alike, or for as long as
a season brings one the weather of the other. And brothers and sisters of one month differ in how long, how bent and how broad they
are, and in how much stands out of them.

**The colours** (`palette.ts`): a pale skeleton, bluish where it is cold, milky in between and ivory where it is dry; and one colour
inside. At ten places it is known what colours the water or the ground, and it is written there with who says so. Elsewhere it is reckoned: at
sea from how cold and how light the month was, on land from how sour the water is, how much stands under trees, how warm and how dry it
is. The months of one place have colours of their own by that.

### Two that meet

The Exhibition goes through a whole season, October to December 2025: the last one for which it is on file what the water did at all six
places. A body is grown from its 92 days in 31 steps, three
days to a step, each step takes 7.8 seconds, and so a showing lasts about four minutes. On its first days, and when a new body begins, it goes about half as fast, for that is when there is most to see in little. Then the two stay for 14 seconds, in which the
days go out again one after another, and the next two come. (In *Museum mode* the two are alone by then, and stay for 34.)

- **The bone keeps what has been, and the soft body shows what is now.** What has set does not change any more. What lives in it
  swells while the water comes and draws back while it goes, and its colour goes a little toward its second hue (`FILLS`, `SPREADS` and
  `FOLLOWS` in `room.ts`).
- **What they are to each other** is settled day by day (`course.ts`). A body opens while the water of its place comes, and with
  rain and warmth; it closes while that goes, and with wind. It goes by what has changed: what is always so at its place it is
  used to. Two that are open attract, two that are closed repel, and one of each hesitate. An earthquake at either place makes both of
  them shrink back. The page says which it is, and why.
- **Each grows by its own days alone.** No bone bends toward the other one. What a meeting leaves behind on a body is its colour, its size, and a
  stain on the bone where they touched.
- **What moves** is what lives in them, never the bone. It draws together, and that pushes a body along; it
  swells toward the other and comes out through the pores on that side, or draws back. They touch, and are never inside one another (`touch.ts`).
- **They touch softly.** There is water between them, and it has to get out of the way first: the nearer they are, the slower they come, and
  when they have touched they go back a little, as slowly. Where a thorn of the one is about to come in the way of the other, as it turns, they
  feel that before it is there, and make room for it in time (`gives` in `room.ts`; its measures are `SOFT` to `SLOWLY` there).
- **Every time they come together something happens to both of them,** and their waters decide what (`deedsOf` in `course.ts`; `room.ts` shows it).
  Two waters are alike that are no more than 1 apart in pH, and far apart from 3 on; and two have been together for long after 7 of 31 parts of
  their days, which in a season is three weeks. In the Exhibition nothing tells what is going on, neither on the bodies nor beside them: it has to be
  seen, and what is written there are readings. Only somebody who hears the page has it in words (`comingOf` in `words.ts`).

  | Their waters | What comes of it | What there is to see |
  |---|---|---|
  | Neither alike nor far apart; or alike, but not yet for long | One **gives** to the other: the one whose water stood the higher when they met | The one shrinks and grows pale, and the other swells and takes on a tint of its colour, which runs on from where they touch into its body. A part of that stays with both |
  | Far apart | Both **lose their colour** while they touch | The colour goes out of both. Most of it comes back once they part, and a dark stain stays on their bone where they touched |
  | Alike, and together for long | The two **become one** | A skin closes round both. They have one colour and one beat from then on, and do not part again. If they are in balance, no more than 0.25 apart in pH (`EVEN`), and one of them has tendrils, they **grow together by bone** as well: see below |
  | Far apart, and together for long | They **make a new body** (`born.ts`) | It begins between them as a speck, swells to a small ball in a clear skin, and sets out of the gap from its first day on, while the two make room for it (`LEAVES`, `OFF` and `OUT` in `room.ts`): so it is never stuck between them. (If somebody goes to a later day at once, it is there at its place beside them, and pushes nobody.) It grows in the way of the one (whose water was the weaker), from days that are halfway between those of both, and has the bone and the second colour of the other. A mantle and a stem pass on more: the new body has the middle of the other. And so do foam and a twisted shell: it has crystals on it. Both of them feed it |

  So any kind can do any of this with any other. Of the six, Great Salt Lake, Grand Prismatic and Axial Seamount can become one with each other (the first two by bone); Central
  Amazon makes a new body with each of those three, and Dallol with every one; and Blood Falls gives or takes, but for Dallol. About shows all of it with pictures, and lets a
  visitor choose a place and see what its body can do with each of the others.
  Whoever comes in the middle of a showing, or goes to another day, finds both of them as they would be for somebody who has watched from the first
  day: what every earlier meeting has left on them is laid where they touched then, as large as they were (`recalls` in `room.ts`).
- **Growing together by bone** (`knit.ts`) is rare, and it is the days that decide it and not a die: the waters in balance, a quarter of the time together, and tendrils on one of the two.
  Out of 4,536 meetings of 28 places through the twelve months of 2025 that is 200, one in 23; of those with one of the six among them 96 of 1,764, one in 18. In the Exhibition it comes
  to Great Salt Lake and Grand Prismatic (pH 8.2 and 8.3), from 6 December on.

  | When | What there is to see |
  |---|---|
  | In the first day after they have joined | The tendrils that are out already reach over, each to a place on the bone of the other, and lie still there |
  | From the second day on | Bone runs along each of them, from where it comes from to where it has got to: so the tendril lies in a tube of it. They turn together until they face each other, and from then on they move as one |
  | After that | Threads of bone go across from each tube to the next, until all of it is a net. On the last day every joint of it is closed |

  Nothing of it is drawn by hand. Where the feet stand is looked for on the bone of both, the nearest two places first; the tubes are threads under tension, and give way to what pulls at them, so three ways meet at every
  corner; none goes through a sheet, or through what a wall still grows into. The days that both have from then on, each halfway between the one place and the other, shape it: on wet ones its meshes are wider, on cold
  ones its bone is thicker, and the damper they are, the more tubes there are. It has the colours of both, half and half. It is made in a worker as soon as both bodies are there (about half a second), goes by a clock of its own
  (`evenly` in `speed.ts`), so that it is closed in time, and is drawn in with them: it goes behind the one and before the other (`amid` in `live.ts`). How near two waters have to be, how long all of it takes, and how
  many tubes there are (7 to 12) are settings of ours, and none of it is a claim about nature.
- **No light tells what is going on.** Now and then, and not at every stroke, a body is a little lighter for a while, in soft patches, toward the place where the two touch, and then the other from there on: each in the
  colour that it has at that very place, never in that of the other (`passing` in `stuff.ts`, `runs` in `room.ts`; how long that takes and how long there is none after it is `RUNS` and `RESTS`).
- **Not all of them have tendrils** (`drift.ts`). The spiral and the mantle do. Of the others a little goes through the wall into the water, as through the
  skin of a cell, and the other one takes some of it up. Nothing is squirted out and nothing is aimed. It is a few faint wisps, each of some threads that part as they go, and a few soft motes, that have the colour the body
  has at the very place where they came out, with whatever it has taken in there. What kind it is shows only in how it behaves: the wisps of the cracked shell sink, those of the foam rise,
  the motes of the stem and of the net divide, and those of the twisted shell glimmer. There is nothing in it that one could name, and none of it may look like an eye.
- **What comes out of them shows how they stand to each other,** without a word. When they attract, the sacs on
  the side of the other one fill, the large ones further than they ever do by themselves; the tendrils there make
  for the other, lie on it and hold on, and a little more light runs in them. When they hesitate, a little of that begins and
  is taken back again. When they repel, the sacs go flat and the tendrils are drawn in, those that face the
  other the most, and hardly any light is left in them. A tendril that has held on for about two seconds takes
  some of its own colour over as well.
- **Which two.** The six stand in a ring, and each meets the two beside it: Grand Prismatic, Central
  Amazon, Blood Falls, Axial Seamount, Dallol, Great Salt Lake. After those six pairs come Forest Park and the bodies published from
  the Creator, each with one of the six and through its own month. For a first visit it opens with Dallol and Great Salt Lake, which are
  unlike each other from their first day on. Whoever comes back finds the next two.
- **The five controls.** *Meet now* calls them together, whatever their days say. *Conditions* opens paused on the day it was
  asked for, lays its readings beside them, and lets each body be read on a scale as on its own page; the button lets the days go on with
  their readings. *Black light* shows what is alive, and the bone goes dark.
  *X-ray* shows how they stood early on, on five days one inside the other. *Museum mode* plays the season with its data, which fades
  at the end.

- **The days never stand without the button saying so.** It is not told what was last pressed but what the room does (`shows` in
  `exhibition.astro`), with every picture. Days that are dragged along go on from where they are let go, wherever the pointer is by then.
  They go by the clock, also on a computer so busy that the pictures come slowly. On the last day the button brings the next two at once.
  If these cannot be made ready, others are tried, and if none can be had in time the same two begin anew.

Each is held there as its kind is best seen (`heldOf` in `frame.ts`), and on a phone they stand one above the other.

`?pair=dallol,axial` asks for one pair and `?with=<specimen>` for one body; `?day=60` (of the 92), `?light=black`,
`?light=xray`, `?conditions` and `?museum` open it so. `?still` leaves the words out and stands still, for a picture.

### The Creator now

1. **Choose a place.** There are 28, and for each the last twelve months that are over and were measured enough. The days of one are read
   there and then (`/api/place/<id>/month.json`, `src/signals/month.ts`). The page says which kind of body the water makes there in that
   month, and how much each of the others weighs.
2. **A body is born**: it grows in view, in about ten seconds.
3. **Try another, or keep it.** Another is a second body of the same days.
4. **Publish.**

*Advanced* is shut until it is opened. In it are thirteen to fifteen sliders (`hands.ts`). Ten are for its form, and have names of their own on
each kind: on the twisted shell, for one, *Its salt*, *Its flakes* and *Its twist*. The others are for its tendrils or its wisps, for its sacs on the two
kinds that have any, for the skin of the spiral (from *Calm* to *Stirred*), and for its two colours. Each moves one thing by degrees, away from what its
place gave, and deals no new chances, so that it stays the same body. For its form it is grown anew; the others act at once. There is no list of
shapes: the place and its month give the kind. A line about it can be written there, and its skeleton saved for a printer.

`/dashboard/creator?place=hilo` begins at a place, `?id=` opens a body that was kept, `?specimen=dallol` one
that is on the site, to be changed where it stands, and `?like=dallol` begins a second one from it.

A kept body is three files in the dashboard's store (`grown/<id>.json`, `.jpg` and `.body`). Published it is
three files of the site: `src/content/grown/<name>.json` (all that it is grown from, its words, and the
readings of the one it meets), `public/stills/grown/<name>.jpg` and `public/bodies/<name>.body`. Out of the
first the third can be grown again at any time.

The six can be changed as well (`?specimen=`). Home, its page and the Exhibition then show the one that was
published. Those that were grown for the Exhibition follow with `npm run pairs same`, which keeps whatever was
moved by hand. To hide a body, put `"hidden": true` in its file: it is left out of the lists, of home and of the
Exhibition, and keeps its page. If it is one of the six, run `npm run pairs same` after that: the two beside it in the ring meet each other then (without Blood
Falls that is Central Amazon and Axial Seamount), and their picture for the dashboard is to be taken. About leaves out what it cannot show any more. Give `src/data/meets.json` another
pair, if the hidden one was in a picture there, and write the new number in the text of that page, which says *six places* twice (`src/content/pages/about.md`). The Creator still gives any of the six to a body that is published from it, as the one it meets (`metBy` in `gather.ts`): so take the hidden one out of `some` there
for as long. Take the line out again, and all of it is as it was. (This was tried with Blood Falls on 31 December 2026: Central Amazon and Axial Seamount make a new body, one of streams.)

### What is in it

What lives in a body fills what its bone leaves free: between the bars of the mantle and the net, and behind the wall of the
others (`rawbody.ts`). In the stem it runs in every stream, and comes to light at their ends. It is laid a little behind the bone and gets thicker over some days. In the cracks of the ice that takes longest, so
that they begin as hairlines. In the foam it lies in many lobes, side by side, and in the twisted shell it fills the ridges and winds round with them. The damper the air of its days, the fuller it is.

It breathes, once in 5.6 seconds and all of it together (`soft.ts`). No wave runs through it: that looked like an effect laid over a body, and
not like breath. The sheets of the mantle, and the skins that a new body has from one, fill and slacken between their ribs with it, now all at once and now one
after another. Bone never moves.

### No faces

It takes very little for something young and round to look at you. Each of these was seen on one of these bodies while they were made, and this is what
holds now:

| What it looked like | What did that | What holds now |
|---|---|---|
| An eye | One round hole on a smooth place; one sac in a round opening; an opening that ends in two points; a wide pore with tissue close behind it, that shone; a small dot of colour in a large clear drop | What lives in a young spiral fills its soft end as far as that goes (`young` in `raw.ts`). Openings come several together and in many sizes, and those of the foam are ovals. In the twisted shell two pores become one only in the midst of a furrow, where it is deep. In each there is a froth of sacs, none like the next, and finer where the opening is small |
| An eye between its lids | A hole that began in the middle of a clear window, or one ball of tissue behind it | A window does not tear: its glass goes, all of it at once (`GOES` in `bars.ts`). Under it lie many lobes, out to under its borders, and the largest bubble never lies in the middle |
| A horned head | Two thorns above a single opening | The foam is held so that many of its openings lie side by side (`HELD` and `RIGHT` in `frame.ts`) |
| A sly face, a skull with teeth | Two of the foam's ovals side by side that lay level, and a third or a slit below them | The foam winds the way round on which its ovals stand steep, as the body is held (`steepOf` in `frame.ts`, `turns` in `foamed.ts`). So the same days wind one way on the left of the Exhibition and the other way on the right |
| A mouth | Tissue that came through the wall; a red furrow that ran straight into a smooth end | It is no thicker anywhere than there is room for it. The ridges of the twisted shell wind round both its ends (`WHORL` in `twisted.ts`), the wall there is white, and salt sets on them |
| A scoop on a cone, a brain in a jar | A white body with a smooth clear dome on it, and one lump in that | The borders run on over the glass as veins, and nowhere is there a line between glass and porcelain |
| Two eyes, a skull | Two holes side by side at a round end, or two clear or dark patches there | A wall is laid milky and shut, and its pores and openings come in it some days behind the edge (`late` in `walled.ts`) |
| A beak or a snout | An end drawn out to a point; an edge with a cleft in it | Ends are blunt, and an edge is whole while it grows |
| A bird or a fish | A smooth, bare, round end | It has a crown of thorns, a crust of salt or a tuft of roots |
| A nose | A thorn that points straight at whoever looks | None does (`AHEAD` in `foamed.ts`) |
| Ears | Two horns alike, side by side | No two are of one length, and they stand all the way round |
| Arms and legs, a paw, a crest | A few long thorns by themselves, or a row of them along both sides; a few straight horns on something small and curled | Many short ones. The spiral has longer horns, many and alike, that bend back like sickles, and none before it is large (`GROWN` and `BOW` in `coiled.ts`). The ice has long ones as well, and between them many short ones all round its edge |
| A head on a tail | A small round chamber where the spiral begins | It begins as a plain end that only thins out (`PLAIN` in `coiled.ts`) |
| Hands, claws or a broom | Ribs that all ended at one place, in two or three fingers each | Every stream of the stem goes on to the last day, and divides by itself, where it has room |
| A mouth with a fringe | A stem that hardly opened, in a month of low water: a pipe of streams | It opens all the same (`least` in `branched.ts`) |
| A cat | A fat red star with two points up, in a young body | What lives in the ice begins as hairs, many of them at once, and gets broad only when it has branched |
| A bowed head | A round end that leans toward whoever looks | The foam is shown a little from below on its page |

Whoever changes how a body grows has to look at it again, enlarged: on some ten days of its growth, as it stands on its page and on both sides
of the Exhibition, in room light, in black light and in X-ray.

### What comes out of it

What lives in a body comes out where its bone lets it. All of this is worked out each time a body is opened (`comes` in `rawbody.ts`), so
nothing of it is kept in its file.

| What | On which | Where, and when | How many |
|---|---|---|---|
| Sacs | The net and the foam | On the net they swell in its widest meshes. On the foam each bubble that has burst is full of them, side by side: they gather under its floor before that goes | Forest Park 22, Dallol 162 |
| Tendrils | The spiral and the mantle | Through openings from which the way out is free, as far from one another as they can be, three days after such an opening was laid | 13 each: by the water that ran, and by the rain |
| Wisps and motes | All others | Through the pores, and on the stem from between its streams. More on the side of the other one: each place seeps for ten to twenty seconds, and then another does | Two or three wisps at a time, and six to ten motes |

The damper the air of its days, the more comes out, and the further.

A sac is a skin that is held by the rim it comes through and blown up behind that, as a bubble is on the end of a
pipe. With little pressure it comes up low and folded, with more it is half a ball, and with more still a ball on a
neck. No sac is blown further than there is room for it beside the others. Each fills and draws back at a time of its
own, a few at once and never all (`sacs.ts`, `soft.ts`).

A tendril is as fine as a hair and draws down to nothing. It is clear toward its end, and light runs in it. It hangs
in the water as a fine rope does: it comes to its shape slowly, its end last, and stays behind a little when the
body moves. Where bone is in its way it lies along that (`bones.ts`). One that has got caught draws itself in, and
feels its way out again. None of it goes faster than a slow gesture.

### Reading it

What a day did is said at the place on the body where it did that (`tags.ts`, `words.ts`): a few small words and a fine line, such as
*seafloor +3.1 cm* or *14 mm of rain*. They are readings, and never tell what is going on. They come while the days go by, and go again. Under the body on its page lies a scale, a line to a day, as
wide as the days are on the body, with the date and the reading of the day it stands at; a hand on it takes the body to another day. The
charts beside it go with the same day, in the Exhibition for both at once.

### How it is seen

It is drawn in two ways, of the same matter and under the same lamps.

- **Standing still, and by itself, it is photographed** (`look.ts`). The picture is the average of many exposures
  (up to 960), through a wide lens, with soft lamps mostly behind the body.
- **While anything moves** another picture stands in, made in one go and with nothing in it left to chance,
  so that nothing can flicker (`live.ts`). The photograph comes up over it about a second after the body has
  come to rest. In the Exhibition and on the home page there is always something moving, and this is the
  picture throughout.

**The lens is on what happens.** While a body grows it is sharp at the living end, and two that touch are sharp where they do; what lies nearer or
further goes soft. A click on any place of a body brings the lens there, and a click beside it lets go again (`click.ts`). Pale specks
hang in the water before and behind (`air.ts`).

The bone is rounded as finely as it has to be from where it is looked at: by the graphics card while it
moves, and in the worker once it stands. Sheets and webs have half as many steps while they are far, where one step is hardly wider than a point of the picture, and across twice as many from near by, so that their edges stay round (`patched` in `live.ts`). The photograph never keeps the graphics card more than one
picture behind, so that the body follows the hand at once. Where most pictures come late the moving
one is drawn smaller, but only if that helps: a browser that saves power shows thirty a second whatever is
drawn, and there it stays whole (`pace.ts`). As long as more than thirty a second are shown it is never drawn at less than
two thirds of its size; when a body comes into the picture or leaves it, the measuring starts anew.

Its opening picture is on a specimen's page from the start and gives way to the body itself, which is
there after one to two seconds. Nothing is made ready in the midst of a movement: what the wisps, the skin
round a pair and a later body are drawn with is compiled, and asked for once, while the room is still
loading (`readied` in `air.ts`).

### Its files

| In `src/grown/` | What |
|---|---|
| `places.json`, `places.ts` | The 28 places with their year, the six, and the number of each. Written by `scripts/places.mjs` |
| `own.json`, `own.ts`, `usual.json` | What was measured of the water, a number to a day, and what is usual at each place in each month. Written by `scripts/water.ts` and `scripts/usual.mjs` |
| `nature.ts`, `gather.ts` | What a place's days give to a body; and a month or a season with all of that in one piece |
| `water.ts`, `kinds.ts`, `deal.ts` | What the water does there, day by day; which of the seven kinds that makes; and how one of several is dealt its kind |
| `raw.ts` | What a body of a kind is said to be, and how its days are read, alike for all seven |
| `coiled.ts`, `folded.ts`, `branched.ts`, `foamed.ts`, `cracked.ts`, `twisted.ts`, `netted.ts` | The seven ways to grow |
| `cores.ts`, `sheets.ts`, `salts.ts` | What they share: the middles that bars can make; how a sheet is laid at its edge; and the crystals |
| `germ.ts`, `speed.ts` | The drop that each begins as; and how fast it grows |
| `knit.ts`, `joined.ts` | The bone that two bodies grow together by; and both of them as one print |
| `bars.ts`, `sleeves.ts`, `walled.ts` | Bone out of what they lay: bars that flow into one another, and the skin each has for itself until they have; and a wall with pores, openings and thorns |
| `rawbody.ts` | A body on any day of its growth out of all that, with what lives in it, what comes out of it, and its print |
| `webs.ts`, `plated.ts` | How sheets and webs are drawn and move; and the same as plates to be printed |
| `skin.ts` | The skin that an earthquake stirs |
| `hands.ts`, `palette.ts` | What a maker can move by hand, and the colours |
| `made.ts` | A body as its maker has it: place, days, number, hands. All that it is grown from |
| `shape.ts`, `closer.ts`, `runs.ts` | A closed surface; the same from near, rounded again where it is seen to need it; and which of it is in the picture at all |
| `bones.ts` | Where bone stands on any day, for what has to keep clear of it |
| `soft.ts`, `sacs.ts`, `threads.ts` | How the soft parts move; and the shape of a sac and of a tendril, and what they are made of |
| `body.ts`, `worker.ts` | All of it for one moment, made beside the page so that the page is never held up |
| `keep.ts`, `written.ts` | A grown body as a small file, and what it was grown from as one that people can read |
| `stuff.ts`, `look.ts`, `even.ts`, `live.ts`, `air.ts` | Bone, flesh and film as light meets them, and the lamps; the photograph, and the order its chance is dealt in; the picture while something moves; and the specks in the room |
| `one.ts`, `frame.ts`, `pace.ts` | One body on the card, where to look at it from, and how large the moving picture is drawn |
| `studio.ts`, `stage.ts`, `click.ts` | One body by itself, for a specimen's page and the Creator (`src/components/Body.astro`); and the place that somebody clicked on |
| `room.ts`, `course.ts`, `touch.ts` | Two of them, for the Exhibition and the home page: how they move, what they are to each other and what comes of it, and where they touch |
| `born.ts` | The new body that two of them make |
| `drift.ts`, `veil.ts` | What of some of them goes through the wall into the water; and the soft skin about two that are one, or about a new body |
| `pairs.ts`, `pairs/` | Which two meet, their days, the twelve bodies of the Exhibition, and those that two of them make. (The one that Forest Park meets lies with the specimens: `public/bodies/forest-park.beside.body`) |
| `words.ts`, `tags.ts`, `reads.ts` | What is said of a day, and where on the body; and the readings beside it (`src/components/Month.astro`) |
| `print.ts`, `press.ts`, `pressing.ts` | The skeleton as it is to be printed; and the same for a page on which the body does not stand (the dashboard's first), made in a worker of its own |
| `whole.ts` | Whether a body came out whole: nothing loose, and of the first four no cell torn |
| `sim.ts`, `net.ts`, `inner.ts`, `flesh.ts`, `arms.ts`, `life.ts`, `out.ts` | The first four, at `/lab/grown`: how they grew as a skin of cells, their skeleton as a net of threads, a second wall and what lives in them, how that stood at any moment, and what comes out of it |
| `months.ts`, `grand-prismatic-2025-*` | Their readings, and what grew from them |
| `laid.ts`, `trunk.ts`, `plans.ts`, `walls.ts`, `within.ts` | How the seven kinds grew until 30 December, as a skin of cells along a trunk. No body on the site grows so any more. `laid.ts` still says what the seven kinds are |

Elsewhere: `src/model/grown.ts` is the one shape every grown body is checked against, `src/server/grown.ts` keeps and
publishes them, and `src/signals/month.ts` and `water.ts` read a month and what was measured in it.

A `.body` file of one of the seven kinds holds its days and its habit and nothing of its shape, which is worked out anew each time it is
opened. That gives the same body everywhere, because the numbers it starts from are rounded first (`near` in `raw.ts`). A `.body` file of
one of the first four is what grew. One that no longer fits its readings or its habit is grown again in the browser.

### A new month

1. `npm run water` reads what the water did, up to yesterday, at Axial Seamount, Manaus and Great Salt Lake, and writes it to
   `own.json`. (The river at Grand Prismatic is read with the weather.) The areas at Dallol and at Blood Falls are not read by it: they were
   measured in the satellite's pictures, month by month, and have to be added to the same file by hand.
2. `FROM`, `TO` and `MONTH` at the head of `scripts/pairs.ts` say which season the Exhibition shows, and which month the specimens are. They are
   to be such as were measured at all six.
3. `npm run pairs` reads those days, grows the specimens, the twelve and what those make between them, looks each of them over (closed, no edges crowded, and nothing that hangs on nothing),
   and writes them down. It takes a minute or two, and writes nothing if one of them fails. `npm run pairs same` grows them from the days that are
   on file: that is what to run after a change to how bodies grow (the files of the seven ways to grow, what they share, `raw.ts`, `bars.ts`, `walled.ts`, `rawbody.ts`, `course.ts` and
   `born.ts`). With names after it (`npm run pairs same blood-falls .and.`) only bodies whose name has one of these in it are grown anew.

Nothing renews it by itself yet. The specimens need new pictures after that, and so do they when something changes in how bodies look. For each,
open `/dashboard/creator?specimen=dallol`, wait until it stands there, and save its picture as
`public/stills/grown/dallol.jpg` from the console:

```js
Object.assign(document.createElement('a'), { href: URL.createObjectURL((await __studio.portrait()).picture), download: 'dallol.jpg' }).click()
```

The pictures of those in the Exhibition (`public/stills/season/`) are only shown on the dashboard, beside *Save as STL*. For one of them, open any specimen's page
in `npm run dev`, and there:

```js
const { PAIRS } = await import('/src/grown/pairs.ts'), { lyingOf } = await import('/src/grown/frame.ts')
const { guests, born } = PAIRS.find((p) => p.key === 'dallol,great-salt-lake').staged(), one = guests[0] // or guests[1], or born.guest. (For forest-park.beside.jpg: besideSix, from the same file, of what /bodies/forest-park.json says)
await __studio.open({ ...one.from, stance: lyingOf(one.from.grow.habit.build.kind) }, one.colours, 31, true)
// once it stands there:
Object.assign(document.createElement('a'), { href: URL.createObjectURL((await __studio.portrait(800)).picture), download: 'dallol.with.great-salt-lake.jpg' }).click()
```

The card of the two that grow together has a picture of both (`<a>.joined.<b>.jpg`, beside those). It is taken of the Exhibition on its last day, `/exhibition?pair=great-salt-lake,grand-prismatic&day=92&still`, with
`__room.holds = true` as below, and cut to 976 × 800.

The pictures in About of what comes of two that meet (`public/stills/meet/`) are of the days that `src/data/meets.json` names. For one of them, open that pair in the
Exhibition on that day (`/exhibition?pair=axial,dallol&day=79&still`), let the day stand still with `__room.holds = true` in the console, wait some eight seconds, and
save the window at 1200 × 675 as `pales-3.jpg`.

The year of each place is renewed with `node scripts/places.mjs`, after `climate.mjs` and `land.mjs`, and what is usual there with
`npm run usual`. What was published from the Creator stays as it was.

### In print

In the file for a printer no wall and no bar is thinner than is asked for: 0.8 mm. The flesh, the sacs and the tendrils are soft, and none of
them is in it. Sheets and webs are: each as a plate of an even thickness with real holes, that goes a little way into the bone (`plated.ts`).
Their holes are as fine as can be printed, and so there are fewer of them than on the screen.

| 0.8 mm at the least | Size at 200 mm | Volume | Holes that are open | Parts besides the bone |
|---|---|---|---|---|
| Axial Seamount, 19 horns | 178 × 89 × 200 mm | 128.8 cm³ | 847, all that it has | |
| Grand Prismatic, 14 thorns | 200 × 141 × 162 mm | 34.1 cm³ | 2,949, and 3,054 at 300 mm | 8 sheets |
| Central Amazon, 171 forks | 200 × 159 × 170 mm | 55.0 cm³ | It has no pores | |
| Dallol, 16 thorns | 147 × 149 × 200 mm | 312.4 cm³ | 221 of its 232, and all of them at 300 mm | |
| Blood Falls, 18 thorns | 175 × 200 × 71 mm | 62.4 cm³ | 63, all that it has | |
| Great Salt Lake, 9 thorns | 116 × 102 × 200 mm | 227.1 cm³ | 749, all that it has | 161 crystals in 311 parts |
| Forest Park, 5 thorns | 114 × 101 × 200 mm | 27.4 cm³ | 177, all that it has | |

Each part is closed, and each stands a little way in the bone, so that a slicer takes them for one. This is reckoned, and has not been in a slicer
or on a printer. All that meet in the Exhibition and what two of them make are looked over in the same way.

**Two that have grown together are one print as well** (`joined.ts`; on the dashboard the card *The two as one*). Great Salt Lake and Grand Prismatic come to 200 × 119 × 133 mm and
68.1 cm³ at that size, with 2,518 of their 2,685 holes open, and the net between them holds both: bone, sheets and salt are 213 closed parts that stand in one another.

### The first four

`/lab/grown` is the bench the first grown bodies stand on, and nothing links to it: four from Grand Prismatic Spring, each from one month of 2025,
December, and March, June and September (`/lab/grown/2025-03` and so on). They are of an earlier plan. Each is a living skin of cells, one cell to a pore: it is pushed outward from inside,
cells that are stretched divide, and the wall between two cells is a thread of the skeleton. They stand on a point: strands push outward from
the middle and make their points, and the skin draws itself tight over them. A body with no `kind` in its
file is one of these too, and is still grown to the last corner as it was.

- Wind that has run far enough begins the next points, one, two, three or five at once by how hard it blows, a golden angle on from the last.
  What grows down the wind grows long. The light, a river or the waves hasten the growth, by what there is at the place.
- The warmth of the ground lifts the flesh into the points, and lays it down lighter or deeper. Rain lets the pores grow larger, and melts a
  young wall here and there. Below 4 °C the skin hardens sooner and the points turn outward.
- What kind of body a place gave went by its year (`habitOf` in `nature.ts`): long bare needles where it is dry, a skin blown full where the air is
  still and wet, stouter points in the cold. Behind the outer net stands what is left of a second wall, and the flesh lies round the
  stem in lobes, a golden angle apart (`inner.ts`, `flesh.ts`).

For one more month there: `npm run readings 2025-07`, a line in `months.ts` with `wide: 1`,
`npm run grow 2025-07`, and then its picture, in the same way from `/lab/grown/2025-07`: it is
`public/stills/grown/grand-prismatic-2025-07.jpg`, and `(await __studio.portrait()).wide` is the number for
`months.ts`. After a change to how bodies grow, `npm run grow` grows all four.

| 200 mm long, 0.8 mm | Size | Volume | Threads made stouter | Pores still open |
|---|---|---|---|---|
| March, 9 points | 156 × 177 × 200 mm | 13.1 cm³ | 67% | 1,680 of 1,783 |
| June, 5 points | 63 × 121 × 200 mm | 8.5 cm³ | 58% | 1,241 of 1,287 |
| September, 3 points | 77 × 145 × 200 mm | 13.4 cm³ | 46% | 823 of 831 |
| December, 17 points | 177 × 200 × 158 mm | 14.1 cm³ | 89% | 3,222 of 3,772 |

## How it is put together

| Where | What |
|---|---|
| `src/body/` | How a body is grown: the shell (sites on a sphere, a Voronoi lattice, a distance field, a mesh), the bone finish, tissue, strands, the soft inner bodies, the smaller things that grow on them, and the thin sheets a body holds out past its skeleton (`membranes.ts`) |
| `src/stage/` | The room: lights and camera, one body on a stage, the encounter between two, the outline of each one's bone that keeps them out of one another (`hull.ts`), and the bridge they build when they join |
| `src/model/creature.ts` | The rules that turn a place's readings into a body, each with its reason in words (what a new body is made by, and what a body kept earlier is still made by, are written at its head and under *The dashboard* below), and the chance that settles what the readings leave open (`?seed=` has the same body again; 0 is the plain one) |
| `src/model/individual.ts` | A named specimen grown for a visitor is one of its kind, and not the same one twice; and, for a specimen that has a rarer second form, which of the two this one is |
| `src/shown.ts` | What is shown and what is hidden (see *What is hidden*) |
| `src/model/listed.ts`, `src/model/answers.ts` | Which specimens the public pages show, and what each of them answers to |
| `src/grown/` | The grown bodies, day by day from one real place each, and all that draws them and moves them (see *Its files*) |
| `src/model/grown.ts`, `src/server/grown.ts`, `src/signals/month.ts`, `src/signals/water.ts` | The same for them: the one shape each is checked against, how one is kept and published, how a month at a place is read, and how the gauges are |
| `src/content/grown/`, `public/bodies/`, `public/stills/grown/` | The grown specimens: what each was grown from, the body itself, and its picture |
| `src/signals/` | The sources, read on the server, and the invented levels made from them |
| `src/pages/api/` | `signals.json` (the older bodies' readings), `place/[id].json` (the readings at one place or station) and `place/[id]/month.json` (one of its last twelve months, a row to a day, with all else that a grown body is grown from) |
| `src/model/design.ts`, `schema.ts` | What a maker asks for in the Creator (pushes, nudges, readings given to its layers, temperament, what it answers to), and the one shape every saved body and specimen is checked against |
| `src/model/layers.ts` | What moves what: every reading a place gives, as a level from nothing to all of it; the attributes of a body by layer, each with its place's own rule; and the kinds of thing that grow on it |
| `src/dash/creator.ts` | The older Creator's page: the stage, the weights, the live readings, saving and publishing |
| `src/dash/atlas.ts` | The map a reading is chosen on |
| `src/signals/spots.ts`, `src/data/stations.json` | Everywhere a reading can be taken at: the twenty-three places and the stations, and where each falls on the map |
| `src/data/land.json` | The outline of the world's land for that map, as one path |
| `src/server/` | The dashboard's server side: who may come in (`auth.ts`), where bodies are kept (`store.ts`), the rules for a saved body and the writing of a specimen's file (`animals.ts`), and how a file reaches the repository (`publish.ts`, `github.ts`) |
| `src/middleware.ts` | The door: everything under `/dashboard` and `/api/dashboard` needs a signed-in maker |
| `src/signals/bind.ts`, `src/stage/bound.ts` | A body answering to a reading while it is shown: the rule, and the public pages' use of it |
| `src/sound/` | The room's sound: which microphones are open in the world (`mics.ts`), playing one live and listening to it (`room.ts`), a sound as twelve bands of pitch (`bands.ts`), and a sound as the time it keeps and the note it holds (`tune.ts`) |
| `src/stage/attune.ts` | What sound does to a body's health: a beat its heart falls in step with, a note that goes with its own, and noise that wears it down |
| `src/body/signal.ts` | Colour that changes while you watch, as a squid's does: three sizes of colour spot and a sheen under them, and what is done with them (darkening, blanching, passing clouds, a warning face, flicker). Every soft material draws it, through `lit` |
| `src/visitor/`, `src/stage/visitor.ts` | The visitor in front of the screen, read by a camera on their own device and kept as a few numbers (`state.ts`); and what a body does about them (see The visitor, below) |
| `src/export/stl.ts` | What is printed, as a file for a printer, and the check that it is one closed piece |
| `src/export/older.ts`, `older.worker.ts` | The skeleton of one of the older bodies as such a file, grown again from its recipe beside the page, for the dashboard's first page. (The grown ones have theirs from `src/grown/press.ts`) |
| `src/export/sheets.ts` | A body's sheets made solid and laid into the field its skeleton's skin is drawn over, so that bone and sheet print as one piece: a sheet hung from a frame as it stands, one that leaves through the wall tied to the bone beside it |
| `src/content/` | The named bodies and the About text, as files |
| `src/data/water.json` | How sour or how limy the water is at each place, where that is known, and by whom |
| `src/data/places.json` | The twenty-three places, with a year of climate and their ground. Written by the scripts |
| `scripts/` | `climate.mjs` (the year, from the Open-Meteo archive) then `land.mjs` (tree cover and greenness from NASA MODIS, height from the Copernicus model). Run by hand when places change; either takes the ids of the places to read (`node scripts/climate.mjs mcmurdo`) and leaves the rest as they are on file. `maker.mjs` names a maker who may sign in. `visitor.mjs` runs by itself before `dev` and `build` |

Every public page carries a title, a description and a picture for wherever its link is shared (`src/layouts/Site.astro`): `public/og.jpg` for most, and a specimen's own still for its page. The addresses in those tags need the site's own address, which is `site` in `astro.config.mjs`: `SITE_URL` if it is set, or else the address Vercel gives the project. The mark in the browser tab is `public/favicon.svg` (with `favicon.ico` and `apple-touch-icon.png` drawn from it).

There is no database. Everything the public site shows is files in this repository: a specimen
is `src/content/specimens/<name>.md` and `public/stills/<name>.jpg`, and a grown one the three files named
above, whoever or whatever wrote them. The site can be moved with its repository alone. Only bodies still being worked on live
elsewhere (see below), and losing them would lose no published specimen.

## From one page to the next

The page that is left fades, and the one that comes begins in the dark (`src/components/Turning.astro`, and the end of `site.css`). What both of them have goes over from
where it was: the line under the names in the bar, and the picture of a specimen that somebody clicked on. It is a few lines in the page's head and no framework, so every
page is still a page of its own. Browsers have a way of their own for this (`@view-transition`); it was tried, and one version of Chrome showed a white sheet at most of the
changes. Whoever has asked for little movement gets the next page as it is.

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

**From here on this section is about the older Creator** (`/dashboard/creator-before`) and the bodies made in
it, except for what it says of keeping, publishing and taking off, which goes for both. For the one that opens now
see *The Creator now*, under *Grown bodies*.

**How a body is made there: the return.** From 20 to 22 December 2026 the whole collection was
taken toward a folder of Montse's examples: five more builds, then a lean toward them, then the
method (all three are written out below, because a body kept in those days is still made by
them). Her word on it was that it had grown too complicated, that most things were better
before, and that those styles were meant for one or two kinds of animal. So the rules went back
to what they were on 19 December (commit `b0ccf43`), and what came of the examples is kept for
two kinds, each at a place of its own. The engine did not go back: the layers and what moves
them, chambers that fill and empty bladder by bladder, the arms, and sheets in the print are as
they are now.

*What went back.* A body numbered from 100,000,000 on (`RETURNED` in `src/model/creature.ts`),
which is where the Creator numbers a new one, is thrown for among the builds there were on 19
December and no others. It leans toward nothing. It carries none of the method's marks of a
place: no sails by the rule, no trunks, pearls, veils, horns or threads. Chance makes none
winged, and it has arms only where its maker gives it some. Its tissue is what a place gave
then: clear jelly with the sea on most sides, packed cells under closed forest, bands where its
year swings hard, and otherwise its kind's own. (One build of that day has sails of bone, the
*winged* one that Aléria is. It is thrown for as it was then, by about three bodies in a
hundred.) The specimens are the files and the pictures of that day, with the two new ones below.
Venária, Margária, Velária, Lintéria and Cotília are no longer shown; the two that were called
Patágia and Flabélia have given their names to the new ones; Aléria answers to the wind over Forest
Park again; and
Orilia, Véspora and Auliria have no rarer winged form. All of it is in the history
(`git show 84135cf:src/content/specimens/linteria.md`).

*What was checked.* The code of 19 December and the code as it is now were each set to make the
same bodies. Of 5,520 numbered below 100,000 (every place, from its year and from weather, with
and without things asked by hand), none differs. Of 5,040 numbered from 100,000,000 at the
twenty-one older places, each against the body the older code makes for that number, 2,004 are
that body whole, 3,036 are that body in another palette (352 of those with clear tissue, which
two of the palettes give), and none differs in any other way.

*Palettes.* A new body wears one of six (`PALETTES` in `src/body/colour.ts`). Which one is thrown
for, by weights its place gives (`paletteOdds` in `creature.ts`): so most bodies of a place are in
the colours such a place is known by, and not all of them are.

| Palette | Its colours, from cold to warm | Its weight at a place |
|---|---|---|
| First colours | The saturated scheme the first bodies had: blue, through violet and rose to amber, the colours of living flesh among them | 1, everywhere |
| Earth and flesh | Solid colours, as of moss, bark, soil and flesh: green, through olive and ochre to rust and terracotta | By its trees (all of it where 70% of its ground is under them) and by how green it is the year round; less where part of its ground is sea |
| Cold water | Cool light colours with little pigment in them: violet-blue, through blue to teal. Its tissue is clear | By how hard its coldest month is (from 2 °C down to −12 °C), and by its snow |
| Reef | Warm and cool together: turquoise or blue with coral, gold or magenta on it, or the other way about (two bodies in five). Its tissue is clear | By the sea about it, where its coldest month is warm (from 16 °C up to 22 °C) |
| Pastel | Light colours that sit on white bone: blue, through teal and green to gold in damp air, or through violet to magenta in dry air | 0.15 everywhere; up to 0.8 more by the share of its ground that is sea; 0.5 more for a mantle, which is a jelly |
| Mineral | Dusty light colours, as of sand, salt and fired clay: straw, through ochre to red rock, with the green of weathered copper on it | By how much of its ground is bare (from 30% to 90%) and by how little rain it has (from 600 mm a year down to 100); less where part of its ground is sea |

A palette whose weight at a place comes to less than 0.12 is not thrown for there. Where a body's
palette is one of the two clear ones and its place gave it no tissue of its own, its tissue is
clear jelly; where its place did give one, half are. A ferrofluid is black, and a body with
nothing alive inside has nothing to colour: neither wears a palette. Within a palette warmth
still gives the hue (the mean of the last thirty days, from −5 °C to 30 °C), life about a place
still says how far apart its colours stand, and chance still turns the hue a little. A maker may
name any palette for any body on the Body tab (`Hand.palette`), and its skeleton keeps the tint it
had. The *Why* tab says which palette a body wears, how likely its place makes each, and by which
readings.

Of 300 bodies from each place, in a hundred: Forest Park earth and flesh 62, first colours 34,
pastel 5; Malé reef 53, pastel 29, first colours 18; Longyearbyen cold water 50, first colours 24,
mineral 17, pastel 10; San Pedro de Atacama mineral 51, first colours 45, pastel 4; Hilo first
colours 46, earth and flesh 22, pastel 18, reef 15; Chamonix first colours 43, cold water 29,
earth and flesh 20, pastel 8. Death Valley and Tamanrasset make ferrofluids, which are black.

*The two kinds.* Two places are each known for one animal, and every body made from either is
built after it (`after` in `src/data/places.json`, `kin` in `creature.ts`). They are the only
bodies with wings of the newer sort, and the only ones that carry anything of the five later
builds.

| | Medusa | Butterfly |
|---|---|---|
| Its place | Jellyfish Lake, on Eil Malk in Palau: a marine lake, joined to the sea through the rock, where golden jellyfish cross the water after the sun every day | El Rosario, in Michoacán, Mexico: the fir forest above 3,000 m where monarch butterflies pass the winter |
| Its year | 28.1 °C; 4,022 mm of rain on 278 days; the sea on 96% of the ground about it | 9.2 °C; 1,483 mm of rain; 3,266 m up; 71% of its ground under trees |
| What lives in it | A mantle | Chambers |
| Its skeleton | A slender body with wide windows, and three or four frames standing from it as the bones of a hand do | A slim body with two fans of bone lace or four, an upper pair and a lower, the end of every ray rolled; pearls where the lace ends; two feelers at its head; tails hanging below |
| What it holds out | From each frame a wide clear sheet of its own tissue, pleated, and beaded along its free edge; and about a dozen long lit tendrils | Nothing soft. Its wings are bone, and stand still |
| What moves that | The water it floats in. Its sheets ripple slowly by the tide or the swell there and do not stream down the wind (`Membranes.water` in `src/body/membranes.ts`); its tendrils sway by the same. In a flat sea its sheets are still three quarters out (`SHEETS_OUT` in `creature.ts`), and the swell opens them the rest of the way | Nothing: what moves in it is its chambers, as in any body |
| Its palettes, in a hundred | Reef 46, pastel 34, first colours 20 | Earth and flesh 68, first colours 28, pastel 4 |
| In the Exhibition | Patágia (`patagia.md`), body no. 100,000,007. Its body follows the tide there, its tendrils and sheets the swell | Flabélia (`flabelia.md`), body no. 123,456,789. Its body follows the warmth of the air there |

The medusa is made of the build hung with sheets and the butterfly of the crested one (see *What
a body does*), each with figures of its own. Both specimens were made in the Creator and
published from it, with nothing asked of their skeletons; their names are working names. Five
bodies were looked over for printing in the Creator (Patágia and two more medusas with their
sheets laid in, Flabélia, and one more butterfly), and the bare skeletons of 79 new bodies outside
it (27 medusas, 32 butterflies, 20 from the other places): each is one closed piece. At 120 mm a
medusa's sheets are 0.5 to 0.6 mm thick, which the page says is thin for most printers.

On the Skeleton tab, the six weights that came with the later builds (Veined, Veiled, Pearled,
Fanned, Horned, Sheeted) are shown for a new body only where it has something for them to move:
Pearled on a medusa; Pearled and Horned on a butterfly. (How long their wings are is on the Wings
tab, both ways, so Fanned and Sheeted are not shown for them.) The later walls and designs are not
in its Shape and Wall lists. A body numbered below 100,000,000 keeps all of them.

### Its wings, by hand

A body that holds out sheets, fans or sails has a tab of its own in the Creator, *Wings*. A body
with none has no such tab. What is asked there is kept as `wings` in its design (`Wings` in
`src/model/design.ts`), and with nothing asked every body is exactly what it was.

| | Sheets of soft tissue (a medusa) | Fans of bone (a butterfly) | Sails of bone (Aléria's build) |
|---|---|---|---|
| Length | from under half to 1.6 times as long. The frames they hang from stay as they are | the same | the same |
| Spikes | 3 to 11 to each: one to each finger of its frame, so the frame gains fingers. A sheet with no frame has 3 to 8 | 3 to 18 rays to each | its veins, 3 to 9 |
| Speed, size of movement, ripples | each a slider, and a reading it can rise and fall with | none: bone does not move | none |

Movement (`Move` in `src/body/membranes.ts`) is changed on the living animal at once, and nothing is
grown again. *Speed* is how quickly folds and ripples go along a sheet, from a quarter to 2.8 times
its own pace; *size of movement* is how far it folds over at each beat, from not at all to 2.3
times; *ripples* are how deep the waves are that run out to its edge, from none. Each goes by what
it always went by (its heart; and for ripples the wind, or its sea) until it is given a reading of
its own, or made steady. A reading is live: the body goes on answering to it on its page and in the
Exhibition. Measured on a sheet by itself (`studies/return/moves.mjs`, kept out of the project),
each slider moves its own part evenly in both directions and hardly touches the other two. 242
skeletons with length and spikes at the ends of their sliders were each one closed piece. In a
print with its sheets, a medusa with both at their most lost one sheet of three, which could not be
joined to the bone; the page says so when that happens.

Every figure here is the work's own first guess, and each is in one place: the six palettes and
their weights, the two places, and how each kind is built.

**Why a body is as it is: the method (bodies numbered from 10,000,000 up to 100,000,000).** This
is how bodies were made on 21 and 22 December, and how one numbered in that range is still made,
so that a body kept then opens as it was. A new body is not made by it (above): of what follows,
the two rules, *What moves them* and *Chance is kept* hold for a new body as well; the marks of a
place, the few that are winged, arms in a river, the two palettes and the four further tissues do
not. Anything on a body the Creator makes can be asked about
(why has this one sails, why are its ribs this thick, why is its inside this colour?), and each has
an answer: one reading of its place, and a reason for giving that reading to that part. The *Why*
tab says it for the body on the stage, with the figure. The method is written out at the head of
`src/model/creature.ts` ("What reads what"). Two rules say which reading may move which part.

1. *The slower a reading changes, the harder the part it moves.* The ground and the year build
   bone: what kind of body it is, its build, what its skeleton is made of, what stands on it. The
   last thirty days set what a body lays down slowly: its size, its ribs and spines, its hue. The
   last two days set what it can shift in days: how it leans, how deep its colour is, what is
   growing on it. This hour moves only what is soft.
2. *A reading moves the part that the same force moves in a living thing.*

| Reading | What it gives a body | Why |
|---|---|---|
| Water: rain in its year, its month and this hour, and the damp of its air | Its kind of life, how large it stands, how many cells it has, how hard its chambers press, how much colour it holds | Water fills |
| Dryness | Thick ribs, and spines | What lives in a dry place is armoured |
| Warmth: the mean of its month | Its hue (see *Colour*, below) | Warmth colours |
| The swing of its year | Folds round the body, bands in its tissue | A year that swings lays a thing down in layers |
| Life about it: the greenness of its ground, or the sea | How far apart its colours stand | Where much lives, things are of every colour |
| Wind | How far it is turned and leans; on a windswept shore in the tropics, sails; and a few bodies of any place are made winged, more of them in a windy spell | Wind bends what stands in it, and fills what is held out to it |
| The sea | An opened end, finer cells and lighter ribs, polyps; bone of glass, foam or lace; tissue of clear jelly; arms to trail in it | As coral and jellies are |
| Trees | Roots, vines and moss; tissue of packed cells; a net of two weights | As a leaf is |
| High and steep ground | Horns on high ground; peaks on steep ground, and muscle to hold on by | As the animals that live high |
| Snow and frost | Veils over its cells; porcelain or pearl for bone; icicles; a core | As snow lies in a net |
| Rain most days, or most weeks | Pearls on its ribs where it rains most days; glazed bone where the year's rain is heaviest; vessels on its tissue where it is wet most weeks | Drops that never dry, and water running in rills |
| Light: the swing of its days, and its latitude | Where its cells crowd; ringed spots between the tropics | Where the sun passes overhead, pigment is kept in spots |
| The moon | The sheen under its skin, by how much of the moon is lit. And pull: stores kept by the tide, a ferrofluid's spines, a core drawing in, a bud left under a moon more than half lit | Light that is not its own, and pull |

**The marks of a place.** No sign is laid over every body. Each of these is the mark of one kind
of place: it is given by one reading, to the places where that reading holds and to no others
(`sign` in `creature.ts`), so that two places give plainly different animals.

| Mark | The kind of place | The line | Of the twenty-one |
|---|---|---|---|
| Sails: sheets of its own tissue held out on frames or let out through its wall, or fans of bone | A windswept shore in the tropics | Sea about it, a year's mean wind of 20 km/h or more, and a coldest month of 18 °C or warmer (where Köppen draws the tropics) | Malé |
| Arms trailed in its sea | A shore | 15% or more of the ground about it is sea | Hilo, Papeete, Malé, Tromsø, Longyearbyen, Reykjavík, Ushuaia, McMurdo Sound |
| A net of two weights, as a leaf has | Closed forest | 42% or more of its ground under trees | Forest Park, the Hoh, Reserva Ducke, Monteverde |
| Pearls on its ribs | Rain most days | 250 wet days in its year | Reserva Ducke, Monteverde, Hilo, Papeete |
| Veils over its cells | Snow country | 60 cm of snow in its year | Chamonix, Niseko, Tromsø, Longyearbyen, Reykjavík, McMurdo Sound |
| Horns | High ground | 1,200 m above the sea | Monteverde, Cherrapunji, San Pedro de Atacama, Tamanrasset, Ulaanbaatar |

So Forest Park has no sails: it has no shore. Reykjavík is windy enough for them and its water is
open, and says why it has none: its sea is cold, and the animals that hold a sail to the wind (the
by-the-wind sailor, the man-of-war) live in warm water. McMurdo Sound is windy enough too, and
says its sea is under ice. A place close to a line makes bodies of both kinds, and each says so.
Trunks, pearls and veils are carried by a net alone, and horns by a body with closed ends and
junctions to stand them on: so not every body of such a place has them.

**The few that are winged.** One thing is given by chance to a body whose place has no reading
for it, and to few: wings. Of the bodies a place makes with chambers, a mantle or a core, one in
ten is made winged, wherever it is from: two sheets of its own tissue, on two frames or let out
through its wall, shorter than a sail shore's and never more than it has. In a spell of wind a sail could use
(a mean of 20 km/h over the last two days) three in ten are, and between 16 and 20 km/h it is
somewhere between (`sign.morph` in `creature.ts`). An aphid colony does the same: most of its
young are wingless, some are born with wings, and more of those when it is time to leave. Such a
body says so in its Why, with the wind it was made in. A body of strands or of ferrofluid is never
made winged. A body made from its year alone is thrown for by its year's wind.

**Arms in a river.** A shore gives every one of its bodies arms. A river gives them to some. Where
the river nearest a place carried 5 m³/s or more, as a mean over the last thirty days (a river, and
not a brook), and there is no sea about it, a body may trail two to six arms in the river:
tendrils, or tentacles with cups on steep ground. One body in ten has them in a dry week and seven
in ten in a soaking one (35 mm of rain in the week soaks anything; damp air and rain this hour add
a little). They are shorter than a shore's, there are more of them for a greater river, and where
the river stands between the least and the most of its last thirty days says how far out they are
and how wide they sway (`sign.river`). The river is read only with the weather: a body made from
its year alone has none.

A census of 200 bodies from each place (4,200 in all, each from its year alone, with nothing asked
by hand), as the method stood on 21 December 2026: sails by the rule on 5% (every body of Malé, and
no other); another 10% made winged (about one in ten at most places, three in ten at Reykjavík and
McMurdo Sound, whose year's wind is over the line, and none at the four places whose bodies are
all strands or ferrofluid); arms on 38% (every body of the eight shores, and no other), a net of
two weights on 13%, pearls on 12%, veils on 18%, horns on 15%; no body carried a mark that is not
its place's, none was winged without saying which of the two gave it that, and no two bodies of a
place were alike. With the weather of that day read as well (300 bodies a place), arms were
trailed in a river by 7% of all: 74% of Forest Park's bodies (929 m³/s over the month, 104 mm of
rain in the week), 61% of the Hoh's (23 m³/s, 89 mm) and 8% of Cherrapunji's (4.9 m³/s, which is
at the line, in a dry week).

**Colour.** A body made by the method is in one of two palettes. The deep one is the saturated scheme
the first bodies had, the colours of living flesh among them; the soft one is the light colours of things
that live in water. Which a body wears is by its kind and its place, and chance: a mantle is soft about
two times in three, a body from the cold about half the time, one of chambers about one in three, one of
strands one in four, and the sea about a place makes any of them likelier to be soft, by up to a third
again. A maker may choose either for any body (below).

Warmth gives a body its hue: the mean of the last thirty days, where −5 °C is all the
way cold and 30 °C all the way warm. Cold is blue for every body. In the deep colours a body warms
from there through violet and rose to amber. In the soft colours a body warms by the
side the water in its air puts it on. A place of damp air (more than 56% humid over its year)
warms through the colours of the sea and the leaf: teal, green, gold. A place of dry air warms
through the colours of dusk: blue-violet, violet, magenta, and no further. A place near that line
makes bodies of both. Rose, coral and amber are the colours of flesh (on the wheel, from about 340° round to 76°), and
no soft body is painted in them, except in what is small on it (its hairs and
beads may be the colour across the wheel from its own) or very pale. Its colours are light ones
(`pastel` in `src/body/colour.ts`), as the colours of things that live in water are, so that they
sit on white bone. Deep in its creases a body of chambers is its own colour, deeper, and not dark
red; stretched thin it is that colour with light through it (`Look.soft`, and `soft` in
`growTissue`). How far apart its colours stand is by how much life is about its place: the
greenness of its ground over the year, or three quarters of the share of it that is sea,
whichever is more. Bare ground wears one colour and its neighbours; a rainforest or a reef wears
colours from across the wheel. A ferrofluid is black, and stays so. Of the tints its finish
allows, its bone takes the one that sits best beside its life (the nearest to the pale colour 150°
round the wheel from it), and none of the colours of flesh where its finish has another. A maker may choose for any body: *Soft*, or
*Deep*, which is the saturated scheme the first bodies had (`Hand.palette`); its skeleton is the
same either way.

**Tissue.** What its soft body is made of is read too: clear jelly where the sea is on most sides,
packed cells under closed forest, bands where its year swings hard, ringed spots between the
tropics, muscle on steep ground, a net of cell walls on dry bare ground, vessels where it is wet
most weeks; and packed cells, as a blade of grass has, on open ground where none of those holds.
The first that holds is the likeliest (three bodies in five). Where more than one holds, some
bodies have another, and say so.

**What moves them.** What a place gives a body is moved by the reading that gave it.

- *Sheets* stream down the room's wind and ripple by this hour's wind at the body's place (`wind`
  in `src/body/membranes.ts`: 40 km/h is all of it): ripples run out along a sheet from where it is
  held, faster and deeper the harder it blows, in gusts that no two sheets take at the same
  moment. Damp air still holds them curled.
- *Arms* are out by this hour's swell, and sway by it (`sway` in `src/body/arms.ts`: four metres of
  sea is all of it): to and fro and a little up and down, slower the higher the sea runs, the
  swing running out along each arm. Where no wave height is read off a shore the tide stands in
  for it (so it was off Hilo when this was written), and where the tide is not read either, the
  wind over its water (Tromsø): `seaBy` in `creature.ts`, and the body says which. They are never
  drawn in past about two thirds of their length (`least`), so that a shore's body is known by
  them in a flat sea too. How many is by how much of its ground is sea. They are tendrils, or
  tentacles with cups where its ground is steep (more than 720 m of rise and fall) and it has to
  hold on. On a core, which lies deep inside its skeleton, they are rooted where they look out
  through its most open cells, and their length is counted from the first bone they pass
  (`Element.past`, `wayOut` in `src/stage/stage.ts`).
- *The moon* rouses the sheen under every body's skin by as much of it as is lit, to a third of
  the sheen's whole at the most (`MOON_SHEEN` in `stage.ts`): what a body shows a visitor or
  another body is always more.
- *Chambers* do not fill or empty as one front passing over the body. It is several bladders, and
  each takes what fills it in its own time: the one behind its first port first, the far ones
  last. Letting go they keep no order: each holds as long as it holds, and sinks at its own rate.
  The bead that stands in a pore comes out whole, a little too far, and settles; when what filled
  it falls away its rim grips it a moment, it goes slack at the crown, and then it slips back in.
  No two beads go together (`src/body/tissue.ts`).

Where a visitor has asked for less motion, wind and swell move nothing.

**Chance is kept.** A place does not make one animal: it makes a kind, and no two of a kind are
alike. Chance throws the build, the proportions and the counts; turns the hue by up to 22° (by
less, the nearer that would bring a soft body to the colours of flesh); says which of several
finishes or tissues a body has where more than one holds, how many sails and arms it has and how
long they are, and which side a place close to a line falls on. It never gives a body a thing its
place has no reading for.

**Which bodies.** A body is its place and its number, and its number says which rules made it:

| Numbered | Made by |
|---|---|
| below 100,000 | The builds there were when bodies were first kept |
| from 100,000 (`NEWER`) | Those, and the five later builds |
| from 1,000,000 (`LEANT`) | The lean toward those five (see *What a body does*) |
| from 10,000,000 (`PLACED`) | The method, above |
| from 100,000,000 (`RETURNED`) | The return: the first builds again, a palette by its place, and the two kinds. The Creator numbers a new body from here |

Whatever its number, a body kept is the body it was. For the method that was checked by making
24,444 bodies numbered below 10,000,000 (every place, 97 numbers, from the year and from live
weather, with six different things asked by hand) with the code as it was before the method and
as it was after: none differed. For the return, see *What was checked*, above.

Every line and amount in the method is the work's own first guess, and each is in one place: the
wind that fills a sail (`SAIL`, 20 km/h) and the cold that closes a sea (`FROZEN`, −2 °C); 15% of
sea for arms; 42% under trees, 250 wet days, 60 cm of snow, 1,200 m; the 56% of humidity that
parts the two sides of the wheel, and the dry side stopping at magenta; which colours count as
flesh; how far the moon rouses the sheen; how far in arms may be drawn, and that the tide and then
the wind stand in for the swell.

**Making a body.** A body begins with a place, as it always did (`creature()` in
`src/model/creature.ts`). Which build it is, is thrown by the place and the number of the throw
alone: no weight throws it again. The maker may name its *shape* and its *wall* outright (two
lists on the Skeleton tab, hidden now: `shapes` in `src/shown.ts`), which is how two kinds come to be in one skeleton: a spire that is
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
| Veined | Parts a net into a few wide fields: the ribs between one field and the next grow heavy and are drawn smooth, the ribs within a field grow fine |
| Veiled | Closes its cells with fine pierced work, hung from the ribs round each cell and set back behind them: a few cells, then most. Armoured closes the pores of that work |
| Pearled | Stands pearls on its junctions and the points of its spines, then in rows along its heavier ribs |
| Fanned | Stands fans of forking rays from it, two or four, with lace between the rays; on a body that has fans, lengthens them (as Length does, on the Wings tab, both ways) |
| Horned | Stands long prongs from its two ends, two or four, bowed as the arms of a lyre are; on a body that has horns, lengthens them |
| Sheeted | Holds thin sheets of its own soft tissue out past its skeleton, each through an open cell of the wall, longer the further it is pushed. Where its build has fans, the first of them are hung from the fans' rims; on a body that has sheets, it lengthens them. A sheet keeps the cell it left by while it is lengthened and while the body's other weights are moved. Lacy opens their film, Armoured closes it, and Pearled adds rows of beads along their free edge. A body with nothing alive inside has none |

The last six act on a net alone. A wall of hoops, slats, plates, scales, bands, blades or pleats
has no cells to veil and no ribs to carry a pearl, and a pillbox or a sand dollar is one design:
each says so beside the slider. How many fans, prongs and sheets a body is given is its own
chance, drawn once from its place and its number, so the weight moves only their size. For a new
body these six are shown only on a medusa or a butterfly, and only those of them that have
something of its own to move (see *How a new body is made now*).

Four *nudges* (size, folds, openness, thickness) move what the place gave either way. Openness
opens a body further at its end and, where it holds chambers, gives a net more ports or fewer. A
build that has fans or frames of its own keeps the ports it has, and one that has horns of its own
keeps its ends as well: each of those stands on the junction that faces its way best, and a port
or an opened end would stand it somewhere else. A weight or a nudge that has nothing to act on
(spines on a body of scales, folds on a body that has none, openness on a body with horns at its
ends) says so beside its slider and stands back; for a nudge that is found by making the body with
none of it and with all of it, the way it was moved, and seeing that the two are one body. A
body made by hand is `steady` (`Recipe.steady` in `src/body/shell.ts`): every choice of chance in
its wall is drawn from its own run of numbers and every junction has its own lot, so more of one
thing only adds, and never moves what was already there. With nothing asked for it is exactly
the body the place makes.

The inner animal, its hue and its bone can be chosen or left to the place, and so can its palette
(for a body kept under the method, soft or deep). *Its arms*: a new body has none unless it is a
medusa, which trails tendrils, or its maker gives it some. (Under the method a place with the sea
about it gave its bodies arms.) Any body may be given some by hand, or more, or have its own taken
away. They are one of three kinds (`src/body/arms.ts`):

| Kind | What it is | Grown by |
|---|---|---|
| Tendrils | Long and fine, with lit knots along them. They give light of their own, in beats that travel from root to tip | Strands, a core |
| Tentacles | Muscle: thick at the root, curled at the end, with two rows of cups down the inside of the curl | Chambers |
| Clubs | Fingers that keep their width and end in a knob | A mantle, a ferrofluid |

A medusa's are tendrils (under the method a shore gave tendrils, or tentacles where its ground is
steep). Arms added by hand to a body whose
place gave none are the kind its life grows (the last column), unless the maker names another.
Three weights move them, and none moves another: how many (from none of what its place gave to
two and a half times as many), how long, how thick. *What else reaches out from it* adds to or takes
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

**Layers: what moves what.** A body is made in layers: its skeleton, the surface of that
skeleton, the animal inside, and what grows on it. The year and the ground of its place decide
what kind of body it is. Within that, each *attribute* of a layer is moved by one *reading*, and
the Layers tab shows every one of them: the reading, its figure, how that figure is taken as a
level from nothing to all of it, how far it can carry the attribute, and what it comes to on
this body. Any row can be given another reading, more or less *weight* (−1 to 1), or none.

And every row but the animal's hue has a slider of its own, in the row itself, that moves it
*by hand*, with a reading or without one. With none, it is moved from the middle of its span
(a surface: from its finish as it is). With one, it is moved on from where the reading puts it,
toward either end, by as much of the way there as the hand says (`movedTo` in
`src/model/layers.ts`): all the way at the end of the slider, and the reading goes on moving it
in what room the hand has left. So real data can be given to an attribute under Moved by, and
the same attribute still set by eye. The lit part of a row's rail is as far as its reading can
carry it, the mark on it is where the reading alone puts it, and the handle is where it stands
(green, with a line back to the mark, once it has been moved by hand). By the arrow keys the
handle goes a twentieth of the way at a press.

| Layer | Attributes | Its place's own rule |
|---|---|---|
| Its skeleton | Height, width, thickness, spines, turn and lean | Height and lean by the wind of two days; thickness and spines by the rain of thirty days; width by nothing |
| The surface of its skeleton | Polish, translucency, transparency, sliminess, wetness, colour (and which colour) | None. Each is the finish as it is, until it is given a reading or moved by hand |
| The animal inside | Size, hue, depth of colour | Size by the rain of thirty days, hue by their mean temperature, depth by the humidity of two days |

There is one rule for all of them (`stands` in `src/model/layers.ts`). An attribute stands at
the middle of its span when its reading is at its middle or its weight is nothing, and is
carried toward one end as the reading rises, by as much of the span as the weight says. A
place's own rule is that same rule with a weight of its own (thickness: the month's rain at
−0.5). With nothing asked the old lines of `creature()` run untouched, so the body is exactly
what it was before there was a Layers tab; and a rule written out as a reading and a weight
gives the same body. Twenty-seven readings can be given (`SOURCES`): sixteen of this hour, five
of the last days, and six that belong to the place and do not change from day to day. *Latitude*
is one of those: the equator is nothing, a pole all of it, north or south alike. A reading the
place has not got (the sea, inland; a river, in Antarctica) is greyed, and the Place tab lists
all of them as they stand. Every place has live weather; where it cannot be read, the Place tab
says so and the year's usual figures stand in.

What is in the bone (the skeleton's attributes) is settled when the body is made, from the
weather it was made from, since bone does not move afterwards. The surface moves the finish by
degrees (`finished` in `src/body/bone.ts`) and bone is never let go dark, whatever colour it is
given. Where a body has nothing for a reading to move, its row says why: a wall of plates,
scales or bands has a thickness of its own that no month moves (a reading given by hand moves
it), and a wound body is not turned by any wind. A surface weight with nothing to take away
says so too (no slime to clean off a finish that has none).

Each surface weight has to show across the room on ribs a few pixels wide, where a change in
the glaze alone is lost. So each does one thing more that is seen from there. *Polished*, the
glaze is left a little soft so that a broad highlight runs along each rib, it holds more of the
lamps and the room, and its colour deepens; *matte*, it is chalked over. *Slimed*, it has a
film that glistens and holds the light at its edges, with the beads to be seen close to. *Wet*,
it is darker, deeper in colour and glazed, in patches that spread from the edge it grew last.
*Coloured*, the colour it takes has more colour in it the further it is moved (its finish's
own, or the pale colour across the wheel from its life where the finish's is all but ivory;
a colour within sixty degrees of ivory's own would show as little as a cream does, and is
moved out to sixty from it), and its row names it. The first three are done in the bone's shader (`shine` and `film` in a
`Finish`, set only by `finished`). Polished and slimed at once, a bone holds what the more of
the two gives and a little of the other: one gain multiplied by the other burned the whole
body out to white.

*Translucency* and *transparency* are two things. Translucent, the bone is seen through with
its colour still in it. Transparent (`glass` in a `Finish`), its pigment goes: it takes none of
its colour, its pores hold no stain, what is left is the faint cool white of clear glass, it is
seen through further than any finish is of itself, and it is smoothed and glazed, since glass
is seen by what it reflects and by its rim. How far it is seen through comes on quickest at
first, or nearly all of the change would fall at the end of the slider. The other way, dense
with pigment, closes a finish that can be seen through and deepens its colour; on a finish that
is solid already there is nothing for more pigment to do, and the row says so. One thing found on the way and left alone: in this version
of three.js the room's reflection in a material is set for the whole scene, so the
`envMapIntensity` that `boneMaterial` gives each finish does nothing.

By hand, two of the animal's and the skeleton's attributes go past what any place gives, so
that there is something to move in a place already at one end: depth of colour (washed nearly
to grey, or deeper than the dampest place's), and turn and lean (further is added, not
multiplied, so a body from a still place can be turned as well). The Creator shows a body
stood larger than full size a little larger and stands the camera back by the rest, so the
largest body a weight can make is still all in the picture.

Taller and broader by hand never make a skeleton thicker. Where a body is stood larger because
the room has no more place to draw it out in, its ribs are thinned by as much, so they are as
thick as they were and its cells stay open (a coiled tube given more height used to close its
holes). A flat coil's turns lie as close as its tube allows, so less height has nothing to act
on there, and its row says so. On an urchin the Spines row counts its needles.

*What grows on it* lists hairs, polyps, vines, moss, mushrooms, cups, icicles and nuclei: how
many there are, why its place gave them or gave none, and what they grow by. Each can be taken
away altogether, thinned or thickened, kept short or let long, and given another reading to grow
by. Vines, moss and mushrooms can be given to a body whose place grew none.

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
any of the twenty-three places or at one of forty-two *stations* (`src/data/stations.json`), each
chosen for the one thing it is known for: the tide in the Bay of Fundy, the swell at Nazaré, the
wind at Cape Horn, the Amazon at Óbidos. *Choose on the map* opens the world with all of them on
it; choosing one asks what can be read there now, and choosing a reading binds it. A station is
only somewhere to listen: a body can be made from the twenty-three places alone, since only they have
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

**Printing.** *Download STL* gives the skeleton in millimetres, standing on the bed, its
longest side as long as asked. Beside it the page says whether it is one piece and closed,
how large and how much material, and warns where its ribs would be under a millimetre thick.
A body whose skeleton is not one closed piece cannot be published. On the dashboard's first page *Save as STL*
gives the same file without opening the body, for each of these as for the grown ones, at the size chosen there
(`src/export/older.ts`).

Where it has sheets, they are printed with it, unless *Skeleton alone* is chosen
(`src/export/sheets.ts`). A sheet is soft and is drawn as a film with no thickness, and a printer
can hold neither: so each is laid into the same field the bone's skin is drawn over, open, as it
rests between beats in still water, and two and a half steps of that field thick, which is about
0.6 to 1.2 mm on a print 120 mm long. It keeps its pleats, its ribs to the end of their curls (made
as thick as the sheet, since each is a long thread held at one end), and the larger of its pearls.
Its pores are cut through wherever one is wide enough to stay open and leaves enough standing
round it; the finer ones are left closed, and the page says how many of each and how narrow the
narrowest is. Where a sheet hangs from a frame, its ribs run on from the ends of the frame's rays,
so one skin closes over both and the print is one piece. The field is only made larger, by whole steps, so the bone in it
is drawn exactly as it is alone and differs only where a sheet joins it. The longest side is then measured over bone and sheets together, so
at the same number the bone comes out smaller than it does alone, and its ribs finer. The work
is done aside, in a worker, and only while the Print panel is on the screen.

A sheet that leaves through the wall is held, in the animal, by the soft body, which is not
printed. Laid in as it is, it would touch the bone only where its stalk happened to brush the side
of the cell it leaves by. So it is tied: from the middle of its stalk, where that crosses the
wall, a short bar is run to the nearest bone, and to the nearest again in up to two more ways,
each at least 80 degrees from the others, so the stalk is held from three sides wherever there is
bone on three. A bar is four steps of the field thick (heavier than the sheet, since the bars
carry all of it), and a second or third is passed over where it would be more than twice as long
as the first and more than twelve steps. Of the sheet's neck, which runs on in to the soft body
and would hang in the print with nothing at its end, only a stub is kept, as long as the first
bar. The bars are parts the animal does not have, and the page says how many sheets are tied and
by how many bars. A sheet with no bone within thirty steps of where it leaves is left out, and the
page says that too. After the skin is drawn, each sheet is looked for in it, by the middle of its
free edge, and only those found are counted.

How thick a sheet and a bar are made, the least pore that is cut and the least left standing
between two, and how far a bar may reach are first guesses, set at the top of
`src/export/sheets.ts`; none has been tried on a printer.

Every skeleton is made with clear space round it. Its skin is drawn over a field of distances
(`rasterise` in `src/body/shell.ts`), and where bone reached the edge of that field the skin was
cut off there and left open: a hole in the print. The field is now sized by how wide each piece of
bone is, and checks itself when it is made: if any bone lies on its outer layer it is made again
with more air round it. So no body, of any build, is handed on with its skin cut off.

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

Six more things came after those, from Montse's membrane studies and her keyword sheets: things a net may be made of, and things it may carry. All of them are bone, laid into the same field as the ribs, so a body that has them is still one closed piece.

- `veined`: a net of two weights of rib. The wall is parted into a few wide fields; the ribs between one field and the next are trunks, heavy and drawn smooth, and the ribs within a field are fine. Nothing is added or taken away.
- `veil` (with `pore` and `sag`): cells closed with a honeycomb far finer than the net, hung from the ribs round the cell and set back behind them, so the ribs stand over it as one layer over another. It is lace, or a sheet whose pores are small by the ribs and wide at its middle, or whole. A veiled cell is closed to the life inside too: a body of chambers rises under a veil and is held there, and stands out only through its open cells (`roofAt` in `src/body/tissue.ts`).
- `pearls`: balls standing on the bone. On its junctions first, then in rows along its heavier ribs, each row small at its ends and large at its middle, the largest five times the smallest.
- `crests`: fans standing off the body, as a sea fan stands. A few rays leave a root and fork as they go; between them is lace, laid in rings about the root so that its holes are graded from pinholes to windows. With `mesh` it is a frame of unforked rays with long windows between them, as the bones of a hand are, which is what a soft sheet is hung from.
- `strings` and `horns`: threads that hang below it, curled at their ends; and long prongs from its two ends, each bowed out and back.
- `form.mirror`: how nearly its two sides are images of one another, 0 to 1. Never wholly: the net of one side is the other's only as far as this goes, and no two fans of a pair are alike (`uneven`).

And one thing that is not bone. *Membranes* (`src/body/membranes.ts`) are thin sheets of the body's own soft tissue, held out past the skeleton: hung along the rims of its fans or frames where its build has them (`on: 'edge'` on the element), or let out through an open cell of the wall. Fans stood on a net by hand carry none, so its sheets keep to the cells they came out of and one weight does not move what the other made. A sheet let out through the wall keeps its cell, and the way it lies, while the body is changed by degrees (`seated` in `src/stage/stage.ts`). Each sheet has a part of the wall to itself, laid out on the wall's own layout of cells, and leaves by the clearest cell there, by that cell's own lot. What is in a sheet's way is read from the wall's own account of what stands off it (`Wall.stands` in `src/body/shell.ts`: its fans, frames, horns and threads, and for a quarter as much its own ribs; its spines, thorns, pearls and veils are not in it), only within the fan the sheet opens into, as for a sheet as long as the body is wide, and in steps that each double the last. So spines, pearls and a sheet's own length never move a sheet, and a little more of anything else seldom does. When one does move (a veil closed its cell, a fan or a bulb came to stand where it was, the end was opened over it), it moves alone, to another cell of its own part. Each is pleated from where it is held, pierced with a honeycomb of pores, and beaded along its free edge. At every beat of the body's heart a fold is sent out along a sheet from its root, and reaches the free edge 420 thousandths of a second later at a resting heart; damp air holds the sheet curled, and dry air lets it go, from the root first. And the wind of the body's place is in them: a sheet streams down the room's wind, more toward its free edge, with ripples running out along it from where it is held, in gusts; in still air none of that is in it. A camera takes in a body with its sheets and with half the reach of its arms (`Body.span` in `src/stage/stage.ts`), so that long thin arms are seen and the body is still large in the picture; it still bumps by its bone alone.

Five builds are made of these (`veined`, `beaded`, `veiled`, `crested`, `sheeted` in `src/model/creature.ts`). They were added after bodies were already being kept, and a kept body is its place and its number: so only bodies numbered from 100,000 (`NEWER`) are thrown for among them, every body below that is exactly the body it was, and the Creator numbered a new body from 100,000 on for a while (see *Which bodies*, above). A new body is thrown for among none of the five now: the crested and the sheeted one are what the butterfly and the medusa are built from, and the other three are made only by a body kept from those days. The first three are ways of building a wall, and may be named for another shape as any wall may (a whole design keeps its own); the last two are whole designs, each with cells, ports and ends of its own, which its reason in the Creator states. The crested one has no ports, even where it holds chambers: on so slim a body a port, which is a cell and its whole ring, is a sixth of the wall, and two run into one opening, where the chambers would come out as one cap over its veils and the roots of its fans. Without ports they stand in its open cells. The Openness nudge gives neither design ports, and it does not open the sheeted one, whose horns stand on its two ends; the crested one it opens at its end by degrees, and about half as far as it opens a plain body (`form.open` by 0.15 at most, in place of 0.28), so that the opening seldom reaches a junction one of its fans stands on.

Each has a study on the bench (`/lab/shell`), and each is one of the builds a place may throw in the Creator (`src/model/creature.ts`). Every plan goes through the same field and skin, so each skeleton is one closed piece, with nothing thinner than the field can hold: that is what makes it printable. A crumb left joined to nothing, or a bubble shut inside the bone, is dropped from the skin before it is used. While a body grows, its skin is a membrane that thins and clears as it swells, and the ribs that rise from it are milk-white until they harden (`src/body/embryo.ts`).

What passes between two bodies is seen on them (`Body.take`, `Body.spend` in `src/stage/stage.ts`; the drawing of it is in `lit` in `src/body/light.ts`). The giver's colour comes into the taker where they touched and spreads from there, and drains from the giver. What it was does its own work on the taker's skeleton: water glazes it glossy, food dyes it, a charge lights it, spores turn it clear. What harms it raises blisters on the bone (`growBoils`) and bleaches it to chalk. Under black light the taker glows in the giver's colour as far as that has spread. Each wears off in its own time, a few minutes at most.

While a body is still a balloon, the skeleton it is about to grow is already marked on its skin (`src/body/embryo.ts`): pale veins lie where each rib will rise, widen and stand a little proud as the growing nears them, and the rib comes up out of its vein. The other, chance markings of the skin are still there, fainter.

The nine later specimens (`src/content/specimens/lamiria.md` to `clipea.md`) are bodies the Creator made, one of each of its nine later builds, written down as specimens so that they can be met in the Exhibition. Their names are working names, each from the Latin for its rule, and are one line to change. Each answers to a reading of its own, read in the same two places as the first five's: the week's rain, the height of the sun (worked out from the hour, in `src/signals/sun.ts`), the water in the soil, cloud, wind, gusts, temperature, the length of the day, and the height of the tide. `drive()` in `src/signals/drive.ts` turns each into the body's own variable, and the archived hours in `src/signals/replays.ts` carry the real figures for them.

Two more are the two kinds (see *How a new body is made now*, under *The dashboard*): Patágia (`patagia.md`), a medusa of Jellyfish Lake, and Flabélia (`flabelia.md`), a butterfly of El Rosario. Each was made in the Creator and published from it, has its design in its file, and lives by a reading taken at its own place. `purple-guy.md` is a body a maker kept, as it was kept.

What was here between 20 and 22 December and is not now, so that it can be found again. Five specimens stood for the five later builds, each a body its place threw: Venária, Margária, Velária, and the first Flabélia and Patágia (commit `6eb00f1`). For a while every older specimen was given something of those builds, by no rule, and then given its own skeleton back; nine of them had the colours of their soft bodies changed to pastel ones. Two were made by the method so that what a shore gave could be met: Lintéria at Malé and Cotília at Longyearbyen. Patágia and Aléria were made again at Malé, the one place whose bodies held sails out by the method's rule. And about one in ten of the Orilias, Vésporas and Aulirias grown was of a rarer winged form (three in ten while a reading stood over a line), written as a `rare:` block in each file. All of that went with the return: the fifteen older files and their pictures are exactly those of 19 December (`git diff b0ccf43 -- src/content/specimens public/stills` shows the two new specimens and nothing else). The last state before it is commit `84135cf`.

A specimen may still have a second, rarer form, though none has one now. Every body grown for a visitor is one of its kind (`src/model/individual.ts`), and a `rare:` block in a specimen's file gives a form that some of them are grown in: `share` and `more` (how many, and how many while a reading stands over a line), `when` and `over` (the reading and its line), `says` (what the page tells a visitor), and a recipe, a look and words of its own. The specimen's page says which form the one grown now is, and `?form=rare` or `?form=usual` in the address asks for one outright; the Exhibition grows them by the same throw. The visitor pages (`/specimens/<name>/visitor`) always grow the usual form.

Of the seventeen, then, three hold anything out as a kind: Patágia has sheets, Flabélia fans of bone, and Aléria the sails of bone it had before any of this. One trails arms: Patágia. The nine later ones answer to readings taken at Forest Park and South Beach, though each was made from the year of another place. They are kept as they were made.

While they leant, fans, frames, horns and threads were made to stand from a junction of any wall that has junctions, and not from a net alone, and they still can (`bears`, in `network` in `src/body/shell.ts`, and in `src/model/creature.ts`). A pillbox and a sand dollar are flat, a wall of pleats is one folded sheet, and a tube wound on itself has no junction free: those carry none, and the Creator's Fanned and Horned weights say so there. (Wound the other way about, a body that carries fans or frames is not wound: its Shell weight says so.) A sheet can be let out through any wall.

And a body numbered from 1,000,000 up to 10,000,000 (`LEANT` to `PLACED` in `src/model/creature.ts`) leans by rule. The five later builds are thrown for twice as often, and a body of any other build is given some of what they are made of, by chances that are its own (see "its lean" there): trunks, pearls or veils on a net; frames with sheets, or fans of lace, on any wall that can stand them, with the body drawn slimmer under them; horns and threads; or sheets let out through its wall. The Creator numbered a new body from there for a while, and then from 10,000,000, where the lean gives way to the method (see *Why a body is as it is*, above): from there a body carries those things only as the marks of its place, hangs no threads, and chance gives it none of them. It numbers one from 100,000,000 now, where none of that is given to any body but the two kinds. Every body numbered below is exactly the body it was.

One weight is given up for it. A frame stands on the junction that faces its way best, wherever on the wall that is, so opening or closing an end can stand it somewhere else: of fifty such bodies, an end opened by 0.07 moved a frame on seven, and by 0.15 on fifteen. A weight moves a body by degrees and never throws it again, so a body that carries frames, fans or horns by its lean keeps its ends and its ports as they were thrown, and its Open weight says there is nothing there to move. About half of the bodies numbered from 1,000,000 to 10,000,000 are such, and so is a body made by the method that stands frames, fans or horns as the marks of its place.

One body can kill another (`draining` in `src/stage/rule.ts`). It is decided by the hour, as everything else is: where the one that takes is all but empty and the other has next to nothing to spare, or where a hunter's reach is nearly full out on a body that is nearly wholly slack, what is taken is not what can be spared. Left to themselves it comes to that about one such meeting in three; an archived hour that is played on purpose plays as the rule has it (try `/lab/exhibition?pair=orilia-auliria&replay=dry-moon`, or `pair=lamiria-oniscia` for one that is nobody's intention). The body that is emptied dies (`Body.dead`): its colour goes out of it from where it was held, what is inside it dries and shrinks to a third (`Body.girth`), and what grows on it dies back. Its bone never changes size or form: it is bleached, as dead coral is, chalk white with no sheen on it (`uDeadB` in `src/body/light.ts`). What is left stays where it died for two and a half minutes, turning very slowly, and gives nothing more; then it goes down out of the light. The other goes home swollen, stained through with the dead one's colour, and does not do it again for a quarter of an hour. Where the dead one lived, another of its kind begins from a bead.

A body can also be worn down to that, over many meetings (`Encounter.life` in `src/stage/encounter.ts`). Each has so much to live on. What it gives costs it, and more where it was taken and not offered; what it takes in that it was short of makes it up again, and so, slowly, does being left alone (forty minutes for the whole of it). Two that give to one another keep one another going. Where it goes all one way, the one that only gives runs down: below three fifths it grows thin inside its bone, its colour poorer, what grows on it drawing back. And the meeting that asks more of it than it has left is a draining: the last is taken all the same, and it dies. The Exhibition says how much each has left to live on, and says so when a death came of this. How much each of these things counts is the work's own guess; with them, a body that is hunted lasts roughly ten to fifteen minutes, and one that gives willingly and is given nothing back, perhaps forty.

On the older page museum mode (`/lab/exhibition?…&museum`, or the button) is a guided tour and explainer (the tour is in `src/pages/lab/exhibition.astro`). It follows what the two bodies are doing and, for each thing worth seeing, turns to the light that shows it, says in a card what is happening and why with two or three figures, slows the room a little (`Stage.pace`) and brings the view in on the part that matters. While something passes between them it is the X-ray, so the particles are seen inside; afterwards the black light, which shows what was left in the one that took it; at rest it goes round the readings, the black light and the X-ray in turn. Leaving museum mode puts back the light, the pace and the view it found.

The bodies are drawn to read as a photograph of something small and alive, not as a drawing of one. Four things do most of it. The room they reflect (`src/body/studio.ts`) is lit as a specimen is photographed: a broken soft lamp overhead, two bright strips behind for the edges, a few small hard lamps for the points of light on anything wet; the stage keeps it turned to the viewer and lets it sway, so those lights travel. Light from the lamps behind comes through whatever is thin, and no living part is one flat colour (`lit` in `src/body/light.ts`: `userData.thin`, `userData.vary`). Bone is deepest in colour where it began and palest at the edge it grew last, banded the way it grew, flushed with one other colour, damp in patches; and not every skeleton is bone-like: four finishes are wet (`slime`, `opal`, `gristle`, `roe` in `src/body/bone.ts`), which some bodies of a place wear by chance where its year allows. And it is all seen through a lens (`src/stage/lens.ts`): the far side of a body is a little out of focus, the corners fall off, and there is a fine grain. The levels are kept low on purpose: a white skeleton must never burn out, or its structure is lost (the glow pass lets in only true highlights).

Nothing moves without something seen to move it (`src/stage/swim.ts`, `src/stage/encounter.ts`). A body swims by its soft parts: with each stroke, water leaves through the cells of its wall, its ports and its open ends, where the life inside can push it, and never from the bone. A push sends the body the way it is about to go, so the water leaves from where the body is, by the openings that face away from that, and goes that way (not by how the body happens to be drifting, and not from the place it is making for). It turns in strokes too, and at each stroke water goes out sideways from an opening on either flank. When two meet, one that reaches with a strand, an arm, tendrils or a drop of gel first takes hold of the other's flank and brings it round, then lets go and reaches for the place it wants; a swarm cannot hold anything, and a hunter does not wait, so those two turn themselves.

Neither is ever inside the other (`src/stage/hull.ts`). Bone is hard. How far each one's bone stands out from its middle, in any direction, is found once from the bone itself; and however each is turned, the places they make for are kept as far apart as what each stands out toward the other, with a little water between. Where their own strokes bring them together all the same, they bump: each is put back clear, loses the speed it had toward the other, and what is soft in it pales and draws in where they met (`Body.stir`). It is the outline that is kept clear, so a horn of one is not let into the open mouth of the other: they meet a little early there, and never late. Hairs, arms and whatever one holds out to the other are soft, and may lie across it.

Alone, the places they make for are kept farther apart than that (`ALONE` in `src/stage/encounter.ts`): by 0.8 more, about a quarter of what a skeleton here measures across, and by a quarter of however far each holds its sheets out past its bone. It closes to the little water above as they come together and opens again as they part, so the two are seen to be two, and are seen to meet; and each begins as far from the other as it will rest, so the room is fitted to where they are going to be. Both amounts are the work's own guess.

A sheet is soft and is not counted in the outline. It keeps to its own side all the same (`Beside` in `src/body/membranes.ts`): there is a plane through the middle of the water between their bones, and a sheet that would cross it draws in, as far as it must and no further, and streams back from the other; it opens again as they part. Before this Patágia's nearest sheet lay across whatever it met and hid what passed between them. Measured every seven seconds through a whole meeting of Patágia and Flabélia (joining, one skeleton, dividing and the bud) and through a hunt by Auliria: no sheet came nearer the other's bone than 0.17. The camera, too, comes no nearer a body that holds sheets than keeps all of them in the picture.

What is left of one that has died is not moved by that water. It stays where it died, and only bone puts it clear. The one that lives keeps the water from where the dead one lived, since another of its kind will begin there, and keeps it by its own strokes: each is carried only while it is itself still growing, so a living one goes on swimming while the new one grows beside it. Measured on the same two, with Orilia drained: in the 150 seconds it hung, what was left of it moved 0.00 sideways and settled 0.34, as it is meant to, while Auliria swam off from 0.1 of water to 1.6 in a quarter of a minute; and when the new Orilia began, Auliria's fastest was 0.4 a second, a swimming pace.

## The visitor

A body can answer whoever stands in front of it. There are two pages for it:

- **Face to face**, `/specimens/<name>/visitor`: the public one. One organism alone in its room, one
  button to turn the camera and the microphone on, another to turn the room's sound on, and a short
  list of things to try, each of which lights while it is seen (or heard) to be done. With the
  camera off the pointer is a hand. It is reached from each specimen's page
  ("Meet it face to face"), from the pill under each card on the Specimens page, and from the line
  under that page's heading.
- **The visitor bench**, `/lab/visitor` (not linked from the public site, not indexed): the same
  room with every dial, sliders that stand in for a visitor, what the camera found drawn over its
  picture, and what the animal is making of it. `?arms=tentacle` (or `tendril`, `club`) gives the
  animal arms it has not got, to try how arms answer.

- **What is read.** Three models (MediaPipe's face, hand and whole-body landmarks) are run over the
  camera's picture, in two workers, on the visitor's own device. The models (`public/visitor/*.task`)
  and what runs them are served by this site, so turning the camera on asks nothing of anyone else. No
  picture is kept or sent, nobody is told apart from anybody else, and no feeling is guessed at.
  The microphone is asked for with the camera and listened to in the same way: only how loud the
  room is, is worked out (in all, and in twelve bands of pitch), two hundred times a second, and
  what came in is gone. No sound is kept or sent and no word is made out. Where no microphone is
  given, the camera is used alone, and the page says why it would not come and what to do about it
  (the computer is not letting the browser have it; it is blocked for the site; none was found);
  where one is open and gives nothing at all, the page says that. Beside the picture are the
  microphone's name, a line that moves with what it hears (the mark on it is the room's own hush),
  and, where there is more than one, a list to choose from; the choice is remembered on that
  device. A microphone that is some program's and not a real one (a loop from the computer's own
  sound, a headset's that is not on) carries nothing from the room: given one of those while a real
  one is there, the real one is taken instead.
  It is asked for as it is, with nothing that tidies a voice for a telephone call: that tidying
  takes a clap out as noise and turns a quiet voice up into a loud one. And nothing is measured
  against a fixed loudness, which one microphone gives and another does not, but against the
  room's own hush: a soft sound stands some decibels above it and goes on; a clap leaps far above
  it in a few thousandths of a second and has died back within a twentieth, which a voice does not
  (in a room that rings it is looked at again a fifth of a second on; and one loud enough to be cut
  off at the top by the microphone is taken as it is). The bench says what it made of the last
  thing that leapt up, and why.
- **What is kept** (`src/visitor/state.ts`): somebody is there; how far off (by how far apart their
  eyes are in the picture while their face is found, and by their shoulders and back when it is not,
  which follows them across a room or with their back turned; the camera is taken to see 62 degrees
  across, so it is an estimate); how fast they are coming; where they are; how much they are moving
  and how long they have kept still; whether they are looking at the screen; a smile, a frown, an
  open mouth, raised brows, shut eyes; how they hold themselves (arms up, arms out, back turned);
  and up to two hands (where, how near, how fast, how open, and whether it is being waved: held
  open and gone from side to side and back, at no great speed); and what is heard of them: how
  loud, a sudden sound (a clap), and a soft sound that goes on (talking quietly). A depth camera in a gallery, or
  anything else, can fill the same few numbers in, and a made model with motors in it can be sent them.
- **What a body does** (`src/stage/visitor.ts`). It answers with the whole of itself, in the room,
  swimming by its own strokes: a bold one comes up to the glass as the visitor comes near, a shy
  one goes back into the dark and comes out again for somebody who keeps still or looks away.
  Its hairs and arms are muscle, and it answers with those too (`Body.urge`): they reach out long
  and straight, lean or point at a place, wave, and draw in tight, within a second.
  - *Coming at it fast, or anything sudden* startles every body: its hairs snap in, its heart races
    and it darts back into the dark. The bold are soon over it. Sudden is taken two ways: a hand
    that is found going faster than `THROWN`, and how much of the picture has just changed
    (`Visitor.burst`, from the picture itself, since a hand going fast is a blur and is not found).
  - *A head tipped over*: it tips over the same way, and comes back up with them.
  - *Turning right round* (a back turned, and then not): it turns right round too, once.
  - *A fist*: it draws itself in tight for as long as the fist is held, and springs out as it opens.
  - *A wave*: it waves back. It turns to the hand, the hairs and arms on that side of it go out
    toward the hand and are waved, and it comes a little nearer.
  - *A smile* makes it curious: its colours deepen, it comes well up to the glass, turns the place it
    meets others with to the visitor, weaves from side to side to look, and puts its hairs out.
  - *A frown* puts it on its guard: it draws its soft body and its hairs in and goes a long way
    back (`Minded.drawn` goes past -1, to -2; the room's dark is let stand deeper for it, `stage.deep`).
  - *Raised brows*: its hairs and arms go out as long and straight as they go, and its heart quickens.
  - A hand moving over it stirs it there; an open mouth presses its soft body out through its bone
    once; arms thrown up or out send a shy one back and bring a bold one to see.
  - *A clap, or any sudden sound* startles it as a hand thrown about does. *Talking to it softly*
    brings it a little nearer, with its hairs leant toward the visitor.
- **Its inside answers too**, each kind in its own way (`Minded.fill` in `src/stage/visitor.ts`).
  Whatever draws it out (raised brows, a smile, a wave, a soft voice, a sound swelling in the room)
  fills it: a body of chambers is loaded until its bladders fill their shell and stand out through
  its pores; a ferrofluid stands taller and sharper; a mantle's folds deepen and its lip flares; a
  core swells; a body of strands sends its gel out to their tips. Whatever puts it down (a fright,
  a frown, a fist) empties it again.
- **A ferrofluid is played whatever is sounding** (`Soft.bands` in `src/body/soft.ts`,
  `src/sound/bands.ts`): the room's sound where it has one, and else the visitor's own voice. The
  sound is split into twelve bands of pitch and each spine stands by one of them, the low notes at
  its foot and the high at its crown, up at once and back in a fifth of a second, as the bars of a
  sound desk stand; and each spine is lit in its band's colour, red at the lowest round to blue.
- **Its skin changes colour while you watch, as a squid's does** (`src/body/signal.ts`, drawn in
  `lit`, so every soft part carries it: hairs, tendrils, tentacles and arms too; bone does not). It
  is built as theirs is. Three sizes of colour spot, yellow, red and brown, each a sac of pigment
  that muscle draws out into a disc in a fifth of a second: all opened, it is dark; all shut, it is
  blanched. Under them a sheen made by clear plates and no pigment, which goes from gold through
  green to blue as it is roused, over seconds, and bluer as the surface turns away. And what
  cuttlefish do with them: bands of dark that travel over the body ("passing clouds"); a warning
  face, blanched, with large dark spots ringed in pale; a flicker, each spot in its own time. A
  fright blanches it and puts the warning face on; a frown or a fist darkens it; a smile brings the
  sheen and slow bands; raised brows a flicker; a wave sends bands running toward the hand; a shy
  body goes pale under a steady look from close by, and its colour comes back as they look away.
  Which change goes with which thing is the work's own choice: the organs are the animal's. In the
  Exhibition the two bodies show each other the same things (`src/stage/encounter.ts`): the one
  that comes sends bands toward the other and reaches for it with its arms; a hunter comes dark,
  and what it hunts goes pale and draws in; both flicker as they touch; the giver pales, and the
  taker's sheen comes up where what it takes is good for it, or its warning face where it is not.
- **The room's sound** (`src/sound/`). The room can be given the sound of a real place: a microphone
  somebody has left open somewhere in the world, heard live, chosen from those that are sending now
  (the Locus Sonus sound map; its keepers ask to be named wherever it is used, and the page names
  them). Nothing is made here to stand in for a real sound, and the animal makes none: it answers
  what it hears. Its hairs and arms stand out as the sound swells and settle as it dies away, and
  at anything sudden (a bird, a splash) it pricks up and its heart quickens. No two microphones are
  sent at the same loudness, so each is brought slowly to about the same, and nothing else is done
  to it. The list of open microphones is asked for by this site's server (`/api/mics.json`), so a
  visitor's browser goes to nobody else until they choose one; then it is connected to the server
  that carries that microphone for as long as it plays, and the page says so. Nothing sounds until
  the visitor asks for it.
- **Sound and health** (`src/stage/attune.ts`, `src/sound/tune.ts`). What a body hears does it good
  or harm: the room's sound where that is playing, and otherwise the visitor's microphone. Two
  things are made out of the sound, on the device, and nothing else is kept of it: the time it
  keeps, and the note it holds. There are three parts to what they do.
  - *Time.* A sound that keeps time (a steady clapping, a drum, surf) is one whose sudden sounds
    fall on themselves again a fixed part of a second on. A heart falls in step with a beat near its
    own pace, or near a small whole number of beats to one of its own; it will go up to a sixth
    faster or slower to do it (`Pulse.led`, `Pulse.behind` in `src/body/pulse.ts`). Then it beats on
    the beat, its hairs dip at every beat, and the body does well: its colours deepen, its sheen
    comes up, what grows on it grows. And claps that keep time are expected: after the first few it
    no longer starts at them.
  - *Noise.* Hard sudden sounds that keep no time and go on for ten seconds or so (banging,
    shouting) are a strain: its heart races, it pales and draws in, and after most of a minute it
    ails (`Body.ail`), and is some minutes getting over it. Hard is by how far a sound stands above
    the hush of the place, so talking is not that; and one bang is a fright, not a strain. It is
    made only of the visitor's own microphone.
  - *Note.* Each body has a note of its own: the cycle of what it answers to, doubled up octave on
    octave until it can be heard. The day comes to 194.18 cycles a second, the year to 136.10, the
    moon's month to 210.42, the tide to 187.61 (`CYCLES`, `noteOf`). A held note in the sound that
    is the same as that in any octave, or a fifth, a fourth or a third from it, goes with it and
    does it good, and it fills; one a semitone or a tritone from it grates, and is a strain.
  Either can be had without the other (`Attuned.by`; the bench has a chooser, and sliders that
  stand in for a sound, so all of it can be tried with no microphone). The face-to-face page says
  in a line what the sound is doing to the animal and what its note is, and lights "clap in time"
  and "hum its note" when they are done. How true it is: that things which beat fall in step with
  a beat near their own is so of living things, and that loud irregular noise harms animals in
  water is measured; that keeping time does a body good is the work's own. The note is a
  convention of artists and not biology (Hans Cousto's octaves of the day, year and month, 1978),
  and which intervals go together is music's. For a body that answers to something with no cycle
  of its own, the cycle is the work's choice: the day for wind, gusts, humidity, cloud and
  temperature, the year for rain and water in the soil, and for earthquakes the Earth's own slowest
  ring after one (about 54 minutes, which comes to 162.17).
- **How bold it is** is its nerve, -1 to 1 (`nerveOf` in `src/stage/visitor.ts`), and no one thing
  settles it: a leaning from its kind of inner body (a first guess); one from how it is built
  (armour and spines for boldness, an open end and open ports for shyness); a hunter is bolder; its
  maker's temper, where it has one, weighs most; and a throw of chance for each body, from its own
  seed. The bench says what went into each.

The bench is linked from the dashboard's bar. `scripts/visitor.mjs` copies what runs the models out of the `@mediapipe/tasks-vision` package
into `public/visitor/wasm/` (not committed) before every `dev` and `build`.

## The lens

Every room is seen through a lens (`src/stage/lens.ts`). What is looked at is sharp; its far side
goes soft; and the specks that hang in the water before and behind it are thrown out of focus into
pale discs. `stage.soft` sets how shallow it is (0 sharp throughout, 1 as made, up to 2), and
`stage.focus` keeps it on a place that moves. The bench has a slider for it.

## Data

Every source is free and needs no key. Only a place's latitude and longitude are sent, or the number of a gauge, and dates.

| Source | Gives |
|---|---|
| Open-Meteo forecast, archive, marine, air quality and flood services | Weather this hour and for the last thirty days, the year's climate, waves and sea level, dust and fine particles, river flow |
| The same archive, ten years of it | What is usual at each place in each month of the year, which the days of a grown body are set against (`src/grown/usual.json`) |
| Ocean Observatories Initiative, on its ERDDAP server | For Axial Seamount: how the sea floor rises and falls, by two pressure sensors on it |
| Agência Nacional de Águas, station 14990000 | For Central Amazon: how high the Rio Negro stands at Manaus |
| USGS gauge 10010000 at Saltair, Utah | For Great Salt Lake: how high the lake stands |
| Sentinel-2, by way of Earth Search | For Dallol and Blood Falls: how large the acid pools and the red stain are, measured by their colour in its pictures, month by month. Not read by the site: the areas are on file (`src/grown/own.json`) |
| Studies and gauges, each named in `src/data/water.json` | How sour the water is, at the places where that is known |
| NOAA CO-OPS station 9435380 | The tide at South Beach, Oregon |
| USGS | Earthquakes, world-wide and within 300 km of each place |
| USGS gauge 06036905, Firehole River near West Yellowstone, Montana | For Grand Prismatic: how much runs in the river below the spring, and how warm it is. Measured, and not modelled |
| NASA MODIS (ORNL DAAC) and the Copernicus height model | Tree cover, greenness and relief about each place. The MODIS land products do not reach Antarctica: at McMurdo Sound the cover is left as not known and the greenness as none, and its height, relief and sea are from the height model |
| Natural Earth, 1:110m land (public domain) | The outline of the land on the Creator's map (`src/data/land.json`), drawn in the Equal Earth projection |
| Locus Sonus sound map (`locusonus.org/soundmap`) | Which open microphones are sending now, and their live sound, for the face-to-face page. Asked for only when a visitor turns the sound on; nothing is sent to it |
| Calculated | The moon |

A gauge's reading is shown as observed, a model's value as modelled, the moon as calculated.
Whatever the work makes from them (pressure, room, the growth levels) is its own invention and is
shown as simulated.

## Not here yet

- Nothing of the grown bodies has been judged by Mot: which kind of body the water makes and what each looks like, what of a day does what and how much of it, the colours, what makes two attract or repel, how much the soft body changes from day to day, how long a season takes and how long the two stay, the ranges of the sliders, how many openings, sacs and tendrils there are, how large they are and what they do in a meeting, and which of the older specimens are to stay on the site.
- What is shown for a month that was not measured. It is settled for Blood Falls (a closed shell, and *no image*) and for Axial Seamount (no body). At the other four such a month is left out as well for now, which is a first answer only.
- A month that renews itself. The Exhibition and the six show the season and the month that `scripts/pairs.ts` names. And three things still go by the whole of a month: which kind a body is, how large it is with how wide its pores are (`habitLaid` in `kinds.ts`), and how much comes out of it (`out.ts`). For a month that is over that makes no difference. It has to change before a body is grown from readings as they come in.
- The gestures the brief asks for (open, feel around, pull back, stay still) as something a body does by itself. In a meeting its tissue, its sacs and its tendrils do them, by the day; alone they only fill, draw back and drift.
- A grown body before a visitor's camera: the face-to-face page is for the older ones.
- A picture of its own for a pair, where the Exhibition is shared.
- The two kinds have not been judged. Which two places, and every figure of the medusa and the butterfly (how many frames and fans, how long, how beaded, how many tendrils), are first guesses. The ranges of the Wings sliders are guesses as well. (That wings of bone stand still and sheets of soft tissue move is settled, and is not one of the guesses.)
- The palettes have not been judged either: the colours of each, every weight in `paletteOdds`, the 0.12 below which a palette is not thrown for, the two reef bodies in five worn the other way about, and the half of the bodies of a clear palette that are given clear tissue.
- What went with the return and may be wanted back: arms by rule on a shore and in a river (a new body has arms only by hand, or as a medusa); the rarer winged forms of Orilia, Véspora and Auliria; the five specimens no longer shown. And one thing that stayed and may not be wanted: the older winged build, Aléria's sails of bone, is still thrown for by about three bodies in a hundred.
- A medusa's sheets in a print. Printed at 120 mm a medusa's sheets are 0.5 to 0.6 mm thick; nothing has been tried in a slicer or on a printer.
- Rarer forms: no specimen has one now, and a specimen's visitor page would always grow its usual form.
- Reordering the specimens from the dashboard (a new one stands last; `order` in its file is one line to change).
- Temperament in the room: bold and shy decide hunting, what harms a body, and how it takes a visitor on the visitor bench; not yet how it moves in the Exhibition.
- Sound is a first trial. The terms on which another site may play the Locus Sonus microphones could not be read (its page of terms came back empty), so its keepers should be asked before this is shown in public. Which sounds the animals answer, and how, is not settled: they follow how loud the sound is, in all and band by band, and nothing else about it. The clap and the soft voice have been tried with made sounds only (a burst of noise with a ringing tail, a voice-like tone in syllables), not yet with a real microphone in a real room; nor with the room's sound coming out of loudspeakers beside it, where the microphone is no longer asked to take the page's own sound out. Sound and health is built, in both forms, and is a first trial as well: every number in it is the work's own guess (how regular counts as keeping time, how far a heart will give, how hard and how long noise must be, how close a note must be, how much each does), and so is which cycle stands for wind, rain, cloud, soil and earthquakes. It has been tried with made sounds only (claps keeping time and not, a voice-like run of syllables soft and loud, held tones), not with a real microphone, and not with the room's live sound at all. A visitor is given no note to sing to: the page says how far off they are, and nothing is played. There is no live source yet for natural radio (the old NASA feed is gone), and none is imitated.
- Colour change is a first trial too. Which change goes with which thing a visitor does, or with which part of a meeting, is the work's own guess and has not been agreed. The gel arms, drops and strands that pass between two bodies in the Exhibition do not carry it yet. It has been looked at on a few animals, not all.
- The visitor in the Exhibition: only the face-to-face page and the bench answer a visitor; the Exhibition does not yet. Breathing is not read (a webcam cannot be trusted with it). How fast a hand counts as thrown, and what counts as a wave, are set by reckoning and have not been tried with many people.
- A body's own size in the Exhibition (`scale` is written in its file and not yet used there).
- What latitude should move. It is a reading like any other and can be given to any attribute with a weight; no attribute is moved by it until a maker says so.
- Ferns. Nothing on a body is a fern yet: its leafy growth is vines, moss and fungi.
- River gauges. A river's flow is the river model's figure (GloFAS, by way of Open-Meteo) for a five-kilometre cell, at the stations for a named river and at the places for whichever river is nearest. Only Grand Prismatic and, for its grown body, Central Amazon have a gauge standing in theirs.
- Moving about the map. Pins that lie on each other (Forest Park and the Willamette) are offered by name beside the one that was chosen, and every place is listed under the map.
- A season that turns. A specimen keeps the season it was made in; it does not yet go from summer to autumn while it is shown.
- Pellucida, whose soft body is far larger than its skeleton, and the clear membrane with pigment held inside that it needs.
