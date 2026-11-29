import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ForestRegion } from '../../game/forestData'
import { FOREST_REGIONS } from '../../game/forestData'
import { Camera2D } from '../../game/engine/camera'
import { resolveMovement } from '../../game/engine/collision'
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
import { getActiveQuest, getDistanceToQuest } from '../../game/quests/questManager'
import QuestJournal from '../quest/QuestJournal'
import MissionDossierDrawer from './MissionDossierDrawer'
import WorldHUD from './WorldHUD'
import './ForestWorld.css'

interface TopDownForestWorldProps {
  playerState: PlayerExplorerState
  quests: Quest[]
  activeQuestId: string | null
  onUpdatePlayerState: React.Dispatch<React.SetStateAction<PlayerExplorerState>>
  onLaunchMission: (site: ForestSite) => void
  onDiscoverQuest: (siteId: string) => void
  onSelectActiveQuest: (questId: string) => void
  onExitToMenu: () => void
  onOpenMap: () => void
}

export default function TopDownForestWorld({
  playerState,
  quests,
  activeQuestId,
  onUpdatePlayerState,
  onLaunchMission,
  onDiscoverQuest,
  onSelectActiveQuest,
  onExitToMenu,
  onOpenMap,
}: TopDownForestWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Quest Journal Modal state
  const [isJournalOpen, setIsJournalOpen] = useState(false)

  // Map obstacles & static objects (generated once)
  const mapData = useMemo(() => generateForestObstacles(), [])

  // Player position & movement physics state
  const playerRef = useRef({
    x: playerState.x || 480,
    y: playerState.y || 480,
    radius: 14,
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
  const [currentRegion, setCurrentRegion] = useState<ForestRegion | null>(FOREST_REGIONS[0])
  const currentRegionRef = useRef<ForestRegion | null>(FOREST_REGIONS[0])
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
  const activeDossierRef = useRef<ForestSite | null>(null)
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

  // Keep active dossier ref in sync
  useEffect(() => {
    activeDossierRef.current = activeDossierSite
  }, [activeDossierSite])

  useEffect(() => {
    isRainingRef.current = isRaining
  }, [isRaining])

  // Callbacks
  const handleInspect = useCallback(() => {
    if (nearbySiteRef.current) {
      setActiveDossierSite(nearbySiteRef.current)
    }
  }, [])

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
    keysRef.current[code] = true
    if (code === 'KeyE' && nearbySiteRef.current && canInteractRef.current) {
      setActiveDossierSite(nearbySiteRef.current)
    }
  }, [])

  const handleVirtualKeyUp = useCallback((code: string) => {
    keysRef.current[code] = false
  }, [])

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDossierRef.current) {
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
        if (nearbySiteRef.current && canInteractRef.current) {
          setActiveDossierSite(nearbySiteRef.current)
        }
      }

      if (e.code === 'KeyM') {
        onOpenMap()
      }

      if (e.code === 'KeyJ') {
        setIsJournalOpen((prev) => !prev)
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
  }, [onOpenMap])

  // Periodic ambient wind sounds
  useEffect(() => {
    const windTimer = setInterval(() => {
      if (!isRainingRef.current && Math.random() < 0.4) {
        playForestWindGust()
      }
    }, 18000)
    return () => clearInterval(windTimer)
  }, [])

  // Auto-dismiss discovery toast after 5 seconds
  useEffect(() => {
    if (!discoveryToast) return
    const timer = setTimeout(() => setDiscoveryToast(null), 5000)
    return () => clearTimeout(timer)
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

    const camera = new Camera2D(MAP_WIDTH, MAP_HEIGHT)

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

    // Center camera on player immediately
    camera.follow(playerRef.current, true)

    // Pre-calculate collision obstacles
    const circleColliders: CircleCollider[] = []
    const rectColliders: RectCollider[] = []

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
    rectColliders.push({
      x: CAMP_SITE.x - CAMP_SITE.tentWidth / 2,
      y: CAMP_SITE.y - CAMP_SITE.tentHeight / 2,
      width: CAMP_SITE.tentWidth,
      height: CAMP_SITE.tentHeight,
    })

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

    let animId = 0
    let lastTime = performance.now()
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
      const keys = keysRef.current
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
          MAP_WIDTH,
          MAP_HEIGHT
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

      // Rich loamy forest floor, moss carpets, ferns, fallen leaves
      drawForestGround(ctx, camera, camera.viewportWidth, camera.viewportHeight, currentTime)

      // Organic earthen trails with stepping stones
      drawForestPaths(ctx, camera)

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

      ctx.restore()

      // --- 15. PROXIMITY & DISCOVERY DETECTION ---
      let foundNearby: ForestSite | null = null
      let canAct = false

      for (const site of sitesRef.current) {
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
      for (const s of sitesRef.current) {
        if (s.status === 'restored') continue
        const d = Math.hypot(s.worldPosition.x - p.x, s.worldPosition.y - p.y)
        if (d < closestDist) {
          closestDist = d
          closestSite = s
        }
      }

      if (closestSite) {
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

      const foundRegion = FOREST_REGIONS.find(
        (r) =>
          p.x >= r.rect.x &&
          p.x <= r.rect.x + r.rect.w &&
          p.y >= r.rect.y &&
          p.y <= r.rect.y + r.rect.h
      )
      const targetRegion = foundRegion ?? FOREST_REGIONS[0]
      if (targetRegion.id !== currentRegionRef.current?.id) {
        currentRegionRef.current = targetRegion
        setCurrentRegion(targetRegion)
      }

      // Throttled distance update to active quest target
      if (activeQuest && Math.floor(currentTime * 0.005) !== Math.floor((currentTime - delta * 1000) * 0.005)) {
        const dist = getDistanceToQuest(p.x, p.y, activeQuest, sitesRef.current)
        setQuestDistance(dist)
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    const player = playerRef.current
    const onUpdate = onUpdatePlayerStateRef.current

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      onUpdate((prev) => ({
        ...prev,
        x: Math.round(player.x),
        y: Math.round(player.y),
        stamina: Math.round(player.stamina),
      }))
    }
  }, [mapData, activeQuest])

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
        currentRegion={currentRegion}
        coordinates={coordinates}
        xp={playerState.xp}
        level={playerState.level}
        relicsCount={playerState.relics.length}
        totalRelics={DISCOVERY_SITES_PHASE1.length}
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
        onOpenMap={onOpenMap}
        onOpenJournal={() => setIsJournalOpen(true)}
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

      {/* EXPLORER'S ANCIENT QUEST JOURNAL MODAL */}
      <QuestJournal
        isOpen={isJournalOpen}
        quests={quests}
        activeQuestId={activeQuestId}
        onClose={() => setIsJournalOpen(false)}
        onSelectActiveQuest={(id) => {
          onSelectActiveQuest(id)
          setIsJournalOpen(false)
        }}
      />
    </div>
  )
}
