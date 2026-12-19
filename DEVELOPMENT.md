# Gunmetal Grey • Endless class update

## Release scope

The original game builds from the main line based on 536da5a. Extraction stays on the local prototype branch. The anime project and custom server browser are outside this release.

## Implementation ledger

1. Preserved equipment IDs, operator IDs, previous checkpoint migration and separate PvP equipment rules.
2. Expanded the roster to 12 with four operators per class. Hale, Ion and Sable are available immediately.
3. Added class-specific right-click abilities and input buffering. Solo Slow Time lasts about 1.47 seconds before upgrades. Crew Slow Time accelerates the activating player and slows local animation and effects while the host simulates collisions and enemy positions on the shared clock.
4. Built ten elemental families with ten cast forms each. The shop filters by element and the workshop displays rotatable models. Casting and Force Blast show effects on input without projected damage zones. Mana shield refills each floor.
5. Replaced automatic melee executions with continuous sweeps and combos. Close-range enemies roll a counter opportunity on 25% of eligible decisions. R counters remain fatal.
6. Applied motion, mass, strike direction and off-centre impacts to ragdoll launches and joint impulses.
7. Separated Endless weapon balance from the PvP ladder. Raised firearm base damage 25% and reduced launcher damage and cadence.
8. Added ten upgrade levels and ten customization choices per item with three fitted at once. Purchased parts can be removed and refitted for free.
9. Added 100 class-exclusive items per class. Event Horizon, Zero Hour and Eclipse Twins each require a run-specific mythic card, level 100 and $50,000.
10. Horde density rises after floor 30 and caps at floor 100. Enemy pressure continues to climb.
11. Added twelve winding layouts. Route tests cover 81 venues including the original seven.
12. Boss kills have a seeded 10% chance to summon a Warlord. Eleven factions have their own decks. The optional encounter offers five times the boss payout.
13. Compacted crew state with bit masks. Teammates share the host's class and arsenal. Each tracks personal shield, charges and Focus.

## Checks

- Run the complete suite with `node --test --test-concurrency=4 tools/test*.mjs` and build with `node node_modules/vite/bin/vite.js build`.
- Class tests cover 300 distinct geometry fingerprints, finite attacks, module counts, purchases, upgrades, persistent fittings, gate rejection, all Warlord rewards and a four-player late-floor packet with 200 shots.
- Local Chrome checks covered all three shops, Fire Orb purchase, Chaos filtering, rotatable previews, drawing every Augment effect and a single right-click on floor 105 with 58 hostiles.
- No sustained low-end frame-rate benchmark or live four-computer playtest was performed.
