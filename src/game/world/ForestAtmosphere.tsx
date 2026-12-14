import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import {
  Bloom,
  BrightnessContrast,
  EffectComposer,
  HueSaturation,
  N8AO,
  Vignette,
} from '@react-three/postprocessing'
import { SkeletonUtils } from 'three-stdlib'
import { createSoftCircleTexture, loadGLTFWithAnimations } from '../engine/AssetManager.ts'
import { getTerrainHeight3D } from '../engine/WorldCoords.ts'
import { getRegionAt3D } from './worldRegions.ts'
import type { GraphicsPresetConfig } from '../settings/GraphicsSettings.ts'

const SHARED_SKY_RAIN = { value: 0.0 }

interface ForestAtmosphereProps {
  preset: GraphicsPresetConfig
  brightness: number
  isRaining: boolean
  playerPosRef: React.MutableRefObject<THREE.Vector3>
}

interface WildlifeActor {
  scene: THREE.Object3D
  mixer: THREE.AnimationMixer
  center: [number, number]
  radius: number
  speed: number
  phase: number
  scale: number
}

// Visual pass (3D_VISUAL_ENHANCEMENT_REPORT.md): neutral-cool sky fill instead of a mint
// bounce, so shadows lean cool and foliage stops reading as a uniform green cast.
const CANOPY_BOUNCE_TINT = new THREE.Color('#c4d0cf')
// Aerial-perspective haze. Region fog colours are blended toward this so distant layers
// lift and lose contrast (real atmosphere) instead of sinking into near-black green.
const AERIAL_HAZE = new THREE.Color('#6f7a72')
const AERIAL_HAZE_RAIN = new THREE.Color('#4a5654')
const REGION_FOG_HAZE_MIX = 0.5

function seededAtmosphereUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function setActorVisible(obj: THREE.Object3D, visible: boolean) {
  obj.visible = visible
}

