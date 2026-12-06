# Infinite Horizons — persistent scenery foundation

The playable world keeps its original geometry. External scenery is a separate,
render-only population, permanently allocated from a deterministic map seed.
Never add it to collision, AI navigation, radar, targeting or authoritative state.

## Rendering contract

- Fixed planet and rock meshes; complete star and decorative asteroid populations.
- Keep existing terrain/structure detail; cull only outside the camera frustum or
  behind opaque geometry. Automatic quality adjusts resolution rather than switching models.
- Future scenery: fixed world-space meshes or textured geometry for parallax, and
  rotation-only spherical sky for the infinite background. No camera-following
  spawning or distance-based swaps. Use static buffers, batching and texture atlases.
- Place every exterior object's full bound beyond the complete playable/camera
  envelope. scenicRing only allocates centers; callers must include object radius
  in clearance. No extension of the global near/far plane without depth testing.
- Preserve the Canvas fallback and asset credits. Existing async asset fallback
  may still transition once when loading finishes; it must never be driven by distance.

## Original integration roadmap (implemented in subsequent commits)

1. Carrier: draw external fleet in drawCarrierSky before clearing celestial depth;
   preserve interior and glass occlusion, stable trajectories from match time.
2. Space: panorama and fixed orbital groups implemented below.
3. City: richer fixed skyline beyond existing rings.
4. Arctic: distant mountains and forests, preserve fixed playable conifers.
5. Jungle: exterior canopy and ridges, keep existing detail batches.
6. Egypt: continue Nile and distant settlements, keep all current palms and structures.

Check full-flight routes, pitch/roll, rear view, quality changes, mobile and
Canvas fallback. Measure frame times and memory before adding more scenery.

## Open Space panorama

Implemented in `public/open-space-panorama.js`: a procedural 1024 × 512 direction-only galactic sky with soft distant galaxies, and a subtle fixed nebula shell at radius 24,000. The artificial asteroid silhouette layer was removed entirely; existing real 3D asteroids are unchanged. WebGL composites two bilinearly filtered, longitude-wrapped textures in a full-screen pass. Canvas uses the same sources and projection at lower raster resolution.

`public/open-space-fleet.js` defines 11 permanent exterior instances (escort ships, cargo ships, shipyard and relay) distributed over all eight azimuth sectors, at positive and negative elevations with individual yaw, pitch and roll. The previous tightly clustered groups retain their identifiers but are now dispersed. Existing detailed structure geometry is shared in WebGL buffers and projected in the Canvas fallback. Positions, scales and orientation are fixed, independent of quality and camera motion; all bounds remain outside the playable volume and inside the existing far plane. No server, collision, radar or targeting changes.

## Exterior scenery integration

Carrier reuses the multilevel panorama and adds 18 permanent ships on bounded, match-time trajectories with fixed original meshes and emissive engine geometry. The four terrestrial maps gain a fourth city skyline ring, remote snowy island ridges and rooted conifers, tropical canopy hills, and Nile settlements with distant dunes. The same new world-space geometry is used by WebGL and Canvas; existing playable geometry, seeds and authoritative simulation are unchanged. No external image assets or network requests are required. Visual quality and GPU/CPU frame time still require browser verification.

Exterior Egyptian geometry uses two material batches, preserving all geometry while bounding draw calls; architectural roof accents follow the existing white-light convention.

The sky and nebula samplers deliberately use base-level bilinear filtering rather than implicit mipmap LOD: equirectangular longitude crosses the atan branch cut at the 360° meridian. This avoids narrow dark seams without altering texture dimensions or object meshes. The Open Space visual lab includes two meridian views for manual inspection.

## Irregular traversable asteroids

The three playable rock landmarks now use seeded volumetric geology instead of ring wedges. A shared sampled scalar field is clipped into convex material cells and triangulated on its exposed boundary, with a large irregular shaft, lateral branch, secondary hole and scattered impact cavities. The same convex cells drive server/client collision and rendering, and local grid indexing limits collision queries. Existing noninteractive asteroid meshes and orbital scenery are unchanged. Both Pages and the authoritative Worker must be deployed from the same commit.

## Arctic sky continuity

Arctic cloud density, cloud lighting and aurora folds now sample a longitude-periodic lattice (50, 135 and 421 cells per revolution). Both neighboring columns wrap before hashing, so the atan meridian does not create a visible vertical or banked seam. Aurora harmonics use integral frequencies. Terrain, forest, water geometry and collision are untouched.

