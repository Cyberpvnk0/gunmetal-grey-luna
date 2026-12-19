# GUNMETAL GREY · New York City

See [Play](PLAY.md) for controls, Endless progression and local saves.

## Multiplayer

For private play, build and run **node serve.mjs**. Use **node serve.mjs --lan** only on a trusted network. The Node HTTP server shares a WebSocket dispatcher between the co-op relay and the arena simulation. Co-op uses the host browser for simulation. The PvP process owns match state. Run checkpoints and player profiles stay local to each browser origin. The development Vite server alone has no room dispatcher.

On Vercel the HTTPS client uses the same-origin api/rooms.js function. In-memory rooms last for the lifetime of the host and the function instance. The hosted co-op client negotiates a new room before expiry and keeps the current one until the crew is present. For a persistent service, add durable coordination and recovery from unexpected disconnects before scaling. The packaged server has no function timer.

## Endless

`src/floors.js` and `src/enemies.js` assemble deterministic encounters. `src/run.js` handles floor transitions, save migration and upgrades. Each draft has a 1% chance to offer a Mythic coating until one is chosen. It applies to all current and future weapons for that run. `src/economy.js` controls XP, prices, loadouts and purchases. `src/payout.js` animates one to four bills per bounty, reserving the full amount at the kill. `src/ammo.js` defines the six reserve pools. `src/damage.js` deforms individual scene parts and batches fracture geometry. The 69-plan deck and 12 boss rotations are seeded separately.

## Development

Use Node.js 22.12+ and pnpm. Install with `pnpm install --frozen-lockfile`, run `pnpm dev` for development on localhost port 5188, and use `pnpm build` for a static browser build in `dist/`. Run `node serve.mjs` after building to play on [port 4196](http://127.0.0.1:4196/). Static hosting alone supports offline modes. Network rooms need the supplied server or the Vercel function.

- `src/build.js` and `layout.js` define the scenery format. `streets.js` and `rooms.js` author the seven environments with separate solid and visual geometry. The route is defined in `game.js`.
- `src/city.js` batches modeled scenery and bakes the key colors, light and contact occlusion. It draws moving silhouettes and mirrored views for wet surfaces. `view.js` and `title.js` control the camera and title lens.
- `src/wardrobe.js` and `actors.js` build and pose the animated cast. `fx.js` handles droplets, rain, smoke, debris, timed falls and lighting effects. `ragdoll.js` simulates impacts and joint motion. `sound.js` generates ambience and game sounds using Web Audio. `soundtrack.js` streams the eight supplied tracks from `public/music/`, sets non-destructive cue points and handles playlist resume.
- `src/game.js` holds the independent combat simulation, shared movement field and scoring. `src/main.js` manages time, controls, saves and floor transitions. `src/ui.js` and `ui.css` implement the interface.
- `node --test tools/test*.mjs` runs the simulation suite. `node tools/balance.mjs 5 35` simulates five seeded runs. For browser checks, install desktop Chrome. With the production server running use `node tools/smoke.mjs http://127.0.0.1:4196/`. With the development server running use `node tools/endless.mjs` for a full shop cycle, `node tools/quality.mjs` for the graphics test. QA tools write scratch results into `../../work/night/`. The development harness is excluded from the production build.

Use **node tools/pvp-browser.mjs --integration** for a two-client arena.

The eight supplied songs live in `public/music/`. The defeat loop *Afterhours* plays independently of the playlist. The [recorded reactions](public/licenses/reactions.txt) use CC0 voice performances. Web Audio synthesizes the remaining effects. Bundled runtime and typeface license texts are in [licenses](public/licenses/).
