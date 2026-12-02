# TIDELINE — WORLD STREAMING ARCHITECTURE
**Phase 6 Spatial Chunking, Collider Streaming & Adaptive Performance**

---

## 1. Deterministic Chunk Grid (`WorldChunkManager.ts`)

- **Chunk Size:** `CHUNK_SIZE_3D = 120m` (finer spatial granularity than the legacy 180m 4-quadrant split, enabling smooth radial streaming).
- **Deterministic Seed:** `133742` + per-chunk coordinate hash ensures identical tree/rock/undergrowth placement across reloads and sessions without storing per-prop state.
- **Active Streaming Radius:**
  - Visual tree/prop chunks render within `drawDistance + CHUNK_SIZE_3D * 0.75`.
  - **Rapier Physics Collider Streaming:** Trunk `CylinderCollider` and boulder `BallCollider` nodes are mounted **only** for chunks within `145m` of the explorer (`~4–9` chunks across 36 deterministic 120m chunks) with **25m hysteresis** (`enter <= 145m`, `keep <= 170m`), preventing collider thrashing at chunk boundaries while cutting idle physics broadphase overhead across the `570m × 570m` map.
- **Region-Weighted Procedural Distribution:** `WorldChunkManager.ts` queries `getRegionAt3D(x, z).treeWeights` so tree species composition (oak, broadleaf, pine, fir) shifts naturally across biomes while maintaining `>= 1.45m` minimum capsule clearance between all solid trees and boulders.

---

## 2. Five Quality Presets & Adaptive Hysteresis (`GraphicsSettings.ts`)

| Preset | DPR | Shadow Map | Tree Density | Draw Distance | Post-FX | Target Hardware |
|---|---|---|---|---|---|---|
| **Low** | `0.75–1.0` | Off (`512`) | `0.38` | `95m` | Off | Entry iGPU / battery |
| **Medium** | `1.0–1.15` | `1024` | `0.65` | `135m` | Off | AMD Radeon 740M (≥30 FPS) |
| **High** | `1.0–1.25` | `1024` | `0.88` | `175m` | Bloom | Mid-range GPU |
| **Ultra** | `1.0–2.0` | `2048` | `1.00` | `230m` | Bloom + AO | Dedicated GPU |
| **Cinematic** | `1.25–2.0` | `2048` | `1.15` | `275m` | Bloom + AO + Rays | High-end desktop / showcase |

- **GPU Disposal & Material Sharing:** All instanced meshes reuse shared `AssetManager` prototypes, `SHARED_WIND_UNIFORMS`, and `SHARED_WATER_UNIFORMS`, preventing shader recompilation hitches during traversal.
