# First Person Painter

A calm browser game: black-and-white coloring pages become watercolor places you can walk through. Made with Three.js.

## Run it

```sh
npm install
npm run dev
```

- **http://localhost:5173/town.html**: the growing world, where every page you color adds more town, coast, river or wood
- **http://localhost:5173/**: the first version, with hand-built places
- **http://localhost:5173/wire.html**: a string map showing how a world decides what to grow

## Play it online

- https://alexpurdie-strat.github.io/first-person-painter/ (the growing world)
- https://alexpurdie-strat.github.io/first-person-painter/first.html (the first version; needs a computer, it is too heavy for most phones)

Every push to `main` builds and publishes it (`.github/workflows/pages.yml`).

## Controls

Pick your colors on the cover (click, scroll or 1 to 6), then move the mouse to paint. Scroll to turn pages, click to choose one. WASD to walk, Space to jump or climb, E to sit or stand, K to skip coloring, M to open your book, P to make a postcard, N to change the sound, Esc to put a page back.

Add `?people=off` to the address for a town without people, or `?cover=off` to start on the first page.

## Where things are

- `src/town/`: the growing world. `src/`: the first version and the shared ink, paint and paper.
- `blender/`: the models and the scripts that build them.
- `tools/`: checks, screenshots and films. They use Chrome and write to `shots/` and `qa/`.
- `public/sounds/SOURCES.txt`: who recorded the sounds (all free to use). `public/fonts/OFL.txt`: the lettering's license.
- `ART.md`: the art direction and building rules.
