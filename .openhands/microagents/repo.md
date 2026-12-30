---
name: repo_core_rules
type: repo
---

# Core Architecture & Visual Invariants

## Tech Stack
- **3D Engine:** Custom engine built on pure Three.js (WebGL) using `OrbitControls`, `RoomEnvironment`, and `EffectComposer` (no React Three Fiber or Unity).
- **UI & Shell:** React + TypeScript + Tailwind CSS (bundled with Vite, managed by **Bun**).

## Strict Architectural Invariants (DO NOT BREAK)
1. **Isolated Bridge (`App.tsx`):** `SceneEngine` is mounted once via `canvasMountRef` and stored in `engineRef`. Never move 3D logic into React or trigger React re-renders inside `requestAnimationFrame`.
2. **Communication:**
   - React -> Three.js: Only via direct calls on `engineRef.current` (`syncExternalState`, `setActiveDialogueAnchor`, `triggerJump`, etc.).
   - Three.js -> React: Only via throttled callbacks (`onHudUpdate`, `onInteract`, `onAutoCloseDialogue`).
3. **Immutable Systems:** Never alter input controls (Touch, Mouse, Keyboard, Gamepad), game balance, hitboxes, boss phases, story text, or localization.
4. **AUDIO IS OFF-LIMITS:** Strictly forbidden to modify, delete, or touch any audio files, sound engine code, or SFX/music calls.

## AAA 3D Procedural & Biomechanical Standards
1. **No Primitive Placeholders:** Never represent characters, creatures, buildings, rocks, statues, weapons, or foliage with raw boxes, cones, cylinders, or smooth spheres.
2. **Sculpted Geometry & 3-Tier Detail:** Use `CatmullRomCurve3` + `TubeGeometry` (variable radius), `LatheGeometry`, `ExtrudeGeometry` (with bevels), and multi-octave FBM vertex displacement. Every complex asset requires Macro silhouette, Meso attachments (minimum 12 distinct sub-meshes/anatomical segments), and Micro surface variation.
3. **PBR Materials & Shaders:** Never use flat single-color materials. Generate cached procedural HTML5 `<canvas>` / `OffscreenCanvas` textures (`map`, `roughnessMap`, `bumpMap`/`normalMap`) and use `InstancedMesh` (`instanceColor`) for micro-detail (fur, grass, leaves, scales, rivets) and custom GLSL shaders.
4. **Realistic Biomechanics:** Full joint hierarchies with natural rest bend (no T-poses), counter-phase shoulder/hip rotation, breathing, center-of-mass shifts, follow-through inertia, and zero-allocation Verlet physics for cloth/tails/hair.
5. **Performance & Memory Hygiene:** Zero GC allocations (`new Vector3`, `new Quaternion`, etc.) inside `requestAnimationFrame`. Implement proper `dispose()` for geometries, materials, textures, and render targets.

## Mandatory Quality Gate (Every Pass)
Before finishing any task or logging progress, run:
`bunx tsc --noEmit && bun run build`
Fix all TypeScript and build errors before proceeding.
