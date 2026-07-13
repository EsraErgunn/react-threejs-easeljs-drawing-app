// src/shapes/draw2D.ts
//
// Factory for turning a finalized Shape (our own interface) into EaselJS graphics.
// Adding a new shape type only requires adding one case here -- App.tsx and the
// event wiring around it stay untouched.

// @ts-expect-error -> no support for EaselJS in TypeScript -> https://github.com/CreateJS/EaselJS/issues/796
import { Graphics } from '@createjs/easeljs'
import { Shape as ShapeProps } from '../interfaces'

export type Draw2D = (g: Graphics, props: ShapeProps, thickness: number) => void

const drawRectangle: Draw2D = (g, props) => {
  g.beginFill(props.fillColor).beginStroke(props.strokeColor).drawRect(0, 0, props.width, props.height)
}

const drawCircle: Draw2D = (g, props) => {
  g.beginFill(props.fillColor).beginStroke(props.strokeColor).drawCircle(0, 0, props.radius)
}

const drawLine: Draw2D = (g, props, thickness) => {
  if (props.endX === undefined || props.endY === undefined) return

  g.beginStroke(props.strokeColor)
    .setStrokeStyle(thickness)
    .moveTo(0, 0)
    .lineTo(props.endX - props.x, props.endY - props.y)
}

// Arrow is a line with a small "V" head drawn at the tip, angled back from
// the line's direction.
const drawArrow: Draw2D = (g, props, thickness) => {
  if (props.endX === undefined || props.endY === undefined) return

  const dx = props.endX - props.x
  const dy = props.endY - props.y
  const angle = Math.atan2(dy, dx)
  const headLength = Math.max(12, thickness * 2.5)
  const headAngle = Math.PI / 7 // ~25.7 degrees, a natural-looking arrowhead spread

  g.beginStroke(props.strokeColor).setStrokeStyle(thickness).moveTo(0, 0).lineTo(dx, dy)

  const leftX = dx - headLength * Math.cos(angle - headAngle)
  const leftY = dy - headLength * Math.sin(angle - headAngle)
  const rightX = dx - headLength * Math.cos(angle + headAngle)
  const rightY = dy - headLength * Math.sin(angle + headAngle)

  g.moveTo(dx, dy).lineTo(leftX, leftY)
  g.moveTo(dx, dy).lineTo(rightX, rightY)
}

const drawPath: Draw2D = (g, props, thickness) => {
  if (!props?.points || props.points.length <= 1) return

  g.beginStroke(props.strokeColor).setStrokeStyle(thickness)

  const pts = props.points

  if (props.smoothed && pts.length > 2) {
    // Midpoint technique: each original point becomes the control point of a
    // quadratic curve ending at the midpoint to the next point. The stroke
    // flows through the midpoints, giving a continuous smooth curve without
    // overshooting.
    g.moveTo(pts[0].x, pts[0].y)

    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2
      const midY = (pts[i].y + pts[i + 1].y) / 2
      g.curveTo(pts[i].x, pts[i].y, midX, midY)
    }

    g.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
    return
  }

  g.moveTo(pts[0].x, pts[0].y)
  pts.forEach((point: { x: number; y: number }, index: number) => {
    if (index > 0) g.lineTo(point.x, point.y)
  })
}

// Polygon is closed and filled, unlike path -- otherwise it uses the same
// "click to add each vertex" points array.
const drawPolygon: Draw2D = (g, props) => {
  if (!props?.points || props.points.length < 3) return

  g.beginFill(props.fillColor).beginStroke(props.strokeColor)
  g.moveTo(props.points[0].x, props.points[0].y)

  props.points.slice(1).forEach((point: { x: number; y: number }) => {
    g.lineTo(point.x, point.y)
  })

  g.closePath()
}

// Registry: adding a new shape type (polygon, arrow, text...) means adding one
// entry here, instead of editing a growing switch statement in App.tsx.
export const draw2DRegistry: Record<string, Draw2D> = {
  rectangle: drawRectangle,
  circle: drawCircle,
  line: drawLine,
  arrow: drawArrow,
  path: drawPath,
  polygon: drawPolygon,
}

/** Draws `props` onto `g` using the registered function for `props.type`. No-op for unknown types. */
export const draw2D: Draw2D = (g, props, thickness) => {
  const drawFn = props.type ? draw2DRegistry[props.type] : undefined
  drawFn?.(g, props, thickness)
}