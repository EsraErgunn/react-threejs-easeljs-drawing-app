export const shapeList = ['rectangle', 'circle', 'line', 'path', 'polygon']
export type ShapeType = (typeof shapeList)[number]
export const defaultPathThickness = 25