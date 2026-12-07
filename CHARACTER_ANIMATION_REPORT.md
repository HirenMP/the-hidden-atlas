# TIDELINE — CHARACTER ANIMATION & MOTION REPORT

**Stage:** Phase 6 — Stage 5C  
**Files:** `src/game/player/PlayerController.tsx`, `src/game/player/PlayerModel.tsx`  
**Verification:** `test-b-movement.mjs`, `test-c-physics.mjs`, `test-d-camera.mjs`, `test-o-character-motion.mjs` (`tideline-stage5-showcase.webm`)

---

## 1. Locomotion & Physics Integration

- **Locomotion Tiers (`PlayerController.tsx`):**
  - `WALK_SPEED = 2.55 m/s`, `JOG_SPEED = 4.75 m/s`, `SPRINT_SPEED = 7.8 m/s`.
  - Frame-rate-independent exponential smoothing (`ACCEL_GROUND = 15.0`, `DECEL_GROUND = 13.0`, `ACCEL_AIR = 4.8`).
- **Jumping, Coyote Time & Slopes:**
  - `JUMP_VELOCITY = 6.2 m/s`, `COYOTE_TIME_SEC = 0.13s`, `JUMP_BUFFER_SEC = 0.14s`.
  - Climbable slope cap `MAX_CLIMB_SLOPE_RAD = 0.74 rad` (~42°), using actual Rapier collider ground-hit detection (`onElevatedStructure` bypasses terrain slope blocking on bridges/terraces).
  - Signed forward slope pitch (`slopeAngleRad`) and turning rate (`turnDeltaRad`) streamed to `ExplorerAnimationController`.
- **Stage 5C Secondary Motion (`PlayerModel.tsx`):**
  - **Backpack (`backpackRef`):** Speed-scaled vertical bounce while grounded (`Math.sin(t * 9.2..14.0)`), air vertical-velocity lag, and clamped turn roll (`±0.14 rad`).
  - **Lantern (`lanternHolderRef`):** Pendulum swing (`0.04 + speedRatio * 0.14`) synchronized with travel speed, plus subtle flame flicker (`lanternLightRef`).

---

## 2. Measured Motion Results (`test-o-character-motion.mjs`)

- **Walk/Jog Distance (1.2s):** `4.01 m`
- **Sprint + Turn Distance (1.4s):** `11.76 m`
- **Slope Diagonal Traversal (1.5s):** `8.96 m`
- **Video Evidence:** `tideline-stage5-showcase.webm` + `stage5-char-sprint.png`, `stage5-char-jump.png`, `stage5-char-slope.png`.
- **Known Limitations:** Foot IK raycasting per-step is intentionally omitted to preserve Mixamo `Soldier.glb` animation stability and zero per-frame Rapier raycast overhead on iGPUs.
