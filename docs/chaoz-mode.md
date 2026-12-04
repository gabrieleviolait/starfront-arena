# CHAOZ MODE

Optional modifier for FFA and Team Deathmatch; unchecked by default. Offline practice and online matchmaking support it; tutorial remains standard. Minimum, cruise maximum and boost maximum speed are doubled, boost energy stays at 100 and overheating is disabled. Normal braking, stop, gravity, collision, weapons, ship stats and scoring are unchanged. Rooms and matchmakers are separated by the server-authoritative variant. The flight protocol is bumped; deploy the Worker and Pages together.

Music: the three-track `special-chaoz` playlist takes precedence while in a CHAOZ match, respecting mute and volume. The supplied audio binaries must be copied into `public/assets/audio/` using the Chaoz Collection installer or directly before deploying. Without the binaries the existing procedural soundtrack is the fallback. See `public/assets/audio/CREDITS.md` for licensing. Run `npm test` and verify normal/CHAOZ online and practice in browser before deployment.
