import { useContext } from 'react'
import { Expedition } from '../expeditionContext'
import { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { applyProps, Canvas, useThree } from '@react-three/fiber'
import type { CanvasProps } from '@react-three/fiber'
import { WebGLRenderer } from 'three'
import type { WebGLRendererParameters } from 'three'

import { GraphicsError, supportsWebGL2, type GraphicsIssue } from './graphicsSupport'

export class SceneBoundary extends Component<{
  children: ReactNode
  onFailure: (issue: GraphicsIssue) => void
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    this.props.onFailure(error instanceof GraphicsError ? error.issue : 'initialization')
  }

  render() {
    return this.state.failed ? <p role="status">Recovering the game view…</p> : this.props.children
  }
}

function SceneReady({ ready, onReady, exposure }: { ready: boolean; onReady: () => void; exposure?: number }) {
  const renderer = useThree((state) => state.gl)
  // Runs when the scene (including any suspended physics or assets) commits.
  useEffect(() => { if (ready) onReady() }, [ready, onReady])
  useEffect(() => {
    if (exposure !== undefined) applyProps(renderer, { toneMappingExposure: exposure })
  }, [renderer, exposure])
  return null
}

type SceneCanvasProps = Omit<CanvasProps, 'gl'> & {
  gl: WebGLRendererParameters & Partial<Pick<WebGLRenderer, 'toneMapping' | 'toneMappingExposure'>>
  active?: boolean
  contentReady?: boolean
}

export default function SceneCanvas({ gl, active = true, contentReady = true, onCreated, children, ...props }: SceneCanvasProps) {
  const { paused } = useContext(Expedition)
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState<GraphicsIssue>()
  const discardingContext = useRef(false)
  const markReady = useCallback(() => setReady(true), [])

  const watchContext = useCallback((element: HTMLCanvasElement | null) => {
    if (!element) return
    const handleLoss = (event: Event) => {
      event.preventDefault()
      if (!discardingContext.current) setFailure('context_lost')
    }
    element.addEventListener('webglcontextlost', handleLoss)
    return () => element.removeEventListener('webglcontextlost', handleLoss)
  }, [])

  useEffect(() => {
    if (ready || !active) return
    const timeout = window.setTimeout(() => setFailure('initialization'), 60_000)
    return () => window.clearTimeout(timeout)
  }, [active, ready])

  if (failure) throw new GraphicsError(failure)

  const loading = <div className="world-loading-badge" role="status">Loading 3D scene…</div>
  return (
    <>
      <Suspense fallback={null}>
        <Canvas
          {...props}
          frameloop={paused ? "never" : props.frameloop}
          ref={watchContext}
          onCreated={(state) => {
            try {
              onCreated?.(state)
            } catch {
              setFailure('initialization')
            }
          }}
          gl={(defaults) => {
            if (!supportsWebGL2()) throw new GraphicsError('unsupported')
            const { toneMapping, toneMappingExposure, ...options } = gl
            const attributes = { ...defaults, ...options }
            const canvas = defaults.canvas
            if (!(canvas instanceof HTMLCanvasElement)) throw new GraphicsError('context_creation')
            let context: WebGL2RenderingContext | null
            try {
              context = canvas.getContext('webgl2', attributes) as WebGL2RenderingContext | null
            } catch (cause) {
              throw new GraphicsError('context_creation', { cause })
            }
            if (!context) throw new GraphicsError('context_creation')
            try {
              const renderer = new WebGLRenderer({ ...attributes, context })
              if (toneMapping !== undefined) renderer.toneMapping = toneMapping
              if (toneMappingExposure !== undefined) renderer.toneMappingExposure = toneMappingExposure
              return renderer
            } catch (cause) {
              discardingContext.current = true
              context.getExtension('WEBGL_lose_context')?.loseContext()
              throw new GraphicsError('initialization', { cause })
            }
          }}
        >
          {children}
          <SceneReady ready={contentReady} onReady={markReady} exposure={gl.toneMappingExposure} />
        </Canvas>
      </Suspense>
      {!ready && active && loading}
    </>
  )
}
