import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Html } from '@react-three/drei'

function liveryFor(operator = '') {
  const name = String(operator).toLowerCase()
  if (name.includes('faisal')) {
    return { body: '#f4f7f5', primary: '#0b5a3c', accent: '#eab21f', label: 'FAISAL MOVERS' }
  }
  if (name.includes('skyways')) {
    return { body: '#f3f6fb', primary: '#124e8a', accent: '#38bdf8', label: 'SKYWAYS' }
  }
  if (name.includes('niazi')) {
    return { body: '#faf5f4', primary: '#7f1d1d', accent: '#eab21f', label: 'NIAZI EXPRESS' }
  }
  if (name.includes('bilal')) {
    return { body: '#f2f7f7', primary: '#0f4c5c', accent: '#f59e0b', label: 'BILAL TRAVELS' }
  }
  if (name.includes('q-connect')) {
    return { body: '#f4f5f7', primary: '#1e293b', accent: '#10b981', label: 'Q-CONNECT' }
  }
  return { body: '#f7f5ef', primary: '#062049', accent: '#fccc00', label: 'DAEWOO EXPRESS' }
}

function useDestinationTexture(title, subtitle, accent) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#090d14'
    ctx.fillRect(0, 0, 512, 128)
    // Subtle LED matrix grid
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    for (let x = 0; x < 512; x += 6) {
      for (let y = 0; y < 128; y += 6) {
        ctx.fillRect(x, y, 2, 2)
      }
    }
    ctx.fillStyle = accent || '#fccc00'
    ctx.font = 'bold 34px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(title || 'MANZAR EXPRESS').slice(0, 26), 256, 56)
    ctx.fillStyle = '#9ee8cf'
    ctx.font = '600 24px Inter, sans-serif'
    ctx.fillText(String(subtitle || 'AC BUSINESS · WIFI · LIVE').slice(0, 34), 256, 98)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [title, subtitle, accent])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useCabinTvTexture(operator, routeText, departText, freeCount, totalCount, accent) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 512, 256)
    grad.addColorStop(0, '#04142e')
    grad.addColorStop(1, '#0b3060')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 256)

    ctx.fillStyle = accent || '#fccc00'
    ctx.fillRect(0, 0, 512, 10)
    ctx.font = 'bold 28px Inter, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(operator || 'MANZAR COACH', 28, 56)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 38px Inter, sans-serif'
    ctx.fillText(routeText || 'Lahore → Islamabad', 28, 118)

    ctx.fillStyle = '#93c5fd'
    ctx.font = '600 22px Inter, sans-serif'
    ctx.fillText(`Departure: ${departText || '07:00'}  ·  AC · Wi-Fi · USB`, 28, 162)

    ctx.fillStyle = '#1f8a5b'
    ctx.fillRect(28, 188, 456, 44)
    ctx.fillStyle = '#ecfdf5'
    ctx.font = 'bold 22px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${freeCount} / ${totalCount} Seats Available`, 256, 218)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [operator, routeText, departText, freeCount, totalCount, accent])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useCarpetTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#252c36'
    ctx.fillRect(0, 0, 256, 512)
    // Woven aisle runner
    ctx.fillStyle = '#1c232d'
    ctx.fillRect(92, 0, 72, 512)
    ctx.fillStyle = '#d8a916'
    ctx.fillRect(92, 0, 3, 512)
    ctx.fillRect(161, 0, 3, 512)
    // Subtle carpet specks
    for (let i = 0; i < 3200; i += 1) {
      const x = (i * 73) % 256
      const y = (i * 137) % 512
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)'
      ctx.fillRect(x, y, 2, 2)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1, 3)
    return tex
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useRoadTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#2c3038'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4000; i += 1) {
      const x = (i * 97) % 512
      const y = (i * 193) % 512
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)'
      ctx.fillRect(x, y, 2, 2)
    }
    // Side solid lines
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(28, 0, 8, 512)
    ctx.fillRect(476, 0, 8, 512)
    // Center dashed lane markings
    ctx.fillStyle = '#facc15'
    for (let y = 0; y < 512; y += 96) {
      ctx.fillRect(250, y, 12, 52)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1, 14)
    return tex
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function Wheel({ position, spinRef }) {
  const ref = useRef(null)
  useEffect(() => {
    if (spinRef && ref.current) spinRef.current.push(ref.current)
    return () => {
      if (spinRef && ref.current) {
        spinRef.current = spinRef.current.filter((item) => item !== ref.current)
      }
    }
  }, [spinRef])

  return (
    <group position={position} ref={ref}>
      {/* Rubber Tire */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.52, 0.52, 0.3, 24]} />
        <meshStandardMaterial color="#181b20" roughness={0.92} metalness={0.05} />
      </mesh>
      {/* Tire Tread bevel */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.42, 0.09, 10, 24]} />
        <meshStandardMaterial color="#1f2329" roughness={0.85} />
      </mesh>
      {/* Alloy Rim */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.31, 0.31, 0.32, 18]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.78} />
      </mesh>
      {/* Rim Hub */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.35, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  )
}

