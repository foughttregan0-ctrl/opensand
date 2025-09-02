# OpenSand (WorldBox-like) — static browser build

A lightweight god-sandbox inspired by WorldBox. Runs 100% client-side (no server) so you can host it on GitHub Pages.

## Features
- Procedural island world with elevation, temperature, and moisture
- Biomes & tiles (ocean, beach, plains, forest, taiga/jungle, desert, tundra, alpine/snow)
- God powers: paint land/water/forest, meteor, tornado, earthquake, ignite
- Entities: herbivores, carnivores, humans
- Simple civilizations: found a village; villagers gather food/wood, grow slowly
- Fire spread, tornado destruction
- Save/Load to `localStorage`
- Debug overlays: temperature, moisture, biome
- Zoom/pan, brush size, adjustable sim speed

## Local run
Open `index.html` in a modern browser.

## GitHub Pages hosting
1. Create a new GitHub repository (public). Name it anything, e.g., `opensand`.
2. Upload **all files** from this folder to the repo (or use the ZIP in Releases).
3. In the repo: **Settings → Pages**.
   - **Source:** set to `Deploy from a branch`
   - **Branch:** select `main` (or `master`) and `/ (root)`
   - Click **Save**. Wait for Pages to build.
4. Your game will be live at `https://<your-username>.github.io/<repo-name>/`.

**Tip:** Pages serves the files as-is. This project has **no build step**—perfect for simple hosting.

## Controls
- Space: play/pause
- . (period): step once
- Mouse drag on canvas: pan view
- Mouse wheel: zoom
- Left mouse while a tool is selected: apply the god power
- Use sidebar to generate worlds and tweak parameters

## Extending
- Add new tiles/biomes in `src/sim/types.js` and color them in `src/sim/render.js`.
- Add behaviors in `src/sim/entities.js` (look for `step(dt)` and entity types).
- Add new tools in `src/main.js` in `_toolAction()`.
