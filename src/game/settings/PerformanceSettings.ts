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
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return
    this.samples.push(deltaMs)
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
        fps: 0,
        onePercentLowFps: 0,
        frameTimeMs: 0,
        p95FrameTimeMs: 0,
        drawCalls,
        triangles,
      }
    }
    let sum = 0
    for (let i = 0; i < this.samples.length; i++) sum += this.samples[i]
    const avgMs = sum / this.samples.length
    const sorted = [...this.samples].sort((a, b) => a - b)
    const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)
    const p99Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.99) - 1)
    return {
      fps: Math.round(1000 / avgMs),
      onePercentLowFps: Math.round(1000 / sorted[p99Idx]),
      frameTimeMs: Number(avgMs.toFixed(1)),
      p95FrameTimeMs: Number(sorted[p95Idx].toFixed(1)),
      drawCalls,
      triangles,
    }
  }
}
