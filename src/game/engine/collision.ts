import type { CircleCollider, RectCollider, Vector2D } from './types'

/**
 * Checks circle-circle collision
 */
export function testCircleCircle(c1: CircleCollider, c2: CircleCollider): boolean {
  const dx = c1.x - c2.x
  const dy = c1.y - c2.y
  const distSq = dx * dx + dy * dy
  const minDist = c1.radius + c2.radius
  return distSq < minDist * minDist
}

/**
 * Checks circle-AABB (rectangle) collision
 */
export function testCircleRect(circle: CircleCollider, rect: RectCollider): boolean {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width))
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height))

  const dx = circle.x - closestX
  const dy = circle.y - closestY
  return dx * dx + dy * dy < circle.radius * circle.radius
}

/**
 * Resolves player movement against circular obstacles with smooth sliding
 */
export function resolveMovement(
  currentPos: Vector2D,
  desiredDelta: Vector2D,
  playerRadius: number,
  circleObstacles: CircleCollider[],
  rectObstacles: RectCollider[],
  worldWidth: number,
  worldHeight: number
): Vector2D {
  // Step X axis first
  let newX = currentPos.x + desiredDelta.x
  let newY = currentPos.y

  // World bounds for X
  newX = Math.max(playerRadius + 10, Math.min(worldWidth - playerRadius - 10, newX))

  let playerCircle: CircleCollider = { x: newX, y: newY, radius: playerRadius }
  for (const obs of circleObstacles) {
    if (testCircleCircle(playerCircle, obs)) {
      // Revert X movement on collision to slide vertically
      newX = currentPos.x
      break
    }
  }

  for (const rect of rectObstacles) {
    playerCircle = { x: newX, y: newY, radius: playerRadius }
    if (testCircleRect(playerCircle, rect)) {
      newX = currentPos.x
      break
    }
  }

  // Step Y axis
  newY = currentPos.y + desiredDelta.y
  newY = Math.max(playerRadius + 10, Math.min(worldHeight - playerRadius - 10, newY))

  playerCircle = { x: newX, y: newY, radius: playerRadius }
  for (const obs of circleObstacles) {
    if (testCircleCircle(playerCircle, obs)) {
      // Revert Y movement on collision to slide horizontally
      newY = currentPos.y
      break
    }
  }

  for (const rect of rectObstacles) {
    playerCircle = { x: newX, y: newY, radius: playerRadius }
    if (testCircleRect(playerCircle, rect)) {
      newY = currentPos.y
      break
    }
  }

  // Push-out separation pass for any residual penetration
  for (const obs of circleObstacles) {
    const dx = newX - obs.x
    const dy = newY - obs.y
    const distSq = dx * dx + dy * dy
    const minDist = playerRadius + obs.radius
    if (distSq < minDist * minDist && distSq > 0.0001) {
      const dist = Math.sqrt(distSq)
      const overlap = minDist - dist
      newX += (dx / dist) * overlap
      newY += (dy / dist) * overlap
    }
  }

  return { x: newX, y: newY }
}
