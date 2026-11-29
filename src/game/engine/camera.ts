import type { Vector2D } from './types'

export class Camera2D {
  x: number = 0
  y: number = 0
  viewportWidth: number = 800
  viewportHeight: number = 600
  worldWidth: number = 2400
  worldHeight: number = 2400
  lerpFactor: number = 0.1

  constructor(worldWidth: number, worldHeight: number) {
    this.worldWidth = worldWidth
    this.worldHeight = worldHeight
  }

  resize(viewportWidth: number, viewportHeight: number) {
    this.viewportWidth = viewportWidth
    this.viewportHeight = viewportHeight
  }

  follow(target: Vector2D, immediate = false) {
    // Camera center should align with target
    const targetCamX = target.x - this.viewportWidth / 2
    const targetCamY = target.y - this.viewportHeight / 2

    // Clamp camera within world boundaries
    const maxCamX = Math.max(0, this.worldWidth - this.viewportWidth)
    const maxCamY = Math.max(0, this.worldHeight - this.viewportHeight)
    const clampedTargetX = Math.max(0, Math.min(maxCamX, targetCamX))
    const clampedTargetY = Math.max(0, Math.min(maxCamY, targetCamY))

    if (immediate) {
      this.x = clampedTargetX
      this.y = clampedTargetY
    } else {
      this.x += (clampedTargetX - this.x) * this.lerpFactor
      this.y += (clampedTargetY - this.y) * this.lerpFactor
    }
  }

  worldToScreen(worldPos: Vector2D): Vector2D {
    return {
      x: worldPos.x - this.x,
      y: worldPos.y - this.y,
    }
  }

  screenToWorld(screenPos: Vector2D): Vector2D {
    return {
      x: screenPos.x + this.x,
      y: screenPos.y + this.y,
    }
  }

  isInView(x: number, y: number, radius: number = 50): boolean {
    const screenX = x - this.x
    const screenY = y - this.y
    return (
      screenX + radius >= -60 &&
      screenX - radius <= this.viewportWidth + 60 &&
      screenY + radius >= -60 &&
      screenY - radius <= this.viewportHeight + 60
    )
  }
}

