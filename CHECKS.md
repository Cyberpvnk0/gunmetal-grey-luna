# Black Tie · Verification

The Black Tie release passed 215 simulation tests. The Chrome campaign check in `tools/story.mjs` uses accelerated objectives and combat. It covers entering the base, returning after each setup, resuming a checkpoint, all 12 heists, the motorcycle escape, the final decision, replaying the ending and reloading the finished save. It does not measure difficulty or normal play time.

`tools/test-black-tie.mjs` checks the origin timeline, facial cues with Elena, finite geometry across the cast, and the party handoff from public reception to masked play. The campaign suite walks the collision maps for each route and checks alternate decisions. The original Night Debt notes and measurements below are historical.

## Earlier baseline

The original Arcade route has 148 opponents in seven connected chapters. Each encounter starts from its own checkpoint. The setting is a stylized fictional New York. Locations and transit connections were composed for gameplay. The game is intended for desktop browsers with keyboard and mouse.

## Campaign, Endless and multiplayer

[Simulation results](reports/tests.txt) come from `node --test tools/test*.mjs`. The separate browser checks below use desktop Chrome. Start the development server with `pnpm dev` unless the check hosts its own room or accepts a deployed URL.

### Simulation coverage

- `tools/test-frame-clock.mjs` checks elapsed simulation time and frame pacing at nine refresh rates. It checks duplicate render passes, scene changes, long gaps and intentional delays at low caps.

- `tools/test-wounds.mjs` and `tools/test-rag-motion.mjs` check intact light impacts, moving hit locations, emission limits, follow-up jolts, guest playback and the three-second cutoff for active movement.
- `tools/test-weapon-stats.mjs` checks accuracy recovery for every gun, sustained fire timing at three step sizes, and the effect of upgrades on Story, Endless and multiplayer.

- `tools/test-endless-pressure.mjs` compares ordinary opponents against the previous tuning on the same movement paths. It also checks dodges, cover, health, damage and boss timing.

- `tools/test-story-cash.mjs` covers one-time bounties, retries, abandoned missions, co-op balances, legacy payouts, purchases and unchanged slots.
- `tools/test-story-levels.mjs` checks light and heavy hits on Insane, extra health, co-op downs, motorcycle collisions and marked boss attacks. `tools/test-story-movement.mjs` covers sprint recovery and slide distance.
- `tools/test-mastery.mjs` checks the 136-kill threshold and a single coating roll per target. `tools/test-endless-coatings.mjs` samples 100,000 seeded drafts and checks the one-coating limit, purchases and reloads.
- `tools/test-payout.mjs` checks the smaller Endless bill bursts, including overlapping rewards and leaving a floor before collection finishes.

### Browser coverage

- `node tools/display-browser.mjs` checks fullscreen from the menu and Settings, external exit, responsive controls and saved preferences. On the development server it measures the 30 FPS cap against the renderer.
- `node tools/rag-gallery.mjs --sweep` runs 250 open-floor and 250 wall landings. The settled poses must avoid crossed knees or ankles, overly wide splits and unsupported upright torsos. `node tools/rag-gallery.mjs final` renders 20 close-ups for visual inspection.

- `node tools/resolution.mjs` compares every resolution choice with the WebGL drawing buffer after selection, reload and resizing. The development run also forces adaptive scaling.
- `node tools/gear-browser.mjs` checks the Arsenal, sorting, purchases and next-floor stats. `node tools/pvp-loadout.mjs` checks multiplayer comparisons, attachments, locked previews and keyboard navigation across five screen sizes.
- `node tools/impact-preview.mjs` stages two close-ups using the live game modules on the development server. Add `--movie` with FFmpeg installed to export the comparison.

- `node tools/game-input.mjs` checks the game surface, browser defaults for right clicks and drags, overlapping mouse buttons while sprinting, initial volume levels and saved volume changes. It also accepts a deployment URL.
- `node tools/prologue.mjs --natural` watches the full opening through the turn at Spin Cycle. In development it also checks initial facing before mouse movement, the two pursuers and the door prompt.