## Tunnel contact correction

Rock sphere sweeps now use the exposed triangular surface (face/edge/vertex contacts) rather than inflating every convex internal cell. The main and secondary openings have additional physical clearance; wall hits and ray occlusion remain enabled. Protocol v55 requires a matching Pages and Worker deployment; old servers cannot silently simulate outdated asteroid geometry.

## Distant luminous transits

Open Space and Carrier use eight staggered deterministic sky lanes with short, fast luminous transits and occasional solar-adjacent trails. Both WebGL and Canvas use the same positions and timing, with a thin minimum visible core on small render buffers. These are purely decorative, depth-occluded by celestial bodies/interior geometry, and never registered as hazards or contacts.

## Subtle stellar variability

Both space maps retain the complete 4,200-star field. A deterministic minority of brighter points has individual slow brightness variations and brief smooth glints, with an independent static GPU attribute and matching Canvas calculation. No star is spawned, removed or moved by the effect. This is cinematic stellar variability, not atmospheric scintillation in vacuum.

## Experimental artistic sky overlays (Open Space and Leviathan)

The two original 2048 × 1024 RGBA overlays from the supplied Ready asset pack are stored in `public/assets/scenic/space/` and composited in the shared panorama renderer. Deep sky uses direction-only coordinates; the nebula follows the existing 24,000-unit world-fixed shell. Both WebGL and Canvas use premultiplied emissive art, conservative fixed strengths (.55/.60), and bilinear longitude wrap. The procedural backdrop remains available when the files fail to load. Append `?skyart=off` for A/B comparison without touching any gameplay, geometry or other maps. All changes are isolated in a single revertible Git commit.

## Worker startup budget

Asteroid scalar-field samples and convex cells are generated and cached on demand. The browser's full mesh getter preserves original order and geometry; authoritative collision only visits cells intersecting the conservatively expanded sweep. Fixed v55 mesh bounds are baked and checked against the exact exposed geometry. No protocol or gameplay changes; no full asteroid mesh allocation during module import. Cloudflare startup validation still requires a real Wrangler deployment.

## Solar radiance — maps 01 and 02

A dedicated additive solar halo (kind 34) expands the radius from 760 to 1190 without changing the 340-unit photosphere. The bright textured disk and soft multi-scale corona are shared by both space maps; Canvas uses a matching layered radial glow and the same textured disk. Direct sunlight on orbital objects and illuminated planetary surfaces increases while night-side ambient stays fixed. The main shader resets the exterior sunlight uniforms before indoor/terrestrial rendering. No changes to the Worker, geometry, gameplay or sky-art atlases.

## Asset formats, phase 1

The asset-variants manifest selects only verified smaller WebP and Ogg/Opus files. The converter preserves original dimensions, checks exact RGBA pixels for transparent overlays/masks, rejects photographic transcodes below 38 dB PSNR, and validates audio channel count, duration and complete decoding. Browser image errors and unavailable Opus support fall back to originals; the original assets and credits remain for compatibility. No resampling of texture dimensions, mesh changes or Worker changes. The measured preferred-path savings are in `docs/asset-optimization.json` once the conversion has completed; originals remain in the repository and public directory, so total storage is not the same as active transfer size.

## Performance Engine phase 1 — client preparation

The boot overlay paints before dynamic game module import. A serialized renderer-owned task cache prepares imported ships, planet textures (including GPU uploads), both sky-art overlays, all twelve original decorative rock meshes, orbital fleets, exact playable asteroid structures and the Leviathan exterior before revealing the hangar. The existing cinematic launch remains, with real map-preparation progress before joining explicit online maps or starting local matches. Auto matchmaking retains its server-selected map; if necessary, the cover stays up while preparing that map after welcome, with neutral inputs and continuing online state handling. Terrestrial static scene constructors warm during launch; asynchronous Arctic and Egyptian model uploads still retain their previous fallback behavior. Browser import-map aliases unify observed duplicate maps/sim/space-obstacle URLs in the main game; no server changes. Audio remains opt-in/streamed. Progress reports completed tasks, not transfer bytes; optional asset failures retain existing fallbacks. No dynamic geometry quality switches added, no changes to simulation, tick rates or mesh detail. GPU-driver compile time, memory and real frame-time improvements require device profiling. Subsequent work: background CPU preparation, instancing/batching, and server CPU profiling.

