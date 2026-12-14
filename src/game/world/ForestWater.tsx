import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import {
  AQUEDUCT_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  getCloudspireStreamWaypoints3D,
  getForgottenChannelWaypoints3D,
  getShadowStreamWaypoints3D,
  getStreamWaterHeight3D,
  getStreamWaypoints3D,
  getTerrainHeight3D,
  RESERVOIR_POS_3D,
  SHADOW_CAVE_POS_3D,
  SKYFALL_CASCADE_POS_3D,
  SUNKEN_GATE_POS_3D,
  WATERFALL_BASIN_POS_3D,
} from '../engine/WorldCoords.ts'
import type { GraphicsPresetConfig } from '../settings/GraphicsSettings.ts'

interface ForestWaterProps {
  preset: GraphicsPresetConfig
  restoredSiteIds: string[]
  playerPosRef?: React.MutableRefObject<THREE.Vector3>
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

const SHARED_WATER_TIME = { value: 0 }

interface WaterUniformSet {
  uFlowSpeed: { value: number }
  uRestored: { value: number }
  uReflect: { value: number }
  uDeepColor: { value: THREE.Color }
  uShallowColor: { value: THREE.Color }
}

function makeUniformSet(flowSpeed: number): WaterUniformSet {
  return {
    uFlowSpeed: { value: flowSpeed },
    uRestored: { value: 0.0 },
    uReflect: { value: 1.0 },
    uDeepColor: { value: new THREE.Color('#082c32') },
    uShallowColor: { value: new THREE.Color('#135256') },
  }
}

const SHARED_WATER_UNIFORMS = {
  river: makeUniformSet(0.85),
  aqueduct: makeUniformSet(2.2),
  reservoir: makeUniformSet(0.35),
}

function syncWaterUniformSet(
  set: WaterUniformSet,
  flowSpeed: number,
  isRestored: boolean,
  reflectStrength: number
) {
  set.uFlowSpeed.value = flowSpeed
  set.uRestored.value = isRestored ? 1.0 : 0.0
  set.uReflect.value = reflectStrength
  set.uDeepColor.value.set(isRestored ? '#064e56' : '#082c32')
  set.uShallowColor.value.set(isRestored ? '#1a8584' : '#135256')
}

/**
 * Generates an animated GLSL water ShaderMaterial featuring:
 * - Directional current flow along river UVs
 * - Multi-octave procedural ripples & specular sun glints
 * - Shallow-to-deep aquamarine/emerald depth color gradient
 * - Animated white foam crests along riverbanks and waterfalls
 * - Dynamic intensification when ancient hydraulic structures are restored
 */
function createAnimatedWaterMaterial(sharedSet: WaterUniformSet): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // Visual pass: water now takes part in scene fog (atmospheric perspective).
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: SHARED_WATER_TIME,
      uFlowSpeed: sharedSet.uFlowSpeed,
      uRestored: sharedSet.uRestored,
      uReflect: sharedSet.uReflect,
      uDeepColor: sharedSet.uDeepColor,
      uShallowColor: sharedSet.uShallowColor,
      uFoamColor: { value: new THREE.Color('#c9d6d2') },
      uSunDir: { value: new THREE.Vector3(0.55, 0.75, 0.35).normalize() },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uFlowSpeed;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      #include <fog_pars_vertex>

      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 1.4 + uTime * 2.2 * uFlowSpeed) * cos(pos.z * 1.2 - uTime * 1.9 * uFlowSpeed);
        pos.y += wave * 0.04;
        vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = viewMatrix * worldPosition;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFlowSpeed;
      uniform float uRestored;
      uniform float uReflect;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform vec3 uSunDir;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      #include <fog_pars_fragment>

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // Bank distance: vUv.x = 0.5 at river center, 0/1 at shores
        float edgeDist = abs(vUv.x - 0.5) * 2.0;
        float depthFactor = 1.0 - smoothstep(0.0, 0.92, edgeDist);

        // Two-layer scrolling surface ripple normal perturbation
        vec2 uv1 = vec2(vUv.x * 4.0, vUv.y * 28.0 - uTime * 0.65 * uFlowSpeed);
        vec2 uv2 = vec2(vUv.x * 6.5 + 0.5, vUv.y * 42.0 - uTime * 0.95 * uFlowSpeed);
        float n1 = noise(uv1);
        float n2 = noise(uv2);
        float ripple = (n1 * 0.6 + n2 * 0.4);

        // Perturbed normal for crisp skylight reflection & sun glints
        vec3 rippleNormal = normalize(vec3((n1 - 0.5) * 0.42, 1.0, (n2 - 0.5) * 0.42));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, rippleNormal), 0.0), 3.0);

        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(rippleNormal, halfVec), 0.0), 84.0) * (0.5 + uReflect * 0.72);
        vec3 reflDir = reflect(-viewDir, rippleNormal);
        float sunRefl = pow(max(dot(reflDir, uSunDir), 0.0), 5.0);

        vec3 baseCol = mix(uShallowColor, uDeepColor, depthFactor);
        // Visual pass: sky reflection matched to the slate/haze sky (was a cyan sheen that made
        // the river read as an opaque milky band at grazing angles).
        vec3 skyTint = mix(vec3(0.44, 0.52, 0.52), vec3(0.88, 0.76, 0.58), sunRefl) * fresnel * (0.22 + uReflect * 0.3);

        // Shoreline & rapid water foam
        float shoreFoam = smoothstep(0.8, 0.98, edgeDist + (ripple - 0.5) * 0.2);
        float rapidStreaks = smoothstep(0.74, 0.92, ripple) * (0.25 + uRestored * 0.4);
        float foam = clamp(shoreFoam * 0.5 + rapidStreaks, 0.0, 1.0);

        // Subtle cyan bioluminescence accent on restored magic hydraulic flow
        vec3 magicAccent = vec3(0.0, 0.85, 0.95) * (ripple * 0.14 * uRestored);

        vec3 col = baseCol + skyTint + vec3(1.0, 0.92, 0.76) * spec + magicAccent;
        col = mix(col, uFoamColor, foam * 0.75);

        float alpha = mix(0.42, 0.86, depthFactor) + foam * 0.2;
        gl_FragColor = vec4(col, clamp(alpha * (1.0 - smoothstep(0.92, 1.0, edgeDist)), 0.0, 0.92));
        #include <fog_fragment>
      }
    `,
  })
}

const ForestWater = memo(function ForestWater({ preset, restoredSiteIds, playerPosRef }: ForestWaterProps) {
  const gateRestored = restoredSiteIds.includes('site_sunken_gate')
  const aqueductRestored = restoredSiteIds.includes('site_whispering_aqueduct')
  const reservoirRestored = restoredSiteIds.includes('site_silent_reservoir')

  // River speed increases dramatically once the Sunken Water Gate unlocks forest flow!
  const riverFlowSpeed = gateRestored ? 1.8 : 0.85
  const reflectPower = preset.waterReflections ? 1.0 : 0.25

  const riverMaterial = useMemo(
    () => createAnimatedWaterMaterial(SHARED_WATER_UNIFORMS.river),
    []
  )
  const aqueductWaterMat = useMemo(
    () => createAnimatedWaterMaterial(SHARED_WATER_UNIFORMS.aqueduct),
    []
  )
  const reservoirWaterMat = useMemo(
    () => createAnimatedWaterMaterial(SHARED_WATER_UNIFORMS.reservoir),
    []
  )

  // Update shared uniform buffers in place (zero shader recompile when puzzles restore ruins)
  useEffect(() => {
    syncWaterUniformSet(SHARED_WATER_UNIFORMS.river, riverFlowSpeed, gateRestored, reflectPower)
    syncWaterUniformSet(SHARED_WATER_UNIFORMS.aqueduct, 2.2, aqueductRestored, reflectPower)
    syncWaterUniformSet(
      SHARED_WATER_UNIFORMS.reservoir,
      reservoirRestored ? 1.5 : 0.35,
      reservoirRestored,
      reflectPower
    )
  }, [riverFlowSpeed, gateRestored, aqueductRestored, reservoirRestored, reflectPower])

  const buildRiverRibbonGeometry = (
    waypoints: { x: number; z: number; halfWidth: number }[],
    steps: number,
    yExtraOffset = 0
  ) => {
    const curve = new THREE.CatmullRomCurve3(
      waypoints.map((w) => new THREE.Vector3(w.x, getStreamWaterHeight3D(w.x, w.z) + yExtraOffset, w.z))
    )
    const positions: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const pt = curve.getPoint(t)
      const tan = curve.getTangent(t).normalize()
      const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize()

      const wIdx = Math.min(waypoints.length - 1, Math.floor(t * (waypoints.length - 1)))
      const halfW = waypoints[wIdx].halfWidth * 0.94
      const waterY = getStreamWaterHeight3D(pt.x, pt.z) + yExtraOffset

      const leftPt = pt.clone().addScaledVector(right, -halfW)
      const rightPt = pt.clone().addScaledVector(right, halfW)

      positions.push(leftPt.x, waterY, leftPt.z)
      positions.push(rightPt.x, waterY, rightPt.z)

      uvs.push(0, t)
      uvs.push(1, t)

      if (i < steps) {
        const base = i * 2
        indices.push(base, base + 2, base + 1)
        indices.push(base + 1, base + 2, base + 3)
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }

  // Construct curved river ribbon geometry cleanly matching carved terrain stream bed
  const riverGeometry = useMemo(
    () => buildRiverRibbonGeometry(getStreamWaypoints3D(), 160),
    []
  )

  // Stage 4A: Shadow Thicket Ravine Tributary Stream (tucked cleanly into carved ravine bed)
  const shadowStreamGeom = useMemo(
    () => buildRiverRibbonGeometry(getShadowStreamWaypoints3D(), 72, -1.55),
    []
  )

  // Stage 4B: Forgotten Ruins Temple of Currents Water Channel
  const forgottenChannelGeom = useMemo(
    () => buildRiverRibbonGeometry(getForgottenChannelWaypoints3D(), 48, -0.45),
    []
  )

  // Stage 4C: Cloudspire Ridge Skyfall Stream flowing beneath Bridge of Winds
  const cloudspireStreamGeom = useMemo(
    () => buildRiverRibbonGeometry(getCloudspireStreamWaypoints3D(), 60, -2.45),
    []
  )

  // Animated waterfall curtain particles ref
  const waterfallFoamRef = useRef<THREE.Points | null>(null)
  const cascadeMistRef = useRef<THREE.Points | null>(null)
  const particleTickRef = useRef(0)
  const foamData = useMemo(() => {
    const count = 90
    const pos = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (seededUnit(i * 3 + 1) - 0.5) * 3.6
      pos[i * 3 + 1] = seededUnit(i * 3 + 2) * 5.2
      pos[i * 3 + 2] = (seededUnit(i * 3 + 3) - 0.5) * 1.6
      seeds[i] = seededUnit(i * 3 + 4) * Math.PI * 2
    }
    return { count, pos, seeds }
  }, [])

  const cascadeMistData = useMemo(() => {
    const count = 75
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (seededUnit(i * 5 + 11) - 0.5) * 10.0
      pos[i * 3 + 1] = seededUnit(i * 5 + 12) * 4.2
      pos[i * 3 + 2] = (seededUnit(i * 5 + 13) - 0.5) * 10.0
    }
    return { count, pos }
  }, [])

  useEffect(() => {
    return () => {
      riverGeometry.dispose()
      riverMaterial.dispose()
      aqueductWaterMat.dispose()
      reservoirWaterMat.dispose()
    }
  }, [riverGeometry, riverMaterial, aqueductWaterMat, reservoirWaterMat])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    SHARED_WATER_TIME.value = t

    particleTickRef.current = (particleTickRef.current + 1) & 1
    if (particleTickRef.current !== 0) return

    const px = playerPosRef?.current.x ?? 0
    const pz = playerPosRef?.current.z ?? 0

    if (
      waterfallFoamRef.current &&
      aqueductRestored &&
      Math.hypot(AQUEDUCT_POS_3D.x - px, AQUEDUCT_POS_3D.z - pz) <= 85
    ) {
      const attr = waterfallFoamRef.current.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < foamData.count; i++) {
        arr[i * 3 + 1] -= 0.18
        if (arr[i * 3 + 1] < 0.1) {
          arr[i * 3 + 1] = 5.2 + Math.random() * 0.6
          arr[i * 3] = (Math.random() - 0.5) * 3.4
        }
      }
      attr.needsUpdate = true
    }
    if (
      cascadeMistRef.current &&
      Math.hypot(WATERFALL_BASIN_POS_3D.x - px, WATERFALL_BASIN_POS_3D.z - pz) <= 95
    ) {
      const attr = cascadeMistRef.current.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < cascadeMistData.count; i++) {
        arr[i * 3 + 1] += 0.05
        if (arr[i * 3 + 1] > 4.2) {
          arr[i * 3 + 1] = 0.05
          arr[i * 3] = (Math.random() - 0.5) * 9.0
          arr[i * 3 + 2] = (Math.random() - 0.5) * 9.0
        }
      }
      attr.needsUpdate = true
    }
  })

  return (
    <group name="forest-water-system">
      {/* Main Forest River */}
      <mesh geometry={riverGeometry} material={riverMaterial} name="forest-main-river" />

      {/* Sunken Gate Submerged Basin Pool (rises visibly when gate is unlocked!) */}
      <mesh
        position={[SUNKEN_GATE_POS_3D.x, gateRestored ? 0.55 : 0.18, SUNKEN_GATE_POS_3D.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={riverMaterial}
      >
        <circleGeometry args={[7.4, 32]} />
      </mesh>

      {/* Whispering Aqueduct Skyway Flume Stream & Cascading Waterfall (flows on restore!) */}
      {aqueductRestored && (
        <group position={[AQUEDUCT_POS_3D.x, 4.5, AQUEDUCT_POS_3D.z]}>
          {/* Elevated rushing water inside aqueduct trough */}
          <mesh position={[0, 3.85, 0]} rotation={[-Math.PI / 2, 0, 0]} material={aqueductWaterMat}>
            <planeGeometry args={[2.2, 18, 4, 24]} />
          </mesh>
          {/* Vertical waterfall cascade pouring into lower valley pool */}
          <mesh position={[0, 1.3, 8.9]} rotation={[0.12, 0, 0]} material={aqueductWaterMat}>
            <planeGeometry args={[2.2, 5.2, 4, 16]} />
          </mesh>
          {/* Waterfall mist spray & plunge pool */}
          <mesh position={[0, -0.95, 10.2]} rotation={[-Math.PI / 2, 0, 0]} material={aqueductWaterMat}>
            <circleGeometry args={[5.5, 28]} />
          </mesh>
          <points ref={waterfallFoamRef} position={[0, -1.0, 9.2]}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[foamData.pos, 3]}
              />
            </bufferGeometry>
            <pointsMaterial color="#e0f2fe" size={0.28} transparent opacity={0.75} />
          </points>
        </group>
      )}

      {/* Silent Reservoir Subterranean Cistern Basin */}
      <mesh
        position={[
          RESERVOIR_POS_3D.x,
          reservoirRestored ? 0.72 : -0.15,
          RESERVOIR_POS_3D.z,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={reservoirWaterMat}
      >
        <circleGeometry args={[8.8, 36]} />
      </mesh>

      {/* Stage 2 Showcase: Emerald Cascade Waterfall & Drowned Valley Plunge Pool */}
      <group position={[WATERFALL_BASIN_POS_3D.x, 0, WATERFALL_BASIN_POS_3D.z]} name="showcase-emerald-cascade">
        {/* Upper Cliff Spillway Lip (x = 160 -> 157.5) */}
        <mesh position={[7.2, 11.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={aqueductWaterMat}>
          <planeGeometry args={[5.5, 9.0, 4, 8]} />
        </mesh>
        {/* Main Sheer Waterfall Curtain in front of cliff face (x = 157.5 -> 153.2, y = 11.2 -> -0.5) */}
        <group position={[3.6, 5.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh rotation={[-0.32, 0, 0]} material={aqueductWaterMat}>
            <planeGeometry args={[8.8, 12.6, 6, 20]} />
          </mesh>
        </group>
        {/* Secondary Side Cascade */}
        <group position={[3.2, 4.4, -5.2]} rotation={[0, -Math.PI / 2 + 0.16, 0]}>
          <mesh rotation={[-0.35, 0, 0]} material={aqueductWaterMat}>
            <planeGeometry args={[3.6, 10.6, 4, 16]} />
          </mesh>
        </group>
        {/* Glowing Turquoise Plunge Pool */}
        <mesh position={[-0.5, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} material={riverMaterial}>
          <circleGeometry args={[12.8, 32]} />
        </mesh>
        {/* Swirling White Plunge Foam Crest */}
        <mesh position={[1.4, -0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.0, 5.8, 24]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.52} depthWrite={false} />
        </mesh>
        {/* Rising Waterfall Mist Particles */}
        <points ref={cascadeMistRef} position={[1.0, -0.2, 0]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[cascadeMistData.pos, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#e0f2fe" size={0.55} transparent opacity={0.34} depthWrite={false} />
        </points>
        {/* Tributary Channel Flowing Flat West Toward Valley River */}
        <mesh position={[-22, -0.56, 7.5]} rotation={[-Math.PI / 2, 0, 0.24]} material={riverMaterial}>
          <planeGeometry args={[44, 6.4, 16, 6]} />
        </mesh>
      </group>

      {/* Stage 3C: Flooded Settlement Lagoon & Drowned Valley Outlet */}
      <group
        position={[
          FLOODED_SETTLEMENT_POS_3D.x,
          getTerrainHeight3D(FLOODED_SETTLEMENT_POS_3D.x, FLOODED_SETTLEMENT_POS_3D.z) + 0.12,
          FLOODED_SETTLEMENT_POS_3D.z,
        ]}
        name="drowned-settlement-lagoon"
      >
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={riverMaterial}>
          <circleGeometry args={[21.5, 36]} />
        </mesh>
        <mesh position={[-22, 0.05, -28]} rotation={[-Math.PI / 2, 0, -0.75]} material={riverMaterial}>
          <planeGeometry args={[52, 8.2, 18, 6]} />
        </mesh>
      </group>

      {/* Stage 4A: Shadow Thicket Ravine Stream, Aqueduct Flume & Cave Spring */}
      <mesh geometry={shadowStreamGeom} material={riverMaterial} name="shadow-thicket-stream" />
      {/* Stage 4B: Temple of Currents Ancient Water Channel */}
      <mesh geometry={forgottenChannelGeom} material={riverMaterial} name="forgotten-currents-channel" />

      {/* Stage 4C: Cloudspire Ridge Skyfall Cascade Waterfall, Plunge Pool & Stream */}
      <mesh geometry={cloudspireStreamGeom} material={riverMaterial} name="cloudspire-mountain-stream" />
      <group
        position={[
          SKYFALL_CASCADE_POS_3D.x,
          getTerrainHeight3D(SKYFALL_CASCADE_POS_3D.x, SKYFALL_CASCADE_POS_3D.z),
          SKYFALL_CASCADE_POS_3D.z,
        ]}
        name="cloudspire-skyfall-cascade"
      >
        <mesh position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]} material={riverMaterial}>
          <circleGeometry args={[9.8, 32]} />
        </mesh>
        <mesh position={[0, 5.8, -7.8]} rotation={[0.24, 0, 0]} material={aqueductWaterMat}>
          <planeGeometry args={[7.4, 12.6, 8, 16]} />
        </mesh>
      </group>
      <mesh
        position={[
          AQUEDUCT_POS_3D.x,
          getTerrainHeight3D(AQUEDUCT_POS_3D.x, AQUEDUCT_POS_3D.z) + 3.93,
          AQUEDUCT_POS_3D.z,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={riverMaterial}
        name="whispering-aqueduct-flume-water"
      >
        <planeGeometry args={[2.3, 27.5, 4, 16]} />
      </mesh>
      <mesh
        position={[
          SHADOW_CAVE_POS_3D.x,
          getTerrainHeight3D(SHADOW_CAVE_POS_3D.x, SHADOW_CAVE_POS_3D.z) + 0.14,
          SHADOW_CAVE_POS_3D.z + 2.5,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={riverMaterial}
        name="shadow-cave-spring-pool"
      >
        <circleGeometry args={[3.4, 20]} />
      </mesh>
      <mesh
        position={[
          BLACKWATER_BASIN_POS_3D.x,
          0.12,
          BLACKWATER_BASIN_POS_3D.z,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={riverMaterial}
        name="blackwater-basin-pool"
      >
        <circleGeometry args={[14.8, 32]} />
      </mesh>
    </group>
  )
})

export default ForestWater
