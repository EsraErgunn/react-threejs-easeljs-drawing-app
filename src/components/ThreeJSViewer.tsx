import React, { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { Shape as ShapeInterface } from '../interfaces'
import { defaultPathThickness } from '../utils/constants'
import { build3D } from '../shapes/build3D'

interface ThreeJSViewerProps {
  shapes: ShapeInterface[]
}

const ThreeJSViewer: React.FC<ThreeJSViewerProps> = ({ shapes }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xffffff)

    const camera = new THREE.PerspectiveCamera(75, 800 / 800, 0.01, 2000)
    camera.position.set(0, 0, 500)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer()
    renderer.setSize(800, 800)
    containerRef.current.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.25
    controls.enableZoom = true

    const light = new THREE.AmbientLight(0xffffff, 0.5)
    scene.add(light)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5)
    directionalLight.position.set(0, 1, 0)
    scene.add(directionalLight)

    const convertTo3DCoords = (x: number, y: number): THREE.Vector3 => {
      const halfWidth = 400
      const halfHeight = 400
      return new THREE.Vector3(x - halfWidth, halfHeight - y, 0)
    }

    const create3DShape = (shape: ShapeInterface) => {
      const thickness = shape?.thickness ?? shape?.instance?._strokeStyle?.width ?? defaultPathThickness

      const mesh = build3D(shape, thickness, convertTo3DCoords)
      if (!mesh) return

      scene.add(mesh)
    }

    shapes.forEach(create3DShape)

    sceneRef.current = scene

    const animate = () => {
      requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }

    animate()

    return () => {
      if (container) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [shapes])

  return <div ref={containerRef}></div>
}

export default ThreeJSViewer