function ForestWildlifeLayer({
  playerPosRef,
  castWildlifeShadows,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>
  castWildlifeShadows: boolean
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  const wildlifeRef = useRef<{
    birds: WildlifeActor[]
    groundAnimals: WildlifeActor[]
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    const grp = groupRef.current
    async function initWildlife() {
      const [storkGltf, deerGltf, foxGltf] = await Promise.all([
        loadGLTFWithAnimations('/assets/models/wildlife/stork.glb'),
        loadGLTFWithAnimations('/assets/models/wildlife/deer.glb'),
        loadGLTFWithAnimations('/assets/models/wildlife/fox.glb'),
      ])
      if (cancelled) return

      const birds: WildlifeActor[] = []
      const birdCenters: [number, number][] = [
        [-80, -85],
        [20, -60],
        [-35, 30],
      ]
      birdCenters.forEach((center, idx) => {
        const clone = SkeletonUtils.clone(storkGltf.scene)
        clone.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) c.castShadow = false
        })
        const mixer = new THREE.AnimationMixer(clone)
        const clip = storkGltf.animations[0]
        if (clip) {
          const act = mixer.clipAction(clip)
          act.timeScale = 0.85 + idx * 0.1
          act.play()
        }
        birds.push({
          scene: clone,
          mixer,
          center,
          radius: 18 + idx * 6,
          speed: 0.25 + idx * 0.05,
          phase: idx * 2.1,
          scale: 0.015,
        })
      })

      const groundAnimals: WildlifeActor[] = []
      const deerConfigs: { center: [number, number]; r: number }[] = [
        { center: [-78, -94], r: 6.5 },
        { center: [-22, -62], r: 7.5 },
      ]
      deerConfigs.forEach((cfg, idx) => {
        const clone = SkeletonUtils.clone(deerGltf.scene)
        clone.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = castWildlifeShadows
            c.receiveShadow = true
          }
        })
        const mixer = new THREE.AnimationMixer(clone)
        const walkClip =
          deerGltf.animations.find((a) => a.name.includes('Walk')) || deerGltf.animations[0]
        if (walkClip) {
          const act = mixer.clipAction(walkClip)
          act.timeScale = 0.72
          act.play()
        }
        groundAnimals.push({
          scene: clone,
          mixer,
          center: cfg.center,
          radius: cfg.r,
          speed: 0.16,
          phase: idx * 3.1,
          scale: 0.36,
        })
      })

      const foxClone = SkeletonUtils.clone(foxGltf.scene)
      foxClone.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = castWildlifeShadows
          c.receiveShadow = true
        }
      })
      const foxMixer = new THREE.AnimationMixer(foxClone)
      const foxWalk =
        foxGltf.animations.find((a) => a.name.includes('Walk')) || foxGltf.animations[0]
      if (foxWalk) {
        foxMixer.clipAction(foxWalk).play()
      }
      groundAnimals.push({
        scene: foxClone,
        mixer: foxMixer,
        center: [-48, -110],
        radius: 5.5,
        speed: 0.26,
        phase: 1.4,
        scale: 0.22,
      })

      const pack = { birds, groundAnimals }
      wildlifeRef.current = pack
      if (grp) {
        for (const b of birds) grp.add(b.scene)
        for (const a of groundAnimals) grp.add(a.scene)
      }
    }
    initWildlife().catch((err) => console.warn('[Wildlife] Non-fatal load skip:', err))
    return () => {
      cancelled = true
      if (grp) {
        grp.clear()
      }
      wildlifeRef.current = null
    }
  }, [castWildlifeShadows])

  useFrame(({ clock }, rawDelta) => {
    const wl = wildlifeRef.current
    if (!wl) return
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.getElapsedTime()
    const px = playerPosRef.current.x
    const pz = playerPosRef.current.z

    for (const b of wl.birds) {
      const near = Math.hypot(b.center[0] - px, b.center[1] - pz) <= 105
      setActorVisible(b.scene, near)
      if (!near) continue
      b.mixer.update(delta)
      const ang = t * b.speed + b.phase
      const bx = b.center[0] + Math.cos(ang) * b.radius
      const bz = b.center[1] + Math.sin(ang) * b.radius
      const by = getTerrainHeight3D(bx, bz) + 21 + Math.sin(t * 0.6 + b.phase) * 1.8
      b.scene.position.set(bx, by, bz)
      b.scene.rotation.set(0, -ang, 0.15)
      b.scene.scale.setScalar(b.scale)
    }

    for (const a of wl.groundAnimals) {
      const near = Math.hypot(a.center[0] - px, a.center[1] - pz) <= 85
      setActorVisible(a.scene, near)
      if (!near) continue
      a.mixer.update(delta)
      const ang = t * a.speed + a.phase
      const ax = a.center[0] + Math.cos(ang) * a.radius
      const az = a.center[1] + Math.sin(ang) * a.radius
      const ay = getTerrainHeight3D(ax, az)
      a.scene.position.set(ax, ay, az)
      a.scene.rotation.set(0, -ang + Math.PI, 0)
      a.scene.scale.setScalar(a.scale)
    }
  })

  return <group ref={groupRef} name="forest-wildlife" />
}

