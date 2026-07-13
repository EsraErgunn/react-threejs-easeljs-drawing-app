import './App.css'

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { getRandomColor } from './utils'
// @ts-expect-error -> no support for EaselJS in TypeScript -> https://github.com/CreateJS/EaselJS/issues/796
import { Stage, Shape, Ticker, Shadow } from '@createjs/easeljs'
import { Shape as ShapeInterface } from './interfaces'
import { defaultPathThickness, ShapeType } from './utils/constants'
import Sidebar from './components/Sidebar'
import ThreeJSViewer from './components/ThreeJSViewer'
import { isEmpty } from 'lodash'
import { draw2D, draw2DRegistry } from './shapes/draw2D'
import { simplifyPoints } from './utils/smoothing'

const Canvas: React.FC = () => {
  const [pathThickness, setPathThickness] = useState(defaultPathThickness)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<Stage | null>(null)
  const [shapes, setShapes] = useState<ShapeInterface[]>([])
  const [selectedShape, setSelectedShape] = useState<ShapeInterface | null>(null)
  const [shapeType, setShapeType] = useState<ShapeType>('rectangle')
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null)
  const [currentShape, setCurrentShape] = useState<Shape | null>(null)
  const [is3DMode, setIs3DMode] = useState(false)
  const pathColor = useRef(getRandomColor())

  // null means "random from palette on every new shape"; a hex string pins
  // every new shape to that color until the user picks another (or random).
  const [selectedColor, setSelectedColor] = useState<string | null>(null)

  const [gridEnabled, setGridEnabled] = useState(true)
  const [snapEnabled, setSnapEnabled] = useState(true)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const GRID_SIZE = 24

  const selectedIdRef = useRef<number | undefined>(undefined)
  const pathPointsRef = useRef<{ x: number; y: number }[]>([])

  const toggleViewMode = () => setIs3DMode(!is3DMode)

  const getStrokeThickness = (thickness?: number) => thickness ?? pathThickness

  // Snaps a raw mouse coordinate to the nearest grid intersection when Snap is on.
  const snapPoint = useCallback(
    (x: number, y: number) => {
      if (!snapEnabled) return { x, y }
      return { x: Math.round(x / GRID_SIZE) * GRID_SIZE, y: Math.round(y / GRID_SIZE) * GRID_SIZE }
    },
    [snapEnabled]
  )

  // Function to handle shape creation
  const createShape = useCallback(
    (props: ShapeInterface) => {
      const stage = stageRef.current
      if (!stage) return

      const shape = new Shape()
      const g = shape.graphics

      if (!props.type || !(props.type in draw2DRegistry)) return
      draw2D(g, props, getStrokeThickness(props?.thickness))

      shape.x = props.x
      shape.y = props.y

      // Handle mousedown event
      shape.on('mousedown', function (this: Shape, evt: { stageX: number; stageY: number }) {
        const { stageX, stageY } = evt
        const { x, y } = this

        // Calculate the offset for dragging
        this.offset = { x: x - stageX, y: y - stageY }
      })

      // Handle pressmove event (dragging)
      shape.on('pressmove', function (this: Shape, evt: { stageX: number; stageY: number }) {
        const { stageX, stageY } = evt
        const { offset } = this

        // Update position based on the drag event
        this.x = stageX + offset.x
        this.y = stageY + offset.y

        if (['line', 'arrow'].includes(props.type ?? '')) {
          if (props.endX === undefined || props.endY === undefined) return

          const dx = this.x - props.x
          const dy = this.y - props.y

          props.endX &&= props.endX + dx
          props.endY &&= props.endY + dy

          props.x = this.x
          props.y = this.y

          const g = this.graphics
          g.clear()
          draw2D(g, props, getStrokeThickness(props?.thickness))
        } else if (['path', 'polygon'].includes(props.type ?? '') && props.points) {
          // Update path points relative to new position
          const { x, y } = props

          props.points = props.points.map((point: { x: number; y: number }) => ({
            x: point.x + (this.x - x),
            y: point.y + (this.y - y),
          }))

          // Update path origin
          props.x = this.x
          props.y = this.y
        }

        // Only update the stage once per movement
        stage.update()
      })

      shape.on('pressup', function (this: Shape) {
        const { id, x, y } = this

        // Update only if the coordinates have changed
        setShapes(prevShapes =>
          prevShapes.map(shape => {
            if (shape.id === id) {
              if (['line', 'arrow'].includes(shape.type ?? '')) return { ...shape, x, y, endX: props.endX, endY: props.endY }
              return { ...shape, x, y, points: props?.points }
            }
            return shape
          })
        )
      })

      props.id = shape?.id || shapes.length + 1

      stage.addChild(shape)
      setShapes(prevShapes => [...prevShapes, { ...props, instance: shape }])
      stage.update()

      return shape
    },
    [shapes]
  )

  const startDrawing = (x: number, y: number) => {
    setStartPoint({ x, y })
    setIsDrawing(true)

    const newShape = new Shape()
    stageRef.current?.addChild(newShape)
    setCurrentShape(newShape)
  }

  const draw = (x: number, y: number) => {
    if (!isDrawing || !startPoint || !currentShape) return

    const g = currentShape.graphics
    g.clear()

    const { x: startX, y: startY } = startPoint
    let thickness = pathThickness

    if (['line', 'arrow', 'path', 'polygon'].includes(shapeType) && currentShape?.graphics?._strokeStyle?.width) {
      thickness = currentShape?.graphics?._strokeStyle?.width
    }

    switch (shapeType) {
      case 'rectangle':
        g.beginFill(pathColor.current)
          .beginStroke(pathColor.current)
          .drawRect(startX, startY, x - startX, y - startY)
        break
      case 'circle': {
        const radius = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2))
        g.beginFill(pathColor.current).beginStroke(pathColor.current).drawCircle(startX, startY, radius)
        break
      }
      case 'line':
        g.beginStroke(pathColor.current).setStrokeStyle(thickness).moveTo(startX, startY).lineTo(x, y)
        break
      case 'arrow': {
        const angle = Math.atan2(y - startY, x - startX)
        const headLength = Math.max(12, thickness * 2.5)
        const headAngle = Math.PI / 7

        g.beginStroke(pathColor.current).setStrokeStyle(thickness).moveTo(startX, startY).lineTo(x, y)
        g.moveTo(x, y).lineTo(x - headLength * Math.cos(angle - headAngle), y - headLength * Math.sin(angle - headAngle))
        g.moveTo(x, y).lineTo(x - headLength * Math.cos(angle + headAngle), y - headLength * Math.sin(angle + headAngle))
        break
      }
      case 'path': {
        const newPoints = g.beginStroke(pathColor.current).setStrokeStyle(thickness)

        if (isEmpty(pathPointsRef.current)) {
          newPoints.moveTo(startX, startY)
        } else {
          pathPointsRef.current.forEach(point => newPoints.lineTo(point.x, point.y))
        }

        newPoints.lineTo(x, y)
        break
      }
      case 'polygon': {
        const previewPoints = g.beginStroke(pathColor.current).setStrokeStyle(thickness)

        if (isEmpty(pathPointsRef.current)) {
          previewPoints.moveTo(startX, startY)
        } else {
          pathPointsRef.current.forEach(point => previewPoints.lineTo(point.x, point.y))
        }

        previewPoints.lineTo(x, y)

        // Faint hint line back to the first vertex, showing where it will close
        if (pathPointsRef.current.length > 1) {
          g.beginStroke('rgba(0,0,0,0.25)').setStrokeStyle(1).moveTo(x, y).lineTo(startX, startY)
        }
      }
    }

    stageRef.current?.update()
  }

  const endDrawing = (x: number, y: number) => {
    if (!isDrawing || !startPoint || !currentShape) return

    let shapeProps: Shape
    const radius = Math.sqrt(Math.pow(x - startPoint.x, 2) + Math.pow(y - startPoint.y, 2))

    switch (shapeType) {
      case 'rectangle':
        shapeProps = {
          type: 'rectangle',
          fillColor: pathColor.current,
          strokeColor: getRandomColor(),
          x: Math.min(startPoint.x, x),
          y: Math.min(startPoint.y, y),
          width: Math.abs(x - startPoint.x),
          height: Math.abs(y - startPoint.y),
        }
        break
      case 'circle':
        shapeProps = {
          type: 'circle',
          fillColor: pathColor.current,
          strokeColor: getRandomColor(),
          x: startPoint.x,
          y: startPoint.y,
          radius,
        }
        break
      case 'line':
        shapeProps = {
          type: 'line',
          fillColor: 'transparent',
          strokeColor: pathColor.current,
          x: startPoint.x,
          y: startPoint.y,
          endX: x,
          endY: y,
          thickness: pathThickness,
        }
        break
      case 'arrow':
        shapeProps = {
          type: 'arrow',
          fillColor: 'transparent',
          strokeColor: pathColor.current,
          x: startPoint.x,
          y: startPoint.y,
          endX: x,
          endY: y,
          thickness: pathThickness,
        }
        break
      default:
        return
    }

    createShape(shapeProps)
    stageRef.current?.removeChild(currentShape)
    setIsDrawing(false)
    setStartPoint(null)
    setCurrentShape(null)
    stageRef.current?.update()
  }

  // Mouse event handlers
  const handleCanvasMouseDown = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing) pathColor.current = selectedColor ?? getRandomColor()
      const { offsetX, offsetY } = event.nativeEvent
      const { x, y } = snapPoint(offsetX, offsetY)

      if (['path', 'polygon'].includes(shapeType)) {
        pathPointsRef.current.push({ x, y })
      }

      const clickedShape = stageRef.current?.getObjectsUnderPoint(offsetX, offsetY, 1)?.[0] as ShapeInterface

      if (clickedShape) {
        if (selectedShape && selectedShape.id !== clickedShape.id) {
          ;(selectedShape as unknown as Shape).shadow = null
        }
        ;(clickedShape as unknown as Shape).shadow = new Shadow('#2F5D9F', 0, 0, 14)
        stageRef.current?.update()

        selectedIdRef.current = clickedShape?.id as number
        setSelectedShape(clickedShape)
      } else {
        if (selectedShape) {
          ;(selectedShape as unknown as Shape).shadow = null
          setSelectedShape(null)
          stageRef.current?.update()
        }
        startDrawing(x, y)
      }
    },
    [shapeType, isDrawing, snapPoint, selectedShape, selectedColor]
  )

  const handleCanvasMouseMove = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const { offsetX, offsetY } = event.nativeEvent
      setMousePos({ x: offsetX, y: offsetY })

      if (isDrawing) {
        if (shapeType === 'path') {
          // True freehand: record every meaningful mouse movement (min 2px
          // apart to avoid duplicate points). Snap is intentionally bypassed
          // here -- snapping freehand strokes to the grid would make them
          // blocky.
          const last = pathPointsRef.current[pathPointsRef.current.length - 1]
          if (!last || Math.hypot(offsetX - last.x, offsetY - last.y) > 2) {
            pathPointsRef.current.push({ x: offsetX, y: offsetY })
          }
          draw(offsetX, offsetY)
          return
        }

        const { x, y } = snapPoint(offsetX, offsetY)
        draw(x, y)
      }
    },
    [isDrawing, shapeType, snapPoint]
  )

  const handleCanvasMouseUp = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const { offsetX, offsetY } = event.nativeEvent
      const { x, y } = snapPoint(offsetX, offsetY)

      if (isDrawing) {
        if (shapeType === 'path') {
          // Freehand stroke ends when the mouse button is released.
          if (pathPointsRef.current.length > 1) {
            const current = {
              type: 'path',
              fillColor: pathColor.current,
              strokeColor: pathColor.current,
              x: 0,
              y: 0,
              points: pathPointsRef.current,
              instance: stageRef.current?.children[stageRef.current?.children.length - 1] as Shape,
              thickness: pathThickness,
            }

            stageRef.current?.removeChild(currentShape)
            stageRef.current?.update()

            createShape({
              ...current,
            })
          }

          pathPointsRef.current = []
          setStartPoint(null)
          setIsDrawing(false)
        } else if (shapeType === 'polygon') {
          pathPointsRef.current = [...pathPointsRef.current, { x, y }]
        } else {
          endDrawing(x, y)
        }
      } else if (shapeType === 'line') {
        // Find the shape with the corresponding id
        const foundLine = stageRef.current?.children.find((shape: Shape) => shape.id === selectedIdRef.current)

        // Extract coordinates with fallback to avoid undefined values
        const coordinates = {
          x: startPoint?.x ?? 0,
          y: startPoint?.y ?? 0,
          endX: foundLine?.x ?? 0,
          endY: foundLine?.y ?? 0,
        }

        // Update shapes, ensuring we don't spread undefined values
        setShapes(prevShapes =>
          prevShapes.map(shape =>
            shape.id === selectedIdRef.current ? { ...shape, ...coordinates, instance: foundLine } : shape
          )
        )
      }
    },
    [isDrawing, shapeType, snapPoint, currentShape, pathThickness, createShape]
  )

  // Initialize canvas and attach event handlers
  useEffect(() => {
    if (canvasRef.current) {
      const stage = new Stage(canvasRef.current)
      stageRef.current = stage

      stage.enableMouseOver()

      Ticker.framerate = 60
      Ticker.addEventListener('tick', stage)

      return () => {
        Ticker.removeEventListener('tick', stage)
        stage.removeAllChildren()
        stage.clear()
      }
    }
  }, [])

  // Clear all shapes
  const clearShapes = useCallback(() => {
    const stage = stageRef.current

    if (stage) {
      stage.removeAllChildren()
      stage.clear()
      stage.update()
    }

    setShapes([])
    setSelectedShape(null)
    setIsDrawing(false)
    pathPointsRef.current = []
  }, [])

  // Deletes the currently selected shape -- shared by the Delete/Backspace
  // key handler and the "Delete Selected" sidebar button.
  const deleteSelected = useCallback(() => {
    const stage = stageRef.current
    if (!stage || !selectedShape) return

    stage.removeChild(selectedShape)
    setShapes(prevShapes => prevShapes.filter(shape => shape.id !== selectedShape?.id))
    setSelectedShape(null)
    stage.update()
  }, [selectedShape])

  // The selected shape's stored props (the EaselJS instance only knows its
  // id; the drawing data lives in the shapes array).
  const selectedShapeProps = shapes.find(shape => shape.id === (selectedShape?.id as number | undefined))

  // Smooths the selected freehand path: Douglas-Peucker drops the jittery
  // in-between points, then drawPath renders the survivors as curves.
  const smoothSelected = useCallback(() => {
    const stage = stageRef.current
    if (!stage || !selectedShape || !selectedShapeProps) return
    if (selectedShapeProps.type !== 'path' || !selectedShapeProps.points || selectedShapeProps.points.length < 3)
      return

    const simplified = simplifyPoints(selectedShapeProps.points, 4)

    stage.removeChild(selectedShape)
    setShapes(prevShapes => prevShapes.filter(shape => shape.id !== selectedShapeProps.id))
    setSelectedShape(null)

    createShape({
      ...selectedShapeProps,
      id: undefined,
      instance: undefined,
      graphics: undefined,
      points: simplified,
      smoothed: true,
    })

    stage.update()
  }, [selectedShape, selectedShapeProps, createShape])

  // Keyboard delete, backspace handlers
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (['Delete', 'Backspace'].includes(event.key) && selectedShape) {
        deleteSelected()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedShape, deleteSelected])

  useEffect(() => {
    // With this effect, we can finalize the path if the user right clicks
    const handleRightClick = (event: MouseEvent) => {
      event.preventDefault()

      if (isDrawing) {
        if (shapeType === 'path' && Array.isArray(pathPointsRef.current) && pathPointsRef.current.length > 1) {
          const current = {
            type: 'path',
            fillColor: pathColor.current,
            strokeColor: pathColor.current,
            x: 0,
            y: 0,
            points: pathPointsRef.current,
            instance: stageRef.current?.children[stageRef.current?.children.length - 1] as Shape,
            thickness: pathThickness,
          }

          stageRef.current?.removeChild(currentShape)
          stageRef.current?.update()

          createShape({
            ...current,
          })

          pathPointsRef.current = []
          setStartPoint(null)
        } else if (
          shapeType === 'polygon' &&
          Array.isArray(pathPointsRef.current) &&
          pathPointsRef.current.length > 2
        ) {
          const current = {
            type: 'polygon',
            fillColor: pathColor.current,
            strokeColor: getRandomColor(),
            x: 0,
            y: 0,
            points: pathPointsRef.current,
            instance: stageRef.current?.children[stageRef.current?.children.length - 1] as Shape,
            thickness: pathThickness,
          }

          stageRef.current?.removeChild(currentShape)
          stageRef.current?.update()

          createShape({
            ...current,
          })

          pathPointsRef.current = []
          setStartPoint(null)
        }

        setIsDrawing(false)
      }
    }

    window.addEventListener('contextmenu', handleRightClick)

    return () => {
      window.removeEventListener('contextmenu', handleRightClick)
    }
  }, [isDrawing])

  useEffect(() => {
    setIsDrawing(false)
  }, [shapeType])

  return (
    <div className='min-h-screen min-w-full bg-[#F7F5F0] p-8'>
      <div className='max-w-[1180px] mx-auto mb-6 flex items-center justify-between bg-white border border-[#E2DED4] rounded-[10px] px-5 py-3.5 shadow-sm'>
        <div className='flex items-center gap-2'>
          <span className='inline-block w-[22px] h-[22px] rounded-md bg-[#2F5D9F]'></span>
          <span
            className='font-semibold text-[17px] text-[#2B2A28] tracking-tight'
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            DrawBoard
          </span>
        </div>
        {!is3DMode && (
          <div className='flex gap-3.5 text-[12px] text-[#8A8578] tabular-nums'>
            <span>X: {mousePos.x}</span>
            <span>Y: {mousePos.y}</span>
          </div>
        )}
      </div>
      <div className='flex gap-8 max-w-[1180px] mx-auto'>
        <Sidebar
          clearShapes={clearShapes}
          createShape={createShape}
          setShapeType={setShapeType}
          shapes={shapes}
          shapeType={shapeType}
          toggleViewMode={toggleViewMode}
          is3DMode={is3DMode}
          pathThickness={pathThickness}
          setPathThickness={setPathThickness}
          deleteSelected={deleteSelected}
          hasSelection={!!selectedShape}
          selectedColor={selectedColor}
          setSelectedColor={setSelectedColor}
          smoothSelected={smoothSelected}
          canSmooth={selectedShapeProps?.type === 'path' && !selectedShapeProps?.smoothed}
        />
        <div
          id='CanvasContainer'
          className='flex-1 bg-white rounded-[10px] shadow-sm border border-[#E2DED4] cursor-crosshair p-0 max-w-[800px] flex flex-col overflow-hidden'
        >
          <div
            className={`flex-1 bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-0 max-w-[800px] ${
              is3DMode ? 'block' : 'hidden'
            }`}
          >
            <ThreeJSViewer shapes={shapes} />
          </div>

          <div
            id='DrawingCanvasContainer'
            className={`flex-1 flex flex-col p-0 max-w-[800px] ${!is3DMode ? 'block' : 'hidden'} `}
          >
            <div className='flex gap-1.5 px-3.5 py-2.5 border-b border-[#E2DED4]'>
              <span className='text-[11.5px] font-semibold px-2.5 py-1.5 rounded-md bg-[#DCE7F5] text-[#2F5D9F]'>
                {shapeType.charAt(0).toUpperCase() + shapeType.slice(1)}
              </span>
              <button
                onClick={() => setGridEnabled(!gridEnabled)}
                className={`text-[11.5px] font-semibold px-2.5 py-1.5 rounded-md border transition-colors ${
                  gridEnabled
                    ? 'bg-[#DCE7F5] text-[#2F5D9F] border-[#DCE7F5]'
                    : 'bg-[#F7F5F0] text-[#8A8578] border-[#E2DED4]'
                }`}
              >
                Grid: {gridEnabled ? 'Açık' : 'Kapalı'}
              </button>
              <button
                onClick={() => setSnapEnabled(!snapEnabled)}
                className={`text-[11.5px] font-semibold px-2.5 py-1.5 rounded-md border transition-colors ${
                  snapEnabled
                    ? 'bg-[#DCE7F5] text-[#2F5D9F] border-[#DCE7F5]'
                    : 'bg-[#F7F5F0] text-[#8A8578] border-[#E2DED4]'
                }`}
              >
                Snap: {snapEnabled ? 'Açık' : 'Kapalı'}
              </button>
            </div>

            <canvas
              ref={canvasRef}
              width={800}
              height={700}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              style={{
                backgroundImage: gridEnabled
                  ? 'linear-gradient(#E2DED4 1px, transparent 1px), linear-gradient(90deg, #E2DED4 1px, transparent 1px)'
                  : 'none',
                backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
              }}
            />

            <div className='flex justify-between px-3.5 py-2 text-[11px] text-[#8A8578] border-t border-[#E2DED4]'>
              <span>{shapes.length} nesne</span>
              <span>{snapEnabled ? `${GRID_SIZE}px grid'e yapıştırılıyor` : 'Serbest konumlandırma'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Canvas