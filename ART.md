# ART.md: Watercolor Town

**Feeling:** a quiet morning with a good coloring book. Hand-drawn, sunlit, unhurried. When unsure, leave more paper showing.

## Style reference: the refined crate
`../crate_soft.glb` sets the surface style: brushed color in two or three visible steps, dark recesses, paint worn back at edges with a thin pale lip, and short broken ink strokes for grain. The town is brighter than the crate, but painted by the same hand.

## Palette
The scene owns its colors, and the brush only reveals them. The first pass shows about 55% pigment, the second about 95%. Every color has a **contrasting shadow**: cooler, darker and shifted in hue, never the same color with black added.

| Use | Light -> shadow |
|---|---|
| Paper, ink | paper `#FBF8F1`, ink `#1E1916` (the crate's warm ink) |
| Ochre, blush, cream walls | `#EDAE3C` -> `#8E4F3E`, `#E98F78` -> `#8A4468`, `#F3DDA4` -> `#8F7690` |
| Terracotta, teal | `#D2552F` -> `#6E2540`, `#2C8C8C` -> `#173F5C` |
| Stone, cobbles | `#B3A78F` -> `#4F4C6E`, `#CDB088` -> `#5F4F70` |
| Meadow, foliage, far hill | `#85AE42` -> `#2F6350`, `#558F3C` -> `#1B4848`, `#86BF8E` -> `#4A8292` |
| Sky, distance, water | `#9CD3EC`, `#86B4D6`, `#3E9FC8` -> `#22508A` |
| Bare wood, crate green | `#9A6238` -> `#4A2A35`, `#66805A` -> `#2C4444` |

**Shadows** are cast by one warm, low morning sun, with clear shapes and slightly soft edges. Shadowed areas fall to about 40% brightness and turn blue-violet (`#4B4A86`). Recesses and the base of walls darken further.

## Line weight (at 1080p)
| Line | Width |
|---|---|
| Silhouettes | 3.5 px |
| Structure: roof edges, corners, doors, arch | 2.25 px |
| Detail: cobbles, tiles, leaves | 1.25 px, sparse |

Lines wander by about 1 px, swell and thin by 25%, and sometimes break or overshoot a corner. The wobble is fixed in place, with no shimmer. Far hills use detail weight only. In 3D, lines thin with distance but stay between 1 and 4 px.

## Paper
Cold-press: soft, irregular bumps 3-6 px across, with about 4% contrast on bare paper. Pigment settles in the hollows, so grain is stronger under paint (about 12%). Washes dry with a darker, uneven rim. In 3D the grain lies on the surfaces themselves, never on the screen.

## Scale (1 unit = 1 m)
| Thing | Size |
|---|---|
| Character | 1.2 m tall, rounded, no sharp corners |
| Doors | 1.9 m tall |
| Houses | 6-8.5 m to the ridge, leaning 2-6°, no two alike |
| Square | about 22 m across, path 2.5 m wide |
| Wall, archway | wall 3.6 m tall, opening 2.2 x 3 m |
| Alley | 3 m wide, laundry at 3-4 m |
| Openings | arch, door, lychgate, pool: a page hangs in each; once colored it is a real way through |

**Water:** pooled blue-green pigment, thin strokes of bare paper for ripples, and a soft reflection of what stands beside it. Anything that holds water has visible stone sides.

**Borrowed scenery:** a neighboring place lends whole buildings and trees over the wall or none, never small furniture.

Shapes are chunky and slightly wonky. No perfect right angles on buildings.

## Polygon budget (triangles)
| Asset | Max |
|---|---|
| Detailed house | about 1,500 |
| Town square / kitchen / bakery / well | 25,000 / 8,000 / 9,000 / 8,500 |
| Alley / town gate / lane / canal | 47,000 / 30,000 / 35,000 / 51,000 |
| Mill / lantern wood | 31,000 / 35,000 |
| Cat / bird / koi | 21,000 / 5,500 / 1,500 (they are seen up close) |
| Character | 800 |

Each GLB carries small tiling paint textures (512 px, ink stored apart from color) and baked recess shading: 4.5 MB max per scene, 60 draw calls max. Outlines, paper and wet paint come from shaders. Target: 60 fps at 1080p, also with another place in view through an opening.

## The growing world (`/town.html`)
- **Built by code**, not exported from Blender: `src/town/kit.js` (shapes), `scene.js` (places and land), `stage.js` (plants, pages), with 38 small paint textures in `public/textures`. Animals are modelled in `blender/fauna.py`.
- **Every building could stand.** The ground behind a street is measured first (`plots` in `scene.js`). Room for a whole house (3.4 m deep, 3.2 m wide or more) gets one, never taller than its footprint can carry. Shallow ground gets a one-storey lean-to, and almost none gets a garden wall, often with a plank door. No false fronts, ever.
- **Houses join properly:** neighbors share a leaning corner, roofs stop at the wall between them, walls run up to the tiles. No windows onto a neighbor's wall; no ivy or ladders across windows and doors. Garden walls are one material and height per place.
- **Whatever leans or hangs finds its support first:** ladders only against houses of two floors or more, resting on the beam between them; shop signs likewise. Lamp strings and washing are tied to a tall enough house or to a post in a garden wall, or they are left out. The audit counts these too.
- **Steps have sides:** masonry with a stone curb in town, timber sleepers holding back earth or sand in the country. `tools/build-audit.mjs` checks the buildings, `tools/build-look.mjs` photographs them at eye level.
- **Squares are furnished:** cafe tables under parasols, carts, planters, heaps of crates and barrels, benches facing the middle. Always room to pass; nothing within 3 m of a way through.
- **Meadows:** long grass, drifts of one flower at a time, boulders, stumps and bushes along the edges.
- **Every place has a cast that suits it**, and herds graze the land between. Animals move at real speeds, notice you, and never leave their ground.
- **On a page:** only what is built or planted for good. Grass, flowers, washing, smoke and animals arrive once you step in.
- **No dead ends:** once a world is full, every spare doorway gets a winding lane to another place, or a small garden with a bench where no lane fits. Town lanes run between houses or walls; country lanes between hedges, fences or low walls.
- **Places adapt to each other:** a doorway with no room for a new page pushes on into the place beside it. An arch is cut into that wall (stone in walls and streets, leaves in the country); everything else there stays as it was painted.
- **Water, drops and woods belong to the whole land** (`reach.js`): a canal becomes a river across the country, a chasm runs on past its bridge, a harbor opens a coastline with a sea, a deep wood stands in a forest. Lanes cross water on stone arches.
- **The land decides the pages** (`lands.js`): once a place shapes the land (coast, river, gorge or wood), doorways in that land only offer pages that belong to it, laid out along the real shoreline or bank. In open country anything may follow, including a page that starts a new land. Low walls, fences, dunes and rails near water, so the view stays open.
- **Boats:** planked hulls with one clean line from stern to stem, seats cut to fit, mast and rigging; no ripple when drawn up on the shore. The first game uses the same boat (`tools/boats-out.mjs` writes it to `blender/boat.json`).
- **The painter:** about seven heads tall, narrow through the chest and arms, in a long coat. Never quite still: breathes, shifts weight, glances about, sketches.
- **How the painter moves** (`src/sit.js` acts, `src/body.js` is the skeleton): weight first. Feet plant and stay planted through the turn; a look over the shoulder finds the seat; one hand reaches it before the hips do; the landing gives and settles; getting up starts with a lean and a push off the knees. The two sides never do the same thing at the same time. Hair, scarf, coat and bag follow late. Eyes go before the head, and blink. Sitting: measures the view with the brush, leans back with ankles crossed, elbows on knees, tugs the scarf or hat. The brush is in the right hand, as in your own view. `tools/body-strip.mjs` films it as a strip, `tools/body-close.mjs` looks from close by. `tools/painter-turn.mjs` stops at any moment and looks from all round, `tools/painter-gif.mjs` films them alone on paper.
- **Two shapes of the same clothes** (`blender/painter.py`): the coat, jeans and bag are modeled seated and again standing, and the game blends between them. Standing, the coat hangs in one piece, buttoned, and the legs are straight. About 1.77 m tall, with legs a little over half of that and thigh and shin nearly equal (`THIGH`, `SHIN`); the hem ends at mid-thigh. Arms move, so they never leave baked shade on the lap.
- **The satchel hangs from a real strap:** one loop over the right shoulder, front and back, drawn tight round the coat and sewn to a ring at each end of the bag. It rests on the seat beside them, hangs plumb against the hip when they stand or lean, and swings out on a turn. If the coat changes, the strap finds its own way round it again.
- **The map is a book** (`book.js`), bottom right: closed, a small red sketchbook with the land round you; open (M or a tap), a list of your places on the left page and the map on the right. Tap either to go there. It never shows what is missing: no totals, no blanks, no arrows. The map itself is a picture of the real world (`survey.js`): the actual roofs, walls, trees, boats, banks and sea seen from above, laid on in thick strokes. White dabs are pages not colored yet.
- **Budget:** up to 60,000 triangles a place, 3.5 million drawn, 260 draw calls. Animals: 5,000 to 15,000 each.

- **The cover comes first** (`cover.js`): a cloth-bound picture book. The picture on it is a real canal town, built like every other place, with a rainbow, a balloon, the title on a bow and a vine round the edge. All its small details are there from the first line. `tools/cover.mjs` plays it at five window sizes. `COVER` in that file, or `?cover=off`, turns it off.
- **Colors are chosen on the cover, once for the whole book** (`tones.js`, `pots.js`): six dishes in the wells of the binding. Click, tap, scroll or press 1 to 6. The first pick lets a little paint fall, so you see what you chose. When the cover is all colored it waits: every set can be tried on it before the book opens. Every new world is a new book.
- **Where two places meet** the meadow runs from one into the other.
- **Wet paint stays easy:** a stroke spreads a little and dries at the edges. It must never look dirty or ask for care; painting is meant to be restful.
- **How a page is framed** (`frame.js`): several views are drawn small and judged before one is offered. Good: many kinds of things, something near, something far, a way in. Bad: mostly sky, mostly ground, one wall or one tree crown filling it. The first page of a world gets more views to choose from.
- **The light moves on** (`hours.js`, `weather.js`): every page takes you a little further through the day, from morning to night and round again. Some pages rain; the shower thins as you walk, and leaves puddles and a rainbow. In evening light people, fur and faces keep most of their own color, or everybody turns magenta.
- **People** (`folk.js`, models in `blender/folk.py`), **on trial:** a few in every town, doing one thing each. `PEOPLE` in that file, or `?people=off`, takes them all out and nothing else changes.
- **The three crayons** (`crayons.js`, `trails.js`, `thought.js`): only the little girl has a story, and it must be clear without reading. She thinks of three crayons in a cloud; each missing one is only an outline. From her chair a line of its own color runs out of the door to each crayon, over ground one can really walk. One line may roll in under a page that is still blank, and goes on once that page is painted. The lines are on the map too. Bring all three back and three lines side by side lead to the page she drew: her garden, where she is before you.
- **The end** (`keepsake.js`): when nothing is left to color you rise until the whole world lies below, and it unfolds as one big painting to save. P makes a postcard anywhere. The ending never starts while you are in a house or beside a page.
- **Words:** one hint at a time, each only once, gone when you have done it.
- **Trees and plants** (`plants.js`): each tree comes three ways: with limbs and loose leaves near you, simpler from 30 m, a bare shape from 68 m (52 on phones). Anything that climbs a wall grows from the ground, and only where its whole stem can be seen. The willow is a tree of its own: a short trunk, arching limbs, and long shoots that hang by their own weight with narrow leaves along them.
- **Shore, sand and street are one surface:** open land always lies under the paving, and only the jetty itself has the jetty's height. Where two places of different width meet, a shoulder of wall closes the strip between them. `tools/ground.mjs` grows whole worlds and measures every spot where land would stand over a floor; `tools/breaks.mjs` feels along every street for a stretch left open.
- **Little animals that hide on a page** (`secrets.js`) stand on the ground as it is drawn, which is a finger above its level. `tools/hidden.mjs` photographs them all. There is one frog model for the live, the hidden and the stone one (`frogs.js`).
- **Speed:** every shape is first drawn into depth alone, so paint is mixed only for what you see. `SHARP=2 node tools/town-fps.mjs 7 cross` measures it on a sharp screen; plain numbers there say nothing about a laptop.
- **Only what is in view is drawn:** the land lies in 72 m squares and plants are picked by view every frame; their shadows still come from all of them. While a small animal hops on a page, only the patch around it is painted again. `tools/heavy.mjs world start` measures one picture in milliseconds with no 60-a-second limit, `tools/passes.mjs` what each step costs.
- **What leans out has an underside** (upper floors, beams, eaves), or you look up through it into the sky.
- **Eyes sit in the face, not on it** (`brow` in `src/body.js`): the eye follows the curve of the face as it looks to the side, so it never sinks in or lifts off. New faces need their own two numbers.
- **Everything stands on the ground it is over:** trees and bushes always settle a little into it; carts, benches and tubs stand on their own floor, not on the level of the place; animals walk on the land as drawn. No water lilies on salt water. `tools/floats.mjs` and `tools/hanging.mjs` (`start world`) list everything with air under it, `tools/herds.mjs` checks the animals, `tools/spot.mjs` photographs what they find.
- **A town that ends at open water ends low:** the last bit of wall is 0.8 m high, never a lone tall pillar.
- **Models are packed:** after any Blender export run `node tools/pack.mjs`. It makes them about a third of the size; `src/open.js` unpacks them.
- Checks: `tools/critique.mjs world start` plays a new world and photographs every page, the way in and the inside; `tools/story-play.mjs` plays the crayon story; `tools/town-cost.mjs` shows where the triangles go; `tools/town-hours.mjs` measures the speed at every hour. Pictures in `qa/before-after.jpg` and `qa/feedback-round.jpg`.

- **Pages on the water** (`finds.js`): a blank page floats in some fountains, wells, stone basins, wild springs and tide pools. Up to four pictures to turn through; coloring one clears the water over what is really down there (lilies and a stone frog, coins and a lost key, a mosaic sun, a drowned village, a sunken temple, a wreck, a tide pool, a drowned bell, a sleeping giant). Never marked with an arrow; the map gains a dab once you have been there. A fountain runs, and fish come, only after its page is colored.
- **Water has a bottom:** every pool has real walls and a floor, the ground is cut open round it, and stone ends at the waterline. Reds and corals keep their color underwater; everything else goes green-blue with depth. `tools/find-check.mjs` looks for anything crossing a pool, `tools/find-play.mjs` plays one with a real mouse, `tools/find-look.mjs` photographs it.
- **The page on a pool is the whole pool:** round, with an uneven edge, never a square sheet laid on top. Turning it sends a ripple across, and the next picture comes in behind it.
- **Rooms behind doors** (`rooms.js`): some houses have a door and windows of blank paper. Three pictures to turn through, chosen to suit the place: kitchen, bakery, studio, net loft, pottery, inn, bookshop, weaver's room, toymaker's, flower shop, woodcutter's hearth, lamp keeper's room, miller's floor. Click, the door swings in, color what you see from the doorstep, then walk in.
- **A room is built to its own house:** same walls, same lean, same door and windows inside and out. You see the real room from the street and the real street from the room. Furniture stands where there is space, and there is always a clear way through.
- **Behind the house:** a walled garden, a paved yard with washing, or only a window with a view. Never the same answer each time.
- **Indoor light:** warm, with daylight falling in from the real windows. Each house has its own wall color.
- Checks: `tools/room-check.mjs` measures the rooms, `tools/room-play.mjs` plays one with a real mouse, `tools/room-where.mjs` counts them over many worlds. Pictures in `qa/rooms.jpg`.
- **The pink house** (one in every world, nearly always within the first four places): pink walls, teal door. A little girl sits at her table, coloring; her feet do not reach the floor and never stop kicking. Come in and she looks up and waves, then goes back to her page. Her page on the door is the only one: this house is always hers. Her table stands where you see it from the doorstep. Model in `blender/girl.py` (hair, dress, skin and ribbons are the colors in `LOOK`), acting in `src/town/girl.js`, same skeleton as the painter. `tools/pink.mjs` finds and photographs her, `tools/pink-where.mjs` counts the pink houses.
- **How finds are spread** (`fate` in `scene.js`): each place decides as you add it, from how far you have come and what you met on the way. A dry stretch makes a find likelier, two at once make the next place quieter, and the same kind seldom comes twice running. Indoors comes first: about eleven rooms and five pools on a walk that keeps going deeper, up to three rooms in a town, none or one in the country, and never two places running without a room. What you have already colored is not offered again while there is something new.
- **Small houses in the country:** where there is no street, a lone cottage can hold the room. You can walk all round it; some have a back door, shut until you have been inside. Firewood, a bench or a barrel stand against its walls when there is space.
- **A lane is no wider than the opening it comes through,** so nobody walks through the corner of the house beside it.
- Checks: `tools/spread.mjs` counts how finds are spread, `tools/odd-angles.mjs` photographs every find from odd angles, `tools/cottage-play.mjs` leans on every wall of the lone houses. Pictures in `qa/finds-spread.jpg`.
- **Fog lies over everything unpainted** (`mist.js`): billowing clouds, lavender below and warm white on top, hide a page until you stand right in front of it, then part to the sides. No puff may show a straight edge. A page between houses is a torn sheet with soft shoulders; only arches and gates cut a page straight.
- **The sea is always on offer** somewhere in the first few choices, unless the world already has one.
- **Lanes cross water on a stone bridge** with walls on both sides and a cobbled deck. A stream or canal bends toward an older one nearby and joins it, or falls into a gorge as a waterfall. Water that is already there never moves.
- **Nothing stands in a way:** no tree or bush in a lane, an opening or on a bridge, also when the lane comes later. A fence is one line of posts with rails from post to post. Gate leaves stand clear of walls. Marks on bark lie on the bark. Grass keeps to the edges of steps. No house one can enter stands in the mouth of a way out, or nothing fits beyond it.
- **Pen lines thin out with distance:** the seam between two boards fades once the line would be wider than the board looks; otherwise decks shimmer with a pattern that sticks to the screen. A line also never gets thinner than one dot of the screen: it gets paler instead, or it breaks up into specks. The paint may go soft on a slow machine, the lines never do.
- **Phones:** no shader may read more than 13 images at once (`tools/units.mjs`; we stay at 9). Sound and New world sit behind the menu, the map is small at top left, and what you can do here (color, sit, climb) is one splash at the bottom, in reach of a thumb.
- **Getting about by touch** (`touch.js`), three rules: tap a place and you stroll there (a page, bench or crate too); the left thumb walks, and steers when it is alone, so one thumb can go anywhere; the right thumb looks, and the view follows it exactly. With both down, sideways is a step to the side, and a tap of the other thumb jumps. Walking comes first: a large shaded ring stands wherever that thumb lands, and it has 60% of the screen's width. Looking is second and shows nothing. Nothing is fixed to the screen. A flick across a page turns it. A page has Back and Skip. Held upright, the view is wider (46° across, it was 38°).
- Checks: `tools/thumbs.mjs` and `tools/thumb-things.mjs` (every gesture, upright or sideways, `SLOW=4` for a slow phone), `tools/thumbs-iphone.mjs` (the iPhone's browser engine), `tools/thumb-race.mjs` (a make-believe shaky thumb walks the same routes with each way of steering). Pictures in `qa/phone.jpg`.

## Avoid
Pure black or white, glossy highlights, grey shadows, outlines on every edge, neon color, detail that competes with the ink.

## Later art pass (your notes on step 1)
- Less juvenile: calmer proportions and color, more believable detail.
- Denser: more props, planting, signs, clutter and signs of life, so the square feels lived-in.

## Sound (`/town.html`)
- **What you hear of the world is recorded, the music is written as it plays.** Recordings are in `public/sounds`, all CC0; `SOURCES.txt` there names each one. `tools/cut-sounds.py` cuts and evens them out and writes `src/town/takes.json`, which says where each take starts. Loudness of every part is one line, `LEVEL` in `src/town/sound.js`.
- **Footsteps:** real steps on stone, boards, sand, grass and puddles, never the same take twice running, slightly different in pitch and weight each time. A landing is two feet, not one. Indoors they get the size of the room.
- **The brush:** one stroke is one sound. It starts when you change direction, is louder and brighter the faster you sweep, and stops when you do. Now and then the brush dips in the jar.
- **Place:** sea, streams, fountains, leaves and birds by how near they are. Night has crickets and no birds; rain is muffled under a roof.
- **Music:** slow felt piano over a faint pad, E major, 46 beats a minute, never looping. A bare page has a few single notes; the music fills out as color arrives.
- **Starts with the first click or key** (browsers allow nothing sooner). The button or N goes through: sound on, no music, sound off. The choice is remembered.
- `tools/sound-check.mjs` renders it to a file, `tools/town-sound.mjs` tests it in the game.

## Films
- `/wire.html` strings a world together in thread, one real decision at a time: blue-green = coast, green = wood, ochre = gorge, blue = river, red = doorways and what joins them. `?world=6&start=green` is the one in the film.
- `qa/buildings-before-after.jpg` shows old false fronts and what stands there now; `qa/sound/` has the sound to listen to. Both films were made before these two changes.
- `qa/what-is-new.mp4` shows the cover, color sets, hours, rain, book, crayons and ending; `tools/qa-film.mjs` makes it, scene by scene.
- **Upright films for posts:** `TALL=1 node tools/qa-film.mjs <scene> out.mp4 30` films any scene at 1080 × 1920 without words or map. Scenes for telling how it was made: stroke, room, rooms, dive, story, above, over, stroll, spots, eyes. `PANE=1` brings back an early mistake (paper stuck to the screen) for the camera.
- `qa/world-unfolding.mp4` is that story, ending in the painted world. `qa/qa-end-state.mp4` shows the game. `qa/opening-options.mp4` and `.png` compare four ways a new opening can arrive (`?opening=now|soak|draw|wait`; **`wait` was chosen**: the new part stays bare paper until you come within 9.5 m and look, each opening on its own). Made with `tools/wire-paint.mjs`, `tools/wire-film.mjs` `tools/qa-film.mjs` and `tools/openings-film.mjs`.
