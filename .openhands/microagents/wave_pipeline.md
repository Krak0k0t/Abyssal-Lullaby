---
name: wave_pipeline_controller
type: knowledge
triggers:
  - Start_Real
  - Super_Real
  - 3D_Real
  - Optimaze_Real
  - волновой цикл
  - проход
---

# Autonomous 21-Pass Wave Development Protocol

All detailed pass instructions are located in the `pipeline/` directory:
- `pipeline/Start_Real.txt` (Master orchestrator — treat any internal references to `Start.txt` as `pipeline/Start_Real.txt`)
- `pipeline/Super_Real.txt` (Passes 1–5, 8–12, 15–19: Biomechanics, tactile feedback, Verlet cloth, asset caching; Passes 5, 12, 19 include architecture audit without simplifying 3D assets)
- `pipeline/3D_Real.txt` (Passes 6, 13, 20: AAA sculptural rebuild of top 1–2 unchecked items in `object_catalog.md`)
- `pipeline/Optimaze_Real.txt` (Passes 7, 14, 21: Post-wave FPS, memory, GC-allocation, and React-bridge optimization)

## Execution Rules in OpenHands
1. **Check State First:** Always read `audit_tracker.md` (if it exists) to determine the exact next pass number (`X/21`).
2. **One Pass at a Time:** Never merge multiple passes in one step. Read code -> edit files -> run Quality Gate (`bunx tsc --noEmit && bun run build`) -> update `audit_tracker.md` -> move to next pass.
3. **Visual Verification on 3D Passes (`6`, `13`, `20`):** After passing build, run `bun run snap` to capture WebGL renders into `.openhands/screenshots/`. Inspect `shot_1_main.png`, `shot_2_angle.png`, and `shot_3_closeup.png` to verify proportions, textures, and lighting before marking `- [x]` in `object_catalog.md`.
4. **Session Budget Control:** Execute only the range of passes requested in the user prompt (e.g., 1 full cycle of 7 passes per session) so context and API credits remain controlled, then output a concise summary and stop.
