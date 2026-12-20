import { cancelGameTask, gameInterval, gameNow, gameTimeout } from '../expeditionClock'
import { useGameDialog } from '../../components/useGameDialog'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import SceneCanvas from '../settings/SceneCanvas'
import { GraphicsError } from '../settings/graphicsSupport'
import {
  CuboidCollider,
  CylinderCollider,
  Physics,
  RigidBody,
} from '@react-three/rapier'
import {
  loadGLTFWithDecoders,
  loadPBRTextureBundle,
} from '../engine/AssetManager.ts'
import { applyStoneWeathering, ensureProjectedUVs } from '../engine/stoneWeathering'
import {
  getAudioPreferences,
  playAnomalyChime,
  playHydraulicActivationSound,
  playInscriptionSound,
  playRelicHarmonicSound,
  playStoneGateGrindSound,
  playWaterSurgeChime,
} from '../audioSynth.ts'
import { CINEMATIC_SEQUENCES } from '../cinematics/cinematicData.ts'
import { CinematicCamera, type CinematicUIState } from '../cinematics/CinematicCamera.tsx'
import {
  CinematicOverlay,
  ContextualDialogueBanner,
} from '../cinematics/CinematicOverlay.tsx'
import { CONTEXTUAL_DIALOGUES } from '../story/storyData.ts'
import type {
  CinematicId,
  ContextualDialogue,
  StoryEventId,
  StoryProgressState,
} from '../story/storyTypes.ts'
import { PlayerController } from '../player/PlayerController.tsx'
import type { CameraControlState, PlayerRuntimeState } from '../player/PlayerController.tsx'
import { ThirdPersonCamera } from '../player/ThirdPersonCamera.tsx'
import { puzzleLevels } from '../puzzleLevels.ts'
import PuzzleBoard from '../../components/puzzle/PuzzleBoard.tsx'
import QuestJournal from '../../components/quest/QuestJournal.tsx'
import SettingsModal from '../../components/world/SettingsModal.tsx'
import {
  loadGraphicsPreferences,
  saveGraphicsPreferences,
} from '../settings/GraphicsSettings.ts'
import type { UserGraphicsPreferences } from '../settings/GraphicsSettings.ts'
import type { PlayerExplorerState } from '../../types/game.ts'
import type { Quest } from '../quests/questTypes.ts'
import TempleTouchControls from './TempleTouchControls.tsx'
import './SunkenTemple.css'

interface TempleModels {
  arch: THREE.Group
  column: THREE.Group
  columnBroken: THREE.Group
  stairs: THREE.Group
  wall: THREE.Group
  bridgeCenter: THREE.Group
  basin: THREE.Group
  relic: THREE.Group
  lantern: THREE.Group
}

interface InscriptionData {
  title: string
  subtitle: string
  era: string
  translation: string[]
  insight: string
}

const INSCRIPTIONS: Record<string, InscriptionData> = {
  stela_chronicles: {
    title: 'Chronicles of the High Tide Sluice',
    subtitle: 'Epigraphical Tablet // Vestibule Arch',
    era: 'High Tide Era — Reign of the First Hydrologists',
    translation: [
      '“Carved from the living bedrock of Sylva Prima, this vaulted sluice channeled the mountain runoff through subterranean veins to nourish the Great Elder Pines during the Great Drought.”',
      '“Heed the balance of hydrostatic flow: as water breathes life into stone, so stone guides the spirit of the forest.”',
    ],
    insight: 'The ancients considered water routing both an engineering feat and a sacred biological pact with the forest.',
  },
  stela_seal: {
    title: 'The Seal of Hydrostatic Equilibrium',
    subtitle: 'Hydraulic Inscription // Central Colonnade',
    era: 'High Tide Era — Architectural Glyphs',
    translation: [
      '“The Great Water Gate remains sealed by counterweights forged of granite and lead. The gates shall answer only when the quadrant conduits unite in continuous alignment.”',
      '“Rotate the stone channel valves until the river flows unbroken from source to drain. Only then shall the counterweights yield.”',
    ],
    insight: 'Operating the central hydraulic mechanism will align the subterranean conduits and restore water flow.',
  },
  stela_sanctum: {
    title: 'Sanctuary of the Verdant Sluice',
    subtitle: 'Inner Chamber Relief // Altar of Flow',
    era: 'Archaic Tidebound Epoch',
    translation: [
      '“To the explorer who harmonizes the veins of the earth, the Verdant Sluice Talisman is bestowed.”',
      '“Its jade lattice resonates with river currents, granting safe passage through the deep aquifers of the valley.”',
    ],
    insight: 'The Verdant Sluice Talisman has been awakened, attuning your expedition to the forest river networks.',
  },
}

interface SunkenWaterGateTemple3DProps {
  playerState: PlayerExplorerState
  quests: Quest[]
  activeQuestId: string | null
  storyState?: StoryProgressState
  onTriggerStoryEvent?: (
    eventId: StoryEventId,
    payload?: { inscriptionId?: string; codexId?: string; memoryId?: string }
  ) => void
  onMarkCinematicViewed?: (cinematicId: CinematicId) => void
  onUpdatePlayerState: React.Dispatch<React.SetStateAction<PlayerExplorerState>>
  onCompleteQuest: () => void
  onReturnToForest: () => void
  onSwitchTo2D: () => void
}

/**
 * Animated flowing water channel mesh inside the temple
 */
