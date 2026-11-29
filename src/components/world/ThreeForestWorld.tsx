import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  getAudioMuted,
  playAnomalyChime,
  playFootstep,
  playForestWindGust,
  playJumpSound,
  playMonsoonThunder,
  playWaterSurgeChime,
  toggleAudioMute,
} from '../../game/audioSynth'
import {
  FOREST_REGIONS,
  FOREST_SITES,
  getTerrainHeight,
  type ForestRegion,
} from '../../game/forestData'
import type { ForestSite, PlayerExplorerState } from '../../types/game'
import MissionDossierDrawer from './MissionDossierDrawer'
import WorldHUD from './WorldHUD'
import './ForestWorld.css'

interface ThreeForestWorldProps {
  playerState: PlayerExplorerState
  onUpdatePlayerState: (updater: (prev: PlayerExplorerState) => PlayerExplorerState) => void
  onLaunchMission: (site: ForestSite) => void
  onExitToMenu: () => void
  onOpenMap: () => void
}

export default function ThreeForestWorld({
  playerState,
  onUpdatePlayerState,
  onLaunchMission,
  onExitToMenu,
  onOpenMap,
}: ThreeForestWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const onUpdatePlayerStateRef = useRef(onUpdatePlayerState)

  useEffect(() => {
    onUpdatePlayerStateRef.current = onUpdatePlayerState
  }, [onUpdatePlayerState])

  // Player physics state in 3D world coordinates
  // Scale: 1 3D unit = 10 world units
  const initial3dX = (playerState.x - 1600) / 10
  const initial3dZ = (playerState.y - 1600) / 10
  const playerRef = useRef({
    x: initial3dX,
    z: initial3dZ,
    y: getTerrainHeight(playerState.x, playerState.y),
    vy: 0,
    isGrounded: true,
    rotation: 0,
    targetRotation: 0,
    isMoving: false,
    isSprinting: false,
    walkTime: 0,
    stamina: 100,
    health: 100,
  })

  // Camera Orbit angles (controlled by mouse drag or smooth follow)
  const cameraOrbitRef = useRef({
    azimuth: 0,
    elevation: 0.38,
    distance: 28,
    isDragging: false,
    prevMouseX: 0,
    prevMouseY: 0,
  })

  // Inputs
  const keysRef = useRef<Record<string, boolean>>({})

  // HUD & Game states
  const [currentRegion, setCurrentRegion] = useState<ForestRegion | null>(FOREST_REGIONS[0])
  const currentRegionRef = useRef<ForestRegion | null>(FOREST_REGIONS[0])
  const [coordinates, setCoordinates] = useState<string>('Grid α-14 · Elev 84m')
  const [nearbySite, setNearbySite] = useState<ForestSite | null>(null)
  const [canInteract, setCanInteract] = useState(false)
  const [stamina, setStamina] = useState(100)
  const [health] = useState(100)
  const [isRaining, setIsRaining] = useState(false)
  const isRainingRef = useRef(false)
  const [isAudioMuted, setIsAudioMuted] = useState(getAudioMuted())
  const [showTouchControls, setShowTouchControls] = useState(false)
  const [nearestSiteInfo, setNearestSiteInfo] = useState<{
    name: string
    distMeters: number
    directionDeg: number
  } | null>(null)

  const [activeDossierSite, setActiveDossierSite] = useState<ForestSite | null>(null)
  const activeDossierRef = useRef<ForestSite | null>(null)
  const hadInteractedRef = useRef(false)

  useEffect(() => {
    activeDossierRef.current = activeDossierSite
  }, [activeDossierSite])

  useEffect(() => {
    currentRegionRef.current = currentRegion
  }, [currentRegion])

  useEffect(() => {
    isRainingRef.current = isRaining
  }, [isRaining])

  // Audio cue on discovering a ruin
  useEffect(() => {
    if (canInteract && !hadInteractedRef.current) {
      playAnomalyChime()
      hadInteractedRef.current = true
    } else if (!canInteract) {
      hadInteractedRef.current = false
    }
  }, [canInteract])

  // Active sites mapped from completed site IDs
  const sites: ForestSite[] = FOREST_SITES.map((site) => ({
    ...site,
    status: playerState.completedSiteIds.includes(site.id) ? 'restored' : 'hidden',
  }))

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDossierSite) {
        if (e.key === 'Escape') setActiveDossierSite(null)
        return
      }

      keysRef.current[e.code] = true
      if (e.shiftKey) keysRef.current.ShiftLeft = true

      if (e.code === 'KeyR') {
        setIsRaining((prev) => {
          const next = !prev
          isRainingRef.current = next
          if (next) playMonsoonThunder()
          return next
        })
      }

      if (e.code === 'KeyE') {
        if (nearbySite && canInteract) {
          setActiveDossierSite(nearbySite)
        }
      }

      if (e.code === 'KeyM') {
        onOpenMap()
      }

      if (e.code === 'Space' && playerRef.current.isGrounded) {
        playerRef.current.vy = 0.42
        playerRef.current.isGrounded = false
        playJumpSound()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
      if (!e.shiftKey) keysRef.current.ShiftLeft = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [activeDossierSite, nearbySite, canInteract, onOpenMap])

  // Mouse orbit controls
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && !activeDossierRef.current) {
        cameraOrbitRef.current.isDragging = true
        cameraOrbitRef.current.prevMouseX = e.clientX
        cameraOrbitRef.current.prevMouseY = e.clientY
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!cameraOrbitRef.current.isDragging) return
      const deltaX = e.clientX - cameraOrbitRef.current.prevMouseX
      const deltaY = e.clientY - cameraOrbitRef.current.prevMouseY
      cameraOrbitRef.current.prevMouseX = e.clientX
      cameraOrbitRef.current.prevMouseY = e.clientY

      cameraOrbitRef.current.azimuth -= deltaX * 0.005
      cameraOrbitRef.current.elevation = Math.max(
        0.1,
        Math.min(1.2, cameraOrbitRef.current.elevation + deltaY * 0.005)
      )
    }

    const handleMouseUp = () => {
      cameraOrbitRef.current.isDragging = false
    }

    const handleWheel = (e: WheelEvent) => {
      cameraOrbitRef.current.distance = Math.max(
        12,
        Math.min(48, cameraOrbitRef.current.distance + e.deltaY * 0.03)
      )
    }

    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('wheel', handleWheel)

    return () => {
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('wheel', handleWheel)
    }
  }, [])

  // Callbacks
  const handleInspect = useCallback(() => {
    if (nearbySite) {
      setActiveDossierSite(nearbySite)
    }
  }, [nearbySite])

  const handleToggleAudio = useCallback(() => {
    const muted = toggleAudioMute()
    setIsAudioMuted(muted)
  }, [])

  const handleToggleWeather = useCallback(() => {
    setIsRaining((prev) => {
      const next = !prev
      isRainingRef.current = next
      if (next) playMonsoonThunder()
      return next
    })
  }, [])

  const handleVirtualKeyDown = useCallback(
    (code: string) => {
      keysRef.current[code] = true
      if (code === 'Space' && playerRef.current.isGrounded) {
        playerRef.current.vy = 0.42
        playerRef.current.isGrounded = false
        playJumpSound()
      }
      if (code === 'KeyE') {
        if (nearbySite && canInteract) {
          setActiveDossierSite(nearbySite)
        }
      }
    },
    [canInteract, nearbySite]
  )

  const handleVirtualKeyUp = useCallback((code: string) => {
    keysRef.current[code] = false
  }, [])

  // ========================================================
  // THREE.JS 3D PROCEDURAL FOREST ENGINE
  // ========================================================
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    // 1. Scene & Deep Atmospheric Fog
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0a1610')
    const fog = new THREE.FogExp2('#142a1e', 0.007)
    scene.fog = fog

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.5,
      1200
    )

    // 3. Renderer with cinematic soft shadows
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    container.appendChild(renderer.domElement)

    // 4. Lighting (Moody Sunlight Filtering Through Canopies)
    const hemiLight = new THREE.HemisphereLight('#cbe7d3', '#0a160f', 0.6)
    scene.add(hemiLight)

    const sunLight = new THREE.DirectionalLight('#e6f4ea', 1.35)
    sunLight.position.set(120, 240, 100)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.width = 2048
    sunLight.shadow.mapSize.height = 2048
    sunLight.shadow.camera.near = 10
    sunLight.shadow.camera.far = 600
    sunLight.shadow.camera.left = -160
    sunLight.shadow.camera.right = 160
    sunLight.shadow.camera.top = 160
    sunLight.shadow.camera.bottom = -160
    sunLight.shadow.bias = -0.0004
    scene.add(sunLight)

    // Deep ambient night-blue fill
    const fillLight = new THREE.DirectionalLight('#1d3557', 0.4)
    fillLight.position.set(-100, 60, -100)
    scene.add(fillLight)

    // ========================================================
    // 5. PROCEDURAL NATURAL TERRAIN (Rolling Hills & Valleys)
    // ========================================================
    const terrainSize = 360
    const terrainSegs = 140
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs)
    terrainGeo.rotateX(-Math.PI / 2)

    // Displace vertices with natural terrain elevation
    const posAttr = terrainGeo.attributes.position
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i)
      const vz = posAttr.getZ(i)
      const worldX = vx * 10 + 1600
      const worldZ = vz * 10 + 1600
      const height = getTerrainHeight(worldX, worldZ)
      posAttr.setY(i, height)
    }
    terrainGeo.computeVertexNormals()

    const terrainMat = new THREE.MeshStandardMaterial({
      color: '#1b3826',
      roughness: 0.9,
      metalness: 0.05,
      flatShading: false,
    })
    const terrain = new THREE.Mesh(terrainGeo, terrainMat)
    terrain.receiveShadow = true
    scene.add(terrain)

    // ========================================================
    // 6. WINDING FOREST STREAM / RIVER
    // ========================================================
    const riverGeo = new THREE.PlaneGeometry(36, 360, 16, 80)
    riverGeo.rotateX(-Math.PI / 2)
    const riverPos = riverGeo.attributes.position
    for (let i = 0; i < riverPos.count; i++) {
      const rx = riverPos.getX(i)
      const rz = riverPos.getZ(i)
      const curveX = Math.sin(rz * 0.04) * 12 - 70
      riverPos.setX(i, rx + curveX)
      riverPos.setY(i, -1.8 + Math.sin(rz * 0.1) * 0.2)
    }
    riverGeo.computeVertexNormals()

    const riverMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.15,
      metalness: 0.6,
      transparent: true,
      opacity: 0.88,
    })
    const river = new THREE.Mesh(riverGeo, riverMat)
    scene.add(river)

    // ========================================================
    // 7. INSTANCED MESH: MASSIVE ANCIENT TREES (800+ Trees)
    // ========================================================
    // Trunk & Foliage compound instancing
    const treeCount = 850
    const trunkGeo = new THREE.CylinderGeometry(0.5, 0.9, 14, 8)
    trunkGeo.translate(0, 7, 0)
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#2b1b11', roughness: 0.95 })
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount)
    trunkMesh.castShadow = true
    trunkMesh.receiveShadow = true

    // Foliage 1 (Tall Conifer Pine Layers)
    const pineGeo = new THREE.ConeGeometry(4.2, 12, 8)
    pineGeo.translate(0, 16, 0)
    const pineMat = new THREE.MeshStandardMaterial({ color: '#132e1d', roughness: 0.85 })
    const pineMesh = new THREE.InstancedMesh(pineGeo, pineMat, treeCount)
    pineMesh.castShadow = true
    pineMesh.receiveShadow = true

    const dummy = new THREE.Object3D()
    const treePositions: [number, number, number][] = []

    for (let i = 0; i < treeCount; i++) {
      // Procedural distribution avoiding central river
      const angle = (i / treeCount) * Math.PI * 2 * 14
      const dist = 16 + Math.sqrt(i / treeCount) * 155
      const tx = Math.cos(angle) * dist + (Math.sin(i * 9) * 12)
      const tz = Math.sin(angle) * dist + (Math.cos(i * 7) * 12)

      const worldX = tx * 10 + 1600
      const worldZ = tz * 10 + 1600
      const ty = getTerrainHeight(worldX, worldZ)

      const scaleY = 1.0 + ((i * 137) % 50) / 40
      const scaleXZ = 0.9 + ((i * 251) % 40) / 40

      dummy.position.set(tx, ty, tz)
      dummy.scale.set(scaleXZ, scaleY, scaleXZ)
      dummy.rotation.y = (i * 47) % Math.PI
      dummy.updateMatrix()

      trunkMesh.setMatrixAt(i, dummy.matrix)
      pineMesh.setMatrixAt(i, dummy.matrix)
      treePositions.push([tx, ty, tz])
    }
    trunkMesh.instanceMatrix.needsUpdate = true
    pineMesh.instanceMatrix.needsUpdate = true
    scene.add(trunkMesh)
    scene.add(pineMesh)

    // ========================================================
    // 8. INSTANCED MESH: FERNS & MOSS-COVERED BOULDERS
    // ========================================================
    const rockCount = 420
    const rockGeo = new THREE.DodecahedronGeometry(1.4, 1)
    const rockMat = new THREE.MeshStandardMaterial({ color: '#334139', roughness: 0.9 })
    const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount)
    rockMesh.castShadow = true
    rockMesh.receiveShadow = true

    for (let i = 0; i < rockCount; i++) {
      const rx = (Math.sin(i * 13.7) * 150) + (Math.cos(i * 23.1) * 20)
      const rz = (Math.cos(i * 19.3) * 150) + (Math.sin(i * 31.4) * 20)
      const ry = getTerrainHeight(rx * 10 + 1600, rz * 10 + 1600) + 0.4

      dummy.position.set(rx, ry, rz)
      dummy.scale.set(
        0.8 + ((i * 19) % 30) / 20,
        0.5 + ((i * 37) % 30) / 25,
        0.8 + ((i * 53) % 30) / 20
      )
      dummy.rotation.set((i * 11) % Math.PI, (i * 29) % Math.PI, 0)
      dummy.updateMatrix()
      rockMesh.setMatrixAt(i, dummy.matrix)
    }
    rockMesh.instanceMatrix.needsUpdate = true
    scene.add(rockMesh)

    // ========================================================
    // 9. ANCIENT HYDRAULIC RUINS & SANCTUARIES
    // ========================================================
    const siteObjects: { group: THREE.Group; light: THREE.PointLight; rune: THREE.Mesh }[] = []

    for (const site of sites) {
      const siteGroup = new THREE.Group()
      const worldX = (site.worldPosition.x - 1600) / 10
      const worldZ = (site.worldPosition.y - 1600) / 10
      const groundY = getTerrainHeight(site.worldPosition.x, site.worldPosition.y)
      siteGroup.position.set(worldX, groundY, worldZ)

      const isRestored = site.status === 'restored'

      // Megalithic Stone Plinth
      const stoneMat = new THREE.MeshStandardMaterial({
        color: isRestored ? '#1e3a2b' : '#1f2937',
        roughness: 0.7,
      })
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.8, 16), stoneMat)
      plinth.position.y = 0.4
      plinth.receiveShadow = true
      plinth.castShadow = true
      siteGroup.add(plinth)

      // Surrounding Overgrown Ancient Stone Pillars
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const pAng = (pIdx * Math.PI) / 2 + Math.PI / 4
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.5, 0.7), stoneMat)
        col.position.set(Math.cos(pAng) * 3.4, 2.25, Math.sin(pAng) * 3.4)
        col.castShadow = true
        siteGroup.add(col)
      }

      // Ancient Stone Archway Beam
      const beamMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 })
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 1.2), beamMat)
      beam.position.set(0, 4.6, 0)
      siteGroup.add(beam)

      // Holographic Hydraulic Energy Ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: isRestored ? '#34d399' : '#00f2fe',
        wireframe: true,
      })
      const ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 4.4, 24), ringMat)
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.82
      siteGroup.add(ring)

      // Floating Ancient Water Relic Rune
      const relicMat = new THREE.MeshStandardMaterial({
        color: isRestored ? '#6ee7b7' : '#00f2fe',
        emissive: isRestored ? '#059669' : '#0284c7',
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.2,
      })
      const relicMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), relicMat)
      relicMesh.position.y = 3.2
      siteGroup.add(relicMesh)

      // PointLight with pulsing crystal water glow
      const pLight = new THREE.PointLight(isRestored ? '#10b981' : '#00f2fe', 2.4, 24)
      pLight.position.set(0, 3.2, 0)
      siteGroup.add(pLight)

      scene.add(siteGroup)
      siteObjects.push({ group: siteGroup, light: pLight, rune: relicMesh })
    }

    // ========================================================
    // 10. ABANDONED SCOUT CAMP (Region 1 The Verdant Woods)
    // ========================================================
    const campGroup = new THREE.Group()
    const campX = (700 - 1600) / 10
    const campZ = (700 - 1600) / 10
    campGroup.position.set(campX, getTerrainHeight(700, 700), campZ)

    // Canvas Tent
    const tentMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
    const tent = new THREE.Mesh(new THREE.ConeGeometry(3.5, 3.0, 4), tentMat)
    tent.position.set(-6, 1.5, -4)
    tent.rotation.y = Math.PI / 4
    tent.castShadow = true
    campGroup.add(tent)

    // Campfire ring
    const campfireStone = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.2, 8, 12),
      new THREE.MeshStandardMaterial({ color: '#4b5563' })
    )
    campfireStone.rotation.x = Math.PI / 2
    campfireStone.position.set(0, 0.2, 0)
    campGroup.add(campfireStone)

    // Burning ember glow
    const fireLight = new THREE.PointLight('#f97316', 1.8, 14)
    fireLight.position.set(0, 0.8, 0)
    campGroup.add(fireLight)

    scene.add(campGroup)

    // ========================================================
    // 11. ATMOSPHERIC PARTICLES: FIREFLIES & SPORES
    // ========================================================
    const fireflyCount = 180
    const fireflyGeo = new THREE.BufferGeometry()
    const fireflyPositions = new Float32Array(fireflyCount * 3)
    const fireflySeeds = new Float32Array(fireflyCount)

    for (let i = 0; i < fireflyCount; i++) {
      fireflyPositions[i * 3] = (Math.random() - 0.5) * 260
      fireflyPositions[i * 3 + 1] = Math.random() * 16 + 1
      fireflyPositions[i * 3 + 2] = (Math.random() - 0.5) * 260
      fireflySeeds[i] = Math.random() * Math.PI * 2
    }
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3))
    const fireflyMat = new THREE.PointsMaterial({
      color: '#34d399',
      size: 0.6,
      transparent: true,
      opacity: 0.85,
    })
    const fireflySystem = new THREE.Points(fireflyGeo, fireflyMat)
    scene.add(fireflySystem)

    // Rain Particle System
    const rainCount = 500
    const rainGeo = new THREE.BufferGeometry()
    const rainPositions = new Float32Array(rainCount * 3)
    const rainVelocities = new Float32Array(rainCount)

    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 280
      rainPositions[i * 3 + 1] = Math.random() * 35 + 2
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 280
      rainVelocities[i] = 40 + Math.random() * 25
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3))
    const rainMat = new THREE.PointsMaterial({
      color: '#93c5fd',
      size: 0.35,
      transparent: true,
      opacity: 0.75,
    })
    const rainSystem = new THREE.Points(rainGeo, rainMat)
    rainSystem.visible = false
    scene.add(rainSystem)

    // ========================================================
    // 12. 3D PLAYABLE EXPLORER CHARACTER (Articulated Wilderness Gear)
    // ========================================================
    const characterGroup = new THREE.Group()
    characterGroup.position.set(playerRef.current.x, playerRef.current.y, playerRef.current.z)

    // Torso (Dark wilderness explorer tunic)
    const tunicMat = new THREE.MeshStandardMaterial({ color: '#1c2826', roughness: 0.6 })
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.55), tunicMat)
    torso.position.y = 1.6
    torso.castShadow = true
    characterGroup.add(torso)

    // Bioluminescent Hydrologic Crystal Amulet on Chest
    const amuletMat = new THREE.MeshBasicMaterial({ color: '#00f2fe' })
    const amulet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), amuletMat)
    amulet.position.set(0, 1.75, 0.3)
    characterGroup.add(amulet)

    // Head
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e0ac69', roughness: 0.6 })
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), skinMat)
    head.position.y = 2.45
    head.castShadow = true
    characterGroup.add(head)

    // Explorer Hood / Cowl
    const cowlMat = new THREE.MeshStandardMaterial({ color: '#0f1715', roughness: 0.8 })
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.62), cowlMat)
    cowl.position.y = 2.75
    characterGroup.add(cowl)

    // Backpack
    const packMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.35), packMat)
    pack.position.set(0, 1.6, -0.4)
    pack.castShadow = true
    characterGroup.add(pack)

    // Limbs
    const limbMat = new THREE.MeshStandardMaterial({ color: '#16201e', roughness: 0.7 })

    // Left Arm Pivot & Limb
    const leftArmGroup = new THREE.Group()
    leftArmGroup.position.set(-0.6, 2.05, 0)
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 0.26), limbMat)
    leftArm.position.y = -0.45
    leftArm.castShadow = true
    leftArmGroup.add(leftArm)
    characterGroup.add(leftArmGroup)

    // Right Arm Pivot & Limb
    const rightArmGroup = new THREE.Group()
    rightArmGroup.position.set(0.6, 2.05, 0)
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 0.26), limbMat)
    rightArm.position.y = -0.45
    rightArm.castShadow = true
    rightArmGroup.add(rightArm)
    characterGroup.add(rightArmGroup)

    // Left Leg Pivot & Limb
    const leftLegGroup = new THREE.Group()
    leftLegGroup.position.set(-0.25, 1.05, 0)
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.95, 0.32), limbMat)
    leftLeg.position.y = -0.45
    leftLeg.castShadow = true
    leftLegGroup.add(leftLeg)

    const bootMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.4 })
    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.45), bootMat)
    leftBoot.position.set(0, -0.95, 0.08)
    leftLegGroup.add(leftBoot)
    characterGroup.add(leftLegGroup)

    // Right Leg Pivot & Limb
    const rightLegGroup = new THREE.Group()
    rightLegGroup.position.set(0.25, 1.05, 0)
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.95, 0.32), limbMat)
    rightLeg.position.y = -0.45
    rightLeg.castShadow = true
    rightLegGroup.add(rightLeg)

    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.45), bootMat)
    rightBoot.position.set(0, -0.95, 0.08)
    rightLegGroup.add(rightBoot)
    characterGroup.add(rightLegGroup)

    scene.add(characterGroup)

    // Window Resize
    const handleResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    // ========================================================
    // 13. 60FPS GAMEPLAY & RENDER ANIMATION LOOP
    // ========================================================
    let animId: number
    const clock = new THREE.Clock()
    let stepAudioTimer = 0
    let windAudioTimer = 0

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const delta = clock.getDelta()
      const time = clock.getElapsedTime()

      const p = playerRef.current
      const keys = keysRef.current
      const orbit = cameraOrbitRef.current

      // Stamina & Sprinting
      const wantsSprint = Boolean(keys.ShiftLeft || keys.ShiftRight)
      const canSprint = wantsSprint && p.stamina > 5
      p.isSprinting = canSprint

      if (p.isSprinting && p.isMoving) {
        p.stamina = Math.max(0, p.stamina - delta * 22)
      } else {
        p.stamina = Math.min(100, p.stamina + delta * 16)
      }
      setStamina(Math.round(p.stamina))

      const moveSpeed = (p.isSprinting ? 18.0 : 10.5) * delta

      // Movement relative to camera azimuth
      let inputX = 0
      let inputZ = 0
      if (keys.KeyW || keys.ArrowUp) inputZ -= 1
      if (keys.KeyS || keys.ArrowDown) inputZ += 1
      if (keys.KeyA || keys.ArrowLeft) inputX -= 1
      if (keys.KeyD || keys.ArrowRight) inputX += 1

      if (inputX !== 0 || inputZ !== 0) {
        const len = Math.hypot(inputX, inputZ)
        const normX = inputX / len
        const normZ = inputZ / len

        // Rotate movement vector by camera azimuth
        const worldMoveX = normX * Math.cos(orbit.azimuth) + normZ * Math.sin(orbit.azimuth)
        const worldMoveZ = -normX * Math.sin(orbit.azimuth) + normZ * Math.cos(orbit.azimuth)

        p.x += worldMoveX * moveSpeed
        p.z += worldMoveZ * moveSpeed
        p.targetRotation = Math.atan2(worldMoveX, worldMoveZ)
        p.isMoving = true
      } else {
        p.isMoving = false
      }

      // Smooth Character Turn Rotation
      const diff = p.targetRotation - p.rotation
      const normDiff = Math.atan2(Math.sin(diff), Math.cos(diff))
      p.rotation += normDiff * 12 * delta
      characterGroup.rotation.y = p.rotation

      // Natural Terrain Height & Gravity
      const world2dX = p.x * 10 + 1600
      const world2dZ = p.z * 10 + 1600
      const groundY = getTerrainHeight(world2dX, world2dZ)

      p.y += p.vy
      if (p.y > groundY) {
        p.vy -= 0.022 // gravity
        p.isGrounded = false
      } else {
        p.y = groundY
        p.vy = 0
        p.isGrounded = true
      }

      characterGroup.position.set(p.x, p.y, p.z)

      // Character Walking Limb Animation & Footstep Audio
      if (p.isMoving && p.isGrounded) {
        p.walkTime += delta * (p.isSprinting ? 16 : 10)
        leftLegGroup.rotation.x = Math.sin(p.walkTime) * 0.7
        rightLegGroup.rotation.x = -Math.sin(p.walkTime) * 0.7
        leftArmGroup.rotation.x = -Math.sin(p.walkTime) * 0.6
        rightArmGroup.rotation.x = Math.sin(p.walkTime) * 0.6

        stepAudioTimer += delta
        if (stepAudioTimer > (p.isSprinting ? 0.26 : 0.38)) {
          stepAudioTimer = 0
          playFootstep('leaves')
        }
      } else {
        leftLegGroup.rotation.x = THREE.MathUtils.lerp(leftLegGroup.rotation.x, 0, 0.15)
        rightLegGroup.rotation.x = THREE.MathUtils.lerp(rightLegGroup.rotation.x, 0, 0.15)
        leftArmGroup.rotation.x = THREE.MathUtils.lerp(leftArmGroup.rotation.x, 0, 0.15)
        rightArmGroup.rotation.x = THREE.MathUtils.lerp(rightArmGroup.rotation.x, 0, 0.15)
      }

      // Occasional atmospheric forest wind gust
      windAudioTimer += delta
      if (windAudioTimer > 12.0) {
        windAudioTimer = 0
        playForestWindGust()
      }

      // Mouse Orbit Camera Tracking
      const camX = p.x + Math.sin(orbit.azimuth) * Math.cos(orbit.elevation) * orbit.distance
      const camY = p.y + Math.sin(orbit.elevation) * orbit.distance + 2.5
      const camZ = p.z + Math.cos(orbit.azimuth) * Math.cos(orbit.elevation) * orbit.distance

      // Prevent camera from clipping through terrain
      const camTerrainY = getTerrainHeight(camX * 10 + 1600, camZ * 10 + 1600) + 2.0
      const safeCamY = Math.max(camY, camTerrainY)

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, camX, 0.08)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, safeCamY, 0.08)
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, camZ, 0.08)
      camera.lookAt(p.x, p.y + 1.8, p.z)

      // Rotate ancient floating relics & pulse lights
      siteObjects.forEach((so, idx) => {
        so.rune.rotation.y += delta * 1.5
        so.rune.rotation.x = Math.sin(time * 2 + idx) * 0.2
        so.rune.position.y = 3.2 + Math.sin(time * 3 + idx) * 0.35
        so.light.intensity = 2.2 + Math.sin(time * 4 + idx) * 0.7
      })

      // Fireflies / Spores floating turbulence
      const ffPos = fireflyGeo.attributes.position.array as Float32Array
      for (let i = 0; i < fireflyCount; i++) {
        const seed = fireflySeeds[i]
        ffPos[i * 3 + 1] += Math.sin(time * 1.5 + seed) * 0.03
        ffPos[i * 3] += Math.cos(time * 0.8 + seed) * 0.02
        ffPos[i * 3 + 2] += Math.sin(time * 0.8 + seed) * 0.02
      }
      fireflyGeo.attributes.position.needsUpdate = true

      // Rain animation
      const isRainingNow = isRainingRef.current
      rainSystem.visible = isRainingNow
      if (isRainingNow) {
        const rArr = rainGeo.attributes.position.array as Float32Array
        for (let i = 0; i < rainCount; i++) {
          rArr[i * 3 + 1] -= rainVelocities[i] * delta
          rArr[i * 3] += 3.2 * delta // wind slant
          if (rArr[i * 3 + 1] < 0) {
            rArr[i * 3 + 1] = 35
            rArr[i * 3] = (Math.random() - 0.5) * 280
            rArr[i * 3 + 2] = (Math.random() - 0.5) * 280
          }
        }
        rainGeo.attributes.position.needsUpdate = true
      }

      // Region Detection & Atmospheric Fog Interpolation
      const foundRegion = FOREST_REGIONS.find(
        (r) =>
          world2dX >= r.rect.x &&
          world2dX <= r.rect.x + r.rect.w &&
          world2dZ >= r.rect.y &&
          world2dZ <= r.rect.y + r.rect.h
      )
      setCurrentRegion(foundRegion ?? FOREST_REGIONS[0])

      if (foundRegion) {
        const targetColor = new THREE.Color(isRainingNow ? '#050c08' : foundRegion.fogColor)
        if (scene.fog && 'color' in scene.fog) {
          ;(scene.fog as THREE.FogExp2).color.lerp(targetColor, 0.03)
        }
        if (scene.background && scene.background instanceof THREE.Color) {
          scene.background.lerp(targetColor, 0.03)
        }
        fog.density = THREE.MathUtils.lerp(fog.density, isRainingNow ? 0.014 : foundRegion.fogDensity, 0.03)
      }

      // Telemetry Coordinates
      const gridX = Math.round(world2dX)
      const gridZ = Math.round(world2dZ)
      const elev = Math.round(groundY * 10 + 50)
      setCoordinates(`Grid [${gridX}, ${gridZ}] · Elev ${elev}m`)

      // Proximity to ancient sites
      let foundNearby: ForestSite | null = null
      let canAct = false

      for (const site of sites) {
        const d = Math.hypot(world2dX - site.worldPosition.x, world2dZ - site.worldPosition.y)
        if (d <= site.discoveryRadius) {
          foundNearby = site
          if (d <= site.interactionRadius) {
            canAct = true
          }
          break
        }
      }

      setNearbySite(foundNearby)
      setCanInteract(canAct)

      // Live compass calculation to nearest subterranean site
      let closestSite: ForestSite | null = null
      let closestDist = Infinity
      for (const s of sites) {
        if (s.status === 'restored') continue
        const sx = (s.worldPosition.x - 1600) / 10
        const sz = (s.worldPosition.y - 1600) / 10
        const d = Math.hypot(sx - p.x, sz - p.z) * 3.5
        if (d < closestDist) {
          closestDist = d
          closestSite = s
        }
      }
      if (closestSite) {
        const sx = (closestSite.worldPosition.x - 1600) / 10
        const sz = (closestSite.worldPosition.y - 1600) / 10
        const angleRad = Math.atan2(sx - p.x, sz - p.z)
        const angleDeg = (angleRad * 180) / Math.PI
        setNearestSiteInfo({
          name: closestSite.name,
          distMeters: Math.round(closestDist),
          directionDeg: Math.round(angleDeg),
        })
      } else {
        setNearestSiteInfo(null)
      }

      // Periodic state sync for player position
      if (p.isMoving && Math.floor(time * 4) !== Math.floor((time - delta) * 4)) {
        onUpdatePlayerStateRef.current((prev) => ({
          ...prev,
          x: Math.round(world2dX),
          y: Math.round(world2dZ),
          stamina: Math.round(p.stamina),
        }))
      }

      renderer.render(scene, camera)
    }

    animate()

    const player = playerRef.current
    const onUpdate = onUpdatePlayerStateRef.current

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()

      onUpdate((prev) => ({
        ...prev,
        x: Math.round(player.x * 10 + 1600),
        y: Math.round(player.z * 10 + 1600),
        stamina: Math.round(player.stamina),
      }))
    }
  }, [sites])

  return (
    <div className="forest-world-container">
      {/* 3D WEBGL FOREST VIEWPORT */}
      <div ref={mountRef} className="forest-canvas" style={{ width: '100%', height: '100%' }} />

      {/* TOP & BOTTOM WILDERNESS HUD */}
      <WorldHUD
        currentRegion={currentRegion}
        coordinates={coordinates}
        xp={playerState.xp}
        level={playerState.level}
        relicsCount={playerState.relics.length}
        totalRelics={FOREST_SITES.length}
        nearbySite={nearbySite}
        canInteract={canInteract}
        isRaining={isRaining}
        stamina={stamina}
        health={health}
        nearestSiteInfo={nearestSiteInfo}
        isAudioMuted={isAudioMuted}
        onToggleAudio={handleToggleAudio}
        onToggleWeather={handleToggleWeather}
        onInspectSite={handleInspect}
        onExitToMenu={onExitToMenu}
        onOpenMap={onOpenMap}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
        onVirtualKeyDown={handleVirtualKeyDown}
        onVirtualKeyUp={handleVirtualKeyUp}
      />

      {/* CONTEXTUAL ANCIENT EXPEDITION MISSION DOSSIER */}
      <MissionDossierDrawer
        site={activeDossierSite}
        isOpen={Boolean(activeDossierSite)}
        onClose={() => setActiveDossierSite(null)}
        onAcceptMission={(site) => {
          setActiveDossierSite(null)
          playWaterSurgeChime()
          onLaunchMission(site)
        }}
      />
    </div>
  )
}
