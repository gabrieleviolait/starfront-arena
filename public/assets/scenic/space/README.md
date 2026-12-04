# Experimental Infinite Horizons sky art

Source: user-provided Starfront-Infinite-Horizons-Map01-Ready.zip, equirectangular/ folder. Original artistic concepts supplied by the user, processed into straight-alpha PNG overlays. Both files are copied byte-for-byte, 2048 x 1024. The nine individual source patches are already represented in these two atlases and are deliberately not rendered a second time.

- deep-sky-overlay.png: rotation-only sky artwork.
- nebula-shell-overlay.png: world-fixed nebula shell at radius 24,000.

The existing procedural panorama remains underneath; the original starfield and all 3D celestial bodies, ships, structures and asteroid models are untouched. Premultiplied emissive samples at 0.55 and 0.60 strength respectively. Use longitude wrapping with base-level bilinear filtering to preserve the existing seam correction. Both maps share textures. Missing artwork falls back to procedural sky. Use ?skyart=off in the game URL for a direct comparison. No external runtime requests.

User-supplied artwork, not newly licensed third-party assets. Verify the rights to redistribute the source concepts before further redistribution.
