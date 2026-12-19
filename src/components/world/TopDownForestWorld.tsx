import { cancelGameTask, gameFrame, gameInterval, gameNow, gameTimeout } from '../../game/expeditionClock'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getRegionAt3D, type WorldRegionConfig } from '../../game/world/worldRegions'
import { to3DCoords, WORLD_SCALE_2D_TO_3D } from '../../game/engine/WorldCoords'
import { Camera2D } from '../../game/engine/camera'
import { resolveMovement, testCircleRect } from '../../game/engine/collision'
import type { CircleCollider, RectCollider, SporeParticle } from '../../game/engine/types'
import {
  CAMP_SITE,
  DISCOVERY_SITES_PHASE1,
  generateForestObstacles,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../../game/engine/forestMap'
import {
  drawForestGround,
  drawForestPaths,
  drawForestRiver,
  drawCampsite,
  drawAncientSites,
  drawRocks,
  drawTreeTrunksAndRoots,
  drawExplorerCharacter,
  drawTreeCanopies,
  drawAtmosphereAndLighting,
  drawBioluminescentSpores,
  drawRainParticles,
} from '../../game/engine/forestRenderer'
import {
  getAudioMuted,
  playAnomalyChime,
  playFootstep,
  playForestWindGust,
  playMonsoonThunder,
  playWaterSurgeChime,
  toggleAudioMute,
} from '../../game/audioSynth'
import type { ForestSite, PlayerExplorerState } from '../../types/game'
import type { Quest } from '../../game/quests/questTypes'
import type { StoryProgressState } from '../../game/story/storyTypes'
import { getActiveQuest, getDistanceToQuest } from '../../game/quests/questManager'
import QuestJournal from '../quest/QuestJournal'
import MissionDossierDrawer from './MissionDossierDrawer'
import WorldHUD from './WorldHUD'
import ThresholdRouteMap from './ThresholdRouteMap'
import type { ThresholdProgress, ThresholdStation } from '../../game/threshold/thresholdProgress'
import { CHAPTER5_LEAD, SOUTHERN_LEAD } from '../../game/threshold/thresholdProgress'
import {
  FOREST_APPROACH_POINT, fromThresholdMap, getThresholdAction, getThresholdStation, getThresholdTargets,
  LOCAL_HEIGHT, LOCAL_SCALE, LOCAL_WIDTH, thresholdSpawn, THRESHOLD_STATIONS, toThresholdMap,
} from '../../game/threshold/thresholdWorld'
import {
  drawSouthernApproach, drawThresholdMap, isOnSouthernApproach, THRESHOLD_POOL_COLLIDERS, THRESHOLD_STONE_COLLIDERS, THRESHOLD_TREE_COLLIDERS,
} from '../../game/threshold/thresholdMap2D'
import './ForestWorld.css'

interface TopDownForestWorldProps {
  threshold?: ThresholdProgress
  southernTarget?: 'catacombs' | 'sanctuary'
  southernObjective?: string
  thresholdPanelOpen?: boolean
  onThresholdStation?: (station: ThresholdStation) => void
  onReplaySentinel?: () => void
  playerState: PlayerExplorerState
  quests: Quest[]
  activeQuestId: string | null
  storyState: StoryProgressState
  getMissionLockReason: (locationId: number) => string | null
  onUpdatePlayerState: React.Dispatch<React.SetStateAction<PlayerExplorerState>>
  onLaunchMission: (site: ForestSite) => void
  onDiscoverQuest: (siteId: string) => void
  onSelectActiveQuest: (questId: string) => void
  onExitToMenu: () => void
  onOpenMap: () => void
  onSwitchTo3D: () => void
  rendererNotice?: string
  canRetry3D: boolean
}

export default function TopDownForestWorld({
  playerState,
  threshold,
  southernTarget,
  southernObjective,
  thresholdPanelOpen,
  onThresholdStation,
  onReplaySentinel,
  quests,
  activeQuestId,
  storyState,
  getMissionLockReason,
  onUpdatePlayerState,
  onLaunchMission,
  onDiscoverQuest,
  onSelectActiveQuest,
  onExitToMenu,
  onOpenMap,
  onSwitchTo3D,
  rendererNotice,
  canRetry3D,
}: TopDownForestWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Quest Journal Modal state
  const [isJournalOpen, setIsJournalOpen] = useState(false)
  const [routeMapPlayer, setRouteMapPlayer] = useState<{ x: number; y: number } | null>(null)

  const localRoute = threshold?.inRoute === true
  const thresholdRef = useRef(threshold)
  const [nearStation, setNearStation] = useState<ThresholdStation | null>(null)
  const nearStationRef = useRef<ThresholdStation | null>(null)
  useEffect(() => { thresholdRef.current = threshold }, [threshold])
  const localStart = localRoute ? thresholdSpawn(threshold.checkpoint, '2d') : playerState

  // Map obstacles & static objects (generated once)
  const approachOpen = Boolean(threshold)
  const mapData = useMemo(() => {
    const map = generateForestObstacles()
    if (!approachOpen || localRoute) return map
    return {
      ...map,
      trees: map.trees.filter((tree) => !isOnSouthernApproach(tree.x, tree.y, tree.trunkRadius)),
      rocks: map.rocks.filter((rock) => !isOnSouthernApproach(rock.x, rock.y, rock.radius)),
    }
  }, [approachOpen, localRoute])

  // Player position & movement physics state
  const playerRef = useRef({
    x: localStart.x,
    y: localStart.y,
    radius: localRoute ? 11 : 14,
    facingAngle: 0,
    targetAngle: 0,
    walkCycle: 0,
    isMoving: false,
    isSprinting: false,
    stamina: playerState.stamina ?? 100,
  })

  // Inputs
  const keysRef = useRef<Record<string, boolean>>({})

  // HUD & Game states
  // The six canonical regions (worldRegions.ts), looked up through the shared 2D→3D conversion, so the
  // 2D HUD names the same region as the 3D world at the same place.
  const [currentRegion, setCurrentRegion] = useState<WorldRegionConfig | null>(null)
  const currentRegionRef = useRef<WorldRegionConfig | null>(null)
  const [coordinates, setCoordinates] = useState<string>('Grid α-14 · Elev 84m')
  const [nearbySite, setNearbySite] = useState<ForestSite | null>(null)
  const [canInteract, setCanInteract] = useState(false)
  const [stamina, setStamina] = useState(playerState.stamina ?? 100)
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

  // Discovery notification toast
  const [discoveryToast, setDiscoveryToast] = useState<{ name: string; title: string } | null>(null)

  // Mission Dossier
  const [activeDossierSite, setActiveDossierSite] = useState<ForestSite | null>(null)
  const controlsLocked = Boolean(activeDossierSite) || isJournalOpen || Boolean(routeMapPlayer) || thresholdPanelOpen
  const controlsLockedRef = useRef(controlsLocked)
  const nearbySiteRef = useRef<ForestSite | null>(null)
  const canInteractRef = useRef(false)
  const discoveredSiteIdsRef = useRef<Set<string>>(new Set(playerState.completedSiteIds))

  // Refs for change detection & throttle
  const nearbySiteIdRef = useRef<string | null>(null)
  const lastStaminaRef = useRef(100)
  const lastGridRef = useRef({ x: 0, z: 0 })
  const lastCompassRef = useRef<{ name: string; dist: number; dir: number } | null>(null)
  const lastFootstepTimeRef = useRef(0)
  const onUpdatePlayerStateRef = useRef(onUpdatePlayerState)
  useEffect(() => {
    onUpdatePlayerStateRef.current = onUpdatePlayerState
  }, [onUpdatePlayerState])

  const onDiscoverQuestRef = useRef(onDiscoverQuest)
  useEffect(() => {
    onDiscoverQuestRef.current = onDiscoverQuest
  }, [onDiscoverQuest])

  // Active quest state derived from Quest System
  const activeQuest = useMemo(
    () => getActiveQuest(quests, activeQuestId),
    [quests, activeQuestId]
  )
  const [questDistance, setQuestDistance] = useState<number | null>(null)

  // Active sites with completed status
  const sites = useMemo(
    () =>
      DISCOVERY_SITES_PHASE1.map((site) => ({
        ...site,
        status: (playerState.completedSiteIds.includes(site.id) ? 'restored' : 'hidden') as
          | 'restored'
          | 'hidden',
      })),
    [playerState.completedSiteIds]
  )
  const sitesRef = useRef(sites)
  useEffect(() => {
    sitesRef.current = sites
  }, [sites])

  useEffect(() => {
    controlsLockedRef.current = controlsLocked
    if (controlsLocked) keysRef.current = {}
  }, [controlsLocked])

  useEffect(() => {
    isRainingRef.current = isRaining
  }, [isRaining])

  // Callbacks
  const handleInspect = useCallback(() => {
    if (controlsLockedRef.current) return
    if (nearStationRef.current) onThresholdStation?.(nearStationRef.current)
    else if (canInteractRef.current && nearbySiteRef.current) setActiveDossierSite(nearbySiteRef.current)
  }, [onThresholdStation])

  const handleSwitchTo3D = () => {
    const { x, y, stamina } = playerRef.current
    if (!localRoute) {
      onUpdatePlayerState((prev) => ({ ...prev, x: Math.round(x), y: Math.round(y), stamina: Math.round(stamina) }))
    }
    onSwitchTo3D()
  }

  const handleOpenMap = useCallback(() => {
    if (localRoute) setRouteMapPlayer({ x: playerRef.current.x, y: playerRef.current.y })
    else onOpenMap()
  }, [localRoute, onOpenMap])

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

  const handleVirtualKeyDown = useCallback((code: string) => {
    if (controlsLockedRef.current) return
    if (code === 'KeyE') handleInspect()
    else keysRef.current[code] = true
  }, [handleInspect])

  const handleVirtualKeyUp = useCallback((code: string) => {
    keysRef.current[code] = false
  }, [])

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (controlsLockedRef.current || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      keysRef.current[e.code] = true
      if (e.shiftKey) keysRef.current.ShiftLeft = true
      if (e.repeat) return

      if (e.code === 'KeyR') {
        setIsRaining((prev) => {
          const next = !prev
          isRainingRef.current = next
          if (next) playMonsoonThunder()
          return next
        })
      }

      if (e.code === 'KeyE') handleInspect()

      if (e.code === 'KeyM') {
        handleOpenMap()
      }

      if (e.code === 'KeyJ') {
        setIsJournalOpen(true)
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
      if (!e.shiftKey) keysRef.current.ShiftLeft = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    const clearKeys = () => {
      keysRef.current = {}
      const { x, y, stamina } = playerRef.current
      if (!localRoute) onUpdatePlayerStateRef.current(prev => ({ ...prev, x: Math.round(x), y: Math.round(y), stamina: Math.round(stamina) }))
    }
    window.addEventListener('blur', clearKeys)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [handleOpenMap, handleInspect, localRoute])

  // Periodic ambient wind sounds
  useEffect(() => {
    const windTimer = gameInterval(() => {
      if (!isRainingRef.current && Math.random() < 0.4) {
        playForestWindGust()
      }
    }, 18000)
    return () => cancelGameTask(windTimer)
  }, [])

  // Auto-dismiss discovery toast after 5 seconds
  useEffect(() => {
    if (!discoveryToast) return
    const timer = gameTimeout(() => setDiscoveryToast(null), 5000)
    return () => cancelGameTask(timer)
  }, [discoveryToast])

  // ========================================================
  // TOP-DOWN CANVAS RENDERING & GAME LOOP
  // ========================================================
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const worldWidth = localRoute ? LOCAL_WIDTH : MAP_WIDTH
    const worldHeight = localRoute ? LOCAL_HEIGHT : MAP_HEIGHT
    const camera = new Camera2D(worldWidth, worldHeight)

    const ZOOM = 1.55

    // Resize canvas to match display size
    const handleResize = () => {
      if (!container || !canvas) return
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      canvas.width = width
      canvas.height = height
      camera.resize(width / ZOOM, height / ZOOM)
    }

    handleResize()
    window.addEventListener('resize', handleResize)

    // Pre-calculate collision obstacles
    const circleColliders: CircleCollider[] = []
    const rectColliders: RectCollider[] = []

    const startingPlayer = playerRef.current
    if (localRoute) {
      circleColliders.push(...THRESHOLD_STONE_COLLIDERS, ...THRESHOLD_TREE_COLLIDERS)
      rectColliders.push(...THRESHOLD_POOL_COLLIDERS)
    } else {
      // Tree trunks
      for (const tree of mapData.trees) {
        circleColliders.push({
          x: tree.x,
          y: tree.y,
          radius: tree.trunkRadius,
        })
      }

      // Rocks
      for (const rock of mapData.rocks) {
        circleColliders.push({
          x: rock.x,
          y: rock.y,
          radius: rock.radius,
        })
      }

      // Campsite tent obstacle
      const campTent = {
        x: CAMP_SITE.x - CAMP_SITE.tentWidth / 2,
        y: CAMP_SITE.y - CAMP_SITE.tentHeight / 2,
        width: CAMP_SITE.tentWidth,
        height: CAMP_SITE.tentHeight,
      }
      rectColliders.push(campTent)

      // Fresh and legacy 2D positions can be inside the tent.
      if (testCircleRect(startingPlayer, campTent)) {
        startingPlayer.y = Math.floor(campTent.y - startingPlayer.radius) - 2
      }

      // Campfire ring
      circleColliders.push({
        x: CAMP_SITE.x + 40,
        y: CAMP_SITE.y + 40,
        radius: CAMP_SITE.fireRadius,
      })

      // Discovery Site stone pillar obstacles
      for (const site of DISCOVERY_SITES_PHASE1) {
        const sx = site.worldPosition.x
        const sy = site.worldPosition.y
        // 4 stone pillars per site
        circleColliders.push(
          { x: sx - 32, y: sy - 32, radius: 10 },
          { x: sx + 32, y: sy - 32, radius: 10 },
          { x: sx - 32, y: sy + 32, radius: 10 },
          { x: sx + 32, y: sy + 32, radius: 10 }
        )
      }

    }
    camera.follow(startingPlayer, true)

    let animId: () => void
    let lastTime = gameNow()
    let lastPositionSync = 0
    const spores: SporeParticle[] = mapData.spores.map((s) => ({ ...s }))

    // Campfire sparks
    const fireSparks: { x: number; y: number; vx: number; vy: number; life: number }[] = []

    // Raindrop streaks
    const raindrops: { x: number; y: number; length: number; speed: number }[] = []
    for (let r = 0; r < 140; r++) {
      raindrops.push({
        x: Math.random() * (canvas.width || 800),
        y: Math.random() * (canvas.height || 600),
        length: 12 + Math.random() * 16,
        speed: 550 + Math.random() * 300,
      })
    }

    // Main animation frame loop
    const render = (currentTime: number) => {
      const delta = Math.min((currentTime - lastTime) / 1000, 0.08)
      lastTime = currentTime
      const p = playerRef.current
      const keys = controlsLockedRef.current ? {} : keysRef.current
      const isRainingNow = isRainingRef.current

      // --- 1. MOVEMENT INPUT & PHYSICS ---
      let dx = 0
      let dy = 0
      if (keys.KeyW || keys.ArrowUp) dy -= 1
      if (keys.KeyS || keys.ArrowDown) dy += 1
      if (keys.KeyA || keys.ArrowLeft) dx -= 1
      if (keys.KeyD || keys.ArrowRight) dx += 1

      const wantsSprint = Boolean(keys.ShiftLeft || keys.ShiftRight)
      const canSprint = wantsSprint && p.stamina > 5
      p.isSprinting = canSprint

      // Stamina drain / recovery
      if (p.isSprinting && (dx !== 0 || dy !== 0)) {
        p.stamina = Math.max(0, p.stamina - delta * 24)
      } else {
        p.stamina = Math.min(100, p.stamina + delta * 18)
      }

      const roundedStamina = Math.round(p.stamina)
      if (roundedStamina !== lastStaminaRef.current) {
        lastStaminaRef.current = roundedStamina
        setStamina(roundedStamina)
      }

      const baseSpeed = p.isSprinting ? 220 : 135
      const currentSpeed = baseSpeed * delta

      if (dx !== 0 || dy !== 0) {
        p.isMoving = true
        const len = Math.hypot(dx, dy)
        const moveVector = {
          x: (dx / len) * currentSpeed,
          y: (dy / len) * currentSpeed,
        }

        p.targetAngle = Math.atan2(moveVector.y, moveVector.x)
        p.walkCycle += delta * (p.isSprinting ? 14 : 9)

        // Resolve collision with smooth sliding
        const newPos = resolveMovement(
          { x: p.x, y: p.y },
          moveVector,
          p.radius,
          circleColliders,
          rectColliders,
          worldWidth,
          worldHeight
        )
        p.x = newPos.x
        p.y = newPos.y

        // Footsteps
        if (currentTime - lastFootstepTimeRef.current > (p.isSprinting ? 240 : 340)) {
          lastFootstepTimeRef.current = currentTime
          playFootstep('leaves')
        }
      } else {
        p.isMoving = false
      }

      // Smooth facing rotation
      const angleDiff = p.targetAngle - p.facingAngle
      const normDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff))
      p.facingAngle += normDiff * 0.2

      // Camera smoothly follows player
      camera.follow(p)

      // Update ambient spores position
      for (const spore of spores) {
        spore.x += spore.vx * delta
        spore.y += spore.vy * delta
        if (spore.x < 0) spore.x = MAP_WIDTH
        if (spore.x > MAP_WIDTH) spore.x = 0
        if (spore.y < 0) spore.y = MAP_HEIGHT
        if (spore.y > MAP_HEIGHT) spore.y = 0
      }

      // --- 2. RENDER FOREST EXPLORATION WORLD ---
      ctx.save()
      ctx.scale(ZOOM, ZOOM)

      const expedition = thresholdRef.current
      if (localRoute && expedition) {
        drawThresholdMap(ctx, camera, p, expedition, southernTarget)
      } else {
        // Rich loamy forest floor, moss carpets, ferns, fallen leaves
        drawForestGround(ctx, camera, camera.viewportWidth, camera.viewportHeight, currentTime)

        // Organic earthen trails with stepping stones
        drawForestPaths(ctx, camera)
        if (expedition) drawSouthernApproach(ctx, camera)

        // Flowing translucent river with ripples and stepping stone crossing
        drawForestRiver(ctx, camera, currentTime)

        // Explorer campsite with A-frame tent, supply crates, and flickering campfire
        drawCampsite(ctx, camera, CAMP_SITE, currentTime, fireSparks)

        // Ancient hydraulic sanctuary ruins (Sanctuary platform, monolith pillars, glowing runes, floating relic)
        drawAncientSites(ctx, camera, sitesRef.current, currentTime)

        // Moss-covered granite boulders
        drawRocks(ctx, camera, mapData.rocks)

        // Gnarled tree trunks and exposed root flares
        drawTreeTrunksAndRoots(ctx, camera, mapData.trees)

        // Human explorer character (stride, boots, tunic, backpack, lantern beam, cyan amulet)
        drawExplorerCharacter(ctx, camera, p)

        // Overhead leafy tree crowns (multi-lobed clouds with proximity transparency)
        drawTreeCanopies(ctx, camera, mapData.trees, p)

        // Ambient bioluminescent spores & fireflies
        drawBioluminescentSpores(ctx, camera, spores, currentTime)

        // Balanced ambient lighting, daylight sunbeams & framing vignette
        drawAtmosphereAndLighting(
          ctx,
          camera,
          camera.viewportWidth,
          camera.viewportHeight,
          p,
          sitesRef.current,
          currentTime,
          isRainingNow
        )

        // Rain weather particles
        if (isRainingNow) {
          drawRainParticles(ctx, camera.viewportWidth, camera.viewportHeight, raindrops, delta)
        }

        if (expedition && !localRoute) {
          const sign = camera.worldToScreen(FOREST_APPROACH_POINT)
          ctx.fillStyle = '#bde6bd'
          ctx.fillRect(sign.x - 11, sign.y - 9, 22, 13)
          ctx.fillStyle = '#234d36'
          ctx.fillRect(sign.x - 2, sign.y + 4, 4, 10)
          ctx.font = 'bold 12px system-ui'
          ctx.fillStyle = '#e3f4e3'
          ctx.fillText('Southern overflow', sign.x - 52, sign.y - 15)
        }
      }
      ctx.restore()

      const southernPos = localRoute ? fromThresholdMap(p.x, p.y) : null
      const station = southernPos
        ? getThresholdStation(southernPos.x, southernPos.z)
        : expedition && Math.hypot(p.x - FOREST_APPROACH_POINT.x, p.y - FOREST_APPROACH_POINT.y) < 55 ? 'approach' : null
      if (nearStationRef.current !== station) {
        nearStationRef.current = station
        setNearStation(station)
      }

      // --- 15. PROXIMITY & DISCOVERY DETECTION ---
      let foundNearby: ForestSite | null = null
      let canAct = false

      for (const site of localRoute ? [] : sitesRef.current) {
        const d = Math.hypot(p.x - site.worldPosition.x, p.y - site.worldPosition.y)
        if (d <= site.discoveryRadius) {
          foundNearby = site

          // Check if newly discovered
          if (!discoveredSiteIdsRef.current.has(site.id)) {
            discoveredSiteIdsRef.current.add(site.id)
            playAnomalyChime()
            setDiscoveryToast({ name: site.name, title: site.title })
            onDiscoverQuestRef.current(site.id)
          }

          if (d <= site.interactionRadius) {
            canAct = true
          }
          break
        }
      }

      const foundNearbyId = foundNearby ? foundNearby.id : null
      if (foundNearbyId !== nearbySiteIdRef.current || canAct !== canInteractRef.current) {
        nearbySiteIdRef.current = foundNearbyId
        canInteractRef.current = canAct
        nearbySiteRef.current = foundNearby
        setNearbySite(foundNearby)
        setCanInteract(canAct)
      }

      // --- 16. LIVE COMPASS CALCULATION ---
      let closestSite: ForestSite | null = null
      let closestDist = Infinity
      for (const s of localRoute ? [] : sitesRef.current) {
        if (s.status === 'restored') continue
        const d = Math.hypot(s.worldPosition.x - p.x, s.worldPosition.y - p.y)
        if (d < closestDist) {
          closestDist = d
          closestSite = s
        }
      }

      const target = expedition && localRoute ? getThresholdTargets(expedition, southernTarget)[0] : null
      if (target || (expedition && !expedition.completed && !expedition.entered && !localRoute &&
        Math.hypot(p.x - FOREST_APPROACH_POINT.x, p.y - FOREST_APPROACH_POINT.y) < 850)) {
        const pos = target ? THRESHOLD_STATIONS[target].position : null
        const mark = pos ? toThresholdMap(pos.x, pos.z) : FOREST_APPROACH_POINT
        const name = target ? THRESHOLD_STATIONS[target].name : 'Southern Overflow Trail'
        const dist = Math.round(Math.hypot(mark.x - p.x, mark.y - p.y) / (localRoute ? LOCAL_SCALE : 1 / WORLD_SCALE_2D_TO_3D))
        const dir = Math.round(Math.atan2(mark.x - p.x, p.y - mark.y) * 180 / Math.PI)
        if (lastCompassRef.current?.name !== name || lastCompassRef.current.dist !== dist || lastCompassRef.current.dir !== dir) {
          lastCompassRef.current = { name, dist, dir }
          setNearestSiteInfo({ name, distMeters: dist, directionDeg: dir })
        }
      } else if (closestSite) {
        const angleRad = Math.atan2(
          closestSite.worldPosition.x - p.x,
          closestSite.worldPosition.y - p.y
        )
        const angleDeg = (angleRad * 180) / Math.PI
        const distM = Math.round(closestDist)
        const dirDeg = Math.round(angleDeg)
        if (
          !lastCompassRef.current ||
          lastCompassRef.current.name !== closestSite.name ||
          Math.abs(lastCompassRef.current.dist - distM) >= 2 ||
          Math.abs(lastCompassRef.current.dir - dirDeg) >= 2
        ) {
          lastCompassRef.current = { name: closestSite.name, dist: distM, dir: dirDeg }
          setNearestSiteInfo({
            name: closestSite.name,
            distMeters: distM,
            directionDeg: dirDeg,
          })
        }
      } else if (lastCompassRef.current !== null) {
        lastCompassRef.current = null
        setNearestSiteInfo(null)
      }

      // --- 17. TELEMETRY COORDINATES & REGION ---
      const gridX = Math.round(p.x)
      const gridZ = Math.round(p.y)
      if (gridX !== lastGridRef.current.x || gridZ !== lastGridRef.current.z) {
        lastGridRef.current = { x: gridX, z: gridZ }
        setCoordinates(`Grid [${gridX}, ${gridZ}] · Top-Down`)
      }

      if (!localRoute && currentTime - lastPositionSync >= 500) {
        lastPositionSync = currentTime
        const savedStamina = Math.round(p.stamina)
        onUpdatePlayerStateRef.current((prev) => (
          prev.x === gridX && prev.y === gridZ && prev.stamina === savedStamina
            ? prev
            : { ...prev, x: gridX, y: gridZ, stamina: savedStamina }
        ))
      }

      const here = to3DCoords(p.x, p.y)
      const targetRegion = getRegionAt3D(here.x, here.z)
      if (targetRegion.id !== currentRegionRef.current?.id) {
        currentRegionRef.current = targetRegion
        setCurrentRegion(targetRegion)
      }

      // Throttled distance update to active quest target
      if (activeQuest && Math.floor(currentTime * 0.005) !== Math.floor((currentTime - delta * 1000) * 0.005)) {
        const dist = getDistanceToQuest(p.x, p.y, activeQuest, sitesRef.current)
        setQuestDistance(dist)
      }

      animId = gameFrame(render)
    }

    animId = gameFrame(render)

    const player = playerRef.current
    const onUpdate = onUpdatePlayerStateRef.current

    return () => {
      cancelGameTask(animId)
      window.removeEventListener('resize', handleResize)
      if (!localRoute) onUpdate((prev) => ({
        ...prev,
        x: Math.round(player.x),
        y: Math.round(player.y),
        stamina: Math.round(player.stamina),
      }))
    }
  }, [mapData, activeQuest, localRoute, southernTarget])

  return (
    <div ref={containerRef} className="forest-world-container">
      {/* 2D CANVAS EXPLORATION VIEWPORT */}
      <canvas ref={canvasRef} className="forest-canvas" />

      {/* DISCOVERY NOTIFICATION BANNER */}
      {discoveryToast && (
        <aside className="forest-discovery-toast" role="status" aria-live="polite">
          <div className="toast-icon">✦</div>
          <div className="toast-content">
            <span className="toast-label">NEW DISCOVERY</span>
            <strong className="toast-name">{discoveryToast.name}</strong>
            <p className="toast-desc">{discoveryToast.title}</p>
          </div>
        </aside>
      )}

      {/* TOP & BOTTOM WILDERNESS HUD */}
      <WorldHUD
        rendererNotice={rendererNotice}
        onSwitchTo3D={canRetry3D ? handleSwitchTo3D : undefined}
        currentRegion={localRoute ? {
          name: 'The Abyssal Wilds', description: 'The southern tributaries',
        } : currentRegion}
        expeditionPrompt={nearStation ? {
          name: THRESHOLD_STATIONS[nearStation].name,
          action: getThresholdAction(nearStation, localRoute),
        } : undefined}
        expeditionObjective={threshold?.completed ? southernObjective ?? CHAPTER5_LEAD : threshold && !threshold.entered ? SOUTHERN_LEAD : undefined}
        coordinates={coordinates}
        xp={playerState.xp}
        level={playerState.level}
        relicsCount={playerState.relics.length}
        totalRelics={DISCOVERY_SITES_PHASE1.length + (threshold ? 1 : 0) + (threshold?.completed ? 1 : 0)}
        nearbySite={nearbySite}
        canInteract={canInteract}
        isRaining={isRaining}
        stamina={stamina}
        health={health}
        nearestSiteInfo={nearestSiteInfo}
        activeQuest={activeQuest}
        questDistance={questDistance}
        isAudioMuted={isAudioMuted}
        onToggleAudio={handleToggleAudio}
        onToggleWeather={handleToggleWeather}
        onInspectSite={handleInspect}
        onExitToMenu={onExitToMenu}
        onOpenMap={handleOpenMap}
        onOpenJournal={() => setIsJournalOpen(true)}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
        onVirtualKeyDown={handleVirtualKeyDown}
        onVirtualKeyUp={handleVirtualKeyUp}
      />

      {routeMapPlayer && threshold && (
        <ThresholdRouteMap
          progress={threshold}
          southernTarget={southernTarget}
          player={routeMapPlayer}
          onClose={() => setRouteMapPlayer(null)}
          onOpenMap={() => { setRouteMapPlayer(null); onOpenMap() }}
        />
      )}

      {/* CONTEXTUAL ANCIENT EXPEDITION MISSION DOSSIER */}
      <MissionDossierDrawer
        site={activeDossierSite}
        isOpen={Boolean(activeDossierSite)}
        lockedReason={activeDossierSite ? getMissionLockReason(activeDossierSite.locationId) : null}
        onClose={() => setActiveDossierSite(null)}
        onAcceptMission={(site) => {
          setActiveDossierSite(null)
          playWaterSurgeChime()
          onLaunchMission(site)
        }}
      />

      {/* EXPLORER'S ANCIENT QUEST JOURNAL MODAL */}
      <QuestJournal
        isOpen={isJournalOpen}
        quests={quests}
        activeQuestId={activeQuestId}
        storyState={storyState}
        onReplaySentinel={onReplaySentinel}
        onClose={() => setIsJournalOpen(false)}
        onSelectActiveQuest={(id) => {
          onSelectActiveQuest(id)
          setIsJournalOpen(false)
        }}
      />
    </div>
  )
}
