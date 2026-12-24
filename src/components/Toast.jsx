import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Info } from 'lucide-react'

export function useToast() {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const show = useCallback((message, tone = 'default') => {
    if (timer.current) window.clearTimeout(timer.current)
    setToast({ id: Date.now() + Math.random(), message, tone })
    timer.current = window.setTimeout(() => setToast(null), 3800)
  }, [])

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current)
  }, [])

  return { toast, show }
}

export function Toast({ toast }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 bottom-5 z-[160] flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex max-w-[92vw] items-center gap-2.5 rounded-full border border-white/60 bg-navy/95 px-4 py-2.5 text-[12.5px] font-medium text-cream shadow-[0_20px_50px_-20px_rgba(0,24,72,0.8)] backdrop-blur-xl">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold text-navy">
              {toast.tone === 'info' ? <Info size={12} /> : <Check size={12} strokeWidth={3} />}
            </span>
            <span className="leading-snug">{toast.message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