function TempleWaterChannel({
  isRestored,
  restoreProgress,
}: {
  isRestored: boolean
  restoreProgress: number
}) {
  const leftWaterRef = useRef<THREE.Mesh | null>(null)
  const rightWaterRef = useRef<THREE.Mesh | null>(null)
  const leftFoamRef = useRef<THREE.Mesh | null>(null)
  const rightFoamRef = useRef<THREE.Mesh | null>(null)

  const waterMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#0891b2',
      emissive: '#0e7490',
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.45,
      transparent: true,
      opacity: 0.88,
    })
  }, [])

  const foamMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#a5f3fc',
      emissive: '#67e8f9',
      emissiveIntensity: 0.95,
      roughness: 0.25,
      transparent: true,
      opacity: 0.75,
    })
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const level = isRestored ? 1 : restoreProgress
    const waterY =
      THREE.MathUtils.lerp(-0.56, -0.02, level) +
      (level > 0 ? Math.sin(t * 2.8) * 0.016 : 0)
    const foamY =
      THREE.MathUtils.lerp(-0.54, 0.005, level) +
      (level > 0 ? Math.sin(t * 3.4) * 0.012 : 0)
    const foamZ = -4.0 + ((t * (level > 0 ? 2.4 : 0.35)) % 2.4)

    for (const mesh of [leftWaterRef.current, rightWaterRef.current]) {
      if (mesh) {
        mesh.position.y = waterY
        mesh.rotation.x = -Math.PI / 2
      }
    }
    for (const mesh of [leftFoamRef.current, rightFoamRef.current]) {
      if (mesh) {
        mesh.position.y = foamY
        mesh.position.z = foamZ
        mesh.rotation.x = -Math.PI / 2
      }
    }
  })

  return (
    <group name="temple-water-system">
      {/* Twin Carved Flanking Sluice Channels (x = -2.9 and x = +2.9, z: -18..+10) */}
      {[-2.9, 2.9].map((cx, idx) => (
        <group key={`sluice-channel-${cx}`}>
          <mesh
            ref={idx === 0 ? leftWaterRef : rightWaterRef}
            position={[cx, isRestored ? -0.02 : -0.56, -4.0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={waterMaterial}
          >
            <planeGeometry args={[2.3, 28, 12, 24]} />
          </mesh>
          <mesh
            ref={idx === 0 ? leftFoamRef : rightFoamRef}
            position={[cx, isRestored ? 0.005 : -0.54, -4.0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={foamMaterial}
          >
            <planeGeometry args={[1.0, 26]} />
          </mesh>
        </group>
      ))}

      {/* Subterranean Water Caustic Light Sources */}
      {(isRestored || restoreProgress > 0.2) && (
        <>
          <pointLight
            position={[-2.9, 0.85, 3.0]}
            color="#22d3ee"
            intensity={isRestored ? 3.6 : restoreProgress * 3.6}
            distance={14}
            decay={2}
          />
          <pointLight
            position={[2.9, 0.85, 3.0]}
            color="#22d3ee"
            intensity={isRestored ? 3.6 : restoreProgress * 3.6}
            distance={14}
            decay={2}
          />
          <pointLight
            position={[-2.9, 0.85, -7.0]}
            color="#22d3ee"
            intensity={isRestored ? 4.2 : restoreProgress * 4.2}
            distance={15}
            decay={2}
          />
          <pointLight
            position={[2.9, 0.85, -7.0]}
            color="#22d3ee"
            intensity={isRestored ? 4.2 : restoreProgress * 4.2}
            distance={15}
            decay={2}
          />
        </>
      )}
    </group>
  )
}

/**
 * Animated Monumental Water Gate Slab
 */
function AnimatedWaterGate({
  gateMesh,
  archMesh,
  isRestored,
  restoreProgress,
}: {
  gateMesh: THREE.Group
  archMesh: THREE.Group
  isRestored: boolean
  restoreProgress: number
}) {
  const gateGroupRef = useRef<THREE.Group | null>(null)
  const currentY = isRestored
    ? 5.8
    : THREE.MathUtils.lerp(0.0, 5.8, restoreProgress)

  useFrame(() => {
    if (gateGroupRef.current) {
      const targetY = isRestored
        ? 5.8
        : THREE.MathUtils.lerp(0.0, 5.8, restoreProgress)
      gateGroupRef.current.position.y = targetY
    }
  })

  return (
    <group position={[0, 0, -15.5]} name="monumental-water-gate">
      {/* Heavy Stone Gate Arch Portal */}
      <primitive object={archMesh} scale={[2.3, 2.3, 2.3]} position={[0, 0, 0]} />

      {/* Massive Moving Stone Gate Slab */}
      <group ref={gateGroupRef} position={[0, currentY, 0]}>
        {!isRestored && restoreProgress < 0.6 ? (
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[2.6, 2.6, 0.5]} position={[0, 2.6, 0]} />
            <primitive object={gateMesh} scale={[2.0, 2.2, 1.2]} />
          </RigidBody>
        ) : (
          <primitive object={gateMesh} scale={[2.0, 2.2, 1.2]} />
        )}
      </group>

      {/* Decorative Gate Runes & Water Conduit Sockets */}
      <mesh position={[-2.4, 2.8, 0.4]}>
        <cylinderGeometry args={[0.22, 0.22, 0.4, 8]} />
        <meshStandardMaterial
          color="#0e7490"
          emissive={isRestored ? '#10b981' : '#0891b2'}
          emissiveIntensity={isRestored ? 1.6 : 0.6}
        />
      </mesh>
      <mesh position={[2.4, 2.8, 0.4]}>
        <cylinderGeometry args={[0.22, 0.22, 0.4, 8]} />
        <meshStandardMaterial
          color="#0e7490"
          emissive={isRestored ? '#10b981' : '#0891b2'}
          emissiveIntensity={isRestored ? 1.6 : 0.6}
        />
      </mesh>
    </group>
  )
}

/**
 * Floating Rotating Verdant Sluice Talisman Relic in Inner Sanctum
 */
function InnerSanctumRelic({
  relicModel,
  isCollected,
  onExamine,
}: {
  relicModel: THREE.Group
  isCollected: boolean
  onExamine: () => void
}) {
  const relicRef = useRef<THREE.Group | null>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (relicRef.current) {
      relicRef.current.rotation.y = t * 1.2
      relicRef.current.position.y = 1.9 + Math.sin(t * 2.2) * 0.16
    }
  })

  return (
    <group position={[0, 0, 0]} name="inner-sanctum-relic-dais">
      {/* Stone Pedestal Basin with Collider */}
      <RigidBody type="fixed" colliders={false} position={[0, 0.5, 0]}>
        <CylinderCollider args={[0.5, 1.3]} position={[0, 0, 0]} />
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1.2, 1.5, 1.0, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      </RigidBody>

      {/* Floating Talisman Group */}
      <group ref={relicRef} position={[0, 1.9, 0]} onClick={onExamine}>
        <primitive object={relicModel} scale={1.8} />
        <mesh>
          <octahedronGeometry args={[0.65, 0]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={isCollected ? 1.4 : 2.4}
            roughness={0.2}
            metalness={0.6}
          />
        </mesh>
        <pointLight
          color="#34d399"
          intensity={isCollected ? 3.5 : 6.0}
          distance={12}
          decay={2}
        />
      </group>
    </group>
  )
}

export default memo(function SunkenWaterGateTemple3D({
  playerState,
  quests,
  activeQuestId,
  storyState,
  onTriggerStoryEvent,
  onMarkCinematicViewed,
  onUpdatePlayerState,
  onCompleteQuest,
  onReturnToForest,
  onSwitchTo2D,
}: SunkenWaterGateTemple3DProps) {
  const [graphicsPrefs, setGraphicsPrefs] = useState<UserGraphicsPreferences>(() =>
    loadGraphicsPreferences()
  )
  useEffect(() => {
    const sync = () => setGraphicsPrefs(loadGraphicsPreferences())
    window.addEventListener('atlas-settings', sync)
    return () => window.removeEventListener('atlas-settings', sync)
  }, [])
  const isGateRestored = playerState.completedSiteIds.includes('site_sunken_gate')

  const [models, setModels] = useState<TempleModels | null>(null)
  const [assetFailure, setAssetFailure] = useState<{ cause: unknown }>()
  const [isRestoringSequence, setIsRestoringSequence] = useState(false)
  const [restoreProgress, setRestoreProgress] = useState(isGateRestored ? 1 : 0)
  const [activeInscription, setActiveInscription] = useState<InscriptionData | null>(null)
  const [isPuzzleOpen, setIsPuzzleOpen] = useState(false)
  const [isJournalOpen, setIsJournalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [relicModalOpen, setRelicModalOpen] = useState(false)
  const replayingRef = useRef(false)
  const [activeCinematicId, setActiveCinematicId] = useState<CinematicId | null>(() =>
    storyState && !storyState.triggeredEvents.includes('temple_entered')
      ? 'temple_entrance'
      : null
  )
  const [cinematicPaused, setCinematicPaused] = useState(false)
  const [cinematicUIState, setCinematicUIState] = useState<CinematicUIState | null>(null)
  const [activeDialogue, setActiveDialogue] = useState<ContextualDialogue | null>(null)
  const audioPrefs = getAudioPreferences()
  const activeSequence = activeCinematicId ? CINEMATIC_SEQUENCES[activeCinematicId] : null
  const isCinematicActive = Boolean(activeSequence)

  useEffect(() => {
    if (!activeDialogue) return
    const timer = gameTimeout(() => setActiveDialogue(null), activeDialogue.durationMs)
    return () => cancelGameTask(timer)
  }, [activeDialogue])

  const finishCinematic = useCallback(() => {
    if (!activeCinematicId) return
    const finishedId = activeCinematicId
    setActiveCinematicId(null)
    setCinematicPaused(false)
    setCinematicUIState(null)
    const replay = replayingRef.current
    replayingRef.current = false
    // A Journal replay is presentation only: nothing recorded, no story event and no recovery card.
    if (replay) return
    onMarkCinematicViewed?.(finishedId)
    if (finishedId === 'temple_entrance') {
      onTriggerStoryEvent?.('temple_entered')
    } else if (finishedId === 'sanctum_relic_memory') {
      setRelicModalOpen(true)
    }
  }, [activeCinematicId, onMarkCinematicViewed, onTriggerStoryEvent])
  const [interactionPrompt, setInteractionPrompt] = useState<{
    text: string
    action: () => void
  } | null>(null)

  // Transition fade in/out
  const [fadeOpacity, setFadeOpacity] = useState(1)

  useEffect(() => {
    // Fade in when entering temple
    const timer = gameTimeout(() => setFadeOpacity(0), 120)
    return () => cancelGameTask(timer)
  }, [])

  // Load models once
  useEffect(() => {
    let active = true
    Promise.all([
      loadGLTFWithDecoders('/assets/models/ruins/arch.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/column.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/column_broken.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stairs.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stone_wall.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/bridge_center.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stone_basin.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/crystal_relic.glb'),
      loadGLTFWithDecoders('/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf'),
    ]).then(
      ([
        arch,
        col,
        colBroken,
        stairs,
        wall,
        bridgeCenter,
        basin,
        relic,
        lantern,
      ]) => {
        if (!active) return
        setModels({
          arch,
          column: col,
          columnBroken: colBroken,
          stairs,
          wall,
          bridgeCenter,
          basin,
          relic,
          lantern,
        })
      }
    ).catch((cause: unknown) => {
      if (active) setAssetFailure({ cause })
    })
    return () => {
      active = false
    }
  }, [])

  // PBR stone materials
  const weathering = graphicsPrefs.quality !== 'low'
  const { floorMat, wallMat, archMat } = useMemo(() => {
    const mossTex = loadPBRTextureBundle('brick_moss_001', 4)
    const wallTex = loadPBRTextureBundle('rustic_stone_wall', 3)

    const floor = new THREE.MeshStandardMaterial({
      map: mossTex.diffuse,
      normalMap: mossTex.normal,
      roughnessMap: mossTex.roughness,
      aoMap: mossTex.ao,
      aoMapIntensity: 0.9,
      color: '#cbd5e1',
      roughness: 0.85,
    })

    const wall = new THREE.MeshStandardMaterial({
      map: wallTex.diffuse,
      normalMap: wallTex.normal,
      roughnessMap: wallTex.roughness,
      aoMap: wallTex.ao,
      aoMapIntensity: 0.95,
      color: '#94a3b8',
      roughness: 0.9,
    })

    const arch = new THREE.MeshStandardMaterial({
      map: wallTex.diffuse,
      normalMap: wallTex.normal,
      roughnessMap: wallTex.roughness,
      color: '#64748b',
      roughness: 0.88,
    })

    // Phase 7: neutral weathered stone instead of slate-blue tints, plus render-only weathering.
    floor.color.set('#c2bdb1'); wall.color.set('#a29c91'); arch.color.set('#7c766c')
    if (weathering) {
      applyStoneWeathering(floor, { moss: 0.3, streaks: 0.2, macro: 0.6 })
      applyStoneWeathering(wall, { moss: 0.15, streaks: 0.7, macro: 0.6 })
      applyStoneWeathering(arch, { moss: 0.1, streaks: 0.6, macro: 0.5 })
    }
    return { floorMat: floor, wallMat: wall, archMat: arch }
  }, [weathering])

  // Cloned object tree with cohesive PBR ancient stonework materials
  const cloned = useMemo(() => {
    if (!models) return null
    const applyStone = (grp: THREE.Group, mat: THREE.Material) => {
      const c = grp.clone(true)
      c.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh
          m.geometry = ensureProjectedUVs(m.geometry)
          m.material = mat
          m.castShadow = true
          m.receiveShadow = true
        }
      })
      return c
    }
    return {
      portalArch: applyStone(models.arch, wallMat),
      gateArch: applyStone(models.arch, archMat),
      gateSlab: applyStone(models.wall, wallMat),
      grandStairs: applyStone(models.stairs, floorMat),
      basinConsole: applyStone(models.basin, floorMat),
      sanctumRelic: models.relic.clone(),
      bridgeCenter: applyStone(models.bridgeCenter, floorMat),
      columnsLeft: [0, 1, 2, 3].map((i) =>
        applyStone(i % 2 === 0 ? models.column : models.columnBroken, wallMat)
      ),
      columnsRight: [0, 1, 2, 3].map((i) =>
        applyStone(i % 2 === 1 ? models.column : models.columnBroken, wallMat)
      ),
      sanctumColumns: [0, 1, 2, 3].map(() => applyStone(models.column, wallMat)),
      lanterns: [0, 1, 2, 3, 4, 5].map(() => models.lantern.clone()),
    }
  }, [models, floorMat, wallMat, archMat])

  // Player and camera runtime state
  const runtimeRef = useRef<PlayerRuntimeState>({
    position3D: new THREE.Vector3(0, 3.4, 16.5),
    facingYaw: 0,
    horizontalSpeed: 0,
    verticalVelocity: 0,
    grounded: true,
    stamina: 100,
    isSprinting: false,
    isInspecting: false,
    inWater: false,
    bodyHandle: null,
  })

  const virtualKeysRef = useRef<Record<string, boolean>>({})
  const cameraControlRef = useRef<CameraControlState>({
    yaw: 0,
    pitch: 0.22,
    distance: 6.4,
    highAngleView: false,
  })

  const [playerCoords, setPlayerCoords] = useState('Temple Level -1 // Sluice Hall')
  const [stamina, setStamina] = useState(100)

  // Handle telemetry tick & proximity triggers
  const handleTelemetryTick = useCallback(
    (data: { x3d: number; y3d: number; z3d: number; stamina: number }) => {
      setStamina(Math.round(data.stamina))
      setPlayerCoords(`Temple L-1 · Pos [${data.x3d.toFixed(1)}, ${data.z3d.toFixed(1)}]`)

      const px = data.x3d
      const pz = data.z3d

      // 1. Exit Portal Check (at portal archway z >= 17.0)
      const dExit = Math.hypot(px - 0, pz - 17.5)
      if (pz >= 17.0 && dExit < 2.5) {
        setInteractionPrompt({
          text: 'Return to Verdant Woods [E]',
          action: () => {
            setFadeOpacity(1)
            onUpdatePlayerState((prev) => ({ ...prev, stamina: data.stamina }))
            gameTimeout(onReturnToForest, 400)
          },
        })
        return
      }

      // 2. Inscription Stela 1 (Vestibule, x: -3.8, z: 14.5)
      const dStela1 = Math.hypot(px - (-3.8), pz - 14.5)
      if (dStela1 < 3.2) {
        setInteractionPrompt({
          text: 'Read Chronicles of High Tide [E]',
          action: () => {
            playInscriptionSound()
            onTriggerStoryEvent?.('archaeological_inscription_read', {
              inscriptionId: 'stela_chronicles',
            })
            setActiveDialogue(CONTEXTUAL_DIALOGUES.inscription_read)
            setActiveInscription(INSCRIPTIONS.stela_chronicles)
          },
        })
        return
      }

      // 3. Inscription Stela 2 (Central Colonnade East Niche, x: 5.5, z: -2.0)
      const dStela2 = Math.hypot(px - 5.5, pz - (-2.0))
      if (dStela2 < 3.2) {
        setInteractionPrompt({
          text: 'Read Hydrostatic Seal Glyphs [E]',
          action: () => {
            playInscriptionSound()
            onTriggerStoryEvent?.('archaeological_inscription_read', {
              inscriptionId: 'stela_seal',
            })
            setActiveDialogue(CONTEXTUAL_DIALOGUES.inscription_read)
            setActiveInscription(INSCRIPTIONS.stela_seal)
          },
        })
        return
      }

      // 4. Hydraulic Console Dais (z: -8.0, x: 0)
      const dConsole = Math.hypot(px - 0, pz - (-8.0))
      if (dConsole < 3.8) {
        setInteractionPrompt({
          text: isGateRestored
            ? 'Re-examine Hydraulic Matrix [E]'
            : 'Operate Hydraulic Console [E]',
          action: () => {
            playHydraulicActivationSound()
            onTriggerStoryEvent?.('hydraulic_mechanism_activated')
            if (!isGateRestored) {
              setActiveDialogue(CONTEXTUAL_DIALOGUES.hydraulic_console)
            }
            setIsPuzzleOpen(true)
          },
        })
        return
      }

      // 5. Inner Sanctum Relic Dais (z: -23.5, x: 0)
      if (isGateRestored || restoreProgress > 0.8) {
        const dRelic = Math.hypot(px - 0, pz - (-23.5))
        if (dRelic < 3.8) {
          setInteractionPrompt({
            text: 'Examine Verdant Sluice Talisman [E]',
            action: () => {
              const firstMemory =
                storyState && !storyState.unlockedMemories.includes('memory_verdant_sluice')
              onTriggerStoryEvent?.('relic_collected', {
                memoryId: 'memory_verdant_sluice',
                codexId: 'relic_verdant_sluice_talisman',
              })
              if (firstMemory) {
                setActiveCinematicId('sanctum_relic_memory')
              } else {
                playRelicHarmonicSound()
                playAnomalyChime()
                setRelicModalOpen(true)
              }
            },
          })
          return
        }
      }

      setInteractionPrompt(null)
    },
    [
      isGateRestored,
      restoreProgress,
      onReturnToForest,
      onUpdatePlayerState,
      onTriggerStoryEvent,
      storyState,
    ]
  )

  // Hotkeys: [E] Interact, [J] Journal, [G] Settings, [H] Unstuck
  const puzzleDialogRef = useGameDialog(isPuzzleOpen)
  const inscriptionDialogRef = useGameDialog(Boolean(activeInscription))
  const relicDialogRef = useGameDialog(relicModalOpen)
  const modalOpen = isPuzzleOpen || Boolean(activeInscription) || relicModalOpen || isJournalOpen || isSettingsOpen

  useEffect(() => {
    if (modalOpen || isCinematicActive) virtualKeysRef.current = {}
  }, [isCinematicActive, modalOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || isCinematicActive) return
      if (modalOpen || e.repeat) return
      if (e.code === 'KeyE') interactionPrompt?.action()
      else if (e.code === 'KeyJ') setIsJournalOpen(true)
      else if (e.code === 'KeyG') setIsSettingsOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [interactionPrompt, modalOpen, isCinematicActive])

  // Handle puzzle completion
  const handlePuzzleComplete = () => {
    setIsPuzzleOpen(false)
    setIsRestoringSequence(true)
    playWaterSurgeChime()
    playStoneGateGrindSound()

    // Award quest completion & update player state (idempotent)
    onCompleteQuest()
    onTriggerStoryEvent?.('water_puzzle_solved')
    onTriggerStoryEvent?.('gate_opened')
    setActiveCinematicId('temple_restoration')
    setActiveDialogue(CONTEXTUAL_DIALOGUES.water_restored)

    // Smoothly animate water rising and gate opening over 4 seconds
    const startTime = gameNow()
    const duration = 3800

    const animTimer = gameInterval(() => {
      const elapsed = gameNow() - startTime
      const p = Math.min(1, elapsed / duration)
      setRestoreProgress(p)
      if (p >= 1) {
        cancelGameTask(animTimer)
        setIsRestoringSequence(false)
      }
    }, 40)
  }

  // Temple level for puzzle
  const templePuzzle = puzzleLevels[0] // Level 1: The Sunken Gate

  if (assetFailure) throw new GraphicsError('initialization', assetFailure)

  return (
    <div className="sunken-temple-stage" tabIndex={0} role="region" aria-label="The Sunken Water Gate">
      {/* 1. 3D WEBGL UNDERGROUND SCENE */}
      <SceneCanvas
        contentReady={Boolean(models)}
        frameloop={modalOpen ? 'demand' : 'always'}
        shadows
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: graphicsPrefs.brightness * 1.15,
        }}
        camera={{ position: [0, 5, 22], fov: 50, near: 0.1, far: 180 }}
        className="sunken-temple-canvas"
      >
        <color attach="background" args={['#080c14']} />
        <fogExp2 attach="fog" args={['#080c14', 0.016]} />

        {/* Deep Slate Ambient Light & Shaft Fill */}
        <ambientLight color="#1e293b" intensity={0.92} />
        <directionalLight
          position={[4, 18, 6]}
          color="#94a3b8"
          intensity={0.85}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <Physics gravity={[0, -18.0, 0]} timeStep={1 / 60}>
          {/* PLAYER CONTROLLER IN SUBTERRANEAN TEMPLE */}
          <PlayerController
            initialPos2D={{ x: 620, y: 550 }}
            initialPos3D={{ x: 0, y: 3.4, z: 16.5 }}
            cameraControlRef={cameraControlRef}
            runtimeRef={runtimeRef}
            virtualKeysRef={virtualKeysRef}
            controlsLocked={isCinematicActive || modalOpen}
            isUnderground={true}
            footstepType="stone"
            lanternIntensity={2.2}
            onTelemetryTick={handleTelemetryTick}
          />

          <ThirdPersonCamera
            runtimeRef={runtimeRef}
            cameraControlRef={cameraControlRef}
            controlsLocked={isCinematicActive || modalOpen}
            disabled={isCinematicActive}
            isUnderground={true}
          />

          {isCinematicActive && activeSequence && (
            <CinematicCamera
              sequence={activeSequence}
              paused={cinematicPaused}
              reducedMotion={audioPrefs.reducedMotion}
              onUIStateChange={setCinematicUIState}
              onComplete={finishCinematic}
            />
          )}

          {/* TEMPLE ARCHITECTURE & COLLIDERS */}
          {cloned && (
            <group name="temple-architecture">
              {/* Continuous Central Processional Stone Walkway (x: -1.7..+1.7, unbroken stairs-to-sanctum) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.1, -3.0]}>
                <CuboidCollider args={[1.7, 0.2, 17.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[3.4, 0.4, 35]} />
                </mesh>
              </RigidBody>

              {/* Outer Colonnade Stone Walkways Flanking Twin Sluice Channels */}
              {/* Left Outer Walkway (x: -9.5..-4.1) */}
              <RigidBody type="fixed" colliders={false} position={[-6.8, -0.1, -3.0]}>
                <CuboidCollider args={[2.7, 0.2, 17.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[5.4, 0.4, 35]} />
                </mesh>
              </RigidBody>
              {/* Right Outer Walkway (x: +4.1..+9.5) */}
              <RigidBody type="fixed" colliders={false} position={[6.8, -0.1, -3.0]}>
                <CuboidCollider args={[2.7, 0.2, 17.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[5.4, 0.4, 35]} />
                </mesh>
              </RigidBody>

              {/* Twin Carved Recessed Aqueduct Channel Beds (x = -2.9 and x = +2.9, top at y = -0.60) */}
              <RigidBody type="fixed" colliders={false} position={[-2.9, -0.75, -3.0]}>
                <CuboidCollider args={[1.2, 0.15, 17.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={archMat}>
                  <boxGeometry args={[2.4, 0.3, 35]} />
                </mesh>
              </RigidBody>
              <RigidBody type="fixed" colliders={false} position={[2.9, -0.75, -3.0]}>
                <CuboidCollider args={[1.2, 0.15, 17.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={archMat}>
                  <boxGeometry args={[2.4, 0.3, 35]} />
                </mesh>
              </RigidBody>

              {/* Low Stone Curbs Bordering Both Sluice Channels */}
              {[-4.1, -1.7, 1.7, 4.1].map((cx) => (
                <mesh
                  key={`curb-${cx}`}
                  receiveShadow
                  castShadow
                  material={wallMat}
                  position={[cx, 0.14, -4.0]}
                >
                  <boxGeometry args={[0.18, 0.12, 28]} />
                </mesh>
              ))}

              {/* Transverse Stone Bridges Across Twin Channels (Stair Plaza, Mid Hall, Console, Gate) */}
              {/* Stair Base Plaza (z: +9.5..+14.5) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.1, 12.0]}>
                <CuboidCollider args={[4.5, 0.2, 2.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[9.0, 0.4, 5.0]} />
                </mesh>
              </RigidBody>
              {/* Mid-Hall Transverse Bridge (z: -1.5..+1.5) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.04, 0]}>
                <CuboidCollider args={[4.3, 0.18, 1.4]} position={[0, 0, 0]} />
                <mesh receiveShadow castShadow material={floorMat}>
                  <boxGeometry args={[8.6, 0.36, 2.8]} />
                </mesh>
              </RigidBody>
              {/* Hydraulic Console Transverse Platform (z: -10.0..-6.0) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.1, -8.0]}>
                <CuboidCollider args={[4.3, 0.2, 2.0]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[8.6, 0.4, 4.0]} />
                </mesh>
              </RigidBody>
              {/* Water Gate Threshold & Inner Sanctum Bridge (z: -20.5..-14.5) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.1, -17.5]}>
                <CuboidCollider args={[4.3, 0.2, 3.0]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[8.6, 0.4, 6.0]} />
                </mesh>
              </RigidBody>

              {/* Upper Entrance Landing */}
              <RigidBody type="fixed" colliders={false} position={[0, 2.9, 16.5]}>
                <CuboidCollider args={[5.5, 0.2, 3.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[11, 0.4, 7]} />
                </mesh>
              </RigidBody>

              {/* Grand Descending Entrance Stairs */}
              <RigidBody type="fixed" colliders={false} position={[0, 1.6, 12.5]}>
                {/* Sloped ramp collider for smooth physical stair ascent/descent */}
                <CuboidCollider
                  args={[3.2, 0.25, 2.95]}
                  position={[0, 0, 0]}
                  rotation={[-0.54, 0, 0]}
                />
                <primitive object={cloned.grandStairs} scale={[3.4, 2.4, 2.8]} rotation={[0, 0, 0]} position={[0, -0.2, 0]} />
              </RigidBody>

              {/* Surface Entrance Portal Archway & Rear Enclosure Wall */}
              <RigidBody type="fixed" colliders={false} position={[0, 4.0, 20.0]}>
                <CuboidCollider args={[9.5, 4.4, 0.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={wallMat}>
                  <boxGeometry args={[19, 8.8, 1.0]} />
                </mesh>
              </RigidBody>
              <primitive object={cloned.portalArch} scale={[2.2, 2.2, 2.2]} position={[0, 3.0, 18.0]} />

              {/* Main Hall Side Stone Walls */}
              <RigidBody type="fixed" colliders={false} position={[-9.6, 3.8, -3.0]}>
                <CuboidCollider args={[0.5, 4.2, 22.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={wallMat}>
                  <boxGeometry args={[1.0, 8.4, 45]} />
                </mesh>
              </RigidBody>
              <RigidBody type="fixed" colliders={false} position={[9.6, 3.8, -3.0]}>
                <CuboidCollider args={[0.5, 4.2, 22.5]} position={[0, 0, 0]} />
                <mesh receiveShadow material={wallMat}>
                  <boxGeometry args={[1.0, 8.4, 45]} />
                </mesh>
              </RigidBody>

              {/* Vaulted Stone Ceiling with Collider so camera never clips outside */}
              <RigidBody type="fixed" colliders={false} position={[0, 8.2, -5.5]}>
                <CuboidCollider args={[9.75, 0.3, 25.0]} position={[0, 0, 0]} />
                <mesh material={archMat}>
                  <boxGeometry args={[19.5, 0.6, 50]} />
                </mesh>
              </RigidBody>

              {/* Colonnade Flanking Central Waterway */}
              {[-10, -4, 2, 8].map((cz, i) => (
                <group key={`col-pair-${cz}`}>
                  <RigidBody type="fixed" colliders={false} position={[-5.5, 0.1, cz]}>
                    <CylinderCollider args={[3.8, 0.7]} position={[0, 3.8, 0]} />
                    <primitive object={cloned.columnsLeft[i]} scale={[1.2, 1.3, 1.2]} />
                  </RigidBody>
                  <RigidBody type="fixed" colliders={false} position={[5.5, 0.1, cz]}>
                    <CylinderCollider args={[3.8, 0.7]} position={[0, 3.8, 0]} />
                    <primitive object={cloned.columnsRight[i]} scale={[1.2, 1.3, 1.2]} />
                  </RigidBody>
                </group>
              ))}

              {/* Elevated Hydraulic Console Dais */}
              <group position={[0, 0.05, -8.0]}>
                <RigidBody type="fixed" colliders={false}>
                  <CylinderCollider args={[0.08, 2.4]} position={[0, 0.08, 0]} />
                  <mesh receiveShadow material={floorMat} position={[0, 0.08, 0]}>
                    <cylinderGeometry args={[2.4, 2.6, 0.16, 16]} />
                  </mesh>
                </RigidBody>
                {/* Console Basin & Core */}
                <primitive object={cloned.basinConsole} scale={1.5} position={[0, 0.25, 0]} />
                <mesh position={[0, 1.6, 0]}>
                  <octahedronGeometry args={[0.35, 0]} />
                  <meshStandardMaterial
                    color={isGateRestored ? '#34d399' : '#22d3ee'}
                    emissive={isGateRestored ? '#10b981' : '#0891b2'}
                    emissiveIntensity={isGateRestored ? 2.0 : 1.1}
                    roughness={0.2}
                  />
                </mesh>
                <pointLight
                  position={[0, 2.2, 0]}
                  color={isGateRestored ? '#34d399' : '#22d3ee'}
                  intensity={3.5}
                  distance={10}
                  decay={2}
                />
              </group>

              {/* Monumental Water Gate Slab & Arch */}
              <AnimatedWaterGate
                gateMesh={cloned.gateSlab}
                archMesh={cloned.gateArch}
                isRestored={isGateRestored}
                restoreProgress={restoreProgress}
              />

              {/* Inner Sanctum Semicircular Chamber Behind Gate */}
              <group position={[0, 0, -23.5]} name="inner-sanctum-chamber">
                <RigidBody type="fixed" colliders={false} position={[0, -0.1, 0]}>
                  <CylinderCollider args={[0.2, 7.8]} position={[0, 0, 0]} />
                  <mesh receiveShadow material={floorMat}>
                    <cylinderGeometry args={[7.8, 8.0, 0.4, 24]} />
                  </mesh>
                </RigidBody>
                {/* Sanctum Rear Enclosure Walls */}
                <RigidBody type="fixed" colliders={false} position={[0, 3.8, -8.0]}>
                  <CuboidCollider args={[7.8, 4.0, 0.6]} position={[0, 0, 0]} />
                  <mesh receiveShadow material={wallMat}>
                    <boxGeometry args={[15.6, 8.0, 1.0]} />
                  </mesh>
                </RigidBody>
                <RigidBody type="fixed" colliders={false} position={[-7.8, 3.8, 0]}>
                  <CuboidCollider args={[0.6, 4.0, 7.8]} position={[0, 0, 0]} />
                  <mesh receiveShadow material={wallMat}>
                    <boxGeometry args={[1.0, 8.0, 15.6]} />
                  </mesh>
                </RigidBody>
                <RigidBody type="fixed" colliders={false} position={[7.8, 3.8, 0]}>
                  <CuboidCollider args={[0.6, 4.0, 7.8]} position={[0, 0, 0]} />
                  <mesh receiveShadow material={wallMat}>
                    <boxGeometry args={[1.0, 8.0, 15.6]} />
                  </mesh>
                </RigidBody>

                {/* Sanctum Colonnade Pillars & Warm Illumination */}
                {[
                  [-4.8, 3.0],
                  [4.8, 3.0],
                  [-4.8, -3.0],
                  [4.8, -3.0],
                ].map(([sx, sz], i) => (
                  <RigidBody key={`sanctum-col-${i}`} type="fixed" colliders={false} position={[sx, 0.1, sz]}>
                    <CylinderCollider args={[3.8, 0.65]} position={[0, 3.8, 0]} />
                    <primitive object={cloned.sanctumColumns[i]} scale={[1.1, 1.3, 1.1]} />
                  </RigidBody>
                ))}
                <pointLight position={[0, 5.8, -1.5]} color="#93c5fd" intensity={3.2} distance={18} decay={1.8} />

                {/* Inner Sanctum Talisman Relic */}
                <InnerSanctumRelic
                  relicModel={cloned.sanctumRelic}
                  isCollected={isGateRestored}
                  onExamine={() => setRelicModalOpen(true)}
                />
              </group>

              {/* Dynamic Water Canal Flow */}
              <TempleWaterChannel
                isRestored={isGateRestored}
                restoreProgress={restoreProgress}
              />

              {/* Wall Sconces & Warm Lantern Lights (Vestibule, Hall & Inner Sanctum) */}
              {[
                [-8.8, 2.8, 14.0],
                [8.8, 2.8, 14.0],
                [-8.8, 2.6, 6.0],
                [8.8, 2.6, 6.0],
                [-8.8, 2.6, -2.0],
                [8.8, 2.6, -2.0],
                [-8.8, 2.6, -10.0],
                [8.8, 2.6, -10.0],
                [-6.8, 2.8, -20.0],
                [6.8, 2.8, -20.0],
                [-6.8, 2.8, -27.0],
                [6.8, 2.8, -27.0],
              ].map(([lx, ly, lz], i) => (
                <group key={`lantern-${lx}-${lz}`} position={[lx, ly, lz]}>
                  {cloned.lanterns[i % cloned.lanterns.length] && (
                    <primitive
                      object={cloned.lanterns[i % cloned.lanterns.length]}
                      scale={1.1}
                    />
                  )}
                  <pointLight
                    color="#f59e0b"
                    intensity={3.6}
                    distance={15}
                    decay={2}
                    position={[0, 0.4, 0]}
                  />
                </group>
              ))}

              {/* Archaeological Inscription Stelae Meshes */}
              {/* Stela 1: Vestibule */}
              <group position={[-3.8, 3.2, 14.5]} rotation={[0, 0.45, 0]}>
                <mesh castShadow receiveShadow material={wallMat}>
                  <boxGeometry args={[0.9, 1.8, 0.26]} />
                </mesh>
                <mesh position={[0, 0, 0.14]}>
                  <planeGeometry args={[0.7, 1.4]} />
                  <meshStandardMaterial
                    color="#083344"
                    emissive="#06b6d4"
                    emissiveIntensity={0.8}
                    roughness={0.3}
                  />
                </mesh>
              </group>

              {/* Stela 2: Central Colonnade East */}
              <group position={[5.5, 0.5, -2.0]} rotation={[0, -0.45, 0]}>
                <mesh castShadow receiveShadow material={wallMat}>
                  <boxGeometry args={[0.9, 1.8, 0.26]} />
                </mesh>
                <mesh position={[0, 0, 0.14]}>
                  <planeGeometry args={[0.7, 1.4]} />
                  <meshStandardMaterial
                    color="#083344"
                    emissive="#06b6d4"
                    emissiveIntensity={0.8}
                    roughness={0.3}
                  />
                </mesh>
              </group>
            </group>
          )}
        </Physics>
      </SceneCanvas>

      {/* 2. IN-TEMPLE EXPEDITION HUD */}
      <header className="temple-top-hud">
        <div className="temple-title-block">
          <span className="temple-eyebrow">SUBTERRANEAN EXPEDITION // ANCIENT ARCHIVE</span>
          <h1 className="temple-title">The Sunken Water Gate</h1>
          <p className="temple-coords">{playerCoords}</p>
        </div>

        <div className="temple-status-block">
          <div className="temple-objective-badge">
            <span className="objective-icon" aria-hidden="true">◆</span>
            <div>
              <strong>
                {isGateRestored
                  ? 'Sanctum Awakened · Inner Chamber Accessible'
                  : 'Align Subterranean Conduits & Restore Flow'}
              </strong>
              <p>
                {isGateRestored
                  ? 'Explore the Inner Sanctum or return to the forest surface.'
                  : 'Operate the central hydraulic console in front of the sealed gate.'}
              </p>
            </div>
          </div>

          <div className="temple-hud-actions">
            <button
              type="button"
              className="temple-hud-btn"
              onClick={() => setIsJournalOpen(true)}
              title="Open Quest Journal [J]"
            >
              Journal [J]
            </button>
            <button
              type="button"
              className="temple-hud-btn"
              onClick={() => setIsSettingsOpen(true)}
              title="Graphics & Settings [G]"
            >
              Settings [G]
            </button>
            <button
              type="button"
              className="temple-hud-btn temple-return-btn"
              onClick={() => {
                setFadeOpacity(1)
                onUpdatePlayerState((prev) => ({ ...prev, stamina }))
                gameTimeout(onReturnToForest, 400)
              }}
              title="Return to Forest Surface"
            >
              Surface [Exit]
            </button>
          </div>
        </div>
      </header>

      {/* FLOATING CONTEXTUAL INTERACTION PROMPT */}
      {interactionPrompt && !modalOpen && !isCinematicActive && (
        <aside
          className="temple-interaction-prompt"
          role="status"
          aria-live="polite"
          onClick={interactionPrompt.action}
        >
          <span className="prompt-key">E</span>
          <span className="prompt-text">{interactionPrompt.text}</span>
        </aside>
      )}

      {/* RESTORATION SEQUENCE BANNER */}
      {isRestoringSequence && (
        <div className="temple-restoring-banner" role="status" aria-live="assertive">
          <span className="banner-icon">✦</span>
          <div>
            <h3>HYDROSTATIC EQUILIBRIUM RESTORED</h3>
            <p>Water surges through the subterranean sluice. The Great Water Gate awakens!</p>
          </div>
        </div>
      )}

      {!isCinematicActive && !modalOpen && (
        <TempleTouchControls keysRef={virtualKeysRef} />
      )}

      {/* BOTTOM CONTROLS BAR */}
      <footer className="temple-bottom-bar">
        <div className="vital-track-inline">
          <span>STA:</span>
          <div className="vital-bar">
            <div className="vital-fill" style={{ width: `${stamina}%` }} />
          </div>
        </div>
        <div className="key-hints-inline">
          <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move ·{' '}
          <kbd>SHIFT</kbd> Sprint · <kbd>SPACE</kbd> Jump · <kbd>E</kbd> Interact ·{' '}
          <kbd>MOUSE DRAG</kbd> Orbit · <kbd>H</kbd> Unstuck
        </div>
      </footer>

      {/* ARCHAEOLOGICAL INSCRIPTION DRAWER */}
      {activeInscription && (
        <dialog
          ref={inscriptionDialogRef}
          className="temple-modal-overlay game-modal-overlay"
          aria-label={activeInscription.title}
          onCancel={(event) => {
            event.preventDefault()
            setActiveInscription(null)
          }}
          onClick={(event) => { if (event.target === event.currentTarget) setActiveInscription(null) }}
        >
          <article className="temple-lore-card">
            <div className="lore-header">
              <span className="lore-era">{activeInscription.era}</span>
              <h2>{activeInscription.title}</h2>
              <p className="lore-sub">{activeInscription.subtitle}</p>
            </div>
            <div className="lore-body">
              {activeInscription.translation.map((p, idx) => (
                <p key={idx} className="translation-paragraph">{p}</p>
              ))}
              <div className="lore-insight">
                <strong>ARCHAEOLOGICAL INSIGHT:</strong>
                <p>{activeInscription.insight}</p>
              </div>
            </div>
            <button
              type="button"
              className="temple-card-close-btn"
              onClick={() => setActiveInscription(null)}
            >
              Close Inscription [ESC]
            </button>
          </article>
        </dialog>
      )}

      {/* VERDANT SLUICE TALISMAN SACRED RELIC MODAL */}
      {relicModalOpen && (
        <dialog
          ref={relicDialogRef}
          className="temple-modal-overlay game-modal-overlay"
          aria-label="Verdant Sluice Talisman"
          onCancel={(event) => {
            event.preventDefault()
            setRelicModalOpen(false)
          }}
          onClick={(event) => { if (event.target === event.currentTarget) setRelicModalOpen(false) }}
        >
          <article className="temple-lore-card relic-dialog-card">
            <div className="lore-header">
              <span className="lore-era">SACRED ANCIENT RELIC // AWAKENED</span>
              <h2>Verdant Sluice Talisman</h2>
              <p className="lore-sub">Subterranean Hydraulic Core of the Sunken Gate</p>
            </div>
            <div className="lore-body">
              <p className="translation-paragraph">
                A petrified jade disk intricately etched with sacred water flow vectors. It hums with pristine hydrostatic resonance, attuning the explorer to the valley aquifer networks.
              </p>
              <div className="lore-insight">
                <strong>EXPEDITION STATUS:</strong>
                <p>Relic secured in explorer inventory. Flow awakened throughout The Verdant Woods.</p>
              </div>
            </div>
            <button
              type="button"
              className="temple-card-close-btn"
              onClick={() => setRelicModalOpen(false)}
            >
              Secure Talisman [ESC]
            </button>
          </article>
        </dialog>
      )}

      {/* HYDRAULIC PUZZLE OVERLAY */}
      {isPuzzleOpen && (
        <dialog
          ref={puzzleDialogRef}
          className="temple-puzzle-overlay game-modal-overlay"
          aria-label="Sunken Water Gate Conduit Matrix"
          onCancel={(event) => { event.preventDefault(); setIsPuzzleOpen(false) }}
        >
          <div className="temple-puzzle-modal">
            <header className="temple-puzzle-header">
              <div>
                <span className="puzzle-eyebrow">HYDRAULIC ALIGNMENT CONSOLE</span>
                <h2>The Sunken Water Gate // Conduit Matrix</h2>
              </div>
              <button
                type="button"
                className="temple-card-close-btn"
                onClick={() => setIsPuzzleOpen(false)}
              >
                ✕ Disengage Console
              </button>
            </header>

            <div className="temple-puzzle-content">
              <PuzzleBoard
                level={templePuzzle}
                hasNextSection={true}
                onComplete={handlePuzzleComplete}
                onNextSection={handlePuzzleComplete}
                onReturnToMap={() => setIsPuzzleOpen(false)}
              />
            </div>
          </div>
        </dialog>
      )}

      {/* QUEST JOURNAL MODAL [J] */}
      <QuestJournal
        isOpen={isJournalOpen}
        quests={quests}
        activeQuestId={activeQuestId}
        storyState={storyState}
        onClose={() => setIsJournalOpen(false)}
        onSelectActiveQuest={() => setIsJournalOpen(false)}
        canReplayMemory={(cid) => cid === 'sanctum_relic_memory'}
        onReplayCinematic={(cid) => {
          if (
            cid === 'temple_entrance' ||
            cid === 'temple_restoration' ||
            cid === 'sanctum_relic_memory'
          ) {
            replayingRef.current = true
            setActiveCinematicId(cid)
          }
        }}
      />

      {/* CONTEXTUAL EXPLORER DIALOGUE */}
      {!isCinematicActive && (
        <ContextualDialogueBanner
          dialogue={activeDialogue}
          subtitleSize={audioPrefs.subtitleSize}
          onDismiss={() => setActiveDialogue(null)}
        />
      )}

      {/* TEMPLE CINEMATIC OVERLAY */}
      {isCinematicActive && (
        <CinematicOverlay
          sequence={activeSequence}
          uiState={cinematicUIState}
          paused={cinematicPaused}
          subtitleSize={audioPrefs.subtitleSize}
          reducedMotion={audioPrefs.reducedMotion}
          onTogglePause={() => setCinematicPaused((p) => !p)}
          onSkip={finishCinematic}
        />
      )}

      {/* SETTINGS MODAL [G] */}
      <SettingsModal
        isOpen={isSettingsOpen}
        preferences={graphicsPrefs}
        recommendedQuality="medium"
        rendererMode="3d"
        metrics={null}
        onChangePreferences={(next) => {
          setGraphicsPrefs(next)
          saveGraphicsPreferences(next)
        }}
        onSwitchRenderer={(mode) => { if (mode === '2d') onSwitchTo2D() }}
        onRecoverPosition={() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }))
          setIsSettingsOpen(false)
        }}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* SMOOTH FADE TRANSITION OVERLAY */}
      <div
        className="temple-transition-curtain"
        style={{
          opacity: fadeOpacity,
          pointerEvents: fadeOpacity > 0.05 ? 'auto' : 'none',
        }}
      />
    </div>
  )
})
