import { ShapeType } from '../utils/constants'

export interface Shape {
  id?: number
  color?: string
  type?: ShapeType
  fillColor: string
  strokeColor: string
  x: number
  y: number
  points?: { x: number; y: number }[]
  width?: number
  height?: number
  radius?: number
  endX?: number
  endY?: number
  graphics?: any
  instance?: any
  thickness?: number
  smoothed?: boolean
}

export interface SidebarProps {
  clearShapes: (options?: { broadcast?: boolean }) => void
  createShape: (props: Shape, options?: { broadcast?: boolean }) => void
  setShapeType: (type: string) => void
  shapes: Shape[]
  shapeType: string
  toggleViewMode: () => void
  is3DMode: boolean
  pathThickness: number
  setPathThickness: (thickness: number) => void
  deleteSelected: () => void
  hasSelection: boolean
  selectedColor: string | null
  setSelectedColor: (color: string | null) => void
  smoothSelected: () => void
  canSmooth: boolean
}