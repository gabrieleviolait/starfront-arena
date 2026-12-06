# Performance Engine VII — validation

Baseline: 953b09f428bd8554b831afe0ffdc2f099a4413e9, before phases III–VI. Same geometry/detail, same protocol v58.

## Browser A/B (target device, not CI software renderer)
1. Open http://localhost:8080/?benchmark=1 with the same window size and graphics quality. Prefer the fixed high-quality setting for comparison; adaptive resolution is an existing feature and must be kept identical in A and B.
2. Select Open Space, Free Flight; complete startup. Fly the same route/camera path for at least 60 seconds. Repeat in practice, Leviathan and CHAOZ. Restart each run. Do three runs per condition and compare median values. Avoid background tabs and recording software.
3. DevTools Console: `StarfrontBenchmark.report()` or `StarfrontBenchmark.download()`. `reset()`, `start()`, `stop()` are available. No telemetry or persistent user data.
4. Comparison URLs: `?benchmark=1&geometryworker=off&staticbatch=off&instancing=off&assetcache=off` disables the new browser optimizations (native HTTP caching still exists). For an exact pre-change comparison, serve a separate checkout of the baseline with its original renderer; it lacks the new profiler and can be measured using DevTools. Cache comparison: use separate browser profiles, repeat first and subsequent visits, inspect Network bytes and Cache Storage. Do not mix map/mode/quality.
5. The report includes raw RAF cadence (not simulation delta capped at .15), FPS, mean slowest 1% converted to FPS, p95/p99 frame time, main-thread elapsed work, main-pass draw calls/triangles, tracked static mesh byte count, optional Chrome JS heap and render scale. Static mesh bytes are a partial GPU-buffer estimate, not real total VRAM; total texture/driver/VRAM usage requires OS/GPU profiling (Windows Task Manager, GPU vendor tool). Browser heap is not total RAM; inspect browser process working set separately. Frame-time and CPU wall-time are not GPU timing.
6. Confirm all details, textures, permanent scenery, collision tunnels, flight/missile behavior, bot navigation, controls and both WebGL/Canvas. No performance claim without matching quality and real measurements.

## Server
`npm run benchmark:sim` runs synthetic 12-pilot TDM for space, carrier and space CHAOZ at 20 Hz/10 Hz. The CI workflow runs the same script against the pinned baseline and current revision and compares SHA-256 digests of the sequence of snapshots, including warmup. CPU is process CPU (user + system), p95/p99 wall durations and heap/RSS are reported. This is not a measurement of actual Cloudflare billable CPU. In dashboard compare Workers CPU time and wall duration, requests, errors, Durable Object activity under comparable controlled load; use Wrangler startup validation and /health after deploy. Do not turn on user-level analytics for this benchmark. No user names, addresses, payloads or personal profiling collected.

## Existing issues
Four obsolete assertions were updated (bootstrap version, protocol, shader expression and CHAOZ snapshot). Egypt floor test now identifies the single actual floor batch separately from exterior geometry; its coverage, coplanarity and no-overlap checks are retained. The two flight/weapon tests remain unresolved; do not alter gameplay parameters just to obtain a green CI result. Review actual failure logs and revalidate before a production rollout.

## Measurement-driven correction

Initial phase VI benchmark (run 47387017375) produced identical state digests but CPU per tick increased by 9.46%, 10.89% and 15.04% in space, carrier and space CHAOZ. The experimental convex-part hierarchy and per-tick WeakMap visibility cache are therefore not used in the default hot path. Their equivalence tests remain. Instead use the original collision traversal, prune only mathematically dominated waypoint candidates, reduce fixed-length vector callback allocations, precompute identical sweep bounds/deltas, and keep lazy room allocation. All floating-point operation ordering and narrow-phase rules are retained; rerun the state and CPU comparison before making a speed claim.

The performance workflow reruns on changes to the simulation, collision modules and multiplayer worker. Treat a single CI CPU timing as indicative, not a statistically stable production gain. Repeat the workflow or run the same benchmark on the target environment.

## Performance Engine VIII — phase I

Baseline for this phase: 99cc7ff8fa56dc0934e68f3793fdc130cbb73618. The optional presentation limiter (60/90/120/144/180 or unlimited, default unlimited) does not modify input sampling, fixed 20 Hz simulation, online send scheduling, collision, effects counts, textures or geometry. It applies to both renderers and hangar; selections are session-only. Render elapsed time accumulates across skipped callbacks; the benchmark reports presented FPS, configured cap, total measured main-thread work per presented frame (including skipped callbacks), and main-thread milliseconds per second. Compare uncapped runs at the same fixed quality against capped runs separately; do not infer CPU utilization or GPU timing from these counters.

The Worker now serializes a shared snapshot once per broadcast when no full cloak requires a private view. With full cloak, existing viewer-specific position/event redaction is retained. The wire format, snapshot cadence and flight protocol are unchanged; Worker redeploy required for this optimization. This reduces repeated serialization work, not bytes transmitted. Regression tests compare exact JSON strings and cloak redaction.

Run `npm run benchmark:all` for all six arenas in normal and OVERDRIVE TDM at current arena capacities. The historical CI three-scenario benchmark is intentionally unchanged. Record three repeats and compare like-for-like current revisions; real browser GPU and live Worker metrics remain necessary.
