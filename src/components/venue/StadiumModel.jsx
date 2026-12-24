import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Html, Line } from '@react-three/drei'
import { buildWalkablePath3D } from '../../lib/routePath.js'

const DEG = Math.PI / 180
const TAU = Math.PI * 2

function bandGeometry(a0, b0, a1, b1, y, t0, t1, segments = 64) {
  const positions = []
  const indices = []
  for (let i = 0; i <= segments; i += 1) {
    const t = t0 + ((t1 - t0) * i) / segments
    const c = Math.cos(t)
    const s = Math.sin(t)
    positions.push(a0 * c, y, b0 * s)
    positions.push(a1 * c, y, b1 * s)
  }
  for (let i = 0; i < segments; i += 1) {
    const a = i * 2
    indices.push(a, a + 1, a + 3, a, a + 3, a + 2)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function verticalBand(a, b, y0, y1, t0, t1, segments = 64) {
  const positions = []
  const indices = []
  for (let i = 0; i <= segments; i += 1) {
    const t = t0 + ((t1 - t0) * i) / segments
    const c = Math.cos(t)
    const s = Math.sin(t)
    positions.push(a * c, y0, b * s)
    positions.push(a * c, y1, b * s)
  }
  for (let i = 0; i < segments; i += 1) {
    const a0 = i * 2
    indices.push(a0, a0 + 2, a0 + 3, a0, a0 + 3, a0 + 1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function mergeAll(geos) {
  const merged = mergeGeometries(geos)
  geos.forEach((g) => g.dispose())
  if (merged) merged.computeVertexNormals()
  return merged
}

function buildScallopedRoof(aIn, bIn, aOut, bOut, baseY, t0, t1, segments = 48, waveAmp = 1.6, waveFreq = 12, arch = true) {
  const positions = []
  const indices = []
  const ribs = 4
  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments
    const t = t0 + (t1 - t0) * u
    const c = Math.cos(t)
    const s = Math.sin(t)
    const scallop = Math.abs(Math.sin(u * Math.PI * waveFreq)) * waveAmp
    for (let r = 0; r <= ribs; r += 1) {
      const v = r / ribs
      const a = aIn + (aOut - aIn) * v
      const b = bIn + (bOut - bIn) * v
      const curveLift = arch ? Math.sin(v * Math.PI) * 1.45 : v * 0.4
      const y = baseY + scallop * (0.25 + 0.75 * Math.sin(v * Math.PI)) + curveLift
      positions.push(a * c, y, b * s)
    }
  }
  const stride = ribs + 1
  for (let i = 0; i < segments; i += 1) {
    for (let r = 0; r < ribs; r += 1) {
      const p0 = i * stride + r
      const p1 = p0 + 1
      const p2 = p0 + stride
      const p3 = p2 + 1
      indices.push(p0, p1, p3, p0, p3, p2)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function buildSection(sec, bowl, styleKey = 'gaddafi') {
  const geoPad = 0.85 * DEG
  const t0 = sec.a0 * DEG - geoPad
  const t1 = sec.a1 * DEG + geoPad
  const { seatA, seatB, rowDepth, rowRise, baseY } = bowl
  const parts = []

  for (let row = 1; row <= sec.rows; row += 1) {
    const a0 = seatA + (row - 1) * rowDepth
    const b0 = seatB + (row - 1) * rowDepth
    const y = baseY + (row - 1) * rowRise
    parts.push(bandGeometry(a0, b0, a0 + rowDepth, b0 + rowDepth, y, t0, t1, 30))
    parts.push(
      verticalBand(a0, b0, row === 1 ? 0 : y - rowRise, y, t0, t1, 30),
    )
  }

  const topY = baseY + (sec.rows - 1) * rowRise
  const aFin = seatA + sec.rows * rowDepth + 0.15
  const bFin = seatB + sec.rows * rowDepth + 0.15
  parts.push(verticalBand(aFin, bFin, 0, topY + 1.5, t0, t1, 36))

  const stand = mergeAll(parts)

  const railParts = [
    verticalBand(aFin + 0.03, bFin + 0.03, topY + 0.55, topY + 1.05, t0, t1, 36),
  ]
  const rail = mergeAll(railParts)

  const trim = mergeAll([
    verticalBand(aFin + 0.05, bFin + 0.05, topY + 1.08, topY + 1.32, t0, t1, 36),
  ])

  let roof = null
  const isPindiOpen = styleKey === 'rawalpindi' && sec.id !== 'pavilion'
  if (!isPindiOpen) {
    const roofInRow = styleKey === 'gaddafi' ? Math.max(0, sec.rows - 13) : styleKey === 'multan' ? Math.max(0, sec.rows - 11) : Math.max(0, sec.rows - 8)
    const aRoofIn = seatA + roofInRow * rowDepth
    const bRoofIn = seatB + roofInRow * rowDepth
    const aRoofOut = seatA + sec.rows * rowDepth + 4.2
    const bRoofOut = seatB + sec.rows * rowDepth + 4.2
    const roofY = topY + 3.8
    if (styleKey === 'gaddafi') {
      // Iconic white scalloped wavy tensile fabric canopy (Photo 1!)
      roof = buildScallopedRoof(aRoofIn, bRoofIn, aRoofOut, bRoofOut, roofY, t0, t1, 56, 2.2, 6, true)
    } else if (styleKey === 'multan') {
      // Corrugated arched silver-grey curved canopy (Photo 3!)
      roof = buildScallopedRoof(aRoofIn, bRoofIn, aRoofOut, bRoofOut, roofY, t0, t1, 48, 0.9, 8, true)
    } else {
      const roofParts = [
        bandGeometry(aRoofIn, bRoofIn, aRoofOut, bRoofOut, roofY, t0, t1, 40),
        verticalBand(aRoofOut, bRoofOut, roofY - 0.7, roofY, t0, t1, 40),
        verticalBand(aRoofIn, bRoofIn, roofY - 1.05, roofY, t0, t1, 40),
      ]
      roof = mergeAll(roofParts)
    }
  }

  return { stand, rail, trim, roof, topY, aFin, bFin, t0, t1 }
}

function useGrassTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 1024
    const ctx = canvas.getContext('2d')
    const stripes = 18
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#4b854e' : '#447c49'
      ctx.fillRect((i * canvas.width) / stripes, 0, canvas.width / stripes + 1, canvas.height)
    }
    let seed = 23
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < 9000; i += 1) {
      const alpha = 0.03 + rnd() * 0.05
      ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,40,10,${alpha})`
      ctx.fillRect(rnd() * 1024, rnd() * 1024, 1.5, 1.5)
    }
    const radial = ctx.createRadialGradient(512, 512, 180, 512, 512, 720)
    radial.addColorStop(0, 'rgba(0,0,0,0)')
    radial.addColorStop(1, 'rgba(18,48,20,0.34)')
    ctx.fillStyle = radial
    ctx.fillRect(0, 0, 1024, 1024)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [])

  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useGroundTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#9dab7e'
    ctx.fillRect(0, 0, 512, 512)

    let seed = 87
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    for (let i = 0; i < 80; i += 1) {
      const x = rnd() * 512
      const y = rnd() * 512
      const r = 18 + rnd() * 85
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const dark = rnd() > 0.45
      g.addColorStop(0, dark ? 'rgba(96,112,74,0.16)' : 'rgba(186,196,150,0.14)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    for (let i = 0; i < 9000; i += 1) {
      const v = rnd()
      ctx.fillStyle = v > 0.5 ? 'rgba(196,206,160,0.16)' : 'rgba(86,100,64,0.12)'
      ctx.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5)
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(30, 30)
    tex.anisotropy = 4
    return tex
  }, [])

  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useBlobShadowTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(58,50,38,0.34)')
    g.addColorStop(0.55, 'rgba(58,50,38,0.2)')
    g.addColorStop(1, 'rgba(58,50,38,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])

  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useFacadeTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 160
    canvas.height = 320
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ddd6c8'
    ctx.fillRect(0, 0, 160, 320)
    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.fillRect(0, 0, 160, 74)

    let seed = 41
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const cols = 5
    const rows = 11
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = 12 + c * 28
        const y = 16 + r * 27
        const lit = rnd() > 0.74
        ctx.fillStyle = lit ? 'rgba(250,220,150,0.85)' : 'rgba(88,102,116,0.62)'
        ctx.fillRect(x, y, 14, 15)
        ctx.fillStyle = 'rgba(255,255,255,0.2)'
        ctx.fillRect(x, y, 14, 3)
      }
    }

    ctx.fillStyle = 'rgba(92,84,72,0.35)'
    ctx.fillRect(0, 306, 160, 14)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [])

  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function FieldAndPitch({ bowl }) {
  const grass = useGrassTexture()
  const circlePoints = useMemo(() => {
    const points = []
    for (let i = 0; i <= 144; i += 1) {
      const t = (i / 144) * TAU
      points.push(new THREE.Vector3(27.4 * Math.cos(t), 0.09, 22.95 * Math.sin(t)))
    }
    return points
  }, [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[bowl.fieldA, bowl.fieldB, 1]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1, 110]} />
        <meshStandardMaterial map={grass} color="#ffffff" roughness={0.96} metalness={0} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[bowl.boundaryA, bowl.boundaryB, 1]}>
        <torusGeometry args={[1, 0.0019, 6, 200]} />
        <meshStandardMaterial color="#f8f2e2" roughness={0.75} />
      </mesh>

      <Line
        points={circlePoints}
        color="#f5efe0"
        lineWidth={1.1}
        dashed
        dashSize={1.3}
        gapSize={1.15}
        transparent
        opacity={0.75}
      />

      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[22.56, 0.08, 3.12]} />
        <meshStandardMaterial color="#cab07f" roughness={1} />
      </mesh>

      {[-1, 1].map((dir) => (
        <group key={dir}>
          <mesh position={[dir * 10.55, 0.12, 0]}>
            <boxGeometry args={[0.055, 0.03, 3.66]} />
            <meshStandardMaterial color="#f8f3e7" roughness={0.9} />
          </mesh>
          <mesh position={[dir * 9.45, 0.12, 0]}>
            <boxGeometry args={[0.045, 0.03, 2.64]} />
            <meshStandardMaterial color="#f8f3e7" roughness={0.9} />
          </mesh>
          {[-1.34, 1.34].map((z) => (
            <mesh key={z} position={[dir * 10.9, 0.12, z]}>
              <boxGeometry args={[1.24, 0.03, 0.045]} />
              <meshStandardMaterial color="#f8f3e7" roughness={0.9} />
            </mesh>
          ))}
          {[-0.13, 0, 0.13].map((z) => (
            <mesh key={z} position={[dir * 9.6, 0.43, z]}>
              <cylinderGeometry args={[0.035, 0.035, 0.72, 6]} />
              <meshStandardMaterial color="#f6f1e5" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[dir * 9.6, 0.81, 0]}>
            <boxGeometry args={[0.055, 0.035, 0.22]} />
            <meshStandardMaterial color="#f6f1e5" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {[-1, 1].map((dir) => (
        <group key={`screen-${dir}`} position={[dir * 66, 0, 0]}>
          <mesh position={[0, 1.42, 0]}>
            <boxGeometry args={[0.32, 2.84, 7.6]} />
            <meshStandardMaterial color="#f7f3e7" roughness={0.85} />
          </mesh>
          <mesh position={[dir * 0.18, 1.42, 0]}>
            <boxGeometry args={[0.04, 2.5, 7]} />
            <meshStandardMaterial color="#e7dfd0" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.36, 0.24, 7.8]} />
            <meshStandardMaterial color="#12324f" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function useLedRibbonTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#061a3b'
    ctx.fillRect(0, 0, 1024, 64)
    const items = ['MANZAR 3D STADIUM', 'LIVE SEAT SYNC', 'PSL SEASON 11', 'BOOK YOUR VIEW', 'PEHLE MANZAR DEKHO']
    items.forEach((label, i) => {
      const x = i * 204
      ctx.fillStyle = i % 2 === 0 ? '#fccc00' : '#2f806d'
      ctx.fillRect(x, 0, 10, 64)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 17px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(label, x + 106, 38)
    })
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.repeat.set(6, 1)
    return tex
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function useScoreboardTexture(venue, event, stats) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 512, 256)
    grad.addColorStop(0, '#04122b')
    grad.addColorStop(1, '#0b2d5b')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#fccc00'
    ctx.fillRect(0, 0, 512, 10)
    ctx.fillRect(0, 246, 512, 10)

    ctx.fillStyle = '#fccc00'
    ctx.font = 'bold 20px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText((event?.series || venue?.name || 'LIVE CRICKET').toUpperCase().slice(0, 34), 256, 46)

    const a = event?.teamA?.short || 'HOME'
    const b = event?.teamB?.short || 'AWAY'
    ctx.fillStyle = event?.teamA?.color || '#12624f'
    ctx.fillRect(46, 72, 148, 72)
    ctx.fillStyle = event?.teamB?.color || '#2059a8'
    ctx.fillRect(318, 72, 148, 72)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 38px Inter, sans-serif'
    ctx.fillText(a, 120, 121)
    ctx.fillText(b, 392, 121)
    ctx.fillStyle = '#fccc00'
    ctx.font = 'bold 24px Inter, sans-serif'
    ctx.fillText('VS', 256, 118)

    ctx.fillStyle = '#16a34a'
    ctx.fillRect(36, 168, 440, 56)
    ctx.fillStyle = '#ecfdf5'
    ctx.font = 'bold 22px Inter, sans-serif'
    const free = stats?.available ?? 0
    const total = stats?.total ?? 0
    ctx.fillText(`${free.toLocaleString()} / ${total.toLocaleString()} SEATS AVAILABLE`, 256, 204)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [venue?.name, event?.series, event?.teamA?.short, event?.teamB?.short, event?.teamA?.color, event?.teamB?.color, stats?.available, stats?.total])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function Floodlight({ position, lit = false }) {
  const lamps = []
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      lamps.push([-2.6 + col * 1.3, 41.2 + row * 0.92])
    }
  }
  const aimY = Math.atan2(-position[0], -position[2])
  return (
    <group position={position} rotation={[0, aimY, 0]}>
      {/* Tapered Steel Lattice Mast */}
      <mesh position={[0, 20.5, 0]}>
        <cylinderGeometry args={[0.48, 1.12, 41, 8]} />
        <meshStandardMaterial color="#8f98a3" roughness={0.55} metalness={0.5} />
      </mesh>
      {[12, 24, 34].map((cy) => (
        <mesh key={cy} position={[0, cy, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 0.45, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
      <group position={[0, 42.2, 0.5]} rotation={[0.28, 0, 0]}>
        <mesh>
          <boxGeometry args={[7.8, 3.6, 0.65]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.4} />
        </mesh>
        {lamps.map(([x, y], i) => (
          <mesh key={i} position={[x, y - 42.1, 0.4]}>
            <boxGeometry args={[0.92, 0.62, 0.16]} />
            <meshBasicMaterial color={lit ? '#fffdf0' : '#f0e7ce'} toneMapped={false} />
          </mesh>
        ))}
        {/* Realistic Volumetric Floodlight Shaft Beam at Night/Dusk (Photo 2!) */}
        {lit && (
          <>
            <mesh position={[0, 0, 0.85]}>
              <planeGeometry args={[16, 10]} />
              <meshBasicMaterial color="#fff7d6" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
            <mesh position={[0, -2, 34]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[28, 68, 24, 1, true]} />
              <meshBasicMaterial color="#e8f3ff" transparent opacity={0.075} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} toneMapped={false} />
            </mesh>
          </>
        )}
      </group>
    </group>
  )
}

function VenueLandmarks({ venueId, bowl, outerA, outerB, litLights }) {
  if (venueId === 'gaddafi-stadium') {
    // Photo 1: White multi-story glass pavilion + opposite green arched media tower
    return (
      <group>
        {/* Main Multi-Story Hospitality Pavilion (Imran Khan End, -x) */}
        <group position={[-(outerA + 7.5), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 8.5, 0]}>
            <boxGeometry args={[42, 17, 13]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.62} />
          </mesh>
          {[4.5, 9.5, 14].map((by) => (
            <mesh key={by} position={[0, by, 6.7]}>
              <boxGeometry args={[38, 2.8, 0.4]} />
              <meshStandardMaterial color={litLights ? '#fde68a' : '#1e3a5f'} emissive={litLights ? '#f59e0b' : '#000000'} emissiveIntensity={litLights ? 0.45 : 0} roughness={0.2} metalness={0.7} />
            </mesh>
          ))}
          <mesh position={[0, 18.2, 0]}>
            <boxGeometry args={[44, 1.4, 15]} />
            <meshStandardMaterial color="#0b2a52" roughness={0.5} />
          </mesh>
        </group>
        {/* Iconic Arched Green-Roofed Sightscreen/Media Tower (Fazal Mahmood End, +x) */}
        <group position={[outerA + 7, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 9.5, 0]}>
            <boxGeometry args={[18, 19, 10]} />
            <meshStandardMaterial color="#e5e2d9" roughness={0.7} />
          </mesh>
          <mesh position={[0, 20.5, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[6.5, 6.5, 22, 18, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#4b7c68" roughness={0.5} metalness={0.2} />
          </mesh>
        </group>
      </group>
    )
  }

  if (venueId === 'national-bank-stadium') {
    // Photo 2: Tall modern glass corporate pavilion block
    return (
      <group>
        <group position={[-(outerA + 9), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 12, 0]}>
            <boxGeometry args={[46, 24, 15]} />
            <meshStandardMaterial color="#1f2937" roughness={0.45} metalness={0.35} />
          </mesh>
          {[5, 10, 15, 20].map((y) => (
            <mesh key={y} position={[0, y, 7.65]}>
              <boxGeometry args={[42, 3.2, 0.35]} />
              <meshStandardMaterial color={litLights ? '#ffe4a3' : '#254a73'} emissive={litLights ? '#f59e0b' : '#000000'} emissiveIntensity={litLights ? 0.55 : 0} roughness={0.18} metalness={0.75} />
            </mesh>
          ))}
        </group>
        {/* Outer concrete hospitality wing */}
        <group position={[outerA + 16, 0, 32]} rotation={[0, -0.5, 0]}>
          <mesh position={[0, 9, 0]}>
            <boxGeometry args={[28, 18, 14]} />
            <meshStandardMaterial color="#27272a" roughness={0.75} />
          </mesh>
          {[4, 9, 14].map((y) => (
            <mesh key={y} position={[0, y, -7.1]}>
              <boxGeometry args={[22, 2.1, 0.3]} />
              <meshStandardMaterial color={litLights ? '#fcd34d' : '#475569'} emissive={litLights ? '#d97706' : '#000'} emissiveIntensity={litLights ? 0.45 : 0} />
            </mesh>
          ))}
        </group>
      </group>
    )
  }

  if (venueId === 'multan-cricket-stadium') {
    // Photo 3: Mughal terracotta main entrance gate with emerald green domes + parked team buses!
    return (
      <group>
        <group position={[outerA + 6.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Terracotta/brick grand gate block */}
          <mesh position={[0, 7.5, 0]}>
            <boxGeometry args={[36, 15, 11]} />
            <meshStandardMaterial color="#9e5a49" roughness={0.86} />
          </mesh>
          {/* Arched portal inset */}
          <mesh position={[0, 5.2, 5.6]}>
            <boxGeometry args={[9, 10.4, 0.4]} />
            <meshStandardMaterial color="#3b1d18" roughness={0.9} />
          </mesh>
          {/* Iconic Emerald Green Mughal Domes */}
          {[-14, 14].map((dx) => (
            <group key={dx} position={[dx, 15, 1.5]}>
              <mesh>
                <cylinderGeometry args={[3.4, 3.8, 3.2, 16]} />
                <meshStandardMaterial color="#d9c6b0" roughness={0.75} />
              </mesh>
              <mesh position={[0, 2.8, 0]}>
                <sphereGeometry args={[3.6, 18, 14, 0, Math.PI * 2, 0, Math.PI / 1.8]} />
                <meshStandardMaterial color="#0f5e3b" roughness={0.42} metalness={0.18} />
              </mesh>
            </group>
          ))}
        </group>
        {/* Parked Team Shuttle Buses outside the gate (Photo 3!) */}
        {[-12, -4, 4, 12, 20].map((bz) => (
          <group key={bz} position={[outerA + 26, 1.6, bz]}>
            <mesh>
              <boxGeometry args={[3.2, 2.9, 10.5]} />
              <meshStandardMaterial color="#f5f5f2" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[3.3, 0.9, 9.2]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  if (venueId === 'rawalpindi-cricket-stadium') {
    // Photo 4: Signature blue & red main pavilion stand + distant hazy Margalla Hills ridge
    return (
      <group>
        <group position={[-(outerA + 6.5), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 7.5, 0]}>
            <boxGeometry args={[42, 15, 12]} />
            <meshStandardMaterial color="#f4f4f0" roughness={0.65} />
          </mesh>
          <mesh position={[-12, 10.2, 6.2]}>
            <boxGeometry args={[14, 3.2, 0.4]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
          </mesh>
          <mesh position={[12, 10.2, 6.2]}>
            <boxGeometry args={[14, 3.2, 0.4]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.5} />
          </mesh>
        </group>
        {/* Distant Margalla Hills silhouette */}
        {[[-240, -340, 140, 48], [-80, -380, 180, 56], [120, -360, 160, 44], [280, -320, 140, 38]].map(([hx, hz, hr, hh], i) => (
          <mesh key={i} position={[hx, -6, hz]} scale={[1.6, 0.65, 0.9]}>
            <coneGeometry args={[hr, hh * 1.9, 12]} />
            <meshStandardMaterial color="#7d8f8b" roughness={1} />
          </mesh>
        ))}
      </group>
    )
  }

  return null
}

function Jumbotron({ position, rotationY, texture }) {
  if (!texture) return null
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Steel Support Pylons */}
      {[-7.2, 7.2].map((px) => (
        <mesh key={px} position={[px, 14, 0]}>
          <cylinderGeometry args={[0.65, 0.85, 28, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
      {/* Screen Frame */}
      <mesh position={[0, 29, 0]}>
        <boxGeometry args={[23, 12.2, 1.3]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.55} />
      </mesh>
      {/* Live LED Screen Front & Back */}
      <mesh position={[0, 29, 0.7]}>
        <planeGeometry args={[21.6, 10.8]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[0, 29, -0.7]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[21.6, 10.8]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  )
}

function rectBandGeometry(angle, width, rStart, rEnd, y) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const px = (-s * width) / 2
  const pz = (c * width) / 2
  const sx = c * rStart
  const sz = s * rStart
  const ex = c * rEnd
  const ez = s * rEnd
  const positions = [
    sx + px, y, sz + pz,
    sx - px, y, sz - pz,
    ex - px, y, ez - pz,
    ex + px, y, ez + pz,
  ]
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.computeVertexNormals()
  return geo
}

const ROAD_ANGLES = [0.61, 2.53, 3.75, 5.67]

function AccessRoads({ outerA }) {
  const geo = useMemo(() => {
    const geos = ROAD_ANGLES.map((angle) => rectBandGeometry(angle, 15, outerA + 21, 440, 0.006))
    const merged = mergeAll(geos)
    return merged
  }, [outerA])

  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#a8a094', roughness: 1 }),
    [],
  )

  useEffect(() => () => mat.dispose(), [mat])

  return geo ? <mesh geometry={geo} material={mat} frustumCulled={false} /> : null
}

function CityRing() {
  const meshRef = useRef(null)
  const shadowRef = useRef(null)
  const count = 74
  const facade = useFacadeTexture()
  const shadowTex = useBlobShadowTexture()
  const blocks = useMemo(() => {
    let seed = 7
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    const list = []
    while (list.length < count) {
      const angle = rnd() * TAU
      const radius = 215 + rnd() * 135
      const h = 6 + rnd() * 22
      const w = 6 + rnd() * 10
      const d = 6 + rnd() * 10
      const clear = ROAD_ANGLES.every((road) => {
        const dd = Math.abs(Math.atan2(Math.sin(angle - road), Math.cos(angle - road)))
        return dd > 0.05 || radius > 430
      })
      if (!clear) continue
      list.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius * 0.82,
        y: h / 2 - 0.4,
        w,
        h,
        d,
      })
    }
    return list
  }, [])

  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: facade, color: '#efe9dc', roughness: 0.96 }),
    [facade],
  )
  const roofMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#b6ad9e', roughness: 1 }),
    [],
  )
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [shadowTex],
  )

  useEffect(
    () => () => {
      wallMat.dispose()
      roofMat.dispose()
      shadowMat.dispose()
    },
    [wallMat, roofMat, shadowMat],
  )

  useLayoutEffect(() => {
    const mesh = meshRef.current
    const shadows = shadowRef.current
    if (!mesh || !shadows) return
    const dummy = new THREE.Object3D()
    blocks.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z)
      dummy.scale.set(b.w, b.h, b.d)
      dummy.rotation.set(0, Math.round(b.x + b.z) % 2 ? 0.08 : 0, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)

      dummy.position.set(b.x, -0.095, b.z)
      dummy.scale.set(b.w * 1.8, b.d * 1.8, 1)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      shadows.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    shadows.instanceMatrix.needsUpdate = true
  }, [blocks])

  return (
    <group>
      <instancedMesh ref={shadowRef} args={[null, null, count]} material={shadowMat} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh
        ref={meshRef}
        args={[null, null, count]}
        material={[wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  )
}

function TreeRing() {
  const trunkRef = useRef(null)
  const canopyRef = useRef(null)
  const shadowRef = useRef(null)
  const count = 64
  const shadowTex = useBlobShadowTexture()
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [shadowTex],
  )

  useEffect(() => () => shadowMat.dispose(), [shadowMat])

  const trees = useMemo(() => {
    let seed = 29
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    const greens = ['#44653c', '#3d5c36', '#527444', '#365230', '#5d7f4a']
    const list = []
    while (list.length < count) {
      const angle = rnd() * TAU
      const radius = 130 + rnd() * 82
      const clear = ROAD_ANGLES.every((road) => {
        const d = Math.abs(Math.atan2(Math.sin(angle - road), Math.cos(angle - road)))
        return d > 0.075
      })
      if (!clear) continue
      const s = 2.6 + rnd() * 2.8
      list.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius * 0.88,
        s,
        color: greens[Math.floor(rnd() * greens.length)],
      })
    }
    return list
  }, [])

  useLayoutEffect(() => {
    const trunks = trunkRef.current
    const canopies = canopyRef.current
    const shadows = shadowRef.current
    if (!trunks || !canopies || !shadows) return
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    trees.forEach((t, i) => {
      const trunkH = t.s * 0.95
      dummy.position.set(t.x, trunkH / 2, t.z)
      dummy.scale.set(t.s * 0.1, trunkH, t.s * 0.1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      trunks.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, trunkH + t.s * 0.56, t.z)
      dummy.scale.set(t.s * 0.78, t.s * 0.66, t.s * 0.78)
      dummy.rotation.set(0, (i % 7) * 0.7, 0)
      dummy.updateMatrix()
      canopies.setMatrixAt(i, dummy.matrix)
      color.set(t.color)
      canopies.setColorAt(i, color)

      dummy.position.set(t.x, -0.09, t.z)
      dummy.scale.set(t.s * 2, t.s * 2, 1)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      shadows.setMatrixAt(i, dummy.matrix)
    })
    trunks.instanceMatrix.needsUpdate = true
    canopies.instanceMatrix.needsUpdate = true
    shadows.instanceMatrix.needsUpdate = true
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true
  }, [trees])

  return (
    <group>
      <instancedMesh ref={shadowRef} args={[null, null, count]} material={shadowMat} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[null, null, count]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1.35, 1, 5]} />
        <meshStandardMaterial color="#7d6a50" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[null, null, count]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={1} flatShading />
      </instancedMesh>
    </group>
  )
}

function samplePolyline(points, progress) {
  if (!points.length) return [0, 0, 0]
  if (points.length === 1) return points[0]
  let total = 0
  const segs = []
  for (let i = 1; i < points.length; i += 1) {
    const len = Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2],
    )
    segs.push(len)
    total += len
  }
  let target = progress * total
  for (let i = 0; i < segs.length; i += 1) {
    if (target <= segs[i] || i === segs.length - 1) {
      const t = segs[i] > 0 ? Math.min(1, Math.max(0, target / segs[i])) : 0
      return [
        points[i][0] + (points[i + 1][0] - points[i][0]) * t,
        points[i][1] + (points[i + 1][1] - points[i][1]) * t,
        points[i][2] + (points[i + 1][2] - points[i][2]) * t,
      ]
    }
    target -= segs[i]
  }
  return points[points.length - 1]
}

function GateRoutePath({ venue, seat }) {
  const lineRef = useRef(null)
  const runnerRef = useRef(null)
  const beaconDiamondRef = useRef(null)
  const progressRef = useRef(0)

  const route = useMemo(() => (seat ? buildWalkablePath3D(seat, venue) : null), [seat, venue])

  const tubeGeo = useMemo(() => {
    if (!route || route.points.length < 2) return null
    const vectors = route.points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    const curve = new THREE.CurvePath()
    for (let i = 0; i < vectors.length - 1; i += 1) {
      if (vectors[i].distanceTo(vectors[i + 1]) > 0.01) {
        curve.add(new THREE.LineCurve3(vectors[i], vectors[i + 1]))
      }
    }
    if (!curve.curves.length) return null
    return new THREE.TubeGeometry(curve, Math.max(40, vectors.length * 4), 0.24, 8, false)
  }, [route])

  const dashPoints = useMemo(
    () => (route ? route.points.map(([x, y, z]) => [x, y + 0.16, z]) : []),
    [route],
  )

  useEffect(() => () => tubeGeo?.dispose(), [tubeGeo])

  useFrame((_, delta) => {
    const mat = lineRef.current?.material
    if (mat && 'dashOffset' in mat) {
      mat.dashOffset -= delta * 6
    }
    if (route && runnerRef.current) {
      progressRef.current = (progressRef.current + delta * 0.22) % 1
      const [x, y, z] = samplePolyline(route.points, progressRef.current)
      runnerRef.current.position.set(x, y + 0.28, z)
    }
    if (beaconDiamondRef.current) {
      beaconDiamondRef.current.rotation.y += delta * 1.4
    }
  })

  if (!route) return null
  const [gx, gy, gz] = route.gatePosition
  const gateRotY = -route.gate.midAngleRad + Math.PI / 2

  return (
    <group>
      {/* Solid glowing walkable path (proper depth testing — stays on stairs, gap corridor & ground) */}
      {tubeGeo && (
        <mesh geometry={tubeGeo} renderOrder={6}>
          <meshBasicMaterial color="#16a34a" toneMapped={false} />
        </mesh>
      )}
      {/* Animated dashed highlight slightly above the solid ribbon */}
      <Line
        ref={lineRef}
        points={dashPoints}
        color="#fccc00"
        lineWidth={3.2}
        dashed
        dashSize={2.2}
        gapSize={1.4}
        dashOffset={0}
        toneMapped={false}
        renderOrder={7}
      />
      {/* Moving glowing runner showing direction: seat -> down stairs -> exit corridor -> Gate */}
      <mesh ref={runnerRef} renderOrder={8}>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshBasicMaterial color="#fff3a1" toneMapped={false} />
      </mesh>

      {/* Ground-level Exit Gate Archway & Beacon standing on the outer plaza */}
      <group position={[gx, gy - 0.52, gz]} rotation={[0, gateRotY, 0]}>
        <mesh position={[-3.0, 4.0, 0]}>
          <boxGeometry args={[0.9, 8.0, 1.1]} />
          <meshBasicMaterial color="#1f8a5b" toneMapped={false} />
        </mesh>
        <mesh position={[3.0, 4.0, 0]}>
          <boxGeometry args={[0.9, 8.0, 1.1]} />
          <meshBasicMaterial color="#1f8a5b" toneMapped={false} />
        </mesh>
        <mesh position={[0, 7.6, 0]}>
          <boxGeometry args={[7.2, 1.4, 1.4]} />
          <meshBasicMaterial color="#0b2a52" toneMapped={false} />
        </mesh>
        <mesh position={[0, 8.45, 0]}>
          <boxGeometry args={[7.4, 0.35, 1.45]} />
          <meshBasicMaterial color="#fccc00" toneMapped={false} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <planeGeometry args={[5.1, 7.0]} />
          <meshBasicMaterial color="#22c55e" transparent opacity={0.28} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh ref={beaconDiamondRef} position={[0, 10.7, 0]}>
          <octahedronGeometry args={[1.6, 0]} />
          <meshBasicMaterial color="#fccc00" toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <ringGeometry args={[3.4, 4.6, 32]} />
          <meshBasicMaterial color="#22c55e" transparent opacity={0.95} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <Html position={[0, 13.6, 0]} center zIndexRange={[55, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full border border-gold/70 bg-navy px-3 py-1 text-[10px] font-bold text-gold shadow-lift">
            {route.gate.label} · ~{route.distanceM} m
          </div>
        </Html>
      </group>
    </group>
  )
}

const STYLE_KEY = {
  'gaddafi-stadium': 'gaddafi',
  'national-bank-stadium': 'karachi',
  'multan-cricket-stadium': 'multan',
  'rawalpindi-cricket-stadium': 'rawalpindi',
  'iqbal-stadium': 'iqbal',
}

const SECTION_FASCIA_PALETTE = {
  gaddafi: ['#facc15', '#f97316', '#dc2626', '#2563eb', '#7c3aed', '#16a34a', '#0d9488', '#0284c7'],
  karachi: ['#16a34a', '#f8fafc', '#eab308', '#dc2626', '#0ea5e9', '#16a34a', '#f8fafc', '#eab308'],
  multan: ['#9e5a49', '#b91c1c', '#d9c6b0', '#0f5e3b', '#9e5a49', '#b91c1c', '#d9c6b0', '#0f5e3b'],
  rawalpindi: ['#1d4ed8', '#b91c1c', '#94a3b8', '#64748b', '#1d4ed8', '#b91c1c', '#94a3b8', '#64748b'],
  iqbal: ['#0b2a52', '#166534', '#0b2a52', '#166534', '#0b2a52', '#166534', '#0b2a52', '#166534'],
}

export default function StadiumModel({ venue, event = null, stats = null, lightingMode = 'day', routeSeat = null, showPath = false }) {
  const bowl = venue.bowl
  const styleKey = STYLE_KEY[venue.id] || 'gaddafi'
  const groundTex = useGroundTexture()
  const ledTex = useLedRibbonTexture()
  const scoreTex = useScoreboardTexture(venue, event, stats)
  const litLights = lightingMode === 'night' || lightingMode === 'sunset'

  useFrame((_, delta) => {
    if (ledTex) ledTex.offset.x += delta * 0.08
  })

  const built = useMemo(() => venue.sections.map((sec) => ({ sec, ...buildSection(sec, bowl, styleKey) })), [venue, bowl, styleKey])
  const outerA = useMemo(
    () => bowl.seatA + Math.max(...venue.sections.map((s) => s.rows)) * bowl.rowDepth + 0.3,
    [venue, bowl],
  )
  const outerB = useMemo(
    () => bowl.seatB + Math.max(...venue.sections.map((s) => s.rows)) * bowl.rowDepth + 0.3,
    [venue, bowl],
  )

  const groundGeos = useMemo(
    () => ({
      apron: bandGeometry(bowl.fieldA + 0.2, bowl.fieldB + 0.2, bowl.standA, bowl.standB, 0.035, 0, TAU, 160),
      shadow: bandGeometry(outerA + 0.1, outerB + 0.1, outerA + 10.5, outerB + 9.4, 0.018, 0, TAU, 160),
      plaza: bandGeometry(outerA + 9.6, outerB + 8.6, outerA + 18.5, outerB + 16.5, 0.012, 0, TAU, 160),
      road: bandGeometry(outerA + 21, outerB + 18.8, outerA + 28, outerB + 24.8, 0.008, 0, TAU, 160),
    }),
    [bowl, outerA, outerB],
  )

  useEffect(
    () => () => {
      Object.values(groundGeos).forEach((g) => g.dispose())
    },
    [groundGeos],
  )

  const columns = useMemo(() => {
    const parts = []
    built.forEach(({ t0, t1, aFin, bFin, topY }) => {
      const roofY = topY + 4.1
      const angles = [t0 + (t1 - t0) * 0.16, t0 + (t1 - t0) * 0.5, t0 + (t1 - t0) * 0.84]
      angles.forEach((t) => {
        const a = aFin + 2.3
        const b = bFin + 2.3
        const geo = new THREE.CylinderGeometry(0.26, 0.34, roofY - 0.5, 8)
        geo.translate(a * Math.cos(t), (roofY - 0.5) / 2, b * Math.sin(t))
        parts.push(geo)
      })
    })
    return mergeAll(parts)
  }, [built])

  const concrete = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#bdb1a0',
        roughness: 0.94,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const navyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0b2a52',
        roughness: 0.55,
        metalness: 0.15,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const roofMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8f4e9',
        roughness: 0.58,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d8a916',
        roughness: 0.45,
        metalness: 0.25,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const columnMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#c4bbab', roughness: 0.9, metalness: 0.05 }),
    [],
  )
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#5e5648',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      concrete.dispose()
      navyMat.dispose()
      roofMat.dispose()
      goldMat.dispose()
      columnMat.dispose()
      shadowMat.dispose()
    }
  }, [concrete, navyMat, roofMat, goldMat, columnMat, shadowMat])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <planeGeometry args={[1600, 1600]} />
        <meshStandardMaterial map={groundTex} color="#ffffff" roughness={1} />
      </mesh>

      <mesh geometry={groundGeos.apron} material={concrete} />
      <mesh geometry={groundGeos.shadow} material={shadowMat} />
      <AccessRoads outerA={outerA} />
      <mesh geometry={groundGeos.plaza}>
        <meshStandardMaterial color="#cdc4b1" roughness={1} />
      </mesh>
      <mesh geometry={groundGeos.road}>
        <meshStandardMaterial color="#a29a8d" roughness={1} />
      </mesh>

      <FieldAndPitch bowl={bowl} />

      {/* Animated LED Boundary Perimeter Advertising Ribbon */}
      <mesh
        position={[0, 0.55, 0]}
        scale={[bowl.boundaryA + 0.85, 1, bowl.boundaryB + 0.85]}
      >
        <cylinderGeometry args={[1, 1, 1.05, 120, 1, true]} />
        <meshBasicMaterial map={ledTex} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {built.map(({ sec, stand, rail, trim, roof }, idx) => {
        const palette = SECTION_FASCIA_PALETTE[styleKey] || SECTION_FASCIA_PALETTE.gaddafi
        const fasciaColor = palette[idx % palette.length]
        const wallColor = styleKey === 'multan' ? '#a66351' : styleKey === 'gaddafi' ? '#e5dfd3' : styleKey === 'karachi' ? '#d4d8dc' : '#bfb9ae'
        const canopyColor = styleKey === 'multan' ? '#9ba3ad' : '#f8f6f0'
        return (
          <group key={sec.id}>
            {stand && (
              <mesh geometry={stand} frustumCulled={false}>
                <meshStandardMaterial color={wallColor} roughness={0.9} metalness={0.04} side={THREE.DoubleSide} />
              </mesh>
            )}
            {rail && (
              <mesh geometry={rail} frustumCulled={false}>
                <meshStandardMaterial color={fasciaColor} roughness={0.55} metalness={0.12} side={THREE.DoubleSide} />
              </mesh>
            )}
            {trim && <mesh geometry={trim} material={goldMat} frustumCulled={false} />}
            {roof && (
              <mesh geometry={roof} frustumCulled={false}>
                <meshStandardMaterial color={canopyColor} roughness={styleKey === 'multan' ? 0.45 : 0.62} metalness={styleKey === 'multan' ? 0.35 : 0.06} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        )
      })}

      {columns && <mesh geometry={columns} material={columnMat} frustumCulled={false} />}

      {/* Unique Real-World Stadium Architecture Landmarks (Photos 1–4) */}
      <VenueLandmarks venueId={venue.id} bowl={bowl} outerA={outerA} outerB={outerB} litLights={litLights} />

      {/* Live Stadium Jumbotron Scoreboard */}
      <Jumbotron position={[0, 0, -(bowl.seatB + 26)]} rotationY={0} texture={scoreTex} />

      <CityRing />
      <TreeRing />

      <Floodlight position={[-112, 0, 80]} lit={litLights} />
      <Floodlight position={[112, 0, 80]} lit={litLights} />
      <Floodlight position={[-112, 0, -80]} lit={litLights} />
      <Floodlight position={[112, 0, -80]} lit={litLights} />
      {(styleKey === 'gaddafi' || styleKey === 'karachi' || styleKey === 'multan') && (
        <>
          <Floodlight position={[0, 0, 108]} lit={litLights} />
          <Floodlight position={[0, 0, -108]} lit={litLights} />
        </>
      )}

      {showPath && routeSeat && <GateRoutePath venue={venue} seat={routeSeat} />}
    </group>
  )
}