- `node tools/prologue.mjs` exercises the playable opening and the laundromat entrance. `node tools/endings.mjs` samples all four ending films in Chrome. The ending script tests cover all sixteen histories of the four major choices.
- `node tools/ride-browser.mjs` checks the FDR Drive stage. `node tools/test-ride.mjs` checks its simulation. `node tools/test-campaign.mjs` also walks every alternate approach, including the optional jobs, and checks the relay reset.
- `node tools/gun-game.mjs` uses a local authoritative room to move quickly through all 31 weapons. It checks the final katana stage with mouse input, elimination banners and the winning hit in Free For All. `tools/test-pvp-ladder.mjs` covers progression and match rules.
- `node tools/locker-shop.mjs` opens the shop from the locker and with **B**. It checks rendered thumbnails, changes to the preview after dragging, affordability, purchase, manual equip and reload. It uses a prepared campaign in an isolated browser and accepts a deployed URL.
- `node tools/locker-kit.mjs` and `node tools/mastery-browser.mjs` exercise three slots, attachments, coating unlocks, field controls, level-ups and reloads. The latter also accepts a hosted URL for controls and save checks.
- `node tools/defeat-browser.mjs` checks the defeat screen, difficulty change and retry. On the development server it also checks *Afterhours* playback, playlist resume, evidence, Endless build review and Arcade retry.
- `node tools/modifier-fx.mjs` compares draw counts and checks color and WebGL errors for all four coatings. `node tools/audio-rig.mjs` decodes the reaction bank and renders a scripted combat mix in Chrome.
- `node tools/story.mjs` drives the campaign in Chrome, including intro skip, the hub, dialogue, choices and the ending. It positions the courier at objectives and forces clears. `tools/test-campaign.mjs` separately walks the objectives using pathfinding. These checks do not measure difficulty or human win rates.
- `node tools/story-score.mjs` checks the opening score, pause, skip, independent replay, safehouse pointer and music loop, dialogue, mission handoff, combat mix and return to base.
- `node tools/coop-browser.mjs` opens four browser contexts and checks film and dialogue, movement, firing, focus, a guest tape pickup, revival, disconnect, replacement, a report and save isolation. Some positions, damage and clears are injected. `tools/test-party.mjs` exercises guest objective completion with the host down.
- `node tools/endless.mjs` checks the wallet, cash delivery, XP level flash, automatic ammo, draft audio and the fifth and tenth floor shops.
- `tools/test-hosted-rooms.mjs` runs the Vercel function locally. `tools/test-room-retry.mjs` checks guest retries, cancellation and stale socket events. Hosted guests retry up to three times when the server cannot find their room. Live connections may still be split across instances or closed at the platform timeout.
- The launcher and current controls are in [PLAY.md](PLAY.md). All eight files use their filename titles and credit Alec Wyld. The MP3 payload following the ID3 tag is unchanged.

## Earlier Arcade and Endless build

The following historical observations and gallery predate The Last Frequency, new levels, graphics pass and five-floor shops.

