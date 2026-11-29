# AEROWORKS — Skyfreight physics atelier

Original prompt: Build the best physics sandbox game for make.fun bounty best-physics-sandbox-game-20261129-0300, following build-brief.md. Do not submit, log in, or create a GitHub repository.

A desktop, offline Canvas 2D workshop with a warm blueprint aesthetic. Matter.js supplies rigid bodies and constraints, vendored as a minified library. All drawings and synthesized sounds are original. The player joins wooden beams, steel plates, motor wheels, buoyant lift cells, thrusters and cargo using welds, hinges and ropes. Static anchors support bridges. Build mode freezes physics for precise construction; run mode activates gravity, motors and lift. Breakable joints show stress. A recoverable blueprint makes experiments cheap.

Three contracts: cross a ravine, lift cargo to a high landing, and survive a falling load. Free yard supports arbitrary play. Starter blueprints are editable examples, not locked solutions. Save/load uses localStorage only. Include undo, rotate, snap, clone, delete, repair/reset, slow motion, selectable gravity and sound/motion controls. The scene starts with an assembled freight rover and suspension bridge so the first screen teaches the parts visually.

## Implementation sequence
1. Physics model and editable blueprints (`physics.js`, `contracts.js`): fixed 120 Hz steps, constraints, motors, forces, bounded entity counts, scene serialization, success/failure evaluation. Verify via deterministic browser state assertions.
2. Canvas renderer and impact feedback (`render.js`, `feedback.js`): material grain, bolts, cable stress, exhaust, clouds, floating islands. Verify by inspecting browser renders.
3. Input and UI (`editor.js`, `main.js`, `style.css`, `index.html`): pointer mapping, toolbar, hotkeys, linked build actions, saved designs and accessible help. Verify mouse and keyboard end to end.
4. Package (`main.ts`, README, MIT license): deterministic dossier output, 4 actual browser screenshots and kit local checks. Coordinator handles transcript bundle and remote repository.

## Verification focus
Run mode must never mutate the saved build blueprint. Deleting a body removes its joints. Joint endpoints transform with body rotations. Resize must preserve pointer coordinates. Save parsing must bound and validate user data. No external runtime requests. Capture screenshot dimensions and bytes explicitly.
