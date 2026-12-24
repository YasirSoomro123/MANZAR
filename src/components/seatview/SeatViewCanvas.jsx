import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildSeatGeometry } from '../venue/SeatInstances.jsx'
import RealisticBus3D from './RealisticBus3D.jsx'
import RealisticCinema3D from './RealisticCinema3D.jsx'
import RealisticTrain3D from './RealisticTrain3D.jsx'
import RealisticPlane3D from './RealisticPlane3D.jsx'
import { formatRs } from '../../lib/seatEngine.js'

const PITCH = { cinema: 0.66, hall: 0.62, bus: 0.55, train: 0.57, plane: 0.55 }
const AISLE = { cinema: 0.55, hall: 0.52, bus: 0.52, train: 0.58, plane: 0.5 }
const ROW_GAP = { cinema: 0.98, hall: 0.94, bus: 0.92, train: 1.0, plane: 0.92 }
const RISE = { cinema: 0.14, hall: 0.11 }

export function isSleeperOption(option) {
  if (!option || option.layout !== 'train') return false
  return /sleeper/i.test(`${option.label || ''} ${option.id || ''} ${option.perks || ''}`)
}

function buildBerthGeometry() {
  const base = new THREE.BoxGeometry(0.52, 0.2, 1.68)
  const mattress = new THREE.BoxGeometry(0.46, 0.09, 1.54)
  mattress.translate(0, 0.14, 0)
  const pillow = new THREE.BoxGeometry(0.34, 0.07, 0.3)
  pillow.translate(0, 0.2, -0.58)
  const rail = new THREE.BoxGeometry(0.54, 0.035, 0.035)
  rail.translate(0, 0.44, 0.84)
  const merged = mergeGeometries([base, mattress, pillow, rail])
  ;[base, mattress, pillow, rail].forEach((g) => g.dispose())
  if (merged) merged.computeVertexNormals()
  return merged
}

const easeInOutQuint = (t) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2

function useSceneLayout(option, seatMap) {
  return useMemo(() => {
    const layout = option.layout || 'cinema'
    const sleeper = isSleeperOption(option)
    const pitch = PITCH[layout] || 0.6
    const aisle = AISLE[layout] || 0.5
    const rowGap = sleeper ? 1.95 : ROW_GAP[layout] || 0.92
    const rise = sleeper ? 0 : RISE[layout] || 0
    const cols = option.cols || 1
    const colX = []
    let cursor = 0
    for (let i = 1; i <= cols; i += 1) {
      colX.push(cursor + pitch / 2)
      cursor += pitch
      if ((option.aisleAfter || []).includes(i)) cursor += aisle
    }
    const width = cursor
    const depth = Math.max(4, (option.rows || 1) * rowGap)
    const frontZ = -depth / 2
    const xOffset = -width / 2
    const byId = new Map()

    seatMap.rows.forEach((row, rowIndex) => {
      let col = 0
      row.cells.forEach((cell) => {
        if (cell.type !== 'seat') return
        const upper = sleeper && col % 2 === 1
        const y = sleeper ? (upper ? 1.76 : 0.64) : 0.3 + rowIndex * rise
        const x = xOffset + (colX[col] ?? 0)
        const z = frontZ + rowGap / 2 + rowIndex * rowGap
        byId.set(cell.seat.id, { x, y, z, upper, ry: Math.PI })
        col += 1
      })
    })

    return { layout, sleeper, width, depth, frontZ, rowGap, rise, byId }
  }, [option, seatMap])
}

function colorForSeat(seat, selected, hovered) {
  if (selected) return [0.039, 0.165, 0.337]
  if (hovered) return [0.46, 0.82, 0.7]
  if (seat.status === 'sold') return [0.64, 0.61, 0.58]
  if (seat.status === 'pending') return [0.95, 0.58, 0.14]
  if (seat.status === 'held') return [0.9, 0.68, 0.22]
  return [0.28, 0.62, 0.52]
}