## Performance Engine phase 2 — fixed-geometry instancing

WebGL 1 ANGLE_instanced_arrays batches the 44 existing decorative asteroids by the same 12 mesh variants and the Leviathan exterior fleet by its three existing ship types, retaining the exact position/scale/basis, frustum tests, material kinds, shader and triangle counts. The same per-object draw path remains on unsupported GPUs and with `?instancing=off`; Canvas and collisions are unchanged. Reusable typed arrays and one persistent instance buffer avoid new mesh uploads. Maximum all-visible submission count falls from 44 to 12 for decorative rocks and 36 to 6 for the exterior fleet, not for the entire frame; actual savings vary by view. No new persistent browser storage or telemetry. Compare visual equivalence and frame timing on the target device before interpreting theoretical savings as FPS gains.

## Selva del Sole — continuous tropical horizon

Adds a fixed jittered exterior forest of up to 900 simplified tropical trees, with three trunk sides and ten canopy faces each, and 46 mountain groups in two layered belts (each with a secondary summit). The existing playable vegetation and previous scenic hills remain unchanged. Tree placement preserves the extended river and a clearance outside the playable square. Both renderers share the same world-space geometry; no distance-based swaps, new textures, collision, radar or server changes. Real frame times and appearance still require in-browser validation.

## Performance Engine III — parallel processing

Dedicated module Web Worker generates exact decorative rock vertices, full rendered space structures (including volumetric asteroid faces) and decodes bundled geometry-only GLBs. Transferable Float32Array buffers are uploaded by the main renderer. Original synchronous path remains for unsupported workers, errors and `?geometryworker=off`. Collision cells on the main client and authoritative server remain lazily generated by the unchanged exact collision code; Canvas and terrain builders remain synchronous. Tests compare output with the original float32 path. No network telemetry. Four stale test expectations updated for current protocol, bootstrap versions, solar shader and CHAOZ snapshot. No gameplay fix claimed for remaining baseline failures.

## Performance Engine IV — persistent public assets

Service Worker stores successful public media responses in bounded Cache Storage. Conditional HTTP validation uses ETag/Last-Modified so unchanged files need not be downloaded again when the host returns 304; changed files replace cached bytes. HTML, JS, query URLs, range streams, endpoints, personal data and third-party resources are excluded. Normal HTTP caching and playback remain available on unsupported browsers or storage errors. No eager download of all assets. Privacy notice includes retention and a dedicated clear-cache control. First visit may not yet be controlled by the Service Worker; no promise of offline gameplay or zero network requests.

## Terrestrial horizon art (optional asset pack)

The 16 alpha WebP strips extracted from the four supplied sheets are organized by city, arctic, jungle and egypt under `public/assets/infinite-horizons/`. Extract the companion archive at the repository root, preserving paths. Its manifest records original filenames, crop rectangles, dimensions and SHA-256 hashes. Four textures are prepared per selected map before match entry. If the manifest or any texture is absent or invalid, the entire art layer is skipped; the current full 3D world remains intact. No external hosting or persistent storage is used.

`horizon-art.js` places 8 curved far strips and 8 narrower, staggered near strips in fixed world coordinates outside each flight volume. Lateral and bottom fades are baked into the art; WebGL uses four textured batches with existing depth testing, and Canvas projects the same fixed strips behind its terrain. No collision, map bounds, server or original meshes are changed. `?horizonart=off` disables the new art for visual A/B comparison. Asset installation and browser/driver appearance still need validation; the source sheets have limited native resolution, so these are strictly distant art, not replacements for close-up terrain.

## Performance Engine V — local-space static batching

One static GPU buffer per unique space source mesh packs identical local positions, normals and colors. Adjacent runs of identical opaque shader kind merge without changing primitive order. Mesh offsets are supported in both ordinary and instanced draws. Orbital fleet copies sharing the same packed mesh are submitted together with existing ANGLE instancing, after the original per-object visibility test; no world-space baking, shader coordinate changes or collision changes. No global scene merge. `?staticbatch=off` restores the previous per-batch submission path; `?instancing=off` also disables instancing. Canvas unchanged. Exact packed data and visible instance membership tests added.

## Performance Engine VI — exact simulation optimization

