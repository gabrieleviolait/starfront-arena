# STARFRONT / ARENA

Browser third-person space dogfight — public alpha, current flight protocol 82. Original procedural assets, inspired by arcade space combat. Project by [Gabriele Viola](https://www.gabrieleviola.it/).

## Current state — 5 December 2026

[Play Starfront Arena](https://starfront-arena.pages.dev/) · [Pilot guide](https://starfront-arena.pages.dev/guide/) · [Development roadmap (IT/EN)](https://starfront-arena.pages.dev/roadmap/)

This overview describes protocol 89 in the repository. The historical development notes below retain the values and features of their original revisions; current gameplay constants in `public/sim.js` and the live-stat pilot guide take precedence.

## Gameplay
Eight playable starships and seven arenas. Standard FFA and Team Deathmatch support online play and offline practice; TDM is the default selection. Online matches fill 12–16 slots depending on the map; practice FFA fills 8–12 and practice TDM is 6v6. Humans replace bots, and bots return when players leave. See the arena population table below. Four predefined rooms (public, alpha, bravo, charlie) plus automatic matchmaking. Combat rounds last 10 minutes, followed by 10 seconds of final standings. Guided tutorial: ten offline lessons, including all three special abilities, persistent target tracking and a final duel. Free Flight offers local exploration without bots, combat damage, rankings or time limits. OVERDRIVE is an optional FFA/TDM modifier with doubled flight speeds, unlimited boost, adapted projectile speeds and separate matchmaking.

Authoritative 20 Hz simulation, respawns, timed missile lock, radar, kill feed, and weighted scoring (100 per kill, 20 per assist, -25 per death). Hold TAB for SCOREBOARD: pilots, starship names, highlighted bot labels and K/A/D/Score, grouped by team in TDM. Release TAB to close; the combat HUD and final standings omit bot labels. No persistent accounts or rankings. WebGL renderer with simplified Canvas fallback. Touch flight requires landscape orientation.

### Current fleet balance

Base statistics are drawn from the shared simulation; laser damage means total per salvo across all barrels, not per individual projectile, and missile damage means total for the ordinary pair. Theoretical DPS excludes misses and simulation tick quantization.

| Starship | Hull | Shield | Cruise / boost | Turn (rad/s) | Laser salvo | Interval (s) | Laser DPS | Missile pair |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Viper | 70 | 50 | 106 / 197 | 2.45 | 15 | 0.13 | 115.38 | 40 |
| Raven | 115 | 105 | 86 / 160 | 1.82 | 22 | 0.21 | 104.76 | 48 |
| Titan | 200 | 185 | 62 / 117 | 1.24 | 51 | 0.32 | 159.38 | 60 |
| Raptor | 92 | 85 | 84 / 159 | 1.68 | 39 | 0.27 | 144.44 | 84 |
| Sentinel | 135 | 185 | 78 / 144 | 1.50 | 24 | 0.28 | 85.71 | 50 |
| Falcon | 98 | 85 | 102 / 191 | 2.08 | 17 | 17/90 | 90.00 | 44 |
| Renegade | 105 | 90 | 82 / 157 | 1.62 | 32 | 0.25 | 128.00 | 56 |
| Turtle | 320 | 260 | 48 / 89 | 0.76 | 68 | 0.29 | 234.48 | 76 |

Viper laser damage increased from 12 to 15 (+25%), with unchanged cadence, durability and missiles. Protocol 82 restores the earlier Viper cruise and boost speeds (106 / 197, from 104 / 193); all other mobility parameters remain unchanged. Ordinary guided missiles have a 7.5-second lifetime. The shared range multipliers are 90% for lasers and 100% for missile locks; class-specific differences remain. Protocol 83 raises Titan turn from 1.12 to 1.24 rad/s and Turtle turn from 0.68 to 0.76 rad/s, and grants only these two ships a further 5% laser range (494 to 519 and 531 to 558 units). Missile locks and other flight/combat stats remain unchanged. Combat HUD contact distance labels show numbers only; other units are retained. Protocol 84 increases laser range from 519 to 544 units for Titan and from 558 to 584 units for Turtle. Protocol 85 activates the rear laser pair on both ships. Titan fires six parallel bolts for up to 51 damage and Turtle fires eight for up to 68. Each bolt hits independently. Titan and Turtle reload their guided missile pair in 1.6 seconds. Protocol 86 raises Turtle hull from 280 to 320 HP, extends its laser range from 584 to 627 units, and shortens its laser interval from 0.36 to 0.29 seconds. Protocol 87 reduces guided missile reload from 3.2 to 2.7 seconds for Raptor and to 3.0 seconds for Renegade. All other classes, missile damage, lock ranges, projectile behavior and Missile Storm remain unchanged. All eight ship descriptions are rewritten in Italian and English. Protocol 88 moves only the Raven and Falcon guided missile hardpoints inward beneath the wings, including mounted missiles and launch origins. All weapon statistics remain unchanged. Protocol 89 adds independent per-ship missile liveries (all eleven existing finishes), shared by mounted, guided and Storm missiles in WebGL and Canvas. Viper missile visuals are 28% smaller. Missile hardware retains its own materials; physics and damage remain unchanged. Protocol 90 reduces ordinary guided missile reload to 3.0 seconds for Raven and Falcon and 2.9 seconds for Renegade. All other classes, damage, lock ranges, missile guidance and Missile Storm remain unchanged. Protocol 91 restores offensive bot pressure: shorter ordinary evasions followed by re-engagement, longer escapes retained under severe rear pressure, earlier laser fire within existing range, and weapons independent of navigation when aim and line of sight permit. Target allocation, arena capacity, skills, ship stats and weapon physics remain unchanged. Protocol 92 adds persistent automatic/manual target tracking for pilots and bots; F selects the centered enemy or clears tracking on empty space. Tracking expires after five seconds continuously outside forward visibility or line of sight, or immediately on death, cloak, protection or exceeding 115% of the existing missile lock range. Missile launch readiness still requires the original cone, range, line of sight and lock charge. Redeploy Pages and Worker together.

### Special abilities and progression

Press 3 (or the skill touch button). In online and practice matches, five personal kills unlock the class ability for the rest of the round, including after respawn; assists do not count. Bots follow the same rule. Tutorial and Free Flight are exempt from the kill requirement.

- **Stealth — Viper:** up to 12 seconds, 1.6-second cloak transition, 40-second cooldown. Completed cloak denies new hostile locks; existing guided missiles may still hit. Firing or manual deactivation ends stealth.
- **Missile Storm — Raven, Raptor, Falcon, Renegade:** 18 unguided missiles in a diamond rack, 30-second cooldown; direct damage per missile is half the class's ordinary single guided missile damage, rounded. No lock required.
- **Energy Barrier — Titan, Sentinel, Turtle:** 3 seconds of damage immunity, 45-second cooldown after expiration.

All eight ships are available today. The Missions and Shop tiles and the Pilot Account panel in the hangar are coming-soon previews. SC (Star Credits) are planned gameplay rewards; NC (Nova Credits) are planned premium cosmetic currency. Both show demonstration balances of zero. Free to Play. Never Pay to Win. No purchases, authentication, currency persistence or paid gameplay advantages are implemented; all eight ships and existing liveries remain freely available. Persistent accounts, ranks, mission rewards and Pilot Legacy remain planned.

### AI, environment and performance
Bots use tactical boost, repairs, class abilities and obstacle-aware navigation. Confined arenas now use committed passage choices, collision-checked escape routes, staggered tactical decisions and corner-recovery handling. Map-specific populations and class-aware bot allocation are documented below. Infinite Horizons adds exterior scenery across all six maps without extending their playable collision volumes. Performance work includes transferable geometry-worker jobs, public-media Cache Storage, static batching, instancing, asset format variants and profiling tools; see [performance validation](docs/performance-validation.md) and [Infinite Horizons](docs/infinite-horizons.md). Live GPU, hosting and balance measurements remain necessary.

| Control | Action |
|---|---|
| Mouse | Aim / turn, including over the flight HUD |
| BLOCCA MOUSE | Capture the pointer during flight |
| W/S | Throttle / slow to minimum |
| Space | Boost |
| A / D | Hold manual left/right bank (up to 86°), release to level |
| Shift | 360° evasive roll, 5s cooldown |
| 1 | Repair 25% max hull, 27s cooldown |
| 2 | Restore 35% max shield, 18s cooldown |
| 3 | Activate unlocked class ability |
| Tab (hold) | Full scoreboard; release to close |
| H | Toggle flight controls |
| K | Confirm stop / resume flight |
| Left click | Laser |
| F | Select the enemy closest to the sight; manual priority while valid |
| Right click | Missile (requires completed target lock) |
| Esc | Center the flight control and release the pointer |
| Hangar | Leave session |

The hangar offers Standard, CAMO, Urban, Naval, Desert, Black, White, Hunger, Frenzy, Beast and Chaoz (animated multicolor electrical paint) liveries for each ship. The browser remembers each ship’s selection when the player consents to persistent preferences. Camouflage is cosmetic, generated in object space without additional textures. Deploy the updated Worker to share liveries with other online pilots.

## Run locally
Requires Node 22+ for tests and Wrangler for Cloudflare. No npm dependencies needed for the browser client.

```sh
npm test
python -m http.server 8000 --directory public
```

Open http://localhost:8000 and choose training. For online development, in a second terminal run `npx wrangler dev --port 8787`. In Server connection select Community server and enter `http://localhost:8787` (only loopback HTTP is allowed from a local HTTP client). Join with two tabs using the same room. The permitted origins are defined in `wrangler.toml` (localhost:8000 and localhost:8788 are included; add 127.0.0.1 if using that address).

## Cloudflare deployment — two components, one repository

1. Create a GitHub repository `starfront-arena` and commit the project contents at the root. The static client lives in `public/`; the Worker is in `server/`.
2. In a terminal at the project root run `npx wrangler login` then `npx wrangler deploy`. This creates the Worker `starfront-arena-server` and its SQLite-backed Durable Object using the included migration. Copy the real HTTPS endpoint printed by Wrangler. Confirm `/health` returns `{"ok":true,"service":"starfront-arena"}`.
3. Set `SERVER_URL` in `public/config.js` to that real HTTPS Worker URL. Update `ALLOWED_ORIGINS` in `wrangler.toml` if the Pages URL differs from `https://starfront-arena.pages.dev`; redeploy the Worker after changing the allowlist. Commit and push.
4. Cloudflare Dashboard > Workers & Pages > Pages > Connect to Git. Project name `starfront-arena` (subject to availability), branch `main`, framework None, build command empty, build output directory `public`. If the dashboard requires a command, use `exit 0`. Save and deploy. Cloudflare may recommend a Workers Static Assets project for new sites; this repository intentionally keeps Pages and the real-time Worker separate as requested.
5. Test using two browsers in the same room. Verify damage, disconnect/rejoin, pointer lock and mobile touch. A future link in GV Ecosystem can target the actual Pages URL once deployment is confirmed.

**Important:** use the real endpoint, not a guessed workers.dev subdomain. Pages alone cannot run the authoritative room loop. The production Worker endpoint is configured in `public/config.js`; offline training remains available even if the server is unreachable.

## Community servers and economy isolation

The official server is the default and its address cannot be edited in the public client. Under **Server connection → Community server**, players can explicitly select a compatible independent server. These connections are guest-only and unranked in the official ecosystem: their match scores remain local to the match, with no official account, currency, inventory, mission or rank transfer. Training, tutorial and Free Flight also cannot produce official rewards. Server operators may see a guest callsign and network connection information; join only servers you trust.

### Host an independent server

1. Obtain a copy of the project that you are authorized to use, install Node.js 22+ and run `npm test`. Review the project's and bundled assets' permissions before redistribution.
2. In your copy of `wrangler.toml`, choose a unique Worker name and set `ALLOWED_ORIGINS` to the exact client origin(s) you intend to support. To accept the public Starfront client, include `https://starfront-arena.pages.dev`. Do not use a shared official database, service bindings, secrets or production credentials.
3. Sign in to your own Cloudflare account with `npx --yes wrangler login` and deploy your own Worker with `npx --yes wrangler deploy --config wrangler.toml`. Check the actual HTTPS URL printed by Wrangler and its `/health` response. The `flightVersion` must match the client's current version.
4. In the game's Server connection panel choose Community server, enter your Worker URL, then join a room. To test locally use `npm run server` and `npm run dev`, open `http://localhost:8788`, and enter `http://localhost:8787` as the community endpoint.

An independent server is not automatically access-controlled: the Origin allowlist is not player authentication. Passwords, invitations and private access controls are not implemented. Operators bear their own hosting costs and responsibilities.

### Official Pilot Legacy trust boundary (required before enabling economy)

- SC, NC, inventory, missions, account progression and rankings are disabled today; balances shown in the hangar are immutable zero previews. The current Worker accepts guest join, input and ping messages only, and exposes no wallet, purchase or reward endpoint.
- Official identity, balances and purchases must be maintained in a dedicated authenticated official backend; only the official authoritative match service may issue eligible match results via a private service binding or authenticated server-to-server channel. Community deployments must never receive that binding, signing credentials or database permissions. Fail closed if server identity, match eligibility or authentication cannot be verified.
- Never award credits from client-submitted kills, score, claimed server type, URL, Origin header, WebSocket welcome payload, or community match result. Validate eligibility and anti-abuse rules server-side, including bot farming, and persist idempotent match/reward identifiers and atomic ledger transactions. Premium credits require verified payment events, not gameplay or client claims.
- The official account must use a separate official-origin authenticated transport. Never send its tokens, cookies, account identifiers, wallet or inventory to community URLs. Guest callsign and cosmetic selection are explicitly allowlisted; they are not credentials. A modified browser or fork can bypass UI restrictions, so this UI is not a security boundary.
- Community operators may implement their own independent progression if authorized; it must remain in a separate identity namespace and data store, with no conversion or import into official balances. All local/community sessions remain ineligible regardless of what they claim to be.

## Cost and security notes
The SQLite-backed Durable Object is eligible for Workers Free. A room uses a 20 Hz simulation and 10 Hz snapshots, standard WebSocket API, in-memory state and a timer only while sockets exist. Active connections consume duration; free-tier requests/duration are finite, and other Workers in the account share quotas. Start with the free plan, monitor usage, and do not assume unlimited hosting. See https://developers.cloudflare.com/durable-objects/platform/pricing/.

Input fields are clamped, ship classes validated, movement/damage/kills are server-controlled, room count limited, messages rate-limited per socket, origin allowlist configured. No application advertising cookies, analytics or tracking. Optional persistent preferences require opt-in; a technical cache stores public media only. Anonymous sessions are not authentication; this is not production-grade anti-cheat, rate limiting or DDoS protection. No chat, persistent rankings, payments or MMORPG progression. Decorative exterior scenery is non-collidable; playable map obstacles use authoritative collision geometry. Physics are arcade-style, not orbital mechanics. The bilingual privacy notice and preference controls document external graphics providers, 184-day preference choices and transient multiplayer data; actual hosting settings and legal compliance still require owner verification (see [privacy checklist](docs/privacy-checklist.md)).

## Validation
`npm test` covers input validation, projectile hits, respawn, arena bounds, snapshots and simulated two-client room protocol. The room test uses WebSocket/Response adapters; the live Cloudflare runtime must still be tested. Browser smoke test of CPU fallback performed in Chromium (WebGL unavailable in the test environment). WebGL shader compilation/rendering on physical GPU still needs validation.

## Production endpoints
- Worker (deployed): https://starfront-arena-server.spettro.workers.dev
- Health endpoint: https://starfront-arena-server.spettro.workers.dev/health
- Expected Pages URL and allowed origin: https://starfront-arena.pages.dev
- WebSocket: wss://starfront-arena-server.spettro.workers.dev/socket?room=public

Worker deployment was confirmed by Wrangler output. Pages deployment and live two-browser gameplay still need verification.

## Historical development notes

The following entries describe earlier revisions, not current balance or feature availability. See the current-state overview above for authoritative documentation.

## Alpha 0.2 — spacecraft & weapons
- Procedural metallic hull shading, hull panels, closed wing edges and nozzle geometry; animated exhaust depending on speed.
- Green laser bolts and a dedicated 3D missile with fins and engine plume; simplified Canvas fallback.
- Keep an opponent in the lock cone for about 0.35 seconds, press F to prioritize the centered enemy if desired, then fire a homing missile with the right mouse button. Lock resets when the target leaves the cone. Missile accelerates and steers toward the target; the server controls targeting, cooldown, hits and damage. HUD reads authoritative lock progress. Older server versions remain usable but display a legacy server indicator rather than false lock progress.
- Deploy the Worker again after pulling this revision (`git pull --ff-only`, `npx --yes wrangler deploy`). Pages updates via Git integration. Production URL unchanged.

## Alpha 0.3 — flight performance & guided tutorial
- Automatic render resolution scaling, explicit Fluida/Dettagliata quality modes, FPS indicator, view-frustum culling, fewer background triangles and draw calls, simpler distant effects. The graphics settings do not change game physics or multiplayer rules.
- Local simulation runs at the same fixed 20 Hz; render positions extrapolate between ticks for smoother motion. Scoreboard and feed rebuild only when their content changes.
- Flight reference is visible in the upper-right on desktop; H toggles it. On touch devices, the left joystick steers and changes altitude. Hold + or − on it to adjust speed. The action buttons and status readouts are on the right, with both radars centered along the bottom. Rotating to portrait pauses local play and suspends the controls during online play.
- Guided tutorial: demonstrate acceleration, braking, turning and strafing; destroy a stationary missile drone (laser disabled); destroy a stationary laser drone (missile disabled); defeat an active combat bot. The retry button resets the current exercise. The final bot is AI, not an online opponent.
- No Worker redeployment needed for this revision; all changes are to the static client and tests. Real-world FPS and visual quality need to be verified on actual hardware.

## Alpha 0.4 — cockpit, afterburner & recovery
- Circular SVG instrument: central speed and speed ring, red hull arc, blue shield arc and outer amber boost charge ring. Speed lines accelerate with flight speed; reduced-motion preference disables streaks.
- Base/boost forward speeds: Viper 88/168, Raven 72/138, Titan 56/106 (u/s). The boost key alone triggers strong forward boost; braking overrides it. Faster acceleration and higher energy drain; release the boost key after depletion to rearm.
- Press 1 to restore 25% of maximum hull (27s cooldown); 2 to restore 35% of maximum shield (18s cooldown), rounded to nearest point and capped at maximum. No cooldown is spent at full health/shield. Press once, not held repeat. Both abilities are server-authoritative, unavailable while dead, reset on respawn. Touch buttons and cooldown readouts included. Two guided recovery exercises precede the final duel.
- **Redeploy the Worker** after pulling Alpha 0.4: `git pull --ff-only` then `npx --yes wrangler deploy`. Pages auto-deploys the static client. Older workers do not support the new recovery fields. Actual GPU rendering and live two-client performance require browser testing.

## Alpha 0.5 — hangar telemetry and ship classes
The translucent hangar panel shows a live six-axis radar using actual class stats and one common scale (maximum among all classes per axis). Laser DPS is theoretical damage/rate, before hit chance and server tick quantization. Additional readouts show laser and missile damage and fire interval. Each class has a different hull/wing silhouette and acceleration, turn rate, durability, weapon damage and collision radius. Viper is fast and fragile, Raven balanced, Titan slower but durable and hard-hitting. Updated stats require Worker redeployment (`git pull --ff-only` then `npx --yes wrangler deploy`). No claim of PvP balance until live playtesting.

## Alpha 0.6 — Leviathan carrier arena
Select Open Space or Leviathan in the hangar. Leviathan is a fully enclosed 580 x 130 x 580-unit internal flight area (overall extents), with four 180 x 110 x 180 halls and a 170 x 130 x 160 central core, connected by 76-wide, 64-high passages. Five connected passage volumes form a loop and central shortcut. Shared union-of-volumes geometry generates exposed walls with metallic paneling and emissive strips. Collision substeps keep ship hit spheres inside, projectiles stop on walls, lock requires line of sight, camera clips against walls, bots route through connected waypoints. Indoor radar shows map and current zone. The tutorial remains in Open Space. Offline training works without Worker; online carrier rooms use separate Durable Object names. Old server versions are rejected for carrier joins. Redeploy Worker with `git pull --ff-only` and `npx --yes wrangler deploy`; Pages auto-deploys. Real browser/GPU and live multiplayer tests still required.

## Alpha 0.7 — deep space & freehand flight
Open Space radius 900, altitude ±350 units (ship radius deducted). Larger spawn spread; procedural planets, atmosphere, clouds, ringed gas giant, richer star field and beveled metallic spacecraft with engine details. The scenery outside the flight volume is decorative. Mouse steers continuously relative to the center of the screen: a central dead zone, smooth response, and automatic banking. The pointer can be captured during flight with BLOCCA MOUSE. W accelerates, S slows to minimum forward speed (never reverse), release returns to cruise. No A/D, Q/E, R/C or arrow direction controls. Space boosts, click left/right fires laser/missile, 1/2 repair. HUD shows current altitude and physical local bounds in both maps. Tutorial checks yaw and pitch instead of strafing. Worker must be redeployed; version 7 handshake prevents prediction against older physics. Browser/GPU and live multiplayer playtest pending.

### Multiplayer compatibility hotfix
Rooms are isolated by protocol (`v7:space:public`, `v7:carrier:public`, etc.) so new sessions do not share previous room identities. `/health` is non-cacheable and reports `flightVersion: 7`, `roomProtocol: v7`. The client shows the actual received protocol on mismatch. The compatibility check is not bypassed. Redeploy the Worker after pulling this commit.

### Continuous-flight update
Minimum free-flight speeds: Viper 30, Raven 24, Titan 18 u/s. S reduces speed to the minimum; releasing S resumes cruise. Raptor, Sentinel and Falcon maintain minimums of 21, 20 and 27 u/s respectively. Wall contact can still block physical motion. Static tutorial drones are anchored independently of player controls. Removed the mouse guide line while keeping aiming circles. Worker protocol 8 isolates new rooms; redeploy after pulling.

## Alpha 0.8 — cinematic hazards and combat feedback
- Refined metallic ships, engine collars, intake details, nav lights, cratered rock variants with iron/dust/ice materials, high-contrast cockpit. Adaptive rendering remains enabled.
- Open Space only: random meteors (7–14s spawn cadence, 105–155 u/s), comets (18–32s, 70–105 u/s), at most six active objects (four meteors and two comets). Animated tapered plasma and ion/dust tails with adaptive detail. Spawn from outside the flight volume with clearance from living pilots. Swept collision destroys unprotected ships regardless of shields. Tutorial is hazard-free. Decorative background asteroids are not collidable. Spawn protection remains respected.
- Actual lock warnings and tracked inbound missiles, directional markers, mild red screen border; hazard crossing warnings estimate relative trajectory. Finite angular missile steering, seeker cone and lock-loss delay allow evasion via boost/turns and walls. Red repair aura and electric-blue shield arcs use server-confirmed recovery timers.
- Protocol 9 isolates rooms; pull and redeploy Worker, then reload Pages. Browser GPU rendering and live multiplayer must be playtested.

### Cockpit layout refinement
Altitude is now a compact horizontal instrument immediately below the hull/shield/boost cluster. Current altitude and local min/max still use the authoritative map geometry. No server update is required for this layout change.

### Local CC0 model pack
The hangar now has a visual-only model selector (Starfront originals / Quaternius CC0). Three verified uncompressed GLB models are stored locally, not hotlinked. A small geometry-only GLB decoder imports material colors into the existing WebGL renderer; no external dependency, no gameplay or server changes. The original ships are default and also serve as fallback, including CPU mode. Kenney satellite dish and crystal rocks appear as decorative background geometry outside the playable space. See `public/assets/cc0/CREDITS.md` for exact sources and licensing. Exhaust attachment points are approximate; check orientation and appearance in a real WebGL browser. The suggested Sketchfab model could not be verified and is not included.

### Space scenery and navigation refinement
Open Space includes a brighter procedural Sun with additive halo, an Earth-like globe with coastline/terrain, ice, clouds and night lights, Moon, Mars, Jupiter, Saturn and Neptune, plus an ISS-inspired station with solar arrays. The scenery is decorative and not a scale reconstruction; Earth uses synthetic geography, not a satellite texture. Both WebGL and Canvas render the new scene (Canvas simplified). Local heading-up radar and square north-up global map are side by side, with the actual arena boundary or carrier layout and a directional player marker. Altitude is vertical again. Client-only update; Worker protocol and gameplay unchanged.

### Orbital scenery correction
The standalone CC0 dish is no longer loaded or rendered. Two original complete satellite models (communications relay and observation probe) now travel slowly outside the playable arena. Both have a bus, solar arrays and integrated instruments. The ISS-inspired station remains. The legacy dish asset and its license credits remain archived in the repository. No server changes.

### Booster thermal protection and cockpit layout
Depleting the boost charge to zero triggers OVERHEAT for three simulation seconds. Energy recharges at 20 units/s throughout. Releasing and pressing the boost key does not bypass the lock. Holding Space resumes boost once the lock expires. The HUD displays a countdown, and the server publishes boostOverheat. Protocol 10 requires Worker redeployment. The vertical altimeter is nested below the cockpit instead of beside it.

### Audio and collision feedback
Original Web Audio ambient score and synthesized weapon, lock, incoming missile, impact, damage, kill/death and recharge effects. Audio is opt-in via the header button; independent music/effects controls, bounded voice count. Carrier wall impacts above 12 u/s of lost velocity cause capped damage (shield first), with a .9s cooldown and respawn protection. Open-space boundaries are not solid objects; scenic asteroids and satellites remain decorative. Meteors and comets retain lethal collisions. Protocol 11 requires Worker redeployment.

### Smooth afterburner and neon space soundtrack
Original 104 BPM light synthwave score with soft drums, filtered bass, arpeggios and pads. Continuous speed-dependent engine audio, boost ignition and release. Boost thrust blends in and out exponentially; overheat still blocks immediately for three seconds while energy recharges. Online position/velocity corrections are spread across render frames instead of snapping each snapshot; simulation remains authoritative. Protocol 12 requires Worker redeployment.

### Space-shift sound tuning
Boost ignition uses a short, bright pickup followed by a descending, muffled tonal pulse. Continuous engine noise removed: quiet sine harmonics only, with softer descending pitch as boost speed rises. Release fades gently. Music and combat effects unchanged; client-only change.

### Boost fly-by refinement
The boost onset now uses a short, non-looping, filtered wind whoosh with a swell and descending cutoff, plus a subtle space-shift tone. Release has a quieter, shorter gust. Continuous propulsion remains purely tonal and quiet; no continuous noise source. Client-only update.

### Titan heavy gunship visual overhaul
Original Titan now uses a bespoke wide twin-pod armoured hull, recessed bridge, four correctly positioned exhausts, thick outriggers, heat sinks, weapon pods and segmented titanium armour. Inspired by the optional Quaternius CC0 Titan silhouette; the original CC0 file and its credits remain unchanged. Viper and Raven receive extra canopy, wing and intake details. Heavy chase camera has more clearance; Canvas fallback uses a simplified version of the same hull. No balance or protocol changes: collision continues to use the existing approximate spherical class radius, not the detailed mesh. Weapon pods are cosmetic only. Client-only update.

## Five-class hangar — protocol 13
Viper, Raven and Titan retain their original meshes and stats. Raptor (strike) uses the adapted Quaternius Raven CC0 mesh: 40 laser damage / 0.28 s, 76 missile damage, 92 hull, 60 shield. Sentinel (guardian) uses the adapted Quaternius Titan CC0 mesh: 21 laser damage / 0.30 s, 46 missile damage, 125 hull, 180 shield. The global alternate-model selector is retired; each ship has a fixed identity. Imported geometry is recolored and reinforced at runtime; original files and credits are preserved. CPU or failed asset loads use procedural fallback. Five training bots rotate through all five classes. Damage is server-authoritative; theoretical DPS is not measured PvP balance. Deploy the Worker and Pages together (protocol 13). Browser/GPU and multiplayer playtest pending.

### Class balance and space identity (protocol 14)

Moderate balance pass: Viper 13 laser / 0.15 s, 40 missile, 82 hull / 60 shield; Raven 22 / 0.24 s, 48 missile, 115 / 85; Titan 35 / 0.35 s, 60 missile, 175 / 135; Raptor 38 / 0.32 s, 66 missile, 92 / 60; Sentinel 25 / 0.30 s, 50 missile, 125 / 185. Raven, Titan and Sentinel receive small speed/boost increases. Raptor remains the strongest theoretical laser DPS and missile damage class, but its advantage is narrower. Actual PvP results depend on aiming, hitboxes, flight and tick cadence; live playtesting is still required. Ship geometry is unchanged. The lobby uses the existing favicon as its emblem and self-hosted Orbitron (SIL Open Font License 1.1; see public/assets/fonts/OFL.txt). Deploy both Worker and Pages together; protocol 14 rejects stale clients/servers and uses separate rooms.

### Six-class hangar and Viper LODs (protocol 15)

Sentinel: 68 base speed, 135 boost speed, 1.60 turn, 3.3 response and 4.4 boost response; retains 185 shield. Falcon is the former procedural Viper silhouette with gold accents and Scout role (88/168 speed/boost, 2.08 turn, 98 hull, 70 shield, 17 laser / 0.20 s, 44 missile). Six training bots cover all six classes. The Viper WebGL renderer loads `public/assets/viper/viper-optimized.glb` (6,445 triangles) and `viper-low.glb` (3,645 triangles): full detail for local player and nearby ships, low detail for nonlocal ships at camera distance >=95 units. Until these adapted assets are installed, the renderer uses the procedural fallback; CPU mode also uses procedural geometry. The adapted GLBs use vertex colors, not full textured PBR. Credits: public/assets/CREDITS.md. Deploy Worker and Pages together (protocol 15). No live PvP or GPU benchmark yet.

### Titan shield reinforcement (protocol 16)
Titan shield increased from 135 to 165; hull remains 175. Sentinel retains the highest shield capacity (185). Deploy Worker and Pages together.

### Interactive hangar preview
Hold the primary pointer and drag in the preview area to orbit the selected ship horizontally and vertically. Touch drag and keyboard arrows are supported; RESET restores the default angle. The preview camera works in WebGL and Canvas fallback, independently of flight controls. The hangar background is continuous with no vertical panel separator. Client-only update, no protocol change.

Hangar idle background drift: the preview ship and its orbit reference frame share a slow yaw animation, restoring moving scenery while preserving the player's selected relative inspection angle. Respects reduced-motion preference. Client-only.

### Ship surface realism pass
All six ships use a dedicated WebGL metallic surface shader with class-specific alloy, roughness, metalness and reflectivity controls, smooth analytic environment reflections, two soft highlight lobes and restrained Fresnel edges. Removed repeated grid/brush patterns from the general metal shader and reduced repeated geometric strips on procedural hulls and Titan. Preserved Viper LODs, ship silhouettes, gameplay stats, and engine attachment points; no new textures or draw calls for the hull. Canvas fallback uses simpler directional metal coloring without face outlines. This is lightweight approximate shading, not a full texture-based PBR or environment-map pipeline. Client-only update. Visual GPU testing remains necessary.

### Leviathan interior visual overhaul
Map 02 now uses flush client-side metal bulkheads, large structural ribs, recessed conduits, amber service markers, deck and ceiling tracks, and zone-specific alloy tones. Cyan energy pulses move continuously along world-aligned rails (19 units/s, 48-unit period). The WebGL interior is batched into five static meshes; animation is shader-based. Canvas fallback has simpler animated rail brightness. All collision walls, navigation, map topology, and multiplayer protocol remain unchanged. No external textures or new gameplay obstacles. Visual performance and appearance require a browser playtest.

### Fuselage geometry refinement
Rebuilt procedural Raven and Falcon/fallback fighters using continuous cross-section lofts, tapered wing roots, integrated glass canopies, blended engine nacelles and open annular exhausts. Falcon retains the earlier narrow swept interceptor planform. Titan retains its four engines and broad heavy silhouette, with a more smoothly integrated bridge and dorsal engine armour. Imported Raptor/Sentinel receive tapered fairings and class-specific integrated details; both Devil Hawk Viper LODs retain their original mesh positions, baked colors and triangle counts, with crease-aware normal refinement. All changes are visual; collision spheres and combat stats remain unchanged. CPU fallback remains simplified. No new external assets; GPU/browser playtest pending.

### Pilot canopy refinement
Class-specific curved canopy geometry, integrated collars and localized metal frame bands for procedural fighters and Titan's armoured command bridge. Imported Devil Hawk and CC0 ship glazing is identified on the existing mesh and assigned a dedicated tinted-glass reflection shader; no extra imported hull triangles or draw calls. The glass is opaque simulated glazing (no modeled pilot/interior or first-person mode). Hull materials, flight camera, LODs and gameplay remain unchanged. Browser visual verification pending.

### Hybrid military hulls and ion exhaust
Selective restoration of the pre-fuselage-refinement geometry (2ffe34d), with the newer metallic materials, dedicated cockpit glazing, and integrated cockpit frames retained. Imported Viper LODs and the original CC0-derived Raptor/Sentinel hulls are preserved. Added one batched transparent plasma mesh per nozzle: short idle emission, velocity-dependent cruise plume and smoothly blended elongated boost. Canvas fallback uses tapered gradients. No gameplay, map topology, protocol, or audio changes.

### Evasive roll (protocol 17)
Press either Shift key to roll 360° in 0.6 seconds. Incoming homing missiles immediately lose their lock. The cooldown starts when the roll begins and lasts 5 seconds. The flight HUD shows when the roll is ready. Deploy Worker and Pages together for online play.

### Manual bank (protocol 27)
Hold A/D to bank left/right while preserving forward thrust. With touch, use the inner steering circle and the outer lateral bank annulus. Release to level; near obstacles, leveling waits for clearance. Collision uses three overlapping swept spheres during manual bank (an arcade approximation, not the exact visual mesh). Deploy Worker and Pages together.

### Viper durability adjustment (protocol 28)
Viper: 70 hull HP, 50 shield. All other class attributes unchanged. Deploy Worker and Pages together.

### Full vertical loops (protocol 29)
Hold pitch up/down with mouse or touch to fly through the vertical, inverted and back to level without a pitch stop. Releasing holds the current attitude. Inverted yaw remains screen-relative; network pitch reconciliation uses the shortest angular arc. Redeploy Worker and Pages together.

### Smooth manual banking (protocol 30)
Critically damped A/D and touch banking, continuous angular velocity during reversals, smoothly changing collision envelope, partial safe rotation near obstacles and frame-rate independent chase camera. Deploy Worker and Pages together.

### Five-class military hull detail pass
Raven, Titan, Raptor, Sentinel and Falcon retain original hull meshes, imported CC0 geometry, flight stats and nozzle anchors. Added class-specific clipped surface armor panels, bevel/gasket layers, fasteners, vents, role accents, restrained alloy microfinish and nozzle fasteners. Viper remains unchanged. WebGL meshes are batched at load; Canvas uses a simplified cached detail pass. No physics/protocol change. Concept-inspired, not a pixel-identical rendering.

### Concept Edition — real ship meshes
Raven and Falcon now use custom faceted lofted fighter meshes with swept bevelled wings, long nacelles and reinforced glazing. Titan and the CC0 Raptor/Sentinel keep their base hulls and receive surface-mounted three-dimensional armour and technical modules. Class numbers are clipped geometric stencils. The hangar defaults to a raised front three-quarter view and adjusts to the available preview width. Both flight and hangar use the same WebGL mesh. Canvas has simplified geometry. Viper geometry, engine anchors, hitboxes, weapon statistics and multiplayer protocol remain unchanged.

### Raptor — Crimson Strike
Dedicated original strike-fighter mesh replaces the Raptor's imported CC0 hull in WebGL and Canvas. Angular needle nose, glazed canopy, solid swept wings, twin raised nacelles with aligned blue plasma, canted fins, integrated cannon receivers and recessed muzzles, red painted and emissive strips. Other classes and simulation unchanged. Total-black livery suppresses the decorative red emission.

### 07 Renegade / Raptor triple exhaust (protocol 31)
Renegade restores the former imported Raptor CC0 hull with reinforced connected cannon receivers, three original nozzles, class stencil 07, separate Raider flight profile (105 hull, 75 shield, 80/152 speed/boost, 1.95 turn, 27 laser / 0.25 s, 56 missile). The Crimson Strike Raptor retains its new original mesh and receives a central recessed engine integrated into the rear spine, for three total exhausts. Existing six class statistics unchanged. Update Worker and Pages together.

### Total Black paint layer
Total Black now colors the hull without blacking out fixed navigation and decorative emitters, class stencils, cockpit glazing or engine nozzle finishes. These elements remain independent of camouflage in WebGL and Canvas. The Raptor's red LEDs stay red under Total Black.

### 06 / Sun of Khemet (protocol 32)
Egyptian desert arena (3,600 × 3,600 units; ceiling +680). Three pyramids, the Great Pyramid's four lower entrances and two upper entrances, connected Pharaoh chamber, side ramp, Temple of Ra column hall, Sphinx-inspired guardian with underpass, Nile and two bridges, palms and desert dunes. Authoritative convex collision geometry is shared by WebGL and Canvas, with spatial indexing and a visibility graph for bots. Procedural limestone courses, decorative glyph-like patterns, water highlights, warm sunlight and haze. The scenery is fictional and scaled for arcade flight, not an archaeological reconstruction. Palm fronds and remote silhouettes are decorative; trunks, structures, bridges and dunes are collidable. Water uses the same floor as the banks. Deploy Worker and Pages together.

### Raptor / Renegade balance (protocol 33)
Raptor: speed 74, boost 144, turn 1.68 rad/s, shield 70. Renegade: turn 1.78 rad/s, shield 85; speed and boost unchanged. Hull HP, damage and other class parameters unchanged. Derived attack ranges follow agility. Redeploy Worker and Pages together.

### Electrical shield recharge FX
Manual shield restoration produces fast branching blue/white arcs along the ship-local shield envelope; passive regeneration creates smaller streamers based on observed shield increases. WebGL batches crossed emissive ribbons in a single dynamic mesh; Canvas uses matching projected paths. No changes to shield quantities, cooldowns or multiplayer protocol.

### Khemet architectural refinement (protocol 34)
The three pyramids now have 70, 40 and 40 physically collidable stone courses with real ledges and vertical risers. WebGL adds recessed bevelled block geometry; Canvas retains the physical stepped silhouettes. Added monumental entrance frames, column collars and pylon cornices, Sphinx details, riverbank reeds, improved sand/limestone and water highlights. Existing flight lanes and shield/ship balance are retained. Update Worker and Pages together.

### STOPPED flight mode (protocol 35)
K opens a confirmation, then the ship brakes to zero. Orientation, weapons, lock and evasive roll are disabled during the stop. Enemy damage, normal shield regeneration and manual hull/shield repairs remain active. Resume with K, W or boost; touch STOP/RESTART is available. The tutorial completion dialog is larger and centered. Deploy Worker and Pages together.

### Khemet visual pass — single-layer floor and Nile lighting
The pyramid paving replaces sand at exactly the collision floor height using a disjoint ground partition; embedded underside faces are omitted. No collision or protocol changes. More irregular stone ashlar, wind-ripple sand normals and multiscale grain, weathering, small surface rubble, wet riverbanks, and animated wave normals with approximate sky reflection, sunlight glints and shallows. Canvas uses the same floor partition and simplified river shading.

### Hangar quick PLAY and cinematic launch
The centered PLAY button launches the existing online flow. All launch modes use a short camera approach and opacity transition, hold the cover while awaiting the first actual pilot frame, then fade into gameplay. Reduced motion skips the camera move; errors and cancellation restore the hangar. No protocol changes. Godot inspiration is conceptual: the supplied executable was not run and no compiled Godot code was reused.

### Open Space — Realism Update
Local 2K Solar System Scope planet maps, cloud and night layers, atmospheric limb, ocean specular approximation and translucent rings. WebGL loads on demand with procedural fallback, mipmaps, and sphere LOD; Canvas uses cached projected texture disks. Twelve deterministic rocky mesh variants with craters and screen-size LOD, refined landmark material shaders. Collision geometry, celestial positions and multiplayer protocol unchanged. Planet assets: CC BY 4.0, see public/assets/planets/CREDITS.md. Normal-map relief is approximated from albedo; no physically accurate astronomical simulation or full reflection pass.

Visual refinement: Saturn ring shadows, fixed direction starfield with 4,200 colored stars, asteroid LOD hysteresis, Canvas clouds/night texture and rings. Open public/space-render-check.html on a served site to inspect the actual renderer by target and quality. The FPS readout is live, not a premeasured benchmark.

### Open Space finishing pass
Existing astronomical textures preserved. Six geological families have distinct shapes, multiscale noise and crater depths; all four rock LODs share the same fine reference extent and vertices. Canvas uses cached, lit polygonal rock faces and the same star field/rock placements. The orbiting background station has lattice beams, segmented modules, docking collars, thermal panels and individual solar cells. Rock landmarks retain their original collision surfaces. Earth cloud shadows follow the independent cloud angle. Visual Lab reports live FPS and main WebGL mesh triangle/draw counts; other passes are not included. No simulation or protocol changes.

### Titan and Sentinel durability (protocol 36)
Titan now has 200 hull and 185 shield. Sentinel now has 135 hull and retains 185 shield, with higher speed and agility than Titan. All other ship parameters are unchanged. Deploy Worker and Pages together.

### Interceptor, Scout and Assault fine tuning (protocol 37)
Viper base/boost speed 96/182 (previously 100/190), Falcon 92/176 (previously 88/168), Raven shield 90 (previously 85). All other ship parameters are unchanged. Deploy Worker and Pages together.

### Falcon fire rate (protocol 38)
Falcon laser DPS is now 90 (17 damage per shot, 17/90 seconds between shots, approximately 0.189 s). Other ship and missile parameters unchanged. Deploy Worker and Pages together.

### Selva del Sole — Tropical realism pass
Original procedural bark recesses on the existing solid trunk/root/branch faces, richer layered crowns, palm-like fronds, ground seedlings and vine leaves, karst ridge silhouettes, and weathered mossy limestone. A cached 256×256 canopy light-space texture provides approximate dappled shadows and atmospheric scattering; the river uses animated wave normals, Fresnel sky/vegetation approximation, sun glints and bank foam. Canvas uses simplified foliage, ridges and animated water. Existing spatial GPU batches and near-detail culling retained; no hardware instancing or external assets required. Physics, flight passages, map data, and multiplayer protocol unchanged by this pass. Browser visual quality and FPS require live testing.

### Fiordo Boreale — Arctic realism pass
Recessed glacier and iceberg panels preserve original convex collision bounds and apertures. Detailed and coarse ice geometry are cached separately; stratified blue ice, fissures, snow accumulation, directional powder and rock exposure use procedural materials. The fjord uses animated multi-scale wave normals, Fresnel sky reflection, approximate mountain silhouettes, sun glints and coastal foam. Added irregular distant ridges, richer snow-covered conifers, fractured pack-ice sides and layered twilight clouds/mist. Canvas has simplified animated water and selectable ice geometry. No external assets, no physics or protocol changes. WebGL appearance and frame rate require browser playtesting.

### Selva del Sole — anchored sconces and forest/masonry refinement
Replaced floating temple torches with wall-validated bronze sconces and local light positions generated from the same fixtures. Smooth radial timber normals, multi-scale bark, root moss, connected terminal twigs and porous multi-layer crowns improve close-range forest visuals. Stone uses irregular joints, worn bevels, mineral grain and damp staining. Static batches and collision geometry are retained; all geometry is procedural. Browser/GPU visual confirmation remains necessary.

### Combat assists (protocol 39)
A pilot earns one assist per victim destroyed within 5 simulation seconds of their most recent actual shield or hull damage. All eligible contributors except the killer qualify, including deaths from terrain impacts and hazards. Protected or zero-damage hits do not count. Damage history clears on death and on player removal; a round reset clears all scores. Live and final standings show K/A/D, ranking by kills, then assists, then fewer deaths. Deploy Worker and Pages together.

### Fiordo Boreale — textured CC0 forest
Pinned Tevy snowy spruce and pine GLBs, Meshopt/KTX2 support via lazy Three r180 decoders, four distance tiers (LOD0/1/2 + runtime-baked billboard), per-instance transforms and wind with ANGLE instancing where available, bounded near/medium model counts, cached terrain contact shadow, smoothed mountain lighting normals and optional triplanar granite color/normal texture. Procedural WebGL and Canvas fallback retained. Local assets preferred; pinned remote source used until copied into public/assets/arctic via `node scripts/fetch-arctic-assets.mjs`. Five supplied GLB hashes pinned. No gameplay/physics changes. Actual browser asset/decoder load, WebGL visuals and FPS require verification.

The dedicated Mirror Arctic CC0 assets workflow downloads the pinned source versions, checks the five supplied model hashes, and commits only GLB/KTX2 assets when successful. It runs on changes to the mirror workflow/manifest/script or manually, with contents write scoped to that workflow. No force pushes.

### Flight contact and missile lock (protocol 40)
A collision now preserves impact damage and attempts a swept, short hull-clear separation, followed by up to 0.22 s of outward/tangential thrust before normal minimum forward speed resumes. Bank changes validate the destination radius and swept smaller radius; no collision volumes changed. Missile lock acquisition is 0.35 s (previously 0.65 s), using a 16.3° half-cone around the weapon axis, angular priority before range, minimal near-tie hysteresis, and hull/muzzle line-of-sight checks. Target changes reset lock progress. Deploy Worker and Pages together.

### Fiordo Boreale — consistent snow at distance
Both species now use their original snowy LOD1 as the sole visual source. The separate LOD0/LOD2 geometries are no longer switched in flight, avoiding different snow coverage and crown shapes. Eight azimuth views per species are baked directly from the same LOD1 texture and lighting. Complementary screen-space dither blends mesh/impostor and adjacent views; mipmapped impostors retain snow color and use alpha-aware filtering. Loading remains incremental and the procedural forest is retained until both complete sets are ready. Collision geometry unchanged. Visual/Frame rate testing remains required.

### Combat contact colors
Forward HUD: yellow hostile/charging/cooldown, red only for the current unprotected fully locked hostile when the missile cooldown has expired, green for allies. Radar, rear view and off-screen threat arrows retain red for incoming lock/tail threats; ordinary contacts are yellow. Incoming missiles and hazard warnings retain their existing colors. Client-only UI change; protocol unchanged.

### Atmospheric speed and gravity (protocol 41)
Neon Ruins, Fiordo Boreale, Selva del Sole, Sun of Khemet and Primal Inferno apply a continuous inclination-based arcade gravity/drag factor to cruise, boost and minimum-speed target. Level speed stays at the published ship values; vertical climb targets 75%, vertical dive 130%, using the forward vector's world-Y component (including inverted flight). Existing exponential thrust response prevents sudden dive acceleration. Open Space and enclosed Leviathan are unchanged. STOP remains powered hover, not free fall; collision damage, energy, missile stats and ship values unchanged. Bot lookahead accounts for dive speed and HUD gauge supports the increased maximum. Deploy Worker and Pages together.

### Weighted arena scoreboard (protocol 42)
Rank by score = 100 × kills + 20 × assists − 25 × deaths (negative scores permitted). Ties use kills, then assists, fewer deaths and stable pilot ID. The compact HUD shows only the top five with score; hold TAB for the complete live K/A/D/Score table, release to close. Flight continues. Final results use the same authoritative formula and include score in standings; next round resets combat statistics. Overlay closes on blur, input reset and intermission. Deploy Worker and Pages together.

### Team Deathmatch and quick matchmaking (protocol 43)
Default UI mode is TDM (6v6–8v8 online, 6v6 practice); FFA remains selectable. Team totals count enemy kills across bot replacement and departures; ten-minute round winner is highest team kill total, ties draw. No friendly fire or ally lock/AI targeting; individual score remains 100K+20A−25D. TAB and final standings group teams; side HUD remains global top five. Auto map/channel seeks compatible active rooms with available real-player slots, prioritizing live populated rooms, then creates a random map when none match. Manual selections constrain discovery. Existing Durable Object class provides per-mode serialized quick join with live capacity probes; no new binding/migration. Existing explicit FFA simulation defaults retained for tests/tutorial. Deploy Worker and Pages together.

### Flight HUD and gravity polish (protocol 44)
Flight controls start hidden; H or the small toggle shows/hides them. Atmospheric speed factor now uses a time-based exponential filter (4.2/s), reset on spawn, relaxed during STOP, synchronized in snapshots and gently reconciled by the predicted pilot. Horizontal, climb and dive equilibrium speeds unchanged; no atmospheric effect in space/carrier. Live and final scoreboards share a translucent tactical panel, local Orbitron typography, compact blue/red kill summary and existing grouped rankings; no full-screen blur or external font request. Deploy Worker and Pages together.

### Turtle / Dreadnought (protocol 45)
Eighth class, original Titan-derived super-heavy geometry with Sentinel-style dorsal shield plates, scaled hull (1.25× width, 1.65× height, 1.30× length), six propulsion nozzles, four authoritative converging laser barrels plus visual dorsal auxiliary turrets. 280 HP / 260 shield, 52 total laser damage per four-bolt salvo, 0.36 s interval, 84 missile salvo damage, 38 cruise / 74 boost, 0.68 turn, 8.9 collision radius. Preserved original seven stats and attack ranges; dedicated camera fit, shields, lights, materials, livery, WebGL/Canvas, bot roster and radar. Deploy Worker and Pages together; playtest handling and tight passages.

### Independent wing missiles (protocol 46)
Eight class-specific symmetric hardpoints; each missile has its own launch path, ID, seeker, finite turning, collision and half-salvo damage. A blocked launch side does not cancel the clear side. Brief outward clearance before homing; 75° seeker half-angle. Longer mesh and exhaust plus bounded persistent trajectory smoke (thin in space, denser on atmospheric maps), shared by WebGL and Canvas. Cooldown and total damage unchanged.

Wing divergence lasts one 20 Hz tick before guidance. Each missile may slow down independently during a sharp terminal turn. Regression tests cover blocked hardpoints and separate in-flight wall/enemy impacts.

### Parallel laser batteries (protocol 47)
Every class fires from its physical muzzle positions, two parallel bolts (four for Titan and Turtle), independent obstruction/hit tests, unchanged total salvo damage and cadence. Fractional per-barrel damage preserves symmetry. Shared muzzle coordinates match imported and fallback cannon layouts, with Sentinel scale and rendered bank accounted for. Laser aim checks each actual ray rather than the old center-only beam; wide batteries may partially miss narrow targets. Projectile budget increased to 900 for additional simultaneous bolts.

### Raptor/Turtle balance and six-barrel battery (protocol 48)
Raptor now matches Turtle in total laser damage (52), cadence (0.36 s / 144.44 DPS) and missile salvo (84). Original ranges, HP, shield and flight stats remain. Turtle fires six parallel independent bolts (four main barrels at 9 and two dorsal at 8, total 52). Hull planform grows 8% in X/Z only; nozzle, missile, lamp, shield and collision dimensions follow. Hangar/chase camera is closer to avoid apparent undersizing. Deploy Pages and Worker together.

### Safe arena deployment (protocol 49)
TDM team assignment precedes spawn. Blue and red start and respawn in opposing home sectors (port/starboard on Leviathan, north/south elsewhere), preferring clear home positions distant from enemies. FFA uses the same expanded candidate pool without team restrictions. Selection checks living pilots, predicted departure traffic, moving hazards and collision clearance for the actual ship size. If home positions are congested, relax to other safe positions rather than spawn directly into danger. Existing standalone simulation and tutorial spawns remain unchanged. No scoring, protection or round duration changes.

### Combat action feed
Client-only action log: six newest entries for ten seconds, pilot colors relative to viewer (red enemies, green allies, cyan-blue outlined self, neutral environment), custom vector explosion for kills, local assists show both pilots. Identity resolved by ID from the same authoritative snapshot, not by callsign. No changes to damage, score, or multiplayer protocol.

### Leviathan visual overhaul
The observation dome and command windows now reuse Open Space's textured solar panorama (six planets and Sun) with a deterministic original Milky Way texture, fixed world-direction starfield and a shared Canvas approximation. Cargo containers have recessed corrugated surfaces, door locking bars, freight data plates and differentiated industrial wall panels. All container detail stays within the existing collision AABBs; no changes to arena layout or protocol. The new sky uses one fullscreen draw and a cached 512×256 texture; existing planets retain their LOD. Browser visual/FPS testing required.

Carrier uses the same solar material and texture code, with celestial bodies arranged higher around the crown observation dome. These positions are visual-only and outside the flight volume.

### Distant celestial streaks
Open Space and Leviathan's exterior panorama have rare decorative shooting-star trails. One short event per 11-second interval, about three quarters around the Sun, with deterministic world-space motion, warm/cool tapered glow and smooth fade. Rendered before planets and interior geometry so scenery naturally hides them. Shared WebGL/Canvas behavior, no gameplay objects, network traffic, collisions or protocol changes.

### Expanded Fiordo Boreale and missile launch audio (protocol 50)
Arctic extent grows from ±1008 to ±1232 units on the existing 28-unit terrain grid. Original relief, bridge, tunnels and ice positions are preserved; the outer terrain loop provides room to flank mountains. Scenic portals and distant mountain shells are displaced outward, shadow mapping and minimap follow the shared extent. Missile launch audio uses original procedural ejector and twin ignition pulses with a receding exhaust hiss; single launch uses one pulse, and nearby remote fire is attenuated separately from local fire. No damage or cooldown changes. Deploy Worker and Pages together.

### Recorded missile launch effect
The locally bundled Missile Blast 2 recording replaces the procedural launch effect for local and nearby remote missiles. One recording per salvo, reduced volume for a single projectile and distance attenuation for remote launches. Existing procedural effect remains a fallback during loading or decode failure. Separate incoming-missile warnings, FX/music controls and protocol unchanged. See public/assets/audio/CREDITS.md.

### Responsive hangar layout
Mobile/narrow screens use a dedicated model-only preview area followed by PLAY, mode selection and orbit controls in normal document flow. The camera fits and centers the ship in that preview area, including touch landscape devices wider than 900 CSS pixels. Desktop framing remains unchanged. Responsive hangar rules are consolidated in the existing public/style.css; no additional stylesheet or server protocol changes.

### Experimental skill — missile barrage

Press **3** (or the SKILL touch button) to launch six parallel, unguided missiles. Independent 30-second cooldown; no missile lock required and the ordinary missile reload is unchanged. Initial tuning: 240 units of flight, 330 u/s, 4.5-unit proximity fuse, 13-unit blast radius beyond hull, 24 direct damage or up to 10 splash damage per missile. CHAOZ doubles projectile speed but not range. All classes share this prototype; bots do not activate it. Test locally in training before merging or deploying.

## Arena population and bot roster (protocol 81)

| Arena | Practice FFA (total) | Practice TDM | Online FFA (total) | Online TDM |
|---|---:|---:|---:|---:|
| Open Space | 10 | 6v6 | 16 | 8v8 |
| Leviathan | 8 | 6v6 | 12 | 6v6 |
| Neon Ruins | 10 | 6v6 | 14 | 7v7 |
| Fiordo Boreale | 10 | 6v6 | 14 | 7v7 |
| Selva del Sole | 10 | 6v6 | 14 | 7v7 |
| Sun of Khemet | 12 | 6v6 | 16 | 8v8 |
| Primal Inferno | 12 | 6v6 | 16 | 8v8 |

Totals include humans and bots. Bots choose randomly among least represented classes, accounting for their own team, the full roster and flight roles; human choices are preserved. Bot assignments refresh between rounds and when a departed player is replaced, not on normal respawn. Deploy Pages and Worker together. Synthetic benchmarks are not live hosting performance guarantees.

Protocol 93: bot target selection now uses a progressive crowding cost. The first two other pursuers carry a reduced penalty (45/90 additional cost in open arenas, 25/50 on Leviathan); the fourth and later attackers face a steeply increasing cost. Human and bot targets use the same policy. New bot missile locks follow their tactical target assignment, while established tracking remains valid under the protocol 92 rules. Ship stats, damage, evasion, skills and weapon ranges remain unchanged. Redeploy Pages and Worker together.

Selva del Sole visual pass: a shared clipped waterfall mesh is rendered explicitly in WebGL and Canvas, with continuous downhill flow, reduced impact mist opacity, river foam, wet banks, limestone grain and low riverside foliage. Scenic foothills are excluded from the upstream channel without moving other scenery. No changes to collision, navigation, map dimensions or simulation protocol.

Protocol 95 restores all 71 original in-arena realistic palm instances and their matching trunk collision geometry. The distant Nile groves and four scenic oases from protocol 94 remain unchanged. Deploy Pages and Worker together.

Protocol 96: Sun of Khemet receives sculpted alien guardian geometry, weathered stone and mineral inlay, plus permanent 3D sandstone relief in front of distant cliff and settlement artwork edges. Existing guardian underpass, other obstacles, original palms and oases are preserved. Deploy Pages and Worker together.


### 07 / Primal Inferno

A 3,600 × 3,600 unit volcanic arena with the Heart Pit caldera, Ash Corridor, Shattered Bridge, Molten Rift and Obsidian Spires. Shared convex basalt geometry drives collisions, line of sight, safe spawning and bot routes. Four remote crater volcanoes, eight irregular magma basins, four branching lava channels, layered basalt ridges, original procedural molten lava and layered ash clouds extend the horizon. Lava uses ordinary floor collisions; no continuous environmental damage is introduced. WebGL and Canvas renderers, practice, Free Flight, FFA, TDM and Overdrive are supported by the same map registry. Deploy Pages and Worker together; local visual and performance validation is still required.
