# TIDELINE — PHASE 6 STAGE 5 GRAPHICS ARCHITECTURE

**Target Engine:** Three.js + React Three Fiber (`ACESFilmicToneMapping`, WebGL2)  
**Target Hardware Baseline:** AMD Radeon 740M Graphics (`1280 × 720`, Direct3D11)

---

## 1. Shader & Rendering Pipeline

- **Terrain PBR Splat Shader (`src/game/world/ForestTerrain.tsx`, `tideline_terrain_pbr_splat_v4`):**
  - 6 texture fetches per pixel (3 diffuse: forest floor, leaf litter, muddy trail; 2 normal: `normalMap` + `uTrailNorm`; analytical roughness).
  - Wet shoreline zone (`vBlend.y`): `0.40x` albedo darkening and `0.16` specular roughness near riverbeds and lagoons.
  - Slope cliff-rock shading (`vBlend.z`): `smoothstep(0.25, 0.85, vBlend.z)` blends steep mountain slopes and ravine walls toward weathered mossy slate/granite.
- **Atmospheric Sky Dome (`src/game/world/ForestAtmosphere.tsx`):**
  - Procedural back-side dome (`skyMaterial`) with golden-hour Mie scattering, horizon mist band, and high-altitude procedural cloud wisps (`SHARED_SKY_RAIN` module uniform for smooth Mist ↔ Rain transitions with zero extra draw calls).
- **Animated Water Shader (`src/game/world/ForestWater.tsx`):**
  - Two-layer scrolling surface ripple normals, sun-tinted Fresnel sky reflections (`vec3(0.92, 0.78, 0.56)` sun highlight), shoreline foam crests, and `SHARED_WATER_UNIFORMS` preventing shader recompiles on puzzle return.
- **Masonry & Ruins Readability (`src/game/world/AncientRuins.tsx`):**
  - `brick_moss_001` & `rustic_stone_wall` PBR textures with `mossyStoneMat` (`#b4cab9`, `roughness: 0.84`, `aoMapIntensity: 0.72`), distance-culled (`drawDistance + 36`), and 4-slot pooled `pointLight` system.
- **Vegetation & Physics Streaming (`src/game/world/ForestVegetation.tsx`):**
  - 36 deterministic chunks, 2-half (`North`/`South`) distance-culled floor batching, `62m` hero oak LOD threshold, `55m` shadow distance, and `115m`/`140m` memoized `ChunkColliderBody` streaming.

---

## 2. Five Graphics Presets (`src/game/settings/GraphicsSettings.ts`)

Measured on **AMD Radeon 740M** at **1280 × 720** (`test-n-global-visuals.mjs`, `glError: 0` across all 5):

| Preset | Avg FPS | p95 Frame | Pill Telemetry | Hardware Recommendation |
|---|---:|---:|---|---|
| **Low** | **57 FPS** | 17.4 ms | `61 FPS · 131 dc` | Integrated GPUs (max responsiveness, IBL bypassed) |
| **Medium** *(Default iGPU)* | **40 FPS** | 33.8 ms | `45 FPS · 285 dc` | Integrated / entry GPUs (`dpr: [0.95, 1.0]`, balanced density) |
| **High** | **31 FPS** | 133.3 ms | `32 FPS · 1 dc` | Entry discrete / fast iGPUs (full shadows + Bloom) |
| **Ultra** | **12 FPS** | 199.6 ms | `12 FPS · 1 dc` | Mid/high discrete GPUs (`dpr: [1, 2]`, `2048px` shadow, `N8AO`, `2400` grass) |
| **Cinematic** | **14 FPS** | 216.7 ms | `14 FPS · 1 dc` | High-end GPUs / photography (`275m` draw, `1.12x` trees, `N8AO` + `Bloom`) |

> **Why Ultra & Cinematic are 12–14 FPS on Radeon 740M:** Both enable `dpr` up to `2.0`, `2048px` directional shadow maps, `230–275m` draw distances, `2400–2800` grass instances, and `EffectComposer` with `N8AO` (full-scene depth/normal ambient occlusion pass) + `Bloom mipmapBlur`. Note: `EffectComposer` causes `gl.info.render.calls` in `.perf-telemetry-pill` to report `1 dc` for the final screen quad.
