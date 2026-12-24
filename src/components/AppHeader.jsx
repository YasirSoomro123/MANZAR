import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  ChevronDown,
  Clapperboard,
  Languages,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Ticket,
  Trophy,
  UserRound,
  BusFront,
  X,
} from 'lucide-react'
import Brand from './Brand.jsx'
import { useApp } from '../lib/store.jsx'
import { initials } from '../lib/format.js'
import { navigate } from '../lib/router.js'
import { L, LANGUAGES, useT } from '../lib/i18n.jsx'

const NAV = [
  { id: 'sports', label: 'Sports', ur: 'کھیل', path: '/explore/sports', icon: Trophy },
  {
    id: 'entertainment',
    label: 'Entertainment & Events',
    short: 'Events',
    ur: 'تفریح و تقریبات',
    urShort: 'تقریبات',
    path: '/explore/entertainment',
    icon: Clapperboard,
  },
  { id: 'travel', label: 'Travel', ur: 'سفر', path: '/explore/travel', icon: BusFront },
]

export default function AppHeader({ active = '' }) {
  const { user, logout, settings, updateSettings, dbStatus } = useApp()
  const t = useT()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined
    const onDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const go = (path) => {
    setMenuOpen(false)
    setMobileOpen(false)
    navigate(path)
  }

  const signOut = () => {
    logout()
    setMenuOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
      <div className="shell flex h-[66px] items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Brand onClick={() => go('/')} />
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Categories">
            {NAV.map((item) => {
              const isActive = active === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => go(item.path)}
                  className={`relative rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                    isActive ? 'text-ink' : 'text-ink-soft hover:bg-white/70 hover:text-ink'
                  }`}
                >
                  <span className="hidden xl:inline">
                    <L en={item.label} ur={item.ur} />
                  </span>
                  <span className="xl:hidden">
                    <L en={item.short || item.label} ur={item.urShort || item.ur} />
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-[2px] h-[2px] rounded-full bg-gold" />
                  )}
                </button>
              )
            })}
            {user && (
              <button
                onClick={() => go('/account')}
                className="rounded-full px-3.5 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-white/70 hover:text-ink"
              >
                <L en="My tickets" ur="میری ٹکٹیں" />
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span
            title={dbStatus === 'live' ? 'Connected to real-time SQLite database' : dbStatus === 'connecting' ? 'Connecting to database...' : 'Database offline'}
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] md:flex ${
              dbStatus === 'live'
                ? 'border-sage/30 bg-sage-soft/60 text-sage'
                : dbStatus === 'connecting'
                  ? 'border-gold/40 bg-gold-soft/50 text-[#7a5a00]'
                  : 'border-rose/30 bg-rose/10 text-rose'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dbStatus === 'live' ? 'animate-pulse bg-sage' : dbStatus === 'connecting' ? 'animate-pulse bg-gold-2' : 'bg-rose'}`} />
            {dbStatus === 'live' ? 'DB Live' : dbStatus === 'connecting' ? 'Syncing' : 'DB Offline'}
          </span>
          <div className="relative hidden sm:block">
            <Languages
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
            />
            <select
              value={settings.language}
              onChange={(event) => updateSettings({ language: event.target.value })}
              aria-label={t('Language', 'زبان')}
              className="h-9 appearance-none rounded-full border border-line bg-white/60 pl-8 pr-7 text-[11px] font-semibold text-ink-soft outline-none transition-colors hover:border-ink/25 focus:border-gold-2"
            >
              {LANGUAGES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.short}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>

          <button
            onClick={() => go('/settings')}
            aria-label={t('Settings', 'سیٹنگز')}
            className="hidden h-9 w-9 place-items-center rounded-full border border-line bg-white/60 text-ink-soft transition-colors hover:border-ink/25 hover:text-ink sm:grid"
          >
            <Settings size={15} />
          </button>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-line bg-white/70 py-1 pl-1 pr-2.5 transition-colors hover:border-ink/20 hover:bg-white"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-[10px] font-bold text-gold">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[110px] truncate text-[11.5px] font-semibold text-ink sm:block">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown size={13} className={`text-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 top-[calc(100%+10px)] w-[236px] overflow-hidden rounded-2xl border border-line bg-cream p-1.5 shadow-[0_24px_50px_-20px_rgba(0,24,72,0.4)]"
                  >
                    <div className="px-3 py-2.5">
                      <div className="truncate text-[12.5px] font-semibold text-ink">{user.name}</div>
                      <div className="truncate text-[10px] text-muted">{user.email}</div>
                    </div>
                    <div className="h-px bg-line/80" />
                    <button onClick={() => go('/account')} role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] font-medium text-ink-soft hover:bg-white">
                      <UserRound size={14} /> <L en="Account & tickets" ur="اکاؤنٹ اور ٹکٹیں" />
                    </button>
                    <button onClick={() => go('/settings')} role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] font-medium text-ink-soft hover:bg-white">
                      <Settings size={14} /> <L en="Settings & theme" ur="سیٹنگز اور تھیم" />
                    </button>
                    {user.role === 'admin' && (
                      <button onClick={() => go('/admin')} role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] font-medium text-ink-soft hover:bg-white">
                        <ShieldCheck size={14} /> <L en="Admin console" ur="ایڈمن کنسول" />
                      </button>
                    )}
                    <div className="h-px bg-line/80" />
                    <button onClick={signOut} role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] font-medium text-rose hover:bg-rose/5">
                      <LogOut size={14} /> <L en="Sign out" ur="سائن آؤٹ" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => go('/auth')}
                className="hidden rounded-full px-3 py-2 text-[12px] font-semibold text-ink-soft transition-colors hover:text-ink sm:block"
              >
                <L en="Sign in" ur="سائن اِن" />
              </button>
              <button onClick={() => go('/auth?mode=signup')} className="btn btn-primary !px-4 !py-2.5 text-[12px]">
                <L en="Create account" ur="اکاؤنٹ بنائیں" />
                <ArrowUpRight size={13} className="text-gold" />
              </button>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white/60 text-ink-soft lg:hidden"
            aria-label={t('Menu', 'مینو')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="max-h-[calc(100vh-66px)] overflow-y-auto border-t border-line/70 bg-cream/95 backdrop-blur-xl lg:hidden"
          >
            <div className="shell space-y-1 py-3">
              <div className="rounded-xl border border-line bg-white/60 px-3 py-3">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                  <Languages size={12} /> <L en="Language" ur="زبان" />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {LANGUAGES.map((option) => {
                    const selected = settings.language === option.id
                    return (
                      <button
                        key={option.id}
                        onClick={() => updateSettings({ language: option.id })}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? 'border-navy bg-navy text-cream'
                            : 'border-line bg-white/70 text-ink-soft hover:border-gold-2'
                        }`}
                      >
                        <span className="block text-[10.5px] font-semibold">{option.en}</span>
                        <span className={`block font-urdu text-[10px] ${selected ? 'text-cream/70' : 'text-muted'}`} dir="rtl">
                          {option.ur}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {NAV.map((item) => (
                <button
                  key={item.id}
                  onClick={() => go(item.path)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold ${
                    active === item.id ? 'bg-navy text-cream' : 'text-ink-soft hover:bg-white'
                  }`}
                >
                  <item.icon size={15} className={active === item.id ? 'text-gold' : 'text-muted'} />
                  <L en={item.label} ur={item.ur} />
                </button>
              ))}
              <div className="h-px bg-line/80" />
              {user ? (
                <>
                  <button onClick={() => go('/account')} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-ink-soft hover:bg-white">
                    <Ticket size={15} className="text-muted" /> <L en="My tickets" ur="میری ٹکٹیں" />
                  </button>
                  <button onClick={() => go('/settings')} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-ink-soft hover:bg-white">
                    <Settings size={15} className="text-muted" /> <L en="Settings" ur="سیٹنگز" />
                  </button>
                  {user.role === 'admin' && (
                    <button onClick={() => go('/admin')} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-ink-soft hover:bg-white">
                      <ShieldCheck size={15} className="text-muted" /> <L en="Admin console" ur="ایڈمن کنسول" />
                    </button>
                  )}
                  <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-rose hover:bg-rose/5">
                    <LogOut size={15} /> <L en="Sign out" ur="سائن آؤٹ" />
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 py-1">
                  <button onClick={() => go('/auth')} className="btn btn-ghost !py-3 text-[12px]">
                    <L en="Sign in" ur="سائن اِن" />
                  </button>
                  <button onClick={() => go('/auth?mode=signup')} className="btn btn-primary !py-3 text-[12px]">
                    <L en="Create account" ur="اکاؤنٹ بنائیں" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