function SeatMesh({ seatMap, layoutData, selectedIds, hoveredIndex, onHover, onSeatClick, interactive }) {
  const meshRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const color = useMemo(() => new THREE.Color(), [])
  const geometry = useMemo(
    () => (layoutData.sleeper ? buildBerthGeometry() : buildSeatGeometry()),
    [layoutData.sleeper],
  )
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
      const pos = layoutData.byId.get(seat.id)
      if (!pos) return
      dummy.position.set(pos.x, pos.y, pos.z)
      dummy.rotation.set(0, pos.ry, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (typeof mesh.computeBoundingSphere === 'function') mesh.computeBoundingSphere()
  }, [seatMap, layoutData, dummy])

  const paintSeat = (mesh, index) => {
    const seat = seatMap.seats[index]
    if (!seat) return
    const rgb = colorForSeat(seat, selectedSet.has(seat.id), index === hoveredRef.current)
    color.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace)
    mesh.setColorAt(index, color)
  }

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    for (let i = 0; i < seatMap.seats.length; i += 1) paintSeat(mesh, i)
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatMap, layoutData, selectedSet])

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

  useEffect(() => () => geometry.dispose(), [geometry])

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

function CinemaRoom({ dims }) {
  const screenW = Math.min(10, Math.max(4.6, dims.width * 0.92))
  const screenH = screenW * 0.42
  const screenY = 1.5 + screenH / 2
  const screenZ = dims.frontZ - 1.15
  const wallX = dims.width / 2 + 1.05
  const endZ = dims.depth / 2 + 1.3

  return (
    <group>
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[dims.width + 2.4, 0.14, dims.depth + 2.6]} />
        <meshStandardMaterial color="#20252d" roughness={0.96} />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * wallX, 1.25, 0]}>
          <boxGeometry args={[0.18, 2.5, dims.depth + 2.4]} />
          <meshStandardMaterial color="#262c36" roughness={0.9} />
        </mesh>
      ))}

      <mesh position={[0, screenY, screenZ - 0.14]}>
        <boxGeometry args={[screenW + 0.55, screenH + 0.55, 0.24]} />
        <meshStandardMaterial color="#0c2340" roughness={0.6} metalness={0.15} />
      </mesh>
      <mesh position={[0, screenY, screenZ]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshStandardMaterial color="#f6f1e4" emissive="#f3ead2" emissiveIntensity={0.62} roughness={0.55} />
      </mesh>
      <mesh position={[0, screenY + screenH / 2 + 0.34, screenZ + 0.04]}>
        <boxGeometry args={[screenW + 0.68, 0.09, 0.12]} />
        <meshStandardMaterial color="#d8a916" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.55, screenZ + 0.35]}>
        <boxGeometry args={[screenW * 0.8, 0.9, 1.2]} />
        <meshStandardMaterial color="#171c23" roughness={0.85} />
      </mesh>

      <pointLight position={[0, screenY, screenZ + 1.4]} intensity={22} distance={18} decay={2} color="#ffe9c0" />
    </group>
  )
}

