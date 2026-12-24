import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import StadiumModel from './StadiumModel.jsx'
import SeatInstances from './SeatInstances.jsx'
import CameraRig from './CameraRig.jsx'
import { formatRs } from '../../lib/seatEngine.js'
import { getKarachiDayNight } from '../../lib/dayNight.js'
import { L, useT } from '../../lib/i18n.jsx'

const skyVertex = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = `
  uniform float uMode; // 0 = day, 1 = sunset, 2 = night
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 horizon;
    vec3 mid;
    vec3 top;
    vec3 sunDir;
    vec3 sunCol;
    float glowAmt;
    float coreAmt;

    if (uMode < 0.5) {
      // Crisp Daylight Lahore sky
      horizon = vec3(0.84, 0.89, 0.92);
      mid = vec3(0.45, 0.66, 0.86);
      top = vec3(0.14, 0.36, 0.68);
      sunDir = normalize(vec3(-0.52, 0.42, -0.68));
      sunCol = vec3(1.0, 0.94, 0.82);
      glowAmt = 0.2;
      coreAmt = 0.7;
    } else if (uMode < 1.5) {
      // Golden Hour / Sunset
      horizon = vec3(0.95, 0.56, 0.30);
      mid = vec3(0.62, 0.39, 0.52);
      top = vec3(0.14, 0.20, 0.42);
      sunDir = normalize(vec3(-0.75, 0.14, -0.58));
      sunCol = vec3(1.0, 0.68, 0.28);
      glowAmt = 0.35;
      coreAmt = 0.95;
    } else {
      // Stadium Night Indigo sky
      horizon = vec3(0.06, 0.09, 0.18);
      mid = vec3(0.03, 0.05, 0.12);
      top = vec3(0.01, 0.02, 0.06);
      sunDir = normalize(vec3(0.45, 0.55, -0.62));
      sunCol = vec3(0.75, 0.84, 1.0);
      glowAmt = 0.12;
      coreAmt = 0.45;
    }

    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.24, h));
    col = mix(col, top, smoothstep(0.18, 0.82, h));
    float glow = pow(max(dot(dir, sunDir), 0.0), 8.0);
    float core = pow(max(dot(dir, sunDir), 0.0), 220.0);
    col += sunCol * glow * glowAmt;
    col += sunCol * core * coreAmt;

    // Subtle procedural stars at night
    if (uMode > 1.5 && h > 0.08) {
      vec3 cell = floor(dir * 190.0);
      float starHash = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      if (starHash > 0.9965) {
        col += vec3(0.95, 0.97, 1.0) * smoothstep(0.08, 0.4, h) * 0.85;
      }
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

function SkyDome({ lightingMode = 'day' }) {
  const modeVal = lightingMode === 'night' ? 2 : lightingMode === 'sunset' ? 1 : 0
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uMode: { value: modeVal } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [],
  )
  useEffect(() => {
    material.uniforms.uMode.value = modeVal
  }, [material, modeVal])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material} scale={[820, 820, 820]} frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[1, 40, 20]} />
    </mesh>
  )
}

function PulseMarker({ seat }) {
  const ref = useRef(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = 1 + Math.sin(clock.elapsedTime * 3.1) * 0.14
    ref.current.scale.setScalar(s)
  })
  return (
    <group position={[seat.x, seat.y + 0.14, seat.z]}>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
        <ringGeometry args={[0.3, 0.4, 26]} />
        <meshBasicMaterial color="#FCCC00" transparent opacity={0.98} depthTest={false} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
        <circleGeometry args={[0.1, 16]} />
        <meshBasicMaterial color="#FCCC00" depthTest={false} depthWrite={false} />
      </mesh>
    </group>
  )
}

function RowMarker({ venue, view }) {
  const band = useMemo(() => {
    if (view.mode !== 'row' || !view.sectionId || !view.row) return null
    const sec = venue.sections.find((s) => s.id === view.sectionId)
    if (!sec) return null
    const bowl = venue.bowl
    const row = Math.min(sec.rows, Math.max(1, view.row))
    const a = bowl.seatA + (row - 1) * bowl.rowDepth
    const b = bowl.seatB + (row - 1) * bowl.rowDepth
    const y = bowl.baseY + (row - 1) * bowl.rowRise + 0.62
    const t0 = (sec.a0 + 1.05) * (Math.PI / 180)
    const t1 = (sec.a1 - 1.05) * (Math.PI / 180)
    if (t1 <= t0) return null
    const mean = (a + b) / 2
    return { a, b, y, t0, t1, inner: Math.max(0.9, 1 - 0.42 / mean) }
  }, [venue, view.mode, view.sectionId, view.row])

  if (!band) return null
  return (
    <mesh
      position={[0, band.y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[band.a, band.b, 1]}
      renderOrder={4}
    >
      <ringGeometry args={[band.inner, 1, 180, 1, -band.t1, band.t1 - band.t0]} />
      <meshBasicMaterial
        color="#FCCC00"
        transparent
        opacity={1}
        depthWrite={false}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function HoverLabel({ seat }) {
  if (!seat) return null
  return (
    <Html
      position={[seat.x, seat.y + 0.52, seat.z]}
      center
      zIndexRange={[60, 0]}
      style={{ pointerEvents: 'none' }}
    >
      <div className="-translate-y-5 whitespace-nowrap rounded-xl border border-white/20 bg-navy/95 px-2.5 py-1.5 text-center shadow-[0_16px_30px_-14px_rgba(0,0,0,0.6)] backdrop-blur">
        <div className="text-[9.5px] font-semibold leading-none text-cream">
          {seat.sectionShort} · Row {seat.row} · Seat {seat.number}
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

function Scene({ venue, seatMap, selectedIds, view, onSeatClick, onReady, lightingMode, event, routeSeat, showPath }) {
  const [flying, setFlying] = useState(true)
  const [orbiting, setOrbiting] = useState(false)
  const [hovered, setHovered] = useState(-1)
  const hoveredSeat = hovered >= 0 ? seatMap.seats[hovered] : null
  const night = lightingMode === 'night'
  const sunset = lightingMode === 'sunset'

  return (
    <>
      <SkyDome lightingMode={lightingMode} />
      <fog attach="fog" args={[night ? '#0b1224' : sunset ? '#c88462' : '#d8e4ec', 260, 880]} />
      <hemisphereLight
        args={[
          night ? '#9fb8e8' : sunset ? '#ffd2a1' : '#e6f1fb',
          night ? '#1a2433' : sunset ? '#6b5344' : '#7b9468',
          night ? 0.28 : sunset ? 0.62 : 0.78,
        ]}
      />
      <ambientLight intensity={night ? 0.14 : sunset ? 0.22 : 0.18} />
      <directionalLight
        position={sunset ? [-155, 58, -95] : [-120, 160, -95]}
        intensity={night ? 0.26 : sunset ? 1.85 : 2.1}
        color={night ? '#c8d9ff' : sunset ? '#ffb570' : '#fff0d4'}
      />
      <directionalLight
        position={[150, 95, 120]}
        intensity={night ? 0.18 : 0.5}
        color={night ? '#6e94cc' : '#cfdff0'}
      />
      {/* Stadium floodlight illumination at Sunset & Night */}
      {(night || sunset) && [[-112, 80], [112, 80], [-112, -80], [112, -80]].map(([x, z]) => (
        <pointLight
          key={`flood-pt-${x}-${z}`}
          position={[x * 0.72, 48, z * 0.72]}
          intensity={night ? 2.4 : 0.9}
          decay={0}
          distance={300}
          color="#fff4d6"
        />
      ))}

      <StadiumModel
        venue={venue}
        event={event}
        stats={seatMap.stats}
        lightingMode={lightingMode}
        routeSeat={routeSeat}
        showPath={showPath}
      />
      <RowMarker venue={venue} view={view} />
      <SeatInstances
        seatMap={seatMap}
        selectedIds={selectedIds}
        hoveredIndex={hovered}
        onHover={(id) => setHovered(id)}
        onSeatClick={onSeatClick}
        interactive={!flying && !orbiting}
      />

      {selectedIds.map((id) => {
        const seat = seatMap.byId.get(id)
        return seat ? <PulseMarker key={id} seat={seat} /> : null
      })}

      <HoverLabel seat={hoveredSeat} />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.85}
        minDistance={12}
        maxDistance={380}
        minPolarAngle={0.1}
        maxPolarAngle={1.44}
        enabled={!flying && view.mode !== 'eye'}
        onStart={() => setOrbiting(true)}
        onEnd={() => setOrbiting(false)}
      />

      <CameraRig view={view} seatMap={seatMap} onFlyingChange={setFlying} />
      <ReadySignal onReady={onReady} />
    </>
  )
}

function ReadySignal({ onReady }) {
  useEffect(() => {
    const t = window.setTimeout(() => onReady?.(), 450)
    return () => window.clearTimeout(t)
  }, [onReady])
  return null
}

export default function StadiumCanvas({
  venue,
  seatMap,
  selectedIds,
  view,
  onSeatClick,
  onReady,
  event = null,
  routeSeat = null,
  onShowRouteView = null,
}) {
  const schedule = useMemo(() => getKarachiDayNight(event?.dateISO), [event?.dateISO])
  const [showPath, setShowPath] = useState(true)

  // Strictly automatic Day / Dusk / Night based on match time in Asia/Karachi (PKT)
  const lightingMode = schedule.mode || (schedule.isNight ? 'night' : 'day')
  const modeIcon = lightingMode === 'night' ? '🌙' : lightingMode === 'sunset' ? '🌇' : '☀️'
  const modeEn = lightingMode === 'night' ? 'Night' : lightingMode === 'sunset' ? 'Dusk' : 'Day'
  const modeUr = lightingMode === 'night' ? 'رات' : lightingMode === 'sunset' ? 'شام' : 'دن'
  const timeSuffix = schedule.timeText ? ` · ${schedule.timeText}` : ''

  return (
    <>
    <div className="pointer-events-auto absolute left-1/2 top-14 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 xl:top-3">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-cream/92 px-3 py-1.5 text-[10px] font-semibold text-ink-soft shadow-lift backdrop-blur">
        <span>{modeIcon}</span>
        <L en={`Auto · ${modeEn}${timeSuffix}`} ur={`آٹو · ${modeUr}${timeSuffix}`} />
      </span>
      {routeSeat && (
        <>
          <button
            type="button"
            onClick={() => {
              const next = !showPath
              setShowPath(next)
              if (next && onShowRouteView) onShowRouteView(routeSeat)
            }}
            aria-pressed={showPath}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10.5px] font-bold shadow-lift transition-colors ${
              showPath
                ? 'border-transparent bg-[#1f8a5b] text-white'
                : 'border-white/60 bg-cream/90 text-ink hover:bg-white'
            }`}
          >
            <span>{showPath ? '✓' : '⇢'}</span>
            <L en={showPath ? 'Hide path' : 'Show path'} ur={showPath ? 'راستہ چھپائیں' : 'راستہ دکھائیں'} />
          </button>
          {showPath && onShowRouteView && (
            <button
              type="button"
              onClick={() => onShowRouteView(routeSeat)}
              className="flex items-center gap-1 rounded-full border border-white/60 bg-cream/95 px-2.5 py-1.5 text-[10px] font-bold text-navy shadow-lift transition-colors hover:bg-white"
            >
              <span>↗</span>
              <L en="Full route" ur="پورا راستہ" />
            </button>
          )}
        </>
      )}
    </div>
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 150, 210], fov: 41, near: 0.1, far: 1500 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 0.94
      }}
      performance={{ min: 0.6 }}
    >
      <Suspense fallback={null}>
        <Scene
          lightingMode={lightingMode}
          venue={venue}
          event={event}
          seatMap={seatMap}
          selectedIds={selectedIds}
          view={view}
          onSeatClick={onSeatClick}
          onReady={onReady}
          routeSeat={routeSeat}
          showPath={showPath}
        />
      </Suspense>
    </Canvas>
    </>
  )
}