Static non-rock convex parts use a lazy conservative bounds hierarchy, retaining the original part order and identical narrow-phase contact rules. Rock scalar-field cells keep their existing exact lazy algorithm. Bot pair visibility is memoized only in the pre-movement decision phase, directed and scoped to one tick. Space waypoint candidates with an already-worse base score skip unnecessary collision tests; their penalty was always nonnegative. Empty matchmaker/status Durable Objects defer world allocation until a socket connects. All room rankings, 20 Hz ticks, 10 Hz snapshots, pilot limits, physics, CHAOZ and protocol v58 remain unchanged. Deterministic indexed/brute-force comparisons added. Renderer scope correction preserves the concurrent horizon-art commit. No new player logging.

## Performance Engine VII — validation

Opt-in local browser benchmark at `?benchmark=1` reports RAF FPS, 1% low, p95/p99, main-thread elapsed time, main-pass draw counts and triangles, tracked static mesh bytes and optional browser heap. No telemetry or persistent data; JSON report on explicit download. Synthetic Node CPU and exact state comparison workflow pins the pre-optimization revision; Cloudflare production CPU and total RAM/VRAM still require device/dashboard measurements. See `docs/performance-validation.md`. Geometry worker terminates after 15 seconds of inactivity; cache A/B flag bypasses active Service Worker for controlled tab requests.

### Benchmark-driven server correction

The first benchmark confirmed state parity but exposed extra CPU from cache/index overhead. Default simulation now uses the original ordered traversal and direct bot visibility. The experimental index remains callable for testing, not enabled by default. Allocation-light fixed 3D math, repeated sweep constants, exact waypoint pruning and deferred room allocation are retained instead. Re-run the baseline comparison; no speed gain asserted without measurements.

### Jungle and Egypt scenic refinement

The overlapping conical jungle ridge generators are replaced by one fixed, smooth-normal 144 × 14 annular heightfield, with multi-scale canopy and limestone shading. Lower relief preserves the existing panoramic forest and mountain artwork; exterior forest and gameplay meshes remain unchanged. Sun of Khemet retires the translucent `egypt/near-a.webp` temple strip at runtime and uses four opaque exterior temple complexes with modeled shafts, plinths, capitals and pylons instead. All remaining horizon textures and original asset files are retained. Both changes apply to WebGL and Canvas, with no simulation or collision changes.

### Neon Ruins and Fiordo Boreale refinement

Neon Ruins uses only the distant skyline artwork; its midrange is native stepped 3D buildings, with recessed-looking ribs and a subdued blue/amber window palette. Existing physical towers and light cycles are retained. The fjord replaces both legacy exterior peak generators with four continuous terrain strips (two per side) and slope-rooted conifers; the flyable grid, bridge, tunnel and collision geometry are unchanged. Existing far mountain artwork is retained. Browser visual review remains necessary.

### Egypt dune expansion and skyline matte cleanup

Sun of Khemet derives eight fixed dune strips from the sand-only first 340 pixels of its existing `near-b.webp`, with mirrored variants, staggered distances and varied dimensions. The two far mountain textures receive a one-time crest-specific alpha/RGB decontamination before GPU upload or Canvas drawing. This removes bright matte pixels and replaces contaminated edge RGB with adjacent rock color while preserving interior texture. No source binary changes, extra network requests, collision or other map changes. Browser visual review remains necessary.

### Arctic scale and sea extension

The ice-cliff portion of `arctic/near-a.webp` is isolated at preload, then used as two fixed offshore fronts at z=+6250 and -6550. The water render-only extent is expanded to ±8200, far mountain panorama to radius 7900 and the Arctic-only camera far plane to 11500. Sixteen forest strips are limited to 35 world units in height and rooted along the actual triangulated lower mountain surface. The original source files, playable bounds, bridge, tunnels and collision system are unchanged. Visual review remains necessary.

### Neon Ruins animated fires and skyline cleanup

The two city horizon variants are now extracted from the dark cyan `far-a.webp` skyline, excluding the painted central smoke and the pale alternate source. The original source art remains on disk. Nine fixed render-only fire emitters on damaged building roofs and exterior towers use deterministic rising, expanding, wind-drifted smoke particles, animated fire and sparks. WebGL depth-tests alpha blended particles; Canvas integrates projected particles in its depth-sorted scenery. Outer tower geometry is simplified in static batches while retaining stepped silhouettes and cyan detail, to recover the existing scene budget. No server, collision or other map changes. Browser visual review remains necessary.

### Arctic woodland and coastal continuity

