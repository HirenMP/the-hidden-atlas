import { Component } from 'react'
import type { ReactNode } from 'react'
import { GraphicsError, type GraphicsIssue } from './graphicsSupport'

// Kept apart from SceneCanvas so that the 2D entry can wrap lazily loaded 3D
// scenes without pulling three.js and React Three Fiber into the first load.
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
