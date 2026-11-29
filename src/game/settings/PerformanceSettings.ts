export interface PerformanceMetrics {
  fps: number
  onePercentLowFps: number
  frameTimeMs: number
  p95FrameTimeMs: number
  drawCalls: number
  triangles: number
}

/**
 * Rolling ring-buffer performance profiler measuring real WebGL frame timings
 */
export class PerformanceMonitor {
  private samples: number[] = []
  private readonly maxSamples = 90
  private lastSampleTime = 0

  recordFrame(deltaMs: number): void {
    const clamped = Math.max(1, Math.min(250, deltaMs))
    this.samples.push(clamped)
    if (this.samples.length > this.maxSamples) {
      this.samples.shift()
    }
  }

  shouldEmitUpdate(nowMs: number, intervalMs = 500): boolean {
    if (nowMs - this.lastSampleTime >= intervalMs) {
      this.lastSampleTime = nowMs
      return true
    }
    return false
  }

  getMetrics(drawCalls = 0, triangles = 0): PerformanceMetrics {
    if (this.samples.length === 0) {
      return {
        fps: 60,
        onePercentLowFps: 60,
        frameTimeMs: 16.7,
        p95FrameTimeMs: 16.7,
        drawCalls,
        triangles,
      }
    }
    let sum = 0
    for (let i = 0; i < this.samples.length; i++) sum += this.samples[i]
    const avgMs = sum / this.samples.length
    const sorted = [...this.samples].sort((a, b) => a - b)
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
    const p99Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))
    return {
      fps: Math.max(1, Math.round(1000 / avgMs)),
      onePercentLowFps: Math.max(1, Math.round(1000 / sorted[p99Idx])),
      frameTimeMs: Number(avgMs.toFixed(1)),
      p95FrameTimeMs: Number(sorted[p95Idx].toFixed(1)),
      drawCalls,
      triangles,
    }
  }
}