- [Automated simulation tests](reports/tests.txt) passed. They cover pathfinding, inventory, item placement, reloads, Focus, recovery, combat and the seven story encounters. Endless tests include 210 upgrade rounds, cap enforcement, purchase and migration checks, finite ammo, tier pricing, rewards, all 12 new enemy variants, 48 controlled deaths with gore enabled or disabled, support grips, collisions, follow-up hits, and damaged cover.
- [Endless browser checks](tools/endless.mjs) cover the five quality presets, overrides, SFX volume, stims, ammo, upgrade sounds, muffled music playback, safehouse purchases, a reload in the shop, gear on floor 11, game over, restart and independent story saves. This uses injected clears to test transitions.
- [Balance simulation](tools/balance.mjs) ran five seeded attempts using movement, Focus and real hit detection. Three reached the first shop, with $2,742–$2,762 at levels 8–9. The runs ended on floors 10, 16, 20, 10 and 20. This automatic player chooses the first upgrade, has instant aim and never slides. Actual player results will vary.
- [Impact test](tools/impact.mjs) in Chrome triggered three controlled enemy deaths, checked limb landings, measured the music filter and volume during and after action, and broke all 854 groups across the seven chapters. It compared the geometry index sums before destruction, after destruction and after retries. This test injects damage directly. It does not aim at every prop individually.
- [The production smoke test](tools/smoke.mjs) exercised volume and difficulty controls, opening camera, shooting and focus, slide, pause, resume, title, checkpoint reload and retry in Chrome 158. The title, HUD and menus in the [gallery](GALLERY.md) are screenshots of the packaged build.
- [The chapter driver](tools/drive.mjs) uses the development build and issues keyboard movement and pointer commands in the running simulation. It starts the chapters separately. The first hotel attempt timed out after reaching five enemies. A follow-up pass with a sidestep when stuck and performance mode enabled cleared all 22. The driver never edits health, teleports characters or awards kills. The [first pass](reports/campaign.json) and [revisit](reports/revisit.json) keep both results.
- [Web Audio tests](tools/context.mjs) exercised room changes at 44.1 and 48 kHz. The [offline mix](tools/audio-rig.mjs) sequences the same sound engine at 24 kHz. The game synthesizes the rain, impacts, short vocal effects and indoor and outdoor reflections locally. The offline preview isolates the effects.
- [Playlist test](tools/soundtrack.mjs) in Chrome checked audio signal, cue points, a pause while two tracks overlapped, retry, changing chapters, the title theme, browser reload and the transition from track 08 to 01. The test seeks to the transitions to avoid waiting through each entire recording.
- [Continuity](tools/continuity.mjs) checks weapon retention, retries, automatic chapter changes while holding movement, checkpoint reload, the ending and replay availability separately. It injects completed encounters so this test can exercise the menus independently of player skill.

## Endless graphics check

[Chrome preset check](tools/quality.mjs) sampled 40 frame intervals per preset in a 1280 × 720 window on floor 18. The player fired throughout. These short samples cover one evolving encounter and include driver and scheduling stalls. No WebGL errors were observed.

| Preset | Drawing buffer | Median ms | 95th percentile ms |
|---|---|---:|---:|
| Low | 854 × 480 | 16.7 | 66.9 |
| Medium | 1280 × 720 | 16.7 | 17.0 |
| High | 1280 × 720 | 16.6 | 17.0 |
| Ultra | 1600 × 900 | 16.7 | 33.4 |
| Insane | 2112 × 1188 | 16.9 | 166.7 |

For smoother play start with Medium or High. Insane redraws higher-resolution reflections every frame and can cause visible hitches. The test does not establish a steady 60 fps.

## Historical browser frame times before destructible scenery, ragdolls and streaming music were added

Chrome 158, integrated AMD Radeon, 1280 × 720 viewport, WebGL 2 with hardware acceleration and active audio. Times are requestAnimationFrame intervals after the first 1.55 simulated seconds, including any system stalls. They describe browser callbacks rather than display scanout. Host load varied during testing. The runs used automated input and are not estimates of campaign length.

| Chapter | Opponents | Median ms | 95th percentile ms | 99th percentile ms |
|---|---:|---:|---:|---:|
| Canal Street | 19 | 16.7 | 100.2 | 199.6 |
| Doyers Alley | 20 | 33.3 | 216.6 | 433.7 |
| Five Lanterns | 20 | 16.7 | 183.3 | 450.1 |
| Atlantic Terminal | 20 | 16.7 | 100.2 | 316.5 |
| The Meridian, first attempt | 5 of 22 | 16.7 | 66.5 | 100.1 |
| Meridian Roof | 23 | 16.7 | 16.8 | 16.9 |
| Eclipse | 24 | 16.7 | 149.2 | 316.7 |
| The Meridian, performance mode | 22 | 16.7 | 50.0 | 66.7 |
| Doyers Alley, performance mode | 20 | 16.7 | 66.7 | 133.4 |

The last two passes used a 1024 × 576 internal drawing buffer. These older measurements used the original two presets. The current High preset temporarily limits its drawing buffer to 1280 × 720 after a run of slow frames.

The longest interval in the first pass was about 2.1 seconds. The repeated alley run had a 267 ms maximum. Other GPUs and browsers were not benchmarked.
