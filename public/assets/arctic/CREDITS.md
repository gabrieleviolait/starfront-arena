# Arctic visual assets
Tevy — CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- Snowy Scots Pine: https://tevy.dev/models/snowy-pine (v1, LOD0/1/2)
- Snowy Norway Spruce: https://tevy.dev/models/snowy-spruce (v1, LOD0/1/2)
- Granite Rock Face: https://tevy.dev/materials/granite-rock (v1, 1K color/normal)
Five original GLB SHA-256 values were checked from the owner-provided files and stored in arctic-assets.js. Spruce LOD2 and granite are additional pinned source downloads. The runtime first tries files in this folder, then the pinned publisher URLs with integrity verification where a hash is available. Third-party Three.js r180 loader and Basis transcoder loaded lazily from pinned CDNs. No textures are baked into the game source. No GLB binaries committed by the text connector. Run node scripts/fetch-arctic-assets.mjs to mirror assets locally.
