import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seatColor } from '../../lib/seatEngine.js'

export function buildSeatGeometry() {
  const base = new THREE.BoxGeometry(0.54, 0.09, 0.45)
  base.translate(0, 0.045, 0.01)

  const back = new THREE.BoxGeometry(0.54, 0.5, 0.08)
  back.rotateX(-0.09)
  back.translate(0, 0.31, -0.2)

  const armL = new THREE.BoxGeometry(0.045, 0.11, 0.3)
  armL.translate(-0.28, 0.2, 0.02)
  const armR = new THREE.BoxGeometry(0.045, 0.11, 0.3)
  armR.translate(0.28, 0.2, 0.02)

  const merged = mergeGeometries([base, back, armL, armR])
  base.dispose()
  back.dispose()
  armL.dispose()
  armR.dispose()
  merged.computeVertexNormals()
  return merged
}

export default function SeatInstances({
  seatMap,
  selectedIds,
  hoveredIndex,
  onHover,
  onSeatClick,
  interactive = true,
}) {
  const meshRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const color = useMemo(() => new THREE.Color(), [])
  const geometry = useMemo(() => buildSeatGeometry(), [])
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const hoveredRef = useRef(-1)
  const downRef = useRef(null)
  const canHover = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
  }, [])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    seatMap.seats.forEach((seat, i) => {
      dummy.position.set(seat.x, seat.y, seat.z)
      dummy.rotation.set(0, seat.ry, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (typeof mesh.computeBoundingSphere === 'function') mesh.computeBoundingSphere()
  }, [seatMap, dummy])

  const paintSeat = (mesh, index) => {
    const seat = seatMap.seats[index]
    if (!seat) return
    const rgb = seatColor(seat, selectedSet.has(seat.id), index === hoveredRef.current)
    color.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace)
    mesh.setColorAt(index, color)
  }

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    for (let i = 0; i < seatMap.seats.length; i += 1) paintSeat(mesh, i)
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatMap, selectedSet])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const prev = hoveredRef.current
    if (prev === hoveredIndex) return
    hoveredRef.current = hoveredIndex
    if (prev >= 0) paintSeat(mesh, prev)
    if (hoveredIndex >= 0) paintSeat(mesh, hoveredIndex)
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredIndex])

  useEffect(() => {
    return () => geometry.dispose()
  }, [geometry])

  const handleMove = (event) => {
    if (!canHover || !interactive) return
    const id = event.instanceId ?? -1
    if (id !== hoveredRef.current) onHover(id)
  }

  const handlePointerDown = (event) => {
    downRef.current = {
      x: event.nativeEvent.clientX,
      y: event.nativeEvent.clientY,
      id: event.instanceId ?? -1,
    }
  }

  const handleClick = (event) => {
    const down = downRef.current
    const id = event.instanceId ?? -1
    downRef.current = null
    if (!down || down.id !== id) return
    const movement = Math.hypot(event.nativeEvent.clientX - down.x, event.nativeEvent.clientY - down.y)
    if (movement > 8) return
    const seat = seatMap.seats[id]
    if (seat) {
      event.stopPropagation()
      onSeatClick(seat)
    }
  }

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, seatMap.seats.length]}
      frustumCulled={false}
      onPointerMove={handleMove}
      onPointerOut={() => canHover && interactive && onHover(-1)}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      <meshStandardMaterial roughness={0.62} metalness={0.04} />
    </instancedMesh>
  )
}
