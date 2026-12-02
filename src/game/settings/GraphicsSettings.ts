export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra' | 'cinematic'
export type ExplorationCameraMode = 'standard' | 'cinematic' | 'elevated' | 'photo'

export interface GraphicsPresetConfig {
  id: GraphicsQuality
  label: string
  description: string
  dpr: [number, number]
  shadowMapSize: number
  shadowsEnabled: boolean
  treeDensity: number // multiplier 0.35 .. 1.15
  undergrowthDensity: number // multiplier 0.3 .. 1.15
  grassCount: number
  rockCount: number
  drawDistance: number
  fogNear: number
  fogFar: number
  postProcessing: boolean
  bloomEnabled: boolean
  aoEnabled: boolean
  waterReflections: boolean
  sunRaysEnabled: boolean
  wildlifeEnabled: boolean
  particleMultiplier: number
}

export interface UserGraphicsPreferences {
  quality: GraphicsQuality
  brightness: number // 0.7 .. 1.6 (default 1.15)
  autoDetectDone: boolean
  showPerformanceMetrics?: boolean
  cameraMode?: ExplorationCameraMode
  adaptiveQuality?: boolean
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Optimized for integrated GPUs & battery life: lighter canopy density, simplified shadows, no post-processing.',
    dpr: [0.75, 1.0],
    shadowMapSize: 512,
    shadowsEnabled: false,
    treeDensity: 0.38,
    undergrowthDensity: 0.32,
    grassCount: 360,
    rockCount: 95,
    drawDistance: 95,
    fogNear: 25,
    fogFar: 95,
    postProcessing: false,
    bloomEnabled: false,
    aoEnabled: false,
    waterReflections: false,
    sunRaysEnabled: false,
    wildlifeEnabled: false,
    particleMultiplier: 0.35,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced forest richness, soft directional shadows, atmospheric fog, and crisp laptop FPS.',
    dpr: [1.0, 1.15],
    shadowMapSize: 1024,
    shadowsEnabled: true,
    treeDensity: 0.65,
    undergrowthDensity: 0.62,
    grassCount: 850,
    rockCount: 155,
    drawDistance: 135,
    fogNear: 32,
    fogFar: 135,
    postProcessing: false,
    bloomEnabled: false,
    aoEnabled: false,
    waterReflections: true,
    sunRaysEnabled: true,
    wildlifeEnabled: true,
    particleMultiplier: 0.65,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Dense ancient woodland, crisp shadows, foliage silhouettes, dynamic lighting, and enhanced water.',
    dpr: [1.0, 1.25],
    shadowMapSize: 1024,
    shadowsEnabled: true,
    treeDensity: 0.88,
    undergrowthDensity: 0.85,
    grassCount: 1500,
    rockCount: 220,
    drawDistance: 175,
    fogNear: 38,
    fogFar: 175,
    postProcessing: true,
    bloomEnabled: true,
    aoEnabled: false,
    waterReflections: true,
    sunRaysEnabled: true,
    wildlifeEnabled: true,
    particleMultiplier: 1.0,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    description: 'Maximum botanical density, full draw distance, sharp cascading shadows, full atmospheric effects.',
    dpr: [1.0, 2.0],
    shadowMapSize: 2048,
    shadowsEnabled: true,
    treeDensity: 1.0,
    undergrowthDensity: 1.0,
    grassCount: 2400,
    rockCount: 280,
    drawDistance: 230,
    fogNear: 48,
    fogFar: 230,
    postProcessing: true,
    bloomEnabled: true,
    aoEnabled: true,
    waterReflections: true,
    sunRaysEnabled: true,
    wildlifeEnabled: true,
    particleMultiplier: 1.35,
  },
  cinematic: {
    id: 'cinematic',
    label: 'Cinematic',
    description: 'Showcase-grade foliage layering, extended valley draw distance, full sun shafts, mist, and reflections.',
    dpr: [1.1, 2.0],
    shadowMapSize: 2048,
    shadowsEnabled: true,
    treeDensity: 1.12,
    undergrowthDensity: 1.15,
    grassCount: 2800,
    rockCount: 320,
    drawDistance: 275,
    fogNear: 55,
    fogFar: 275,
    postProcessing: true,
    bloomEnabled: true,
    aoEnabled: true,
    waterReflections: true,
    sunRaysEnabled: true,
    wildlifeEnabled: true,
    particleMultiplier: 1.5,
  },
}

const SETTINGS_STORAGE_KEY = 'tideline_graphics_prefs_v1'

export function loadGraphicsPreferences(): UserGraphicsPreferences {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserGraphicsPreferences>
        const validQuality =
          parsed.quality && parsed.quality in GRAPHICS_PRESETS ? parsed.quality : 'high'
        const validBrightness =
          typeof parsed.brightness === 'number' && parsed.brightness >= 0.65 && parsed.brightness <= 1.75
            ? parsed.brightness
            : 1.15
        const validCamera =
          parsed.cameraMode === 'standard' ||
          parsed.cameraMode === 'cinematic' ||
          parsed.cameraMode === 'elevated' ||
          parsed.cameraMode === 'photo'
            ? parsed.cameraMode
            : 'standard'
        return {
          quality: validQuality,
          brightness: validBrightness,
          autoDetectDone: Boolean(parsed.autoDetectDone),
          showPerformanceMetrics: Boolean(parsed.showPerformanceMetrics),
          cameraMode: validCamera,
          adaptiveQuality: Boolean(parsed.adaptiveQuality),
        }
      }
    } catch {
      // Fall back to hardware auto-detection
    }
  }
  return {
    quality: detectRecommendedQuality(),
    brightness: 1.15,
    autoDetectDone: true,
    showPerformanceMetrics: false,
    cameraMode: 'standard',
    adaptiveQuality: false,
  }
}

export function saveGraphicsPreferences(prefs: UserGraphicsPreferences): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Recommends initial quality preset based on browser hardware heuristics
 */
export function detectRecommendedQuality(): GraphicsQuality {
  if (typeof navigator === 'undefined') return 'high'
  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')

  if (isMobile) return 'low'

  // Probe WebGL renderer string if canvas is available
  try {
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (!gl) return 'low'
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
      if (/SwiftShader|llvmpipe|Microsoft Basic Render/i.test(renderer)) {
        return 'low'
      }
      if (/NVIDIA GeForce|Radeon RX|RTX|Apple M[1-9]/i.test(renderer) && !/740M|760M|780M|Graphics/i.test(renderer) && cores >= 8) {
        return 'high'
      }
    }
  } catch {
    // Continue with core/memory check
  }

  if (mem <= 4 || cores <= 2) return 'low'
  return 'medium'
}