Permanent native conifer geometry is distributed in eight staggered rows per bank; 112 true-scale forest strips reuse the existing texture across four lower-slope rows on each bank. Render-only snow capes extend north/south from the exact physical grid boundary and slope irregularly into the sea; the exterior side-bank end also tapers instead of ending in a straight wall. Offshore ice fronts move to z=+9650/-10100, distant mountains to radius 12300, exterior water to ±13200 and Arctic far plane to 20500. No physics or server change. Visual and performance review remains necessary.

### Egypt, jungle and city polish

Egypt uses disjoint dune and architectural source crops, narrow edge anti-aliasing, a warm-pixel matte cleanup, eight separated dune strips with geometric end taper, rounded exterior 3D dunes, and a more distant panorama. Jungle exterior trees share the playable bark/foliage palette and comparable dimensions, with two branch forks, flattened multi-lobe crowns and gentler foliage haze. The city preserves the two clean skyline crops but reduces their angular size rather than artificially upscaling limited source pixels, using native cyan facade ribs and flush panels to recover the existing 18,000-face budget. Existing fire, gameplay, physical geometry and source binaries remain unchanged. Actual browser appearance still requires review.

### Arctic woodland transition

The near forest uses a fixed jittered grid across the physical banks, render-only side extensions and snow capes, with slope, water, bridge and ice-structure exclusions. Both native and fallback renderers share the same layout (bounded at 850 detailed trees). Remote native conifers now cover both exterior ridge belts with fixed clustered densities, and short terrain-following alpha forest patches vary in position and angle; steep or submerged patches are rejected. No change to map collision, terrain, water or other environments.

## Neon Ruins — continuous 360° skyline

Four new 1536 × 256 alpha-feathered WebP panoramas cover eight fixed overlapping sectors at radius 6400, with eight-direction coverage even in the legacy-art fallback. Two deterministic, staggered bands of 152 exterior 3D towers connect the playable city to the skyline. Eight additional roof fires use bounded animated smoke, flame and sparks; the original fires remain. No collision, flight or gameplay changes. The new art is preloaded as a complete pack and is not changed by camera distance or graphics quality. Source crops and hashes are recorded in `public/assets/infinite-horizons/city/skyline-v2.json`.

## Procedural water and layered cloud materials

Mare del Nord and Selva del Sole share two original, deterministic 128 × 128 RGBA tiles generated locally on renderer preparation. The water tile packs two normal slopes and independent DuDv channels; two differently oriented, scrolling samples perturb the established water normal and fade with distance. Existing Fresnel, coastal foam, jungle waterfall, cave and pool shading are preserved. Three fixed-altitude cloud planes are intersected analytically in the existing sky fragment pass, using one repeatable, mipmapped cloud tile, independent wind and world-space parallax. Cloud composition follows the ray direction even above a layer. No additional geometry, draw passes, external media, physics changes or network fields. Two RGBA tiles with mipmaps occupy about 171 KiB of GPU texel storage per prepared map (driver overhead excluded). The jungle Canvas fallback uses soft stratified cloud lobes; its water retains the existing lightweight rendering. Mountain shading adds erosion-scale patches and canopy variation on the existing ridge geometry. Browser GPU compilation, visual review and local benchmark remain required; no third-party game assets are included.

### Sun of Khemet — distant sandstone horizon

The four cropped cliff features now sit at radius 9200 (previously 4550); their native edge-covering relief follows the same fixed placements. Far mountain strips move from radius 5700 to 11500. Reduced angular height, uneven side taper, a feather on only the opaque clipped top edge and stronger atmospheric blending make these cliffs a background layer rather than a nearby wall. The settlement and dune strips keep their previous placements. The same 49 ground tiles extend to ±12000, with an Egypt-only camera far plane of 18000; playable bounds and collision meshes are unchanged. Nile and oasis water now sample the original shared normal/DuDv tile only in water pixels within detail range, and the sky samples three subtle desert cloud strata in its existing pass. No external assets or new WebGL passes. Canvas retains the near river sampling density, with longer distant strips. Visual and performance review remain necessary.

### Global optical and combat presentation

