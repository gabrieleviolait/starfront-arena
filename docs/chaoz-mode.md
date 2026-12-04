# OVERDRIVE MODE

Optional modifier for FFA and Team Deathmatch; unchecked by default. Offline practice and online matchmaking support it; tutorial remains standard. Minimum, cruise maximum and boost maximum speed are doubled, boost energy stays at 100 and overheating is disabled. Normal braking, stop, gravity, collision, ship health and scoring are unchanged. Lasers use dynamic forward separation speed and client-only visual prediction for the local pilot. Missiles use doubled speed and acceleration with adjusted guidance. Damage values are unchanged. Rooms and matchmakers are separated by the server-authoritative variant. The internal `chaoz` protocol flag is retained for compatibility; the display name is OVERDRIVE.

Music: the three-track `special-chaoz` playlist takes precedence while in an OVERDRIVE match, respecting mute and volume. All six audio binaries are now checked into `public/assets/audio/` and the three optimized variants are registered in `asset-variants.js`. The generated manifest deliberately lists only files present in the checkout. The player skips unavailable tracks, retries MP3 if Opus fails, and only falls back to procedural music if all tracks fail. Deploy Pages from a revision containing the audio binaries. See `public/assets/audio/CREDITS.md` for licensing. Run `npm test` and verify normal/OVERDRIVE online and practice in browser before deployment.

## Reimport the supplied soundtrack archive if needed

From the repository root, run `python scripts/install-overdrive-audio.py PATH/TO/starfront-chaoz-collection.zip`. This verifies the SHA-256 of all six files, registers Opus variants, and is safe to rerun. Commit the imported assets and manifest before deploying Pages. The zip is not embedded in this repository.
