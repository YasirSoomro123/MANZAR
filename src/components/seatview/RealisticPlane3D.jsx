import { useMemo, useRef } from 'react'
import * as THREE from 'three'

function AirlineSeat({ seat, pos, isSelected, isHovered, onHover, onClick, index }) {
  const downRef = useRef(null)
  const isSold = seat.status === 'sold'
  const isPending = seat.status === 'pending'
  const isHeld = seat.status === 'held' && !isSelected

  const fabric = isSelected
    ? '#0a2a56'
    : isHovered && !isSold && !isPending && !isHeld
      ? '#2563eb'
      : isSold
        ? seat.bookedBy === 'f' ? '#a06f85' : '#64748b'
        : isPending
          ? '#d97706'
          : isHeld
            ? '#eab308'
            : '#164e63'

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
      {/* Aluminum airline frame legs */}
      {[-0.17, 0.17].map((lx) => (
        <mesh key={lx} position={[lx, -0.15, 0.02]}>
          <boxGeometry args={[0.04, 0.28, 0.3]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.75} />
        </mesh>
      ))}
      {/* Sculpted Seat Cushion */}
      <mesh position={[0, 0.02, 0.02]}>
        <boxGeometry args={[0.46, 0.095, 0.44]} />
        <meshStandardMaterial color={fabric} roughness={0.86} />
      </mesh>
      {/* Contoured Aircraft Seatback */}
      <group position={[0, 0.36, 0.2]} rotation={[0.14, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.45, 0.64, 0.085]} />
          <meshStandardMaterial color={fabric} roughness={0.86} />
        </mesh>
        {/* White Airline Antimacassar Headrest Cover */}
        <mesh position={[0, 0.27, -0.05]}>
          <boxGeometry args={[0.3, 0.22, 0.014]} />
          <meshStandardMaterial color={isSelected ? '#fccc00' : '#ffffff'} roughness={0.9} />
        </mesh>
      </group>
      {/* Armrests */}
      {[-0.25, 0.25].map((ax) => (
        <mesh key={ax} position={[ax, 0.2, 0.04]}>
          <boxGeometry args={[0.05, 0.045, 0.34]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
        </mesh>
      ))}

      {(isSold || isPending) && seat.bookedBy && (
        <mesh position={[0, 0.84, 0.23]}>
          <sphereGeometry args={[0.072, 12, 12]} />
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

export default function RealisticPlane3D({
  dims,
  option,
  seatMap,
  selectedIds,
  hoveredIndex,
  onHover,
  onSeatClick,
  viewMode,
}) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const cabinW = dims.width + 1.05
  const halfW = cabinW / 2
  const frontZ = dims.frontZ - 1.1
  const backZ = dims.depth / 2 + 1.0
  const centerZ = (frontZ + backZ) / 2
  const cabinLen = backZ - frontZ
  const windowCount = Math.max(8, option?.rows || 12)
  const eyeMode = viewMode === 'eye'

  return (
    <group>
      {/* Carpeted Aircraft Floor + Illuminated Emergency Aisle Guide Strips */}
      <mesh position={[0, -0.04, centerZ]}>
        <boxGeometry args={[cabinW, 0.1, cabinLen]} />
        <meshStandardMaterial color="#1e293b" roughness={0.94} />
      </mesh>
      {[-0.23, 0.23].map((ex) => (
        <mesh key={ex} position={[ex, 0.015, centerZ]}>
          <boxGeometry args={[0.025, 0.01, cabinLen - 0.8]} />
          <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
        </mesh>
      ))}

      {/* Curved White Aircraft Fuselage Side Walls + Oval Windows */}
      {[-1, 1].map((side) => {
        const wx = side * (halfW + 0.06)
        return (
          <group key={`pwall-${side}`}>
            <mesh position={[wx, 1.15, centerZ]}>
              <boxGeometry args={[0.16, 2.35, cabinLen]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.48} metalness={0.08} />
            </mesh>
            {/* Iconic Oval Aircraft Windows overlooking bright sky */}
            {Array.from({ length: windowCount }).map((_, idx) => {
              const wz = frontZ + 0.9 + ((cabinLen - 1.6) * idx) / Math.max(1, windowCount - 1)
              return (
                <mesh key={idx} position={[wx - side * 0.09, 1.24, wz]} scale={[1, 1.32, 0.85]}>
                  <boxGeometry args={[0.04, 0.34, 0.28]} />
                  <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
                </mesh>
              )
            })}
            {/* Sculpted Overhead Luggage Bins */}
            <mesh position={[wx - side * 0.42, 1.98, centerZ]}>
              <boxGeometry args={[0.72, 0.42, cabinLen - 0.8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            {/* Signature Airbus/Boeing Cool-Blue Mood LED Cove Lighting */}
            <mesh position={[wx - side * 0.68, 1.82, centerZ]}>
              <boxGeometry args={[0.04, 0.04, cabinLen - 0.8]} />
              <meshBasicMaterial color="#38bdf8" toneMapped={false} />
            </mesh>
          </group>
        )
      })}

      {/* Front Galley Bulkhead, Cockpit Door & Green EXIT Sign */}
      <group position={[0, 0, frontZ]}>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[cabinW + 0.2, 2.35, 0.16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.98, 0.09]}>
          <boxGeometry args={[0.78, 1.92, 0.04]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 2.08, 0.1]}>
          <boxGeometry args={[0.52, 0.18, 0.04]} />
          <meshBasicMaterial color="#16a34a" toneMapped={false} />
        </mesh>
      </group>

      {/* Curved Aircraft Ceiling (in Eye-level Seat View) */}
      {eyeMode && (
        <mesh position={[0, 2.28, centerZ]}>
          <boxGeometry args={[cabinW + 0.18, 0.14, cabinLen]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.48} />
        </mesh>
      )}

      {/* Airline Seats */}
      {seatMap.seats.map((seat, i) => {
        const pos = dims.byId.get(seat.id)
        if (!pos) return null
        return (
          <AirlineSeat
            key={seat.id}
            seat={seat}
            pos={pos}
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
