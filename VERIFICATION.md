# Local verification

2026-11-29: `node tests/browser.mjs` in real headless Chromium: **12 scenarios passed**, including all three contracts, editing, local persistence, destruction and rebuild. No browser errors or external requests.

The load-bearing starter previously lost hold time when its loose cargo was knocked out of the test region despite an intact bridge. Cargo now uses two existing weld constraints to a central deck plank. The 12-second objective and test assertions are unchanged.

`node tests/screenshots.mjs` produced four direct, unmodified 1280×800 browser JPEGs, all below 262144 bytes. The first file by name is the rover cover. They show a rover crossing its bridge, a flying airship, an impact-loaded bridge with stress view, and a completed delivery contract. Each retains the build toolbar.

Kit precommit check with `--worktree`: **4 passed, 1 failed, 15 skipped, 5 checked at submission**. The sole failure is `transcripts_present`: no bundle was supplied because transcript bundling is reserved to the coordinator. The normal check is rerun against the committed HEAD at handoff. Remote GitHub and submission checks remain deferred to the coordinator. No claim of transcript-gate completion is made.
