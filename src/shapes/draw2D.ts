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

const drawPath: Draw2D = (g, props, thickness) => {
  if (!props?.points || props.points.length <= 1) return

  g.beginStroke(props.strokeColor).setStrokeStyle(thickness)
  g.moveTo(props.points[0].x, props.points[0].y)

  props.points.forEach((point: { x: number; y: number }, index: number) => {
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
  path: drawPath,
  polygon: drawPolygon,
}

/** Draws `props` onto `g` using the registered function for `props.type`. No-op for unknown types. */
export const draw2D: Draw2D = (g, props, thickness) => {
  const drawFn = props.type ? draw2DRegistry[props.type] : undefined
  drawFn?.(g, props, thickness)
}