const ForestAtmosphere = memo(function ForestAtmosphere({
  preset,
  brightness,
  isRaining,
  playerPosRef,
}: ForestAtmosphereProps) {
  const { scene } = useThree()
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null)
  const fogRef = useRef<THREE.Fog | null>(null)
  const bgColorRef = useRef<THREE.Color | null>(null)
  const sunTargetRef = useRef<THREE.Object3D | null>(null)
  const thunderLightRef = useRef<THREE.DirectionalLight | null>(null)
  const thunderTimerRef = useRef(0)
  const blendColorRef = useRef(new THREE.Color())
  const blendSkyColorRef = useRef(new THREE.Color())

  // Register directional sun shadow target once without hook-mutation warning
  useEffect(() => {
    const target = new THREE.Object3D()
    sunTargetRef.current = target
    scene.add(target)
    return () => {
      sunTargetRef.current = null
      scene.remove(target)
    }
  }, [scene])

  // Particle Buffers: Fireflies, Dust Motes, Moving Ground Mist, Falling Leaves, Monsoon Rain
  const fireflyCount = Math.round(130 * preset.particleMultiplier)
  const mistCount = Math.round(55 * preset.particleMultiplier)
  const leafCount = Math.round(95 * preset.particleMultiplier)
  const rainCount = Math.round(450 * preset.particleMultiplier)

  const fireflyData = useMemo(() => {
    const pos = new Float32Array(fireflyCount * 3)
    const seeds = new Float32Array(fireflyCount)
    for (let i = 0; i < fireflyCount; i++) {
      pos[i * 3] = (seededAtmosphereUnit(i * 4 + 1) - 0.5) * 90
      pos[i * 3 + 1] = 0.8 + seededAtmosphereUnit(i * 4 + 2) * 5.0
      pos[i * 3 + 2] = (seededAtmosphereUnit(i * 4 + 3) - 0.5) * 90
      seeds[i] = seededAtmosphereUnit(i * 4 + 4) * Math.PI * 2
    }
    return { pos, seeds }
  }, [fireflyCount])

  const mistData = useMemo(() => {
    const pos = new Float32Array(mistCount * 3)
    const seeds = new Float32Array(mistCount)
    for (let i = 0; i < mistCount; i++) {
      pos[i * 3] = (seededAtmosphereUnit(i * 4 + 501) - 0.5) * 110
      pos[i * 3 + 1] = 0.6 + seededAtmosphereUnit(i * 4 + 502) * 2.2
      pos[i * 3 + 2] = (seededAtmosphereUnit(i * 4 + 503) - 0.5) * 110
      seeds[i] = seededAtmosphereUnit(i * 4 + 504) * Math.PI * 2
    }
    return { pos, seeds }
  }, [mistCount])

  const leafData = useMemo(() => {
    const pos = new Float32Array(leafCount * 3)
    const seeds = new Float32Array(leafCount)
    for (let i = 0; i < leafCount; i++) {
      pos[i * 3] = (seededAtmosphereUnit(i * 4 + 1001) - 0.5) * 75
      pos[i * 3 + 1] = 2 + seededAtmosphereUnit(i * 4 + 1002) * 14
      pos[i * 3 + 2] = (seededAtmosphereUnit(i * 4 + 1003) - 0.5) * 75
      seeds[i] = seededAtmosphereUnit(i * 4 + 1004) * Math.PI * 2
    }
    return { pos, seeds }
  }, [leafCount])

  const rainData = useMemo(() => {
    const pos = new Float32Array(rainCount * 3)
    const vel = new Float32Array(rainCount)
    for (let i = 0; i < rainCount; i++) {
      pos[i * 3] = (seededAtmosphereUnit(i * 4 + 2001) - 0.5) * 65
      pos[i * 3 + 1] = seededAtmosphereUnit(i * 4 + 2002) * 24
      pos[i * 3 + 2] = (seededAtmosphereUnit(i * 4 + 2003) - 0.5) * 65
      vel[i] = 18 + seededAtmosphereUnit(i * 4 + 2004) * 10
    }
    return { pos, vel }
  }, [rainCount])

  const fireflyRef = useRef<THREE.Points | null>(null)
  const mistRef = useRef<THREE.Points | null>(null)
  const leafRef = useRef<THREE.Points | null>(null)
  const rainRef = useRef<THREE.Points | null>(null)
  const skyDomeRef = useRef<THREE.Mesh | null>(null)
  const particleTickRef = useRef(0)

  useFrame(({ camera, clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.getElapsedTime()
    if (skyDomeRef.current) {
      skyDomeRef.current.position.copy(camera.position)
    }
    const px = playerPosRef.current.x
    const py = playerPosRef.current.y
    const pz = playerPosRef.current.z

    if (sunLightRef.current && sunTargetRef.current) {
      const snapX = Math.round(px * 0.5) * 2
      const snapZ = Math.round(pz * 0.5) * 2
      sunLightRef.current.position.set(snapX + 46, py + 72, snapZ + 34)
      sunTargetRef.current.position.set(snapX, py, snapZ)
      sunTargetRef.current.updateMatrixWorld()
      sunLightRef.current.target = sunTargetRef.current
    }

    particleTickRef.current = (particleTickRef.current + 1) & 1
    if (particleTickRef.current === 0) {
      if (fireflyRef.current) {
        const attr = fireflyRef.current.geometry.attributes.position as THREE.BufferAttribute
        const arr = attr.array as Float32Array
        for (let i = 0; i < fireflyCount; i++) {
          const s = fireflyData.seeds[i]
          arr[i * 3] += Math.cos(t * 0.7 + s) * 0.03
          arr[i * 3 + 1] += Math.sin(t * 1.4 + s) * 0.024
          arr[i * 3 + 2] += Math.sin(t * 0.7 + s) * 0.03
          if (arr[i * 3] - px > 45) arr[i * 3] -= 90
          if (arr[i * 3] - px < -45) arr[i * 3] += 90
          if (arr[i * 3 + 2] - pz > 45) arr[i * 3 + 2] -= 90
          if (arr[i * 3 + 2] - pz < -45) arr[i * 3 + 2] += 90
        }
        attr.needsUpdate = true
      }

      if (mistRef.current) {
        const attr = mistRef.current.geometry.attributes.position as THREE.BufferAttribute
        const arr = attr.array as Float32Array
        for (let i = 0; i < mistCount; i++) {
          const s = mistData.seeds[i]
          arr[i * 3] += 0.05 + Math.sin(t * 0.25 + s) * 0.024
          arr[i * 3 + 2] += 0.03
          let wrapped = false
          if (arr[i * 3] - px > 55) { arr[i * 3] -= 110; wrapped = true }
          if (arr[i * 3] - px < -55) { arr[i * 3] += 110; wrapped = true }
          if (arr[i * 3 + 2] - pz > 55) { arr[i * 3 + 2] -= 110; wrapped = true }
          if (arr[i * 3 + 2] - pz < -55) { arr[i * 3 + 2] += 110; wrapped = true }
          if (wrapped) {
            arr[i * 3 + 1] = getTerrainHeight3D(arr[i * 3], arr[i * 3 + 2]) + 1.2 + Math.sin(s) * 0.6
          }
        }
        attr.needsUpdate = true
      }

      if (leafRef.current) {
        const attr = leafRef.current.geometry.attributes.position as THREE.BufferAttribute
        const arr = attr.array as Float32Array
        for (let i = 0; i < leafCount; i++) {
          const s = leafData.seeds[i]
          arr[i * 3] += Math.sin(t * 1.6 + s) * 0.06
          arr[i * 3 + 1] -= 0.048
          arr[i * 3 + 2] += Math.cos(t * 1.2 + s) * 0.05
          if (arr[i * 3 + 1] < py - 1.0) {
            arr[i * 3] = px + (Math.random() - 0.5) * 60
            arr[i * 3 + 1] = py + 12 + Math.random() * 5
            arr[i * 3 + 2] = pz + (Math.random() - 0.5) * 60
          }
        }
        attr.needsUpdate = true
      }
    }

    if (isRaining && rainRef.current) {
      const attr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < rainCount; i++) {
        arr[i * 3 + 1] -= rainData.vel[i] * delta
        arr[i * 3] -= 2.2 * delta
        if (arr[i * 3 + 1] < py - 2.0) {
          arr[i * 3] = px + (Math.random() - 0.5) * 55
          arr[i * 3 + 1] = py + 22 + Math.random() * 6
          arr[i * 3 + 2] = pz + (Math.random() - 0.5) * 55
        }
      }
      attr.needsUpdate = true

      if (thunderLightRef.current) {
        thunderTimerRef.current -= delta
        if (thunderTimerRef.current <= 0 && Math.random() < 0.004) {
          thunderTimerRef.current = 0.25
        }
        thunderLightRef.current.intensity =
          thunderTimerRef.current > 0 ? 4.2 * (thunderTimerRef.current / 0.25) : 0
      }
    } else if (thunderLightRef.current) {
      thunderLightRef.current.intensity = 0
    }

    // Smooth region-specific lighting & atmospheric fog blending
    const region = getRegionAt3D(px, pz)
    const lerpAlpha = Math.min(1, delta * 1.45)
    const targetFogHex = isRaining ? '#142623' : region.fogColor
    blendColorRef.current
      .set(targetFogHex)
      .lerp(isRaining ? AERIAL_HAZE_RAIN : AERIAL_HAZE, REGION_FOG_HAZE_MIX)

    if (fogRef.current) {
      fogRef.current.color.lerp(blendColorRef.current, lerpAlpha)
      const densMult = Math.max(0.75, Math.min(1.25, region.fogDensityMult))
      const targetNear = (preset.fogNear * 0.42) / densMult
      const targetFar = preset.fogFar / (0.85 + densMult * 0.15)
      fogRef.current.near += (targetNear - fogRef.current.near) * lerpAlpha
      fogRef.current.far += (targetFar - fogRef.current.far) * lerpAlpha
    }
    if (bgColorRef.current) {
      bgColorRef.current.lerp(blendColorRef.current, lerpAlpha)
    }
    if (hemiLightRef.current) {
      blendSkyColorRef.current.set(isRaining ? '#7c9eb2' : region.ambientColor).lerp(
        CANOPY_BOUNCE_TINT,
        0.48
      )
      hemiLightRef.current.color.lerp(blendSkyColorRef.current, lerpAlpha)
    }
    if (sunLightRef.current) {
      const sunRegionScale =
        region.id === 'shadow_thicket'
          ? 0.78
          : region.id === 'abyssal_wilds'
            ? 0.72
            : region.id === 'forgotten_ruins'
              ? 1.08
              : region.id === 'cloudspire_ridge'
                ? 1.12
                : 1.0
      const bScale = 0.65 + brightness * 0.55
      const targetSun = (isRaining ? 1.0 : 2.1 * sunRegionScale) * bScale
      sunLightRef.current.intensity += (targetSun - sunLightRef.current.intensity) * lerpAlpha
      const targetSunHex = isRaining
        ? '#9dbcd4'
        : region.id === 'forgotten_ruins'
          ? '#ffebb8'
          : region.id === 'cloudspire_ridge'
            ? '#fff1d6'
            : '#ffe4b8'
      blendSkyColorRef.current.set(targetSunHex)
      sunLightRef.current.color.lerp(blendSkyColorRef.current, lerpAlpha)
    }
  })

  const fogColor = isRaining ? '#2f3d3b' : '#55615a'
  const bMult = THREE.MathUtils.clamp(brightness, 0.7, 1.6) / 1.15

  const { fireflySprite, mistSprite, leafSprite, skyMaterial } = useMemo(() => {
    const fSprite = createSoftCircleTexture('rgba(210,255,232,1)', 'rgba(110,231,183,0.45)', 64)
    const mSprite = createSoftCircleTexture('rgba(220,238,228,0.65)', 'rgba(167,196,181,0.18)', 64)
    const lSprite = createSoftCircleTexture('rgba(255,220,180,0.95)', 'rgba(180,100,20,0.55)', 32)
    const sMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#33454c') },
        uHorizon: { value: new THREE.Color('#7d857a') },
        uGlowColor: { value: new THREE.Color('#d9b98a') },
        uSunDir: { value: new THREE.Vector3(0.55, 0.36, 0.38).normalize() },
        uRain: SHARED_SKY_RAIN,
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGlowColor;
        uniform vec3 uSunDir;
        uniform float uRain;
        varying vec3 vDir;

        float skyHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.12);
          return fract(p.x * p.y);
        }

        float skyNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
            mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;
          float t = smoothstep(-0.08, 0.56, h);
          vec3 col = mix(uHorizon, uZenith, t);

          // Atmospheric horizon mist band + warm golden-hour Mie scattering
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float horizonBand = exp(-abs(h) * 6.5);
          float mieGlow = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 96.0) * 0.65;
          col += uGlowColor * (mieGlow + horizonBand * 0.14) * (1.0 - uRain * 0.72);

          // Soft procedural high-altitude cloud wisps
          if (h > 0.02) {
            vec2 cloudUv = dir.xz / (h + 0.18) * 1.35;
            float c1 = skyNoise(cloudUv);
            float c2 = skyNoise(cloudUv * 2.15 + vec2(3.7, 1.9));
            float cloud = smoothstep(0.52, 0.84, c1 * 0.65 + c2 * 0.35) * smoothstep(0.02, 0.24, h);
            vec3 cloudCol = mix(uHorizon * 1.18, uGlowColor * 1.05, pow(sunDot, 4.0) * 0.65);
            col = mix(col, cloudCol, cloud * (0.28 + uRain * 0.12));
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
    return { fireflySprite: fSprite, mistSprite: mSprite, leafSprite: lSprite, skyMaterial: sMat }
  }, [])

  useEffect(() => {
    // Grounded slate-to-haze sky (was a saturated green dome). Horizon matches the
    // aerial haze so the far tree line dissolves into sky rather than a hard edge.
    skyMaterial.uniforms.uHorizon.value.set(isRaining ? '#3c4847' : '#7d857a')
    skyMaterial.uniforms.uZenith.value.set(isRaining ? '#1c2628' : '#33454c')
    skyMaterial.uniforms.uGlowColor.value.set(isRaining ? '#62838c' : '#d9b98a')
    SHARED_SKY_RAIN.value = isRaining ? 1.0 : 0.0
  }, [isRaining, skyMaterial])

  return (
    <group name="forest-atmosphere">
      <color ref={bgColorRef} attach="background" args={[fogColor]} />
      <fog ref={fogRef} attach="fog" args={[fogColor, preset.fogNear * 0.42, preset.fogFar]} />

      {/* Soft Woodland Twilight Sky Dome centered around camera inside far plane */}
      <mesh ref={skyDomeRef} scale={[240, 240, 240]} frustumCulled={false}>
        <sphereGeometry args={[1, 20, 12]} />
        <primitive object={skyMaterial} attach="material" />
      </mesh>

      {/* Real Poly Haven CC0 Forest HDRI IBL Lighting */}
      {preset.id !== 'low' && (
        <Environment
          files="/assets/env/forest_slope_1k.hdr"
          environmentIntensity={(isRaining ? 0.34 : 0.58) * bMult}
        />
      )}

      {/* Forest Canopy Bounce Illumination */}
      <hemisphereLight
        ref={hemiLightRef}
        args={[
          isRaining ? '#7c9eb2' : '#c4d0cf',
          '#30291f',
          (isRaining ? 0.58 : 0.78) * bMult,
        ]}
      />

      {/* Directional Filtered Sunlight Casting Real Leaf & Canopy Shadows */}
      <directionalLight
        ref={sunLightRef}
        color={isRaining ? '#9dbcd4' : '#ffe4b8'}
        intensity={(isRaining ? 1.0 : 2.1) * bMult}
        castShadow={preset.shadowsEnabled}
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
        shadow-camera-near={8}
        shadow-camera-far={130}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />

      <directionalLight
        ref={thunderLightRef}
        position={[-40, 80, -30]}
        color="#bae6fd"
        intensity={0}
      />

      {/* Soft Canopy Sunbeam Shafts High Above Clearings */}
      {preset.sunRaysEnabled && !isRaining && (
        <group name="volumetric-sun-shafts">
          {[
            [-75, -90],
            [-40, -104],
            [25, -75],
          ].map(([sx, sz], i) => {
            const sy = getTerrainHeight3D(sx, sz)
            return (
              <mesh
                key={i}
                position={[sx, sy + 16, sz]}
                rotation={[0.25, 0.4, 0.22]}
              >
                <coneGeometry args={[4.5, 22, 12, 1, true]} />
                <meshBasicMaterial
                  color="#fef3c7"
                  transparent
                  opacity={0.015}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            )
          })}
        </group>
      )}

      {/* Living Fireflies / Spores */}
      <points ref={fireflyRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[fireflyData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={fireflySprite}
          color="#e8e2c4"
          size={0.16}
          transparent
          opacity={0.5}
          alphaTest={0.01}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Moving Ground Woodland Mist Clouds */}
      <points ref={mistRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[mistData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={mistSprite}
          color="#a7c4b5"
          size={3.6}
          transparent
          opacity={0.08}
          alphaTest={0.01}
          depthWrite={false}
        />
      </points>

      {/* Fluttering Falling Forest Leaves */}
      <points ref={leafRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[leafData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={leafSprite}
          color="#8a6a3e"
          size={0.18}
          transparent
          opacity={0.85}
          alphaTest={0.02}
          depthWrite={false}
        />
      </points>

      {isRaining && (
        <points ref={rainRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[rainData.pos, 3]} />
          </bufferGeometry>
          <pointsMaterial
            map={fireflySprite}
            color="#93c5fd"
            size={0.14}
            transparent
            opacity={0.62}
            alphaTest={0.02}
            depthWrite={false}
          />
        </points>
      )}

      {preset.wildlifeEnabled && (
        <ForestWildlifeLayer
          playerPosRef={playerPosRef}
          castWildlifeShadows={preset.shadowsEnabled && preset.id !== 'medium'}
        />
      )}

      {preset.postProcessing && (
        <EffectComposer multisampling={0}>
          <>
            {preset.aoEnabled && <N8AO aoRadius={2.4} intensity={1.6} distanceFalloff={0.8} halfRes />}
            {preset.bloomEnabled && (
              // Calmer bloom: only true emissives (flame, lantern, sun glints) exceed the threshold.
              <Bloom mipmapBlur luminanceThreshold={1.2} luminanceSmoothing={0.2} intensity={0.22} />
            )}
            {/* Colour grade: merged into the same effect pass as the vignette (no extra
                full-screen pass). Slight foliage desaturation and a gentle contrast curve. */}
            <HueSaturation saturation={-0.12} />
            <BrightnessContrast brightness={0} contrast={0.07} />
            <Vignette eskil={false} offset={0.3} darkness={0.46} />
          </>
        </EffectComposer>
      )}
    </group>
  )
})

export default ForestAtmosphere
