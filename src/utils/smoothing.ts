// src/utils/smoothing.ts
//
// Point-simplification for freehand paths using the Douglas-Peucker
// algorithm. A raw freehand stroke records a point on every mouse move --
// often hundreds of jittery points. Simplification keeps only the points
// that meaningfully define the stroke's overall course; the renderer then
// draws smooth curves through what remains (see drawPath in draw2D.ts).

export type Point = { x: number; y: number }

/** Perpendicular distance from `point` to the line through `lineStart`-`lineEnd`. */
const perpendicularDistance = (point: Point, lineStart: Point, lineEnd: Point): number => {
  const dx = lineEnd.x - lineStart.x
  const dy = lineEnd.y - lineStart.y

  // Degenerate segment: distance to the single point.
  if (dx === 0 && dy === 0) {
    return Math.hypot(point.x - lineStart.x, point.y - lineStart.y)
  }

  // Standard point-to-line distance: |cross product| / segment length.
  const numerator = Math.abs(dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x)
  return numerator / Math.hypot(dx, dy)
}

/**
 * Douglas-Peucker: recursively keeps the point farthest from the current
 * segment if it deviates more than `tolerance` pixels, discards everything
 * closer. Higher tolerance = fewer points = smoother result.
 */
export const simplifyPoints = (points: Point[], tolerance = 4): Point[] => {
  if (points.length <= 2) return points

  let maxDistance = 0
  let maxIndex = 0
  const first = points[0]
  const last = points[points.length - 1]

  for (let i = 1; i < points.length - 1; i++) {
    const distance = perpendicularDistance(points[i], first, last)
    if (distance > maxDistance) {
      maxDistance = distance
      maxIndex = i
    }
  }

  if (maxDistance <= tolerance) {
    // Everything between first and last is within tolerance -- drop it all.
    return [first, last]
  }

  // Split at the farthest point and simplify both halves.
  const left = simplifyPoints(points.slice(0, maxIndex + 1), tolerance)
  const right = simplifyPoints(points.slice(maxIndex), tolerance)

  // Merge, dropping the duplicated split point.
  return [...left.slice(0, -1), ...right]
}