import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import RouteGuide from './RouteGuide.jsx'

export const openEmergency = (opts = { emergency: true }) => window.dispatchEvent(new CustomEvent('manzar:emergency', { detail: opts }))

export default function Emergency() {
  const [open, setOpen] = useState(false)
  const t = useT()
  const [opts, setOpts] = useState({ emergency: true })
  const [gate, setGate] = useState('A')

  useEffect(() => {
    const show = (e) => { setOpts(e.detail || { emergency: true }); setOpen(true) }
    window.addEventListener('manzar:emergency', show)
    return () => window.removeEventListener('manzar:emergency', show)
  }, [])

  return (
    <>
      <button onClick={() => openEmergency()} className="fixed bottom-[88px] right-4 z-[70] grid h-14 w-14 place-items-center rounded-full text-[24px] shadow-lift" style={{ background: '#d0342c' }} aria-label="Emergency exit">🚨</button>
      {open && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/60 p-3" role="dialog" aria-modal="true">
          <div className="mx-auto max-w-lg rounded-3xl bg-cream p-3">
            <div className="flex items-center justify-between gap-2 text-[12px] font-bold text-ink">
              <label>{t('Which gate are you near?', 'آپ کس گیٹ کے قریب ہیں؟', 'Aap kis gate ke paas hain?')}{' '}
                <select value={gate} onChange={(e) => setGate(e.target.value)} className="rounded-full border border-line bg-white px-2 py-1">
                  {['A', 'B', 'C', 'D'].map((g) => <option key={g} value={g}>Gate {g}</option>)}
                </select>
              </label>
              <button onClick={() => setOpen(false)} className="rounded-full bg-navy px-3 py-1.5 text-gold">{t('✕ Close', '✕ بند کریں', '✕ Band karein')}</button>
            </div>
            <RouteGuide key={gate + opts.emergency} startEmergency={opts.emergency} startAccess={opts.access || 'stairs'} booking={{ seats: [], meta: { gate: `Gate ${gate}` } }} />
          </div>
        </div>
      )}
    </>
  )
}