function HallRoom({ dims }) {
  const stageW = Math.min(11, Math.max(5, dims.width * 0.95))
  const stageZ = dims.frontZ - 1.0
  const wallX = dims.width / 2 + 1.1
  const endZ = dims.depth / 2 + 1.3

  return (
    <group>
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[dims.width + 2.6, 0.14, dims.depth + 2.8]} />
        <meshStandardMaterial color="#cfc7b6" roughness={0.96} />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * wallX, 1.15, 0]}>
          <boxGeometry args={[0.2, 2.3, dims.depth + 2.6]} />
          <meshStandardMaterial color="#e6dfd2" roughness={0.92} />
        </mesh>
      ))}

      <mesh position={[0, 0.35, stageZ]}>
        <boxGeometry args={[stageW, 0.7, 2.0]} />
        <meshStandardMaterial color="#a98a5f" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.72, stageZ - 0.02]}>
        <boxGeometry args={[stageW, 0.06, 2.02]} />
        <meshStandardMaterial color="#d8a916" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.2, stageZ - 1.15]}>
        <boxGeometry args={[stageW, 3.4, 0.12]} />
        <meshStandardMaterial color="#0c2340" roughness={0.85} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (stageW / 2 + 0.5), 1.85, stageZ - 0.5]}>
          <boxGeometry args={[0.8, 3.0, 0.4]} />
          <meshStandardMaterial color="#7d2536" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function CabinRoom({ dims }) {
  const { layout } = dims
  const wallHeight = layout === 'train' ? 2.6 : layout === 'plane' ? 2.1 : 2.0
  const wallColor = layout === 'bus' ? '#eae4d6' : layout === 'train' ? '#e4ddcf' : '#e8eef1'
  const floorColor = layout === 'bus' ? '#cdc6b7' : layout === 'train' ? '#c9c2b3' : '#dce2e5'
  const glass = '#bcd8e4'
  const wallX = dims.width / 2 + 0.82
  const winY = layout === 'train' ? 1.35 : 1.12
  const winH = layout === 'train' ? 0.62 : 0.55
  const noseZ = dims.frontZ - 0.55

  return (
    <group>
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[dims.width + 2.2, 0.14, dims.depth + 2.4]} />
        <meshStandardMaterial color={floorColor} roughness={0.95} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * wallX, wallHeight / 2, 0]}>
            <boxGeometry args={[0.16, wallHeight, dims.depth + 2.4]} />
            <meshStandardMaterial color={wallColor} roughness={0.9} />
          </mesh>
          <mesh position={[side * (wallX - 0.09), winY, 0]}>
            <boxGeometry args={[0.04, winH, dims.depth * 0.8]} />
            <meshStandardMaterial
              color={glass}
              emissive="#d5ecf6"
              emissiveIntensity={0.32}
              roughness={0.25}
              metalness={0.1}
            />
          </mesh>
          <mesh position={[side * (wallX - 0.1), winY, 0]}>
            <boxGeometry args={[0.06, 0.05, dims.depth * 0.8]} />
            <meshStandardMaterial color="#0c2340" roughness={0.7} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 1.05, noseZ]}>
        <boxGeometry args={[dims.width + 1.9, 2.1, 0.16]} />
        <meshStandardMaterial color="#d8d1c2" roughness={0.9} />
      </mesh>

      {layout === 'bus' ? (
        <group>
          <mesh position={[0, 1.5, noseZ + 0.1]}>
            <boxGeometry args={[dims.width * 0.82, 0.9, 0.05]} />
            <meshStandardMaterial color={glass} emissive="#d5ecf6" emissiveIntensity={0.3} roughness={0.2} />
          </mesh>
          <mesh position={[dims.width * 0.28, 0.75, noseZ + 0.35]}>
            <boxGeometry args={[0.7, 0.18, 0.5]} />
            <meshStandardMaterial color="#243447" roughness={0.7} />
          </mesh>
          <mesh position={[dims.width * 0.28, 1.02, noseZ + 0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.03, 8, 24]} />
            <meshStandardMaterial color="#1b2531" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[dims.width * 0.28, 0.48, noseZ + 0.65]}>
            <boxGeometry args={[0.5, 0.34, 0.5]} />
            <meshStandardMaterial color="#0c2340" roughness={0.8} />
          </mesh>
        </group>
      ) : layout === 'train' ? (
        <group>
          <mesh position={[0, 1.2, noseZ - 0.02]}>
            <boxGeometry args={[1.0, 2.0, 0.08]} />
            <meshStandardMaterial color="#c6bfae" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.65, noseZ + 0.04]}>
            <boxGeometry args={[0.62, 0.62, 0.05]} />
            <meshStandardMaterial color="#bfe0ec" emissive="#cfe8f2" emissiveIntensity={0.25} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.55, noseZ + 0.04]}>
            <boxGeometry args={[0.86, 1.05, 0.05]} />
            <meshStandardMaterial color="#0c2340" roughness={0.75} />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh position={[0, 1.15, noseZ - 0.02]}>
            <boxGeometry args={[1.1, 1.9, 0.08]} />
            <meshStandardMaterial color="#cfd8dc" roughness={0.8} />
          </mesh>
          {[-0.32, 0.32].map((x) => (
            <mesh key={x} position={[x, 1.55, noseZ + 0.04]}>
              <boxGeometry args={[0.34, 0.34, 0.05]} />
              <meshStandardMaterial color="#bfe0ec" emissive="#cfe8f2" emissiveIntensity={0.25} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}

function Interior({ dims }) {
  if (dims.layout === 'cinema') return <CinemaRoom dims={dims} />
  if (dims.layout === 'hall') return <HallRoom dims={dims} />
  return <CabinRoom dims={dims} />
}

function Lights({ dims }) {
  if (dims.layout === 'cinema') {
    return (
      <>
        <hemisphereLight args={['#3b434e', '#10141a', 0.85]} />
        <ambientLight intensity={0.22} />
        <directionalLight position={[0, 7, dims.frontZ - 4]} intensity={0.85} color="#ffe9c4" />
        <directionalLight position={[4, 9, 8]} intensity={0.45} color="#cdd9e6" />
      </>
    )
  }
  return (
    <>
      <hemisphereLight args={['#f2f5f7', '#8d8778', 0.95]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[6, 11, 7]} intensity={1.5} color="#fff3dd" />
      <directionalLight position={[-7, 7, -9]} intensity={0.55} color="#d9e7f1" />
    </>
  )
}

function HoverLabel({ seat, layoutData }) {
  if (!seat) return null
  const pos = layoutData.byId.get(seat.id)
  if (!pos) return null
  return (
    <Html
      position={[pos.x, pos.y + (layoutData.sleeper ? 0.5 : 0.62), pos.z]}
      center
      zIndexRange={[60, 0]}
      style={{ pointerEvents: 'none' }}
    >
      <div className="-translate-y-5 whitespace-nowrap rounded-xl border border-white/20 bg-navy/95 px-2.5 py-1.5 text-center shadow-[0_16px_30px_-14px_rgba(0,0,0,0.6)] backdrop-blur">
        <div className="text-[9.5px] font-semibold leading-none text-cream">
          {seat.label} · {seat.kind}
        </div>
        <div className="mt-1 flex items-center justify-center gap-1.5 text-[8.5px] leading-none">
          <span className="text-cream/75">
            {seat.status === 'available'
              ? 'Available'
              : seat.status === 'pending'
                ? `Pending${seat.bookedBy === 'f' ? ' · ♀ Female' : seat.bookedBy === 'm' ? ' · ♂ Male' : ''}`
                : seat.status === 'held'
                  ? 'On hold'
                  : `Booked${seat.bookedBy === 'f' ? ' · ♀ Female' : seat.bookedBy === 'm' ? ' · ♂ Male' : ''}`}
          </span>
          <span className="h-2 w-px bg-white/15" />
          <span className="font-semibold text-gold">{formatRs(seat.price)}</span>
        </div>
      </div>
    </Html>
  )
}

function overviewFor(dims) {
  if (dims.layout === 'bus') {
    return {
      position: [4.8, Math.min(6.8, dims.depth * 0.34 + 3.2), Math.min(9.5, dims.depth * 0.42 + 3.6)],
      target: [0, 0.75, -0.4],
      fov: 44,
    }
  }
  const cabin = dims.layout === 'train' || dims.layout === 'plane'
  if (cabin) {
    return {
      position: [0, Math.min(6.4, dims.depth * 0.24 + 2.4), Math.min(10, dims.depth * 0.45 + 2.6)],
      target: [0, 1.05, -dims.depth * 0.08],
      fov: 46,
    }
  }
  return {
    position: [0, dims.depth * 0.45 + 3.2, dims.depth * 0.62 + 3.4],
    target: [0, 1.1, -dims.depth * 0.12],
    fov: 44,
  }
}

function goalFor(view, dims) {
  const seat = view.seatId ? dims.byId.get(view.seatId) : null
  if (view.mode === 'exterior' && dims.layout === 'bus') {
    return {
      position: [8.8, 3.2, -dims.depth * 0.72 - 2.6],
      target: [0, 0.85, -0.2],
      fov: 42,
    }
  }
  if (view.mode === 'eye' && seat) {
    const eyeY = seat.y + (dims.sleeper ? (seat.upper ? 0.5 : 0.68) : dims.layout === 'bus' ? 1.02 : 1.12)
    return {
      position: [seat.x, eyeY, seat.z + 0.08],
      target: [0, dims.sleeper ? 1.5 : 1.38, dims.frontZ - 1.8],
      fov: 58,
    }
  }
  return overviewFor(dims)
}

function CameraRig({ view, dims, onFlyingChange }) {
  const { camera, controls } = useThree()
  const flight = useRef(null)
  const lastKey = useRef(null)
  const tmpTarget = useRef(new THREE.Vector3())

  useEffect(() => {
    if (lastKey.current === view.key) return
    lastKey.current = view.key
    const goal = goalFor(view, dims)
    flight.current = {
      start: null,
      duration: view.mode === 'eye' ? 1.35 : 0.9,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...goal.position),
      fromTarget: controls?.target ? controls.target.clone() : new THREE.Vector3(0, 0, 0),
      toTarget: new THREE.Vector3(...goal.target),
      fromFov: camera.fov,
      toFov: goal.fov,
    }
    if (controls) controls.enabled = false
    onFlyingChange(true)
  }, [view, dims, camera, controls, onFlyingChange])

  useFrame((state) => {
    const f = flight.current
    if (!f) return
    if (f.start == null) f.start = state.clock.elapsedTime
    const t = Math.min(1, (state.clock.elapsedTime - f.start) / f.duration)
    const e = easeInOutQuint(t)

    camera.position.lerpVectors(f.fromPos, f.toPos, e)
    tmpTarget.current.copy(f.fromTarget).lerp(f.toTarget, e)
    if (controls) controls.target.copy(tmpTarget.current)
    camera.lookAt(tmpTarget.current)
    camera.fov = f.fromFov + (f.toFov - f.fromFov) * e
    camera.updateProjectionMatrix()

    if (t >= 1) {
      camera.position.copy(f.toPos)
      if (controls) {
        controls.target.copy(f.toTarget)
        controls.update()
      }
      flight.current = null
      onFlyingChange(false)
    }
  })

  return null
}

function ReadySignal({ onReady }) {
  useEffect(() => {
    const t = window.setTimeout(() => onReady?.(), 380)
    return () => window.clearTimeout(t)
  }, [onReady])
  return null
}

function Scene({ item, option, seatMap, dims, selectedIds, view, onSeatClick, onReady }) {
  const [flying, setFlying] = useState(true)
  const [orbiting, setOrbiting] = useState(false)
  const [hovered, setHovered] = useState(-1)
  const hoveredSeat = hovered >= 0 ? seatMap.seats[hovered] : null
  const isBus = dims.layout === 'bus'
  const background = dims.layout === 'cinema' ? '#161b22' : isBus ? '#b8cde0' : '#e8e3d7'

  return (
    <>
      <color attach="background" args={[background]} />
      {isBus && <fog attach="fog" args={['#c8d8e6', 22, 62]} />}
      <Lights dims={dims} />
      {isBus ? (
        <RealisticBus3D
          dims={dims}
          item={item}
          option={option}
          seatMap={seatMap}
          selectedIds={selectedIds}
          hoveredIndex={hovered}
          onHover={setHovered}
          onSeatClick={onSeatClick}
          viewMode={view.mode}
        />
      ) : dims.layout === 'cinema' ? (
        <RealisticCinema3D
          dims={dims}
          item={item}
          option={option}
          seatMap={seatMap}
          selectedIds={selectedIds}
          hoveredIndex={hovered}
          onHover={setHovered}
          onSeatClick={onSeatClick}
          viewMode={view.mode}
        />
      ) : dims.layout === 'train' ? (
        <RealisticTrain3D
          dims={dims}
          item={item}
          option={option}
          seatMap={seatMap}
          selectedIds={selectedIds}
          hoveredIndex={hovered}
          onHover={setHovered}
          onSeatClick={onSeatClick}
          viewMode={view.mode}
        />
      ) : dims.layout === 'plane' ? (
        <RealisticPlane3D
          dims={dims}
          option={option}
          seatMap={seatMap}
          selectedIds={selectedIds}
          hoveredIndex={hovered}
          onHover={setHovered}
          onSeatClick={onSeatClick}
          viewMode={view.mode}
        />
      ) : (
        <>
          <Interior dims={dims} />
          <SeatMesh
            seatMap={seatMap}
            layoutData={dims}
            selectedIds={selectedIds}
            hoveredIndex={hovered}
            onHover={setHovered}
            onSeatClick={onSeatClick}
            interactive={!flying && !orbiting}
          />
        </>
      )}
      <HoverLabel seat={hoveredSeat} layoutData={dims} />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.85}
        minDistance={isBus ? 2.8 : 2.2}
        maxDistance={Math.max(26, dims.depth * 2.2)}
        minPolarAngle={0.12}
        maxPolarAngle={isBus ? 1.48 : 1.5}
        enabled={!flying && view.mode !== 'eye'}
        onStart={() => setOrbiting(true)}
        onEnd={() => setOrbiting(false)}
      />

      <CameraRig view={view} dims={dims} onFlyingChange={setFlying} />
      <ReadySignal onReady={onReady} />
    </>
  )
}

export default function SeatViewCanvas({ item = null, option, seatMap, selectedIds, view, onSeatClick, onReady }) {
  const dims = useSceneLayout(option, seatMap)
  const initial = useMemo(() => overviewFor(dims).position, [dims])

  return (
    <Canvas
      key={option.id}
      dpr={[1, 1.75]}
      camera={{ position: initial, fov: 44, near: 0.1, far: 400 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 0.98
      }}
      performance={{ min: 0.6 }}
    >
      <Suspense fallback={null}>
        <Scene
          item={item}
          option={option}
          seatMap={seatMap}
          dims={dims}
          selectedIds={selectedIds}
          view={view}
          onSeatClick={onSeatClick}
          onReady={onReady}
        />
      </Suspense>
    </Canvas>
  )
}
