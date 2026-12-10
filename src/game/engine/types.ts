export interface Vector2D {
  x: number
  y: number
}

export interface CircleCollider {
  x: number
  y: number
  radius: number
}

export interface RectCollider {
  x: number
  y: number
  width: number
  height: number
}

export interface TreeObstacle {
  id: string
  x: number
  y: number
  trunkRadius: number
  canopyRadius: number
  type: 'pine' | 'ancient_oak' | 'twisted_birch'
  tint: string
}

export interface RockObstacle {
  id: string
  x: number
  y: number
  radius: number
  mossTint: string
}

export interface SporeParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  baseAlpha: number
  pulseSpeed: number
  color: string
}

export interface PathNode {
  x: number
  y: number
  radius: number
}

export interface StreamNode {
  x: number
  y: number
  width: number
}

