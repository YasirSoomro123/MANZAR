import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function useCoachDisplayTexture(title, subtitle) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#071a12'
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = '#eab308'
    ctx.font = 'bold 30px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(title || 'PAKISTAN RAILWAYS').toUpperCase().slice(0, 28), 256, 56)
    ctx.fillStyle = '#86efac'
    ctx.font = '600 22px Inter, sans-serif'
    ctx.fillText(String(subtitle || 'AC COACH · ON TIME').slice(0, 34), 256, 98)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [title, subtitle])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function CeilingFan({ position }) {
  const bladeRef = useRef(null)
  useFrame((_, delta) => {
    if (bladeRef.current) bladeRef.current.rotation.y += delta * 5.2
  })
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
      </mesh>
      <group ref={bladeRef} position={[0, -0.09, 0]}>
        {[0, Math.PI * 0.66, Math.PI * 1.33].map((ang, i) => (
          <mesh key={i} rotation={[0, ang, 0]} position={[Math.cos(ang) * 0.18, 0, Math.sin(ang) * 0.18]}>
            <boxGeometry args={[0.32, 0.015, 0.08]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function TrainSeatOrBerth({ seat, pos, sleeper, isSelected, isHovered, onHover, onClick, index }) {
  const downRef = useRef(null)
  const isSold = seat.status === 'sold'
  const isPending = seat.status === 'pending'
  const isHeld = seat.status === 'held' && !isSelected

  const fabric = isSelected
    ? '#0a2a56'
    : isHovered && !isSold && !isPending && !isHeld
      ? '#34d399'
      : isSold
        ? seat.bookedBy === 'f' ? '#9e6b82' : '#64748b'
        : isPending
          ? '#d97706'
          : isHeld
            ? '#eab308'
            : '#0f5e3e'

  return (
    <group
      position={[pos.x, pos.y, pos.z]}
      onPointerMove={(e) => { e.stopPropagation(); onHover(index) }}
      onPointerOut={() => onHover(-1)}
      onPointerDown={(e) => { downRef.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } }}
      onClick={(e) => {
        if (!downRef.current) return
        const dist = Math.hypot(e.nativeEvent.clientX - downRef.current.x, e.nativeEvent.clientY - downRef.current.y)
        downRef.current = null
        if (dist > 8) return
        e.stopPropagation()
        onClick(seat)
      }}
    >
      {sleeper ? (
        <group>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.56, 0.14, 1.56]} />
            <meshStandardMaterial color="#4b5563" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.5, 0.1, 1.48]} />
            <meshStandardMaterial color={fabric} roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.18, -0.56]}>
            <boxGeometry args={[0.36, 0.08, 0.28]} />
            <meshStandardMaterial color="#f8f6f2" roughness={0.92} />
          </mesh>
          <mesh position={[0.25, 0.24, 0]}>
            <boxGeometry args={[0.03, 0.03, 1.48]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.2, 0.28, 0.24]} />
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.5, 0.11, 0.46]} />
            <meshStandardMaterial color={fabric} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.37, 0.2]} rotation={[0.12, 0, 0]}>
            <boxGeometry args={[0.49, 0.64, 0.1]} />
            <meshStandardMaterial color={fabric} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.62, 0.14]}>
            <boxGeometry args={[0.34, 0.2, 0.02]} />
            <meshStandardMaterial color={isSelected ? '#fccc00' : '#f5f3ee'} roughness={0.9} />
          </mesh>
          {[-0.27, 0.27].map((ax) => (
            <mesh key={ax} position={[ax, 0.2, 0.02]}>
              <boxGeometry args={[0.055, 0.05, 0.34]} />
              <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.4} />
            </mesh>
          ))}
        </group>
      )}

      {(isSold || isPending) && seat.bookedBy && (
        <mesh position={[0, sleeper ? 0.42 : 0.88, sleeper ? -0.4 : 0.22]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial
            color={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissive={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissiveIntensity={0.5}
          />
        </mesh>
      )}
    </group>
  )
}

export default function RealisticTrain3D({
  dims,
  item,
  option,
  seatMap,
  selectedIds,
  hoveredIndex,
  onHover,
  onSeatClick,
  viewMode,
}) {
  const displayTex = useCoachDisplayTexture(
    `${item?.title || 'GREEN LINE'} · COACH ${option?.coach || 'C1'}`,
    item?.fromLabel && item?.toLabel ? `${item.fromLabel} → ${item.toLabel}` : option?.label,
  )
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const coachW = dims.width + 1.25
  const halfW = coachW / 2
  const frontZ = dims.frontZ - 1.0
  const backZ = dims.depth / 2 + 1.0
  const centerZ = (frontZ + backZ) / 2
  const coachLen = backZ - frontZ
  const eyeMode = viewMode === 'eye'

  return (
    <group>
      {/* Coach Floor & Runner */}
      <mesh position={[0, -0.04, centerZ]}>
        <boxGeometry args={[coachW, 0.1, coachLen]} />
        <meshStandardMaterial color="#3c3a36" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.015, centerZ]}>
        <boxGeometry args={[0.72, 0.018, coachLen - 0.5]} />
        <meshStandardMaterial color="#14532d" roughness={0.95} />
      </mesh>

      {/* Cream & Teak Wood-Paneled Coach Walls + Framed Windows */}
      {[-1, 1].map((side) => {
        const wx = side * halfW
        return (
          <group key={`twall-${side}`}>
            <mesh position={[wx, 0.45, centerZ]}>
              <boxGeometry args={[0.14, 0.92, coachLen]} />
              <meshStandardMaterial color="#6e4b32" roughness={0.72} />
            </mesh>
            <mesh position={[wx, 1.48, centerZ]}>
              <boxGeometry args={[0.06, 1.15, coachLen - 0.6]} />
              <meshStandardMaterial color="#1e3a4c" emissive="#93c5fd" emissiveIntensity={0.22} transparent opacity={0.42} roughness={0.14} metalness={0.5} />
            </mesh>
            <mesh position={[wx, 2.25, centerZ]}>
              <boxGeometry args={[0.16, 0.55, coachLen]} />
              <meshStandardMaterial color="#eae3d5" roughness={0.75} />
            </mesh>
            {/* Stainless Steel Overhead Luggage Rack */}
            <mesh position={[wx - side * 0.4, 2.12, centerZ]}>
              <boxGeometry args={[0.62, 0.05, coachLen - 1.2]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.8} />
            </mesh>
          </group>
        )
      })}

      {/* Coach Vestibule End Bulkhead + Sliding Glass Door + LED Sign */}
      <group position={[0, 0, frontZ]}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[coachW + 0.1, 2.55, 0.16]} />
          <meshStandardMaterial color="#ddd5c5" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.05, 0.09]}>
          <boxGeometry args={[0.92, 2.05, 0.04]} />
          <meshStandardMaterial color="#0f4c35" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.45, 0.12]}>
          <boxGeometry args={[0.6, 0.65, 0.02]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.5} />
        </mesh>
        <mesh position={[0, 2.18, 0.11]}>
          <boxGeometry args={[1.65, 0.34, 0.06]} />
          <meshBasicMaterial map={displayTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Ceiling & Spinning Fans (visible in Eye-level Seat View) */}
      {eyeMode && (
        <group>
          <mesh position={[0, 2.55, centerZ]}>
            <boxGeometry args={[coachW + 0.12, 0.14, coachLen]} />
            <meshStandardMaterial color="#f2efe9" roughness={0.7} />
          </mesh>
          {[-0.45, 0.45].map((lx) => (
            <mesh key={lx} position={[lx, 2.46, centerZ]}>
              <boxGeometry args={[0.08, 0.02, coachLen - 1.2]} />
              <meshBasicMaterial color="#fffbeb" toneMapped={false} />
            </mesh>
          ))}
          {[-3.2, 0, 3.2].map((fz) => (
            <CeilingFan key={fz} position={[0, 2.46, fz]} />
          ))}
        </group>
      )}

      {/* Train Seats or AC Sleeper Berths */}
      {seatMap.seats.map((seat, i) => {
        const pos = dims.byId.get(seat.id)
        if (!pos) return null
        return (
          <TrainSeatOrBerth
            key={seat.id}
            seat={seat}
            pos={pos}
            sleeper={dims.sleeper}
            index={i}
            isSelected={selectedSet.has(seat.id)}
            isHovered={i === hoveredIndex}
            onHover={onHover}
            onClick={onSeatClick}
          />
        )
      })}
    </group>
  )
}
