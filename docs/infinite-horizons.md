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

## Next integrations (not enabled in this commit)

1. Carrier: draw external fleet in drawCarrierSky before clearing celestial depth;
   preserve interior and glass occlusion, stable trajectories from match time.
2. Space: permanent distant orbital groups (panorama implemented below).
3. City: richer fixed skyline beyond existing rings.
4. Arctic: distant mountains and forests, preserve fixed playable conifers.
5. Jungle: exterior canopy and ridges, keep existing detail batches.
6. Egypt: continue Nile and distant settlements, keep all current palms and structures.

Check full-flight routes, pitch/roll, rear view, quality changes, mobile and
Canvas fallback. Measure frame times and memory before adding more scenery.

## Open Space panorama

Implemented in `public/open-space-panorama.js`: a procedural 1024 × 512 direction-only galactic sky, a fixed nebula shell at radius 24,000 and two fixed asteroid arcs on a shell at radius 12,000. The 310 seeded silhouettes are baked once; both rendering paths use world-anchored ray/sphere intersections. WebGL composites three mipmapped textures in a full-screen pass, behind all gameplay objects, without modifying the gameplay depth range. Canvas uses the same sources and projection at a lower raster resolution. No server, collision, radar or targeting changes.
