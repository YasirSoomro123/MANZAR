import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sectionCameraTarget } from '../../lib/seatEngine.js'
import { buildWalkablePath3D } from '../../lib/routePath.js'

const easeInOutQuint = (t) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2

function unit(x, z) {
  const len = Math.hypot(x, z) || 1
  return { x: x / len, z: z / len }
}

function goalFor(view, seatMap, aspect) {
  const bowl = seatMap.venue.bowl

  if (view.mode === 'eye' && view.seatId) {
    const seat = seatMap.byId.get(view.seatId)
    if (seat) {
      const n = unit(seat.x, seat.z)
      return {
        position: [seat.x - n.x * 0.22, seat.y + 1.26, seat.z - n.z * 0.22],
        target: [0, 1.4, 0],
        fov: aspect < 0.9 ? 72 : 58,
      }
    }
  }

  if (view.mode === 'route' && view.seatId) {
    const seat = seatMap.byId.get(view.seatId)
    if (seat) {
      const route = buildWalkablePath3D(seat, seatMap.venue)
      const gPos = route?.gatePosition || [seat.x * 1.4, 2, seat.z * 1.4]
      const midX = (seat.x + gPos[0]) * 0.5
      const midZ = (seat.z + gPos[2]) * 0.5
      const u = unit(gPos[0], gPos[2])
      const vx = -u.z
      const vz = u.x
      // High 3/4 side angle above the rim so both inside seats and outside gate plaza stay visible.
      const sideSign = seat.x * vx + seat.z * vz >= 0 ? 1 : -1
      return {
        position: [
          midX + u.x * 26 + vx * sideSign * 78,
          64,
          midZ + u.z * 26 + vz * sideSign * 78,
        ],
        target: [midX, 8, midZ],
        fov: aspect < 0.9 ? 54 : 44,
      }
    }
  }

  if (view.mode === 'seat' && view.seatId) {
    const seat = seatMap.byId.get(view.seatId)
    if (seat) {
      const n = unit(seat.x, seat.z)
      return {
        position: [
          seat.x - n.x * 6.4 - n.z * 2.6,
          seat.y + 3.9,
          seat.z - n.z * 6.4 + n.x * 2.6,
        ],
        target: [seat.x, seat.y + 0.35, seat.z],
        fov: 38,
      }
    }
  }

  if (view.mode === 'section' && view.sectionId) {
    const section = seatMap.sections.find((s) => s.id === view.sectionId)
    if (section) return sectionCameraTarget(section, bowl)
  }

  if (view.mode === 'row' && view.sectionId && view.row) {
    const section = seatMap.sections.find((s) => s.id === view.sectionId)
    if (section) {
      const row = Math.min(section.rows, Math.max(1, view.row))
      const a = bowl.seatA + (row - 1) * bowl.rowDepth
      const b = bowl.seatB + (row - 1) * bowl.rowDepth
      const x = a * Math.cos(section.midAngle)
      const z = b * Math.sin(section.midAngle)
      const y = bowl.baseY + (row - 1) * bowl.rowRise
      return {
        position: [x * 0.4, y + 10, z * 0.4],
        target: [x, y + 0.8, z],
        fov: 43,
      }
    }
  }

  const portrait = aspect < 0.9
  return portrait
    ? { position: [0, 116, 156], target: [0, 4, 0], fov: 51 }
    : { position: [0, 150, 210], target: [0, 5, 0], fov: 41 }
}

export default function CameraRig({ view, seatMap, onFlyingChange }) {
  const { camera, controls, size } = useThree()
  const flight = useRef(null)
  const lastKey = useRef(null)
  const tmpTarget = useRef(new THREE.Vector3())
  const aspect = size.width / Math.max(1, size.height)

  useEffect(() => {
    if (!view || lastKey.current === view.key) return
    lastKey.current = view.key

    const goal = goalFor(view, seatMap, aspect)
    const fromPos = camera.position.clone()
    const fromTarget = controls?.target ? controls.target.clone() : new THREE.Vector3(0, 0, 0)

    flight.current = {
      start: null,
      duration: view.mode === 'eye' ? 1.7 : view.mode === 'venue' ? 1.65 : view.mode === 'route' ? 1.35 : 1.25,
      fromPos,
      toPos: new THREE.Vector3(...goal.position),
      fromTarget,
      toTarget: new THREE.Vector3(...goal.target),
      fromFov: camera.fov,
      toFov: goal.fov || 42,
    }

    if (controls) controls.enabled = false
    onFlyingChange(true)
  }, [view, seatMap, controls, aspect, camera, onFlyingChange])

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