function CoachSeat3D({ seat, pos, isSelected, isHovered, onHover, onClick, index }) {
  const pulseRef = useRef(null)
  const isSold = seat.status === 'sold'
  const isPending = seat.status === 'pending'
  const isHeld = seat.status === 'held' && !isSelected

  // Authentic Pakistani Luxury Coach two-tone crimson & cream leather (Photo 7!)
  const trimColor = isSelected
    ? '#0a2a56'
    : isHovered && !isSold && !isPending && !isHeld
      ? '#c81e2c'
      : isSold
        ? '#5b4b4f'
        : isPending
          ? '#d97706'
          : isHeld
            ? '#eab308'
            : '#a51f2b'

  const centerLeather = isSelected
    ? '#174082'
    : isSold
      ? '#7c6f72'
      : isPending
        ? '#fde68a'
        : isHeld
          ? '#fef3c7'
          : '#dfd3c1'

  const emissive = isSelected ? '#1e4fa3' : isPending ? '#92400e' : '#000000'
  const emissiveIntensity = isSelected ? 0.35 : isPending ? 0.25 : 0

  useFrame(({ clock }) => {
    if (pulseRef.current && (isSelected || isPending)) {
      const s = 1 + Math.sin(clock.elapsedTime * 3.6) * 0.08
      pulseRef.current.scale.setScalar(s)
    }
  })

  const downRef = useRef(null)

  return (
    <group
      position={[pos.x, pos.y, pos.z]}
      rotation={[0, 0, 0]}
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
      {/* Metallic Pedestal */}
      <mesh position={[0, -0.14, 0.04]}>
        <boxGeometry args={[0.12, 0.28, 0.14]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0, -0.27, 0.06]}>
        <boxGeometry args={[0.38, 0.03, 0.32]} />
        <meshStandardMaterial color="#1f2937" roughness={0.55} metalness={0.55} />
      </mesh>

      {/* Seat Cushion (Two-Tone Crimson + Cream Leather) */}
      <mesh position={[0, 0.02, 0.02]}>
        <boxGeometry args={[0.48, 0.1, 0.44]} />
        <meshStandardMaterial color={trimColor} emissive={emissive} emissiveIntensity={emissiveIntensity} roughness={0.58} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.072, 0.01]}>
        <boxGeometry args={[0.31, 0.015, 0.38]} />
        <meshStandardMaterial color={centerLeather} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.02, -0.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 0.48, 10]} />
        <meshStandardMaterial color={trimColor} roughness={0.58} />
      </mesh>

      {/* Reclined Ergonomic Backrest with Cream Center Insert */}
      <group position={[0, 0.36, 0.21]} rotation={[0.14, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.47, 0.62, 0.095]} />
          <meshStandardMaterial color={trimColor} emissive={emissive} emissiveIntensity={emissiveIntensity} roughness={0.55} metalness={0.08} />
        </mesh>
        {/* Cream leather center insert (Photo 7!) */}
        <mesh position={[0, -0.02, -0.05]}>
          <boxGeometry args={[0.3, 0.54, 0.012]} />
          <meshStandardMaterial color={centerLeather} roughness={0.62} />
        </mesh>
        {/* Thick contoured crimson headrest */}
        <mesh position={[0, 0.37, -0.015]}>
          <boxGeometry args={[0.4, 0.19, 0.115]} />
          <meshStandardMaterial color={isSelected ? '#fccc00' : trimColor} roughness={0.52} />
        </mesh>
      </group>

      {/* Armrests */}
      {[-0.26, 0.26].map((ax) => (
        <mesh key={ax} position={[ax, 0.2, 0.04]}>
          <boxGeometry args={[0.055, 0.055, 0.34]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}

      {/* Subtle Emerald Free Indicator Strip at front edge */}
      {seat.status === 'available' && !isSelected && (
        <mesh position={[0, -0.03, -0.23]}>
          <boxGeometry args={[0.24, 0.02, 0.02]} />
          <meshBasicMaterial color="#10b981" toneMapped={false} />
        </mesh>
      )}

      {/* Prominent Gender Indicator Badge on Booked / Pending seats */}
      {(isSold || isPending) && seat.bookedBy && (
        <mesh position={[0, 0.89, 0.24]}>
          <sphereGeometry args={[0.082, 14, 14]} />
          <meshStandardMaterial
            color={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissive={seat.bookedBy === 'f' ? '#ec4899' : '#0ea5e9'}
            emissiveIntensity={0.6}
            roughness={0.28}
          />
        </mesh>
      )}

      {/* Selected / Pending Halo Ring */}
      {(isSelected || isPending) && (
        <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0.03]}>
          <ringGeometry args={[0.28, 0.36, 20]} />
          <meshBasicMaterial color={isSelected ? '#fccc00' : '#f59e0b'} transparent opacity={0.92} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

export default function RealisticBus3D({
  dims,
  item,
  option,
  seatMap,
  selectedIds,
  hoveredIndex,
  onHover,
  onSeatClick,
  viewMode,
  moving = true,
}) {
  const livery = useMemo(() => liveryFor(item?.operator), [item?.operator])
  const carpetTex = useCarpetTexture()
  const roadTex = useRoadTexture()
  const wheelsRef = useRef([])
  const roadRef = useRef(null)

  const freeCount = useMemo(() => seatMap.seats.filter((s) => s.status === 'available').length, [seatMap])
  const totalCount = seatMap.seats.length

  const routeText = item?.fromLabel && item?.toLabel ? `${item.fromLabel} → ${item.toLabel}` : (item?.subtitle || 'Lahore → Islamabad')
  const destTex = useDestinationTexture(
    `${livery.label} · ${item?.departure || '07:00'}`,
    routeText.toUpperCase(),
    livery.accent,
  )
  const tvTex = useCabinTvTexture(
    livery.label,
    routeText,
    item?.departure || '07:00',
    freeCount,
    totalCount,
    livery.accent,
  )

  const exterior = viewMode === 'exterior'
  const eyeMode = viewMode === 'eye'
  const coachW = dims.width + 1.15
  const coachL = dims.depth + 3.2
  const frontZ = dims.frontZ - 1.35
  const backZ = dims.depth / 2 + 1.15
  const floorY = 0
  const wallH = exterior ? 2.55 : 2.15
  const halfW = coachW / 2
  const centerZ = (frontZ + backZ) / 2
  const bodyLen = backZ - frontZ
  const windowCount = Math.max(5, Math.round((option?.rows || 10) * 0.7))

  // Smooth motorway road scrolling & wheel rotation for realism
  useFrame((_, delta) => {
    if (!moving) return
    if (roadTex) {
      roadTex.offset.y -= delta * 0.9
    }
    for (const w of wheelsRef.current) {
      if (w) w.rotation.x += delta * 2.2
    }
  })

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  return (
    <group>
      {/* Motorway Asphalt Road Surface & Shoulder */}
      <group position={[0, -0.82, 0]}>
        <mesh ref={roadRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 110]} />
          <meshStandardMaterial map={roadTex} color="#ffffff" roughness={0.92} />
        </mesh>
        {/* Highway grass shoulders */}
        {[-18, 18].map((sx) => (
          <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[sx, -0.02, 0]}>
            <planeGeometry args={[24, 110]} />
            <meshStandardMaterial color="#587049" roughness={1} />
          </mesh>
        ))}
        {/* Soft under-coach contact shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, centerZ]}>
          <planeGeometry args={[coachW + 0.9, bodyLen + 1.2]} />
          <meshBasicMaterial color="#05070c" transparent opacity={0.42} depthWrite={false} />
        </mesh>
      </group>

      {/* Luxury Coach Chassis & Under-floor Luggage Bays */}
      <mesh position={[0, -0.35, centerZ]}>
        <boxGeometry args={[coachW + 0.1, 0.62, bodyLen]} />
        <meshStandardMaterial color={livery.primary} roughness={0.45} metalness={0.28} />
      </mesh>
      {/* Gold/Accent Livery Waistline Stripe */}
      {[-1, 1].map((side) => (
        <mesh key={`stripe-${side}`} position={[side * (halfW + 0.06), -0.08, centerZ]}>
          <boxGeometry args={[0.04, 0.16, bodyLen + 0.05]} />
          <meshStandardMaterial color={livery.accent} roughness={0.35} metalness={0.45} />
        </mesh>
      ))}

      {/* Carpeted Cabin Floor */}
      <mesh position={[0, -0.03, centerZ]}>
        <boxGeometry args={[coachW, 0.08, bodyLen]} />
        <meshStandardMaterial map={carpetTex} roughness={0.92} />
      </mesh>
      {/* Glowing LED Aisle Edge Strips */}
      {[-0.24, 0.24].map((lx) => (
        <mesh key={`led-${lx}`} position={[lx, 0.018, centerZ + 0.2]}>
          <boxGeometry args={[0.025, 0.01, bodyLen - 2.1]} />
          <meshBasicMaterial color="#fccc00" toneMapped={false} />
        </mesh>
      ))}

      {/* Side Walls, Panoramic Tinted Windows, Pillars & Curtains */}
      {[-1, 1].map((side) => {
        const wx = side * (halfW + 0.02)
        return (
          <group key={`wall-${side}`}>
            {/* Lower solid body panel */}
            <mesh position={[wx, 0.42, centerZ]}>
              <boxGeometry args={[0.14, 0.9, bodyLen]} />
              <meshStandardMaterial color={exterior ? livery.body : '#dfd8c8'} roughness={exterior ? 0.35 : 0.85} metalness={exterior ? 0.2 : 0.05} />
            </mesh>
            {/* Inner leather trim panel */}
            <mesh position={[wx - side * 0.08, 0.42, centerZ]}>
              <boxGeometry args={[0.03, 0.82, bodyLen - 0.15]} />
              <meshStandardMaterial color="#334155" roughness={0.82} />
            </mesh>
            {/* Panoramic tinted double-glazed glass band */}
            <mesh position={[wx, 1.38, centerZ + 0.2]}>
              <boxGeometry args={[0.05, 1.04, bodyLen - 0.8]} />
              <meshStandardMaterial
                color="#0f2336"
                emissive="#7ec8e3"
                emissiveIntensity={exterior ? 0.08 : 0.18}
                transparent
                opacity={exterior ? 0.56 : 0.3}
                roughness={0.12}
                metalness={0.65}
              />
            </mesh>
            {/* Window Mullion Pillars + Luxury Fabric Curtains */}
            {Array.from({ length: windowCount + 1 }).map((_, idx) => {
              const pz = frontZ + 0.7 + ((bodyLen - 1.2) * idx) / windowCount
              return (
                <group key={idx}>
                  <mesh position={[wx, 1.4, pz]}>
                    <boxGeometry args={[0.14, 1.12, 0.12]} />
                    <meshStandardMaterial color="#18212f" roughness={0.45} metalness={0.35} />
                  </mesh>
                  {idx > 0 && idx < windowCount && (
                    <mesh position={[wx - side * 0.085, 1.38, pz]}>
                      <boxGeometry args={[0.06, 1.0, 0.28]} />
                      <meshStandardMaterial color="#8f1222" roughness={0.94} />
                    </mesh>
                  )}
                </group>
              )
            })}
            {/* Upper Side Fascia / Overhead Rail */}
            <mesh position={[wx, 2.02, centerZ]}>
              <boxGeometry args={[0.16, 0.22, bodyLen]} />
              <meshStandardMaterial color={exterior ? livery.primary : '#e8e2d5'} roughness={0.4} metalness={0.15} />
            </mesh>

            {/* Overhead Luggage Rack (visible inside & exterior) */}
            {!exterior && (
              <group position={[side * (halfW - 0.36), 1.92, centerZ + 0.35]}>
                <mesh>
                  <boxGeometry args={[0.56, 0.07, bodyLen - 2.2]} />
                  <meshStandardMaterial color="#d4cec1" roughness={0.7} />
                </mesh>
                <mesh position={[0, -0.04, 0]}>
                  <boxGeometry args={[0.04, 0.015, bodyLen - 2.3]} />
                  <meshBasicMaterial color="#fff3cf" toneMapped={false} />
                </mesh>
              </group>
            )}
          </group>
        )
      })}

      {/* Rear Bulkhead + Emergency Exit Door Sign + Tail Lights */}
      <group position={[0, 0, backZ]}>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[coachW + 0.18, 2.22, 0.16]} />
          <meshStandardMaterial color={exterior ? livery.body : '#cfc8b8'} roughness={0.42} />
        </mesh>
        {/* Emergency Exit Sign (inside) */}
        <mesh position={[0, 1.88, -0.1]}>
          <boxGeometry args={[0.7, 0.2, 0.04]} />
          <meshBasicMaterial color="#16a34a" toneMapped={false} />
        </mesh>
        {/* Rear Window */}
        <mesh position={[0, 1.38, 0.09]}>
          <boxGeometry args={[coachW * 0.72, 0.72, 0.04]} />
          <meshStandardMaterial color="#112438" transparent opacity={0.62} roughness={0.15} metalness={0.6} />
        </mesh>
        {/* LED Tail Lights */}
        {[-halfW + 0.26, halfW - 0.26].map((tx) => (
          <mesh key={tx} position={[tx, 0.22, 0.11]}>
            <boxGeometry args={[0.42, 0.16, 0.06]} />
            <meshBasicMaterial color="#ef4444" toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Aerodynamic Front Coach Nose, Windshield, Driver Cockpit & Overhead TV */}
      <group position={[0, 0, frontZ]}>
        {/* Lower front bumper & grille */}
        <mesh position={[0, 0.12, -0.12]}>
          <boxGeometry args={[coachW + 0.18, 1.0, 0.34]} />
          <meshStandardMaterial color={livery.primary} roughness={0.32} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.36, -0.3]}>
          <boxGeometry args={[coachW * 0.56, 0.32, 0.06]} />
          <meshStandardMaterial color="#141923" roughness={0.5} metalness={0.7} />
        </mesh>
        {/* LED Headlights */}
        {[-halfW + 0.32, halfW - 0.32].map((hx) => (
          <group key={hx} position={[hx, 0.02, -0.3]}>
            <mesh>
              <boxGeometry args={[0.48, 0.16, 0.06]} />
              <meshBasicMaterial color="#fffbeb" toneMapped={false} />
            </mesh>
            {exterior && (
              <pointLight position={[0, 0, -0.8]} intensity={3.5} distance={10} color="#fff7d6" />
            )}
          </group>
        ))}
        {/* Panoramic Front Windshield */}
        <mesh position={[0, 1.38, -0.06]} rotation={[-0.08, 0, 0]}>
          <boxGeometry args={[coachW - 0.04, 1.34, 0.06]} />
          <meshStandardMaterial
            color="#0f253a"
            emissive="#98d5eb"
            emissiveIntensity={exterior ? 0.1 : 0.22}
            transparent
            opacity={exterior ? 0.48 : 0.22}
            roughness={0.1}
            metalness={0.72}
          />
        </mesh>
        {/* Wiper Blades */}
        {[-0.62, 0.22].map((wx) => (
          <mesh key={wx} position={[wx, 0.78, -0.14]} rotation={[0, 0, 0.18]}>
            <boxGeometry args={[0.78, 0.035, 0.035]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
        ))}
        {/* Exterior Destination LED Matrix */}
        {destTex && (
          <mesh position={[0, 2.02, -0.15]}>
            <boxGeometry args={[coachW * 0.72, 0.28, 0.06]} />
            <meshBasicMaterial map={destTex} toneMapped={false} />
          </mesh>
        )}
        {/* Side Wing Mirrors */}
        {[-1, 1].map((side) => (
          <group key={`mirror-${side}`} position={[side * (halfW + 0.24), 1.48, -0.08]}>
            <mesh position={[-side * 0.12, 0.14, 0.08]}>
              <boxGeometry args={[0.28, 0.04, 0.04]} />
              <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.6} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.14, 0.34, 0.09]} />
              <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Interior Driver Cockpit (Right-Hand Drive — Pakistan standard!) */}
        <mesh position={[0, 0.62, 0.34]}>
          <boxGeometry args={[coachW - 0.12, 0.34, 0.62]} />
          <meshStandardMaterial color="#1e293b" roughness={0.68} metalness={0.18} />
        </mesh>
        {/* Glowing Instrument Cluster */}
        <mesh position={[halfW - 0.68, 0.81, 0.26]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[0.42, 0.16, 0.04]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
        {/* Steering Wheel */}
        <mesh position={[halfW - 0.68, 0.94, 0.45]} rotation={[0.92, 0, 0]}>
          <torusGeometry args={[0.2, 0.026, 10, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Driver Seat */}
        <group position={[halfW - 0.68, 0.24, 0.98]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.48, 0.12, 0.46]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.38, 0.18]}>
            <boxGeometry args={[0.46, 0.58, 0.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
        </group>

        {/* Overhead Live Route LED TV Screen inside cabin */}
        {tvTex && (
          <group position={[0, 1.88, 0.65]}>
            <mesh position={[0, 0, -0.02]}>
              <boxGeometry args={[1.38, 0.72, 0.05]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[1.28, 0.64]} />
              <meshBasicMaterial map={tvTex} toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>

      {/* Exterior Roof Shell & Dual AC Pod (shown in Exterior and Eye-level modes!) */}
      {(exterior || eyeMode) && (
        <group>
          <mesh position={[0, 2.24, centerZ]}>
            <boxGeometry args={[coachW + 0.16, 0.24, bodyLen + 0.08]} />
            <meshStandardMaterial color={livery.body} roughness={0.32} metalness={0.22} />
          </mesh>
          {/* Roof HVAC AC Unit */}
          <mesh position={[0, 2.48, centerZ - 0.3]}>
            <boxGeometry args={[coachW * 0.62, 0.28, bodyLen * 0.42]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.2} />
          </mesh>
          {/* Iconic Pakistani Coach LED Mood Ceiling Arch (Photo 7!) */}
          {eyeMode && (
            <>
              <mesh position={[0, 2.11, centerZ]}>
                <boxGeometry args={[0.52, 0.024, bodyLen - 1.5]} />
                <meshBasicMaterial color="#10b981" toneMapped={false} />
              </mesh>
              {[-0.44, 0.44].map((cx) => (
                <mesh key={`ceil-led-${cx}`} position={[cx, 2.1, centerZ]}>
                  <boxGeometry args={[0.07, 0.02, bodyLen - 1.5]} />
                  <meshBasicMaterial color="#fff8e1" toneMapped={false} />
                </mesh>
              ))}
            </>
          )}
        </group>
      )}

      {/* Side Brand Label Badge on Exterior */}
      {exterior && [-1, 1].map((side) => (
        <Html
          key={`livery-${side}`}
          position={[side * (halfW + 0.12), 0.38, centerZ]}
          center
          rotation={[0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full border border-white/25 bg-navy/90 px-2.5 py-1 text-[8px] font-bold tracking-[0.14em] text-gold shadow">
            {livery.label} · {freeCount} FREE
          </div>
        </Html>
      ))}

      {/* Wheels (3 axles for realistic luxury coach!) */}
      {[-halfW - 0.06, halfW + 0.06].map((wx) => (
        <group key={`axle-side-${wx}`}>
          <Wheel position={[wx, -0.34, frontZ + 2.1]} spinRef={wheelsRef} />
          <Wheel position={[wx, -0.34, backZ - 2.6]} spinRef={wheelsRef} />
          <Wheel position={[wx, -0.34, backZ - 1.35]} spinRef={wheelsRef} />
        </group>
      ))}

      {/* ALL Real-Time DB-Synced Luxury Coach Seats */}
      {seatMap.seats.map((seat, i) => {
        const pos = dims.byId.get(seat.id)
        if (!pos) return null
        return (
          <CoachSeat3D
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
