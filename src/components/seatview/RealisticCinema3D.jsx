import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function useMovieScreenTexture(title, venue, subtitle) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const grad = ctx.createRadialGradient(512, 230, 60, 512, 256, 620)
    grad.addColorStop(0, '#f4efe2')
    grad.addColorStop(0.55, '#a8b0bb')
    grad.addColorStop(1, '#262b33')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1024, 512)

    // Cinema subtle lens wash vignette
    ctx.fillStyle = 'rgba(0, 18, 48, 0.25)'
    ctx.fillRect(0, 0, 1024, 62)
    ctx.fillRect(0, 450, 1024, 62)

    ctx.fillStyle = '#0a1c36'
    ctx.textAlign = 'center'
    ctx.font = 'bold 26px Inter, sans-serif'
    ctx.fillText((venue || 'NUEPLEX CINEMAS · DOLBY ATMOS').toUpperCase().slice(0, 44), 512, 165)

    ctx.fillStyle = '#081528'
    ctx.font = 'bold 68px Fraunces, Georgia, serif'
    ctx.fillText(String(title || 'NOW SHOWING').slice(0, 22), 512, 275)

    ctx.fillStyle = '#8e1b24'
    ctx.font = 'bold 24px Inter, sans-serif'
    ctx.fillText(String(subtitle || '4K LASER · PICK YOUR SEAT IN 3D').slice(0, 46), 512, 345)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [title, venue, subtitle])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useCinemaCarpetTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#6b3e1e'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(218, 165, 32, 0.28)'
    ctx.lineWidth = 4
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath()
        ctx.arc(x + 32, y + 32, 22, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(4, 6)
    return tex
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function CinemaSeat({ seat, pos, isSelected, isHovered, onHover, onClick, index }) {
  const pulseRef = useRef(null)
  const downRef = useRef(null)
  const isSold = seat.status === 'sold'
  const isPending = seat.status === 'pending'
  const isHeld = seat.status === 'held' && !isSelected

  // Authentic Nueplex plush crimson-red velvet seats (Photos 5 & 6!)
  const velvetColor = isSelected
    ? '#0c2b5c'
    : isHovered && !isSold && !isPending && !isHeld
      ? '#cf2b37'
      : isSold
        ? '#4a3539'
        : isPending
          ? '#d97706'
          : isHeld
            ? '#eab308'
            : '#a81f2a'

  const headrestColor = isSelected ? '#fccc00' : isPending ? '#fef3c7' : '#f4f0e8'

  useFrame(({ clock }) => {
    if (pulseRef.current && (isSelected || isPending)) {
      const s = 1 + Math.sin(clock.elapsedTime * 3.5) * 0.08
      pulseRef.current.scale.setScalar(s)
    }
  })

  return (
    <group
      position={[pos.x, pos.y, pos.z]}
      onPointerMove={(e) => {
        e.stopPropagation()
        onHover(index)
      }}
      onPointerOut={() => onHover(-1)}
      onPointerDown={(e) => {
        downRef.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY }
      }}
      onClick={(e) => {
        if (!downRef.current) return
        const dist = Math.hypot(e.nativeEvent.clientX - downRef.current.x, e.nativeEvent.clientY - downRef.current.y)
        downRef.current = null
        if (dist > 8) return
        e.stopPropagation()
        onClick(seat)
      }}
    >
      {/* Heavy pedestal base */}
      <mesh position={[0, -0.14, 0.03]}>
        <boxGeometry args={[0.38, 0.24, 0.34]} />
        <meshStandardMaterial color="#181214" roughness={0.85} />
      </mesh>
      {/* Deep plush seat cushion */}
      <mesh position={[0, 0.03, 0.02]}>
        <boxGeometry args={[0.56, 0.14, 0.48]} />
        <meshStandardMaterial color={velvetColor} roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.03, -0.22]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 0.56, 10]} />
        <meshStandardMaterial color={velvetColor} roughness={0.92} />
      </mesh>

      {/* High sculpted plush backrest + white Nueplex antimacassar cover */}
      <group position={[0, 0.42, 0.22]} rotation={[0.16, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.55, 0.72, 0.12]} />
          <meshStandardMaterial color={velvetColor} roughness={0.93} />
        </mesh>
        {/* Sculpted headrest wings */}
        <mesh position={[0, 0.34, -0.02]}>
          <boxGeometry args={[0.48, 0.2, 0.13]} />
          <meshStandardMaterial color={velvetColor} roughness={0.9} />
        </mesh>
        {/* Crisp white headrest cloth cover */}
        <mesh position={[0, 0.3, -0.09]}>
          <boxGeometry args={[0.31, 0.24, 0.014]} />
          <meshStandardMaterial color={headrestColor} roughness={0.92} />
        </mesh>
      </group>

      {/* Dark cupholder armrests */}
      {[-0.29, 0.29].map((ax) => (
        <group key={ax} position={[ax, 0.22, 0.02]}>
          <mesh>
            <boxGeometry args={[0.075, 0.08, 0.4]} />
            <meshStandardMaterial color="#1f1719" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.04, -0.18]}>
            <cylinderGeometry args={[0.042, 0.042, 0.06, 12]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Small emerald availability dot on free seats */}
      {seat.status === 'available' && !isSelected && (
        <mesh position={[0, -0.05, -0.25]}>
          <boxGeometry args={[0.24, 0.022, 0.02]} />
          <meshBasicMaterial color="#10b981" toneMapped={false} />
        </mesh>
      )}

      {/* Pink ♀ / Blue ♂ indicator dot on booked or pending seats */}
      {(isSold || isPending) && seat.bookedBy && (
        <mesh position={[0, 0.92, 0.24]}>
          <sphereGeometry args={[0.078, 12, 12]} />
          <meshStandardMaterial
            color={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissive={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissiveIntensity={0.5}
            roughness={0.3}
          />
        </mesh>
      )}

      {(isSelected || isPending) && (
        <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0.03]}>
          <ringGeometry args={[0.31, 0.39, 22]} />
          <meshBasicMaterial color={isSelected ? '#fccc00' : '#f59e0b'} transparent opacity={0.92} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

export default function RealisticCinema3D({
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
  const carpetTex = useCinemaCarpetTexture()
  const screenTex = useMovieScreenTexture(item?.title, item?.venue, option?.label ? `${option.label} · Dolby Atmos` : '')
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const roomW = dims.width + 2.8
  const halfW = roomW / 2
  const screenW = Math.min(11.6, Math.max(6.2, dims.width * 0.96))
  const screenH = screenW * 0.44
  const screenY = 1.65 + screenH / 2
  const screenZ = dims.frontZ - 1.65
  const backZ = dims.depth / 2 + 1.5
  const wallH = 5.4
  const centerZ = (screenZ + backZ) / 2
  const roomLen = backZ - screenZ
  const eyeMode = viewMode === 'eye'

  return (
    <group>
      {/* Warm golden-brown cinema carpet floor & stepped risers */}
      <mesh position={[0, -0.1, centerZ]}>
        <boxGeometry args={[roomW + 0.6, 0.2, roomLen + 0.8]} />
        <meshStandardMaterial map={carpetTex} roughness={0.96} />
      </mesh>
      {seatMap.rows.map((row, rIdx) => {
        const z = dims.frontZ + dims.rowGap / 2 + rIdx * dims.rowGap
        const y = rIdx * dims.rise
        return (
          <group key={row.key}>
            <mesh position={[0, y * 0.5, z]}>
              <boxGeometry args={[roomW, Math.max(0.08, y + 0.08), dims.rowGap + 0.04]} />
              <meshStandardMaterial map={carpetTex} roughness={0.96} />
            </mesh>
            {/* Glowing warm gold brass step-edge LED nosing */}
            <mesh position={[0, y + 0.05, z - dims.rowGap / 2]}>
              <boxGeometry args={[roomW - 0.3, 0.028, 0.035]} />
              <meshBasicMaterial color="#eab308" toneMapped={false} />
            </mesh>
          </group>
        )
      })}

      {/* Front stage deck washing screen light */}
      <mesh position={[0, 0.08, screenZ + 1.15]}>
        <boxGeometry args={[roomW, 0.22, 2.2]} />
        <meshStandardMaterial color="#8c5425" roughness={0.82} />
      </mesh>

      {/* Dark fluted acoustic side walls + red/grey art circles + curved LED sconces (Photos 5 & 6!) */}
      {[-1, 1].map((side) => {
        const wx = side * halfW
        return (
          <group key={`cwall-${side}`}>
            <mesh position={[wx, wallH / 2 - 0.1, centerZ]}>
              <boxGeometry args={[0.24, wallH, roomLen + 0.4]} />
              <meshStandardMaterial color="#18191e" roughness={0.92} />
            </mesh>
            {/* Vertical dark acoustic pilasters & glowing curved white wall sconces */}
            {Array.from({ length: 6 }).map((_, i) => {
              const pz = screenZ + 1.8 + ((roomLen - 2.8) * i) / 5
              return (
                <group key={i} position={[wx - side * 0.14, 0, pz]}>
                  <mesh position={[0, wallH / 2 - 0.1, 0]}>
                    <boxGeometry args={[0.16, wallH, 0.38]} />
                    <meshStandardMaterial color="#0e0f12" roughness={0.94} />
                  </mesh>
                  {/* Signature Nueplex curved glowing LED light arc on wall */}
                  <mesh position={[-side * 0.08, 2.85, 0]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.25]}>
                    <torusGeometry args={[0.62, 0.042, 8, 22, Math.PI * 0.85]} />
                    <meshBasicMaterial color="#f5f7ff" toneMapped={false} />
                  </mesh>
                  {/* Geometric crimson accent panel */}
                  <mesh position={[-side * 0.02, 1.55, 0.72]}>
                    <boxGeometry args={[0.04, 1.5, 0.55]} />
                    <meshStandardMaterial color={i % 2 === 0 ? '#7f1d26' : '#3a3d45'} roughness={0.85} />
                  </mesh>
                </group>
              )
            })}
          </group>
        )
      })}

      {/* Rear projection wall */}
      <mesh position={[0, wallH / 2 - 0.1, backZ]}>
        <boxGeometry args={[roomW + 0.4, wallH, 0.25]} />
        <meshStandardMaterial color="#111216" roughness={0.95} />
      </mesh>
      {/* Front cinema screen wall */}
      <mesh position={[0, wallH / 2 - 0.1, screenZ - 0.22]}>
        <boxGeometry args={[roomW + 0.4, wallH, 0.25]} />
        <meshStandardMaterial color="#090a0d" roughness={0.95} />
      </mesh>

      {/* Massive slightly-curved cinema screen with subtle projector wash */}
      <group position={[0, screenY, screenZ + 0.02]}>
        <mesh position={[0, 0, -0.09]}>
          <boxGeometry args={[screenW + 0.45, screenH + 0.45, 0.12]} />
          <meshStandardMaterial color="#050608" roughness={0.7} />
        </mesh>
        <mesh>
          <planeGeometry args={[screenW, screenH]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} />
        </mesh>
        <pointLight position={[0, -0.2, 2.5]} intensity={14} distance={18} decay={2} color="#fff1d6" />
      </group>

      {/* Recessed ceiling (visible in Eye-level Seat View) */}
      {eyeMode && (
        <mesh position={[0, wallH - 0.15, centerZ]}>
          <boxGeometry args={[roomW + 0.2, 0.18, roomLen + 0.2]} />
          <meshStandardMaterial color="#0b0c10" roughness={0.95} />
        </mesh>
      )}

      {/* Cinema Seats */}
      {seatMap.seats.map((seat, i) => {
        const pos = dims.byId.get(seat.id)
        if (!pos) return null
        return (
          <CinemaSeat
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
