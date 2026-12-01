# CC0 model credits

Geometry-only GLB models, redistributed unmodified from [shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library), whose ATTRIBUTION.md documents CC0 for the original asset packs. Original authors and pack licenses:

- Quaternius — [Spaceships Pack](https://quaternius.com/packs/spaceships.html) / [LowPoly Spaceships](https://quaternius.itch.io/lowpoly-spaceships), CC0 1.0: viper, raven, titan.
- Kenney — [Space Kit](https://kenney.nl/assets/space-kit), CC0 1.0: dish, crystal-rock.

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The original Sketchfab model was not imported; its license and download could not be verified.

Exact source paths and original model blob IDs:
- viper.glb: assets/vehicles/q-ships-spaceship.glb (25b7bc520670cd5873d2a549eca4b21937fed839)
- raven.glb: assets/vehicles/q-ships-spaceship3.glb (0c634f912bf4daaf8f22f2ef0b533e7bf9922971)
- titan.glb: assets/vehicles/q-ships-spaceship5.glb (bbe6f4e1db5bd1f44e05af76d5d21d3a8611edbe)
- dish.glb: assets/sci-fi/k-space-satellitedish-detailed.glb (50dea4255734ab4d31727ec19133454f2623e5db)
- crystal-rock.glb: assets/sci-fi/k-space-rock-crystals.glb (c2acb1618d98b54928b24ab6fe9f818719633b1d)

The runtime centers/scales geometry and approximates exhaust attachment points. Original material colors are preserved; the current renderer is not a full textured PBR/glTF engine. The procedural ships remain selectable.

Current hangar: `raven.glb` is used exclusively as the Raptor base and `titan.glb` as the Sentinel base. Both are recolored and extended at runtime with original cosmetic geometry. `viper.glb` and `dish.glb` remain archived, not loaded. The original source GLBs are unchanged. Raven and Titan use the original Starfront models. Viper now uses `viper-interceptor.glb`, from Quaternius (CC0), adapted with silver/cyan livery and light cosmetic panels. Exact source: `assets/vehicles/q-ships-spaceship2.glb` (a1569e05511d49e5c02848a1e144f3ac1d4cdc19). Original binary remains unchanged; the former procedural Viper is the fallback.
