// src/shapes/build3D.ts
//
// Factory for turning a finalized Shape into a THREE.Mesh. Mirrors draw2D.ts:
// one registry entry per shape type, so ThreeJSViewer.tsx never needs its own
// growing switch statement.

import * as THREE from 'three'
import { Shape as ShapeProps } from '../interfaces'

export type ConvertTo3DCoords = (x: number, y: number) => THREE.Vector3
export type Build3D = (shape: ShapeProps, thickness: number, convertTo3DCoords: ConvertTo3DCoords) => THREE.Mesh | undefined

const buildRectangle: Build3D = (shape, _thickness, convertTo3DCoords) => {
  if (shape.width === undefined || shape.height === undefined) return undefined

  const position = convertTo3DCoords(shape.x + shape.width / 2, shape.y + shape.height / 2)
  const geometry = new THREE.BoxGeometry(shape.width, shape.height, 20)
  const material = new THREE.MeshPhongMaterial({ color: shape.fillColor || 0xffffff })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.copy(position)
  return mesh
}

const buildCircle: Build3D = (shape, _thickness, convertTo3DCoords) => {
  const position = convertTo3DCoords(shape.x, shape.y)
  const geometry = new THREE.CylinderGeometry(shape.radius, shape.radius, 20, 32)
  const material = new THREE.MeshPhongMaterial({ color: shape.fillColor || 0xffffff })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.copy(position)
  return mesh
}

const buildLine: Build3D = (shape, thickness, convertTo3DCoords) => {
  if (shape.endX === undefined || shape.endY === undefined) return undefined

  const startPosition = convertTo3DCoords(shape.x, shape.y)
  const endPosition = convertTo3DCoords(shape.endX, shape.endY)
  const lineCurve = new THREE.LineCurve3(startPosition, endPosition)
  const geometry = new THREE.TubeGeometry(lineCurve, 10, thickness, 8, false)
  const material = new THREE.MeshPhongMaterial({ color: shape?.strokeColor ?? 0x000000 })
  return new THREE.Mesh(geometry, material)
}

const buildPath: Build3D = (shape, thickness, convertTo3DCoords) => {
  if (!shape.points || shape.points.length <= 1) return undefined

  const pathPoints = shape.points.map(point => convertTo3DCoords(point.x, point.y))
  const curve = new THREE.CatmullRomCurve3(pathPoints)
  const geometry = new THREE.TubeGeometry(curve, 64, thickness, 8, false)
  const material = new THREE.MeshPhongMaterial({ color: shape.strokeColor || 0x000000 })
  return new THREE.Mesh(geometry, material)
}

// Polygon becomes a flat, extruded solid -- built from a THREE.Shape traced
// through the same points array the 2D version uses, then given some depth.
const buildPolygon: Build3D = (shape, _thickness, convertTo3DCoords) => {
  if (!shape.points || shape.points.length < 3) return undefined

  const outline = new THREE.Shape()
  const first = convertTo3DCoords(shape.points[0].x, shape.points[0].y)
  outline.moveTo(first.x, first.y)

  shape.points.slice(1).forEach(point => {
    const p = convertTo3DCoords(point.x, point.y)
    outline.lineTo(p.x, p.y)
  })
  outline.closePath()

  const geometry = new THREE.ExtrudeGeometry(outline, { depth: 20, bevelEnabled: false })
  const material = new THREE.MeshPhongMaterial({ color: shape.fillColor || 0xffffff, side: THREE.DoubleSide })
  return new THREE.Mesh(geometry, material)
}

// Registry: adding a new shape type means adding one entry here.
export const build3DRegistry: Record<string, Build3D> = {
  rectangle: buildRectangle,
  circle: buildCircle,
  line: buildLine,
  path: buildPath,
  polygon: buildPolygon,
}

/** Builds a THREE.Mesh for `shape` using the registered function for `shape.type`. Returns undefined for unknown/invalid shapes. */
export const build3D: Build3D = (shape, thickness, convertTo3DCoords) => {
  const buildFn = shape.type ? build3DRegistry[shape.type] : undefined
  return buildFn?.(shape, thickness, convertTo3DCoords)
}