All existing arenas retain their gameplay, sky defaults, materials and hull geometry. An original low-intensity optical flare adds up to four ghosts using the existing sun or moon directions, with physical obstacle ray checks and conservative sphere occlusion by visible ships and planets. Scenic-only geometry, clouds and detailed silhouettes do not yet have exact optical occlusion; no framebuffer readback or postprocessing is used. A separate bounded 120-particle damage trail emits smoke and sparks from existing exhaust mounts below 55% hull health, only for visible, living ships; stealth and respawn remove the trail. The existing destruction particles remain unchanged; the extra blast shader adds a flash, expanding rings and a residual glow. Direct hull hits use available projectile direction. Brushed alloy detail fades with distance; the original hull colors and geometry are preserved. Existing plasma cones gain animated filaments; missile trail segments transition from hot exhaust to cool smoke, and up to 48 supplemental laser ribbons use the existing bolt lengths. Named atmosphere presets define cloud, haze, light and tint parameters; the three terrestrial cloud renderers consume the unchanged default cloud strengths. Alternate presets are not yet enabled in match selection. True heat refraction, GPU-exact flare occlusion and full weather variants require separate work. Browser visual review and an actual GPU benchmark are still required before the volcanic arena is introduced.

### Global VFX refinement

The optical ghosts now respond to the same three procedural cloud strata via a bounded CPU bilinear sample of the original texture; hard physical occlusion switches off immediately and reappearance fades in. The Arctic additionally samples the existing exterior bank height field on the light ray, with at most 96 steps, without adding colliders. Other purely decorative silhouettes still lack exact occlusion. Damaged living ships show short deterministic branching faults localized on actual nozzle mounts, using the existing crossed-ribbon renderer, with no emission during stealth. Smoke density moves inside the same billboards, and supplemental laser halos prioritize the local pilot and nearby shots under the existing cap. The damage trail uses a single owner lookup map for cleanup. Existing effect geometry and particle capacities are unchanged; actual GPU cost and visual results remain subject to browser testing. No new external assets or real heat-refraction pass were added.

### Primal Inferno — map 07

Original convex basalt formations, a low caldera rim with open gateways, broad canyon corridors, a traversable natural rock bridge and tall spires. An independent render-only distant volcanic range has four craters and directional ash plumes. The existing repeatable water tile is sampled for slow viscous lava distortion, alongside layered emissive crust and warm haze. The arena uses the existing atmospheric flight rules and normal physical impacts only. The jungle solar disk now uses a normalized light direction, fixing its unreachable brightness threshold. No third-party game assets. Browser shader compilation, appearance and FPS are pending local verification.

### Primal Inferno — expanded volcanic landscape

Playable extent is now ±1800 and ceiling 730; spawns and radar are synchronized with the shared geometry. Four broad channels and eight irregular basins use one analytical drainage field in the WebGL material and a cached coarse raster in radar/Canvas. Additional physical basalt buttresses and exterior mountains retain all previous landmarks and traversable routes. Volcanic slopes carry emissive gullies; hotter molten veins, darker cooled crust, warm near-ground haze and layered ash improve depth. Lava remains an ordinary physical floor with no new damage rules. The two existing landscape passes are retained; added geometry and shader work require local GPU benchmarking. Visual direction is inspired by the older AirRivals volcanic environments, not a reconstruction of their exact dimensions or assets.

### Primal Inferno — natural rock relief and layered volcanic plumes

Physical formations now use asymmetric convex hulls with irregular intermediate strata and summits, sharing exact visible planes with collision and navigation. The three bridge volumes retain their geometry. Two continuous exterior ridges and more densely sampled volcano slopes replace repeated flat-topped skyline cones. An original cached 256×256 mineral tile packs color and slope detail and is blended triplanarly, without proprietary textures. The plume shader uses crater-anchored height, upward advection, wind drift, turbulent core, middle billows and diffuse upper ash, with warm base illumination. Canvas has expanding soft puffs and directional face lighting. No new gameplay rules, lava area or arena dimensions. Geometry changes require matching Worker and Pages versions. Actual GPU performance and visual quality remain to be checked locally.

### Worker startup and natural rock refinement

The convex volcanic formations no longer initialize on module import. A cached getter defers them to the first Inferno geometry operation; health checks and other arena operations leave the cache cold. Incremental boundary triangulation replaces the previous all-triples hull search and deduplicates coplanar collision planes. More samples, broad irregular ridges and selective normal smoothing improve foreground rock silhouettes and shading without compromising shared render/collision geometry. Additional abutments and layered rocks conceal the original bridge's rectangular profile while its flight route stays clear. The lava, smoke and arena dimensions remain unchanged. The Cloudflare deployment that reported 10021 must be retried from the updated checkout; Node regression coverage is not a substitute for Cloudflare's startup validation or an actual GPU benchmark.
