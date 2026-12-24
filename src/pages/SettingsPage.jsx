import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Bell,
  Check,
  Globe2,
  Info,
  Lock,
  LogOut,
  Moon,
  Palette,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  Ticket,
  UserRound,
  Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import AccessGate from '../components/AccessGate.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { initials } from '../lib/format.js'
import { L, LANGUAGES, useT } from '../lib/i18n.jsx'

const ACCENTS = [
  {
    id: 'gold',
    label: 'Manzar gold',
    ur: 'منظر گولڈ',
    swatch: '#fccc00',
    ring: '#eab21f',
    note: 'The default brand accent',
    urNote: 'ڈیفالٹ برانڈ رنگ',
  },
  {
    id: 'sage',
    label: 'Garden sage',
    ur: 'گارڈن سیج',
    swatch: '#8fc7b5',
    ring: '#5da58f',
    note: 'Soft green, easy on long sessions',
    urNote: 'نرم سبز، طویل نشستوں کے لیے آسان',
  },
  {
    id: 'sky',
    label: 'Karachi sky',
    ur: 'کراچی آسمان',
    swatch: '#9ec9e8',
    ring: '#5b9fce',
    note: 'Cool blue for daytime browsing',
    urNote: 'دن کے وقت براؤزنگ کے لیے ٹھنڈا نیلا',
  },
]

function Toggle({ checked, onChange, label, ur, body, urBody, icon: Icon }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-line bg-white/60 px-3 py-3">
      <span className="flex items-start gap-2.5">
        {Icon && <Icon size={14} className="mt-0.5 shrink-0 text-muted" />}
        <span>
          <span className="block text-[11px] font-semibold text-ink">
            <L en={label} ur={ur} />
          </span>
          <span className="mt-0.5 block text-[9px] leading-4 text-muted">
            <L en={body} ur={urBody} />
          </span>
        </span>
      </span>
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="block h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-navy" />
        <span className="absolute left-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow transition-transform peer-checked:translate-x-5">
          {checked && <Check size={11} className="text-navy" />}
        </span>
      </span>
    </label>
  )
}

export default function SettingsPage() {
  const { user, settings, updateSettings, logout } = useApp()
  const t = useT()
  const [saved, setSaved] = useState(false)

  if (!user) {
    return (
      <AccessGate
        title={t('Sign in to open settings', 'سیٹنگز کھولنے کے لیے سائن اِن کریں')}
        body={t(
          'Theme, language and notification choices are saved to your account on this device.',
          'تھیم، زبان اور اطلاعات کے انتخاب اسی ڈیوائس پر آپ کے اکاؤنٹ میں محفوظ ہو جاتے ہیں۔',
        )}
        next="/settings"
      />
    )
  }

  const change = (patch) => {
    updateSettings(patch)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1600)
  }

  const accent = ACCENTS.find((a) => a.id === settings.accent) || ACCENTS[0]

  return (
    <div className="min-h-screen">
      <AppHeader />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="shell py-6 lg:py-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              <L en="Preferences" ur="ترجیحات" />
            </div>
            <h1 className="mt-2 font-display text-[32px] leading-[1] tracking-[-0.03em] text-ink sm:text-[40px]">
              <L
                en="Settings & theme."
                ur="سیٹنگز اور تھیم۔"
                stack
                urClassName="mt-1 text-[24px] leading-[1.7] sm:text-[28px]"
              />
            </h1>
            <p className="mt-1.5 text-[12px] text-muted">
              <L en="Saved automatically to this device." ur="اسی ڈیوائس پر خودکار محفوظ ہوتا ہے۔" />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-semibold transition-all ${saved ? 'border-sage/30 bg-sage-soft text-sage' : 'border-line bg-white/60 text-muted'}`}>
              <Check size={10} />{' '}
              {saved ? <L en="Saved" ur="محفوظ" /> : <L en="Auto-save on" ur="خودکار محفوظ" />}
            </span>
            <button onClick={() => navigate('/account')} className="btn btn-ghost !py-2.5 text-[11px]">
              <L en="My account" ur="میرا اکاؤنٹ" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
          <div className="space-y-4">
            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Globe2 size={15} className="text-navy" />
                <h2 className="font-display text-[19px] text-ink">
                  <L en="Language" ur="زبان" />
                </h2>
                <span className="ml-auto rounded-full bg-sage-soft px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-sage">
                  <L en="Live" ur="فعال" />
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-muted">
                <L
                  en="Choose how the interface reads. Changes apply instantly across every screen."
                  ur="چنیں کہ انٹرفیس کیسے پڑھا جائے۔ تبدیلی ہر اسکرین پر فوراً لاگو ہوتی ہے۔"
                />
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {LANGUAGES.map((option) => {
                  const active = settings.language === option.id
                  return (
                    <button
                      key={option.id}
                      onClick={() => change({ language: option.id })}
                      className={`relative rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'border-navy bg-navy text-cream shadow-[0_14px_26px_-18px_rgba(0,24,72,0.8)]'
                          : 'border-line bg-white/70 hover:border-gold-2'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className={`text-[12px] font-semibold ${active ? 'text-cream' : 'text-ink'}`}>{option.en}</span>
                        {active && <Check size={13} className="shrink-0 text-gold" />}
                      </span>
                      <span className={`mt-0.5 block font-urdu text-[15px] leading-[1.9] ${active ? 'text-cream/85' : 'text-ink-soft'}`} dir="rtl">
                        {option.ur}
                      </span>
                      <span className={`mt-1 block text-[8.5px] leading-3.5 ${active ? 'text-cream/50' : 'text-muted'}`}>
                        {t.lang === 'ur' ? option.urNote : option.note}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-2 flex items-start gap-2 rounded-xl bg-gold-soft/35 px-3 py-2 text-[9px] leading-4 text-[#7a5a00]">
                <Info size={11} className="mt-0.5 shrink-0" />
                <L
                  en="English + Urdu shows both languages together, so every screen works for readers of either script. Urdu-only mode switches the app to right-to-left text."
                  ur="انگریزی + اردو دونوں زبانیں ساتھ دکھاتا ہے تاکہ ہر اسکرین دونوں رسم الخط پڑھنے والوں کے لیے کام کرے۔ صرف اردو موڈ ایپ کو دائیں سے بائیں کر دیتا ہے۔"
                />
              </div>
            </section>

            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Palette size={15} className="text-navy" />
                <h2 className="font-display text-[19px] text-ink">
                  <L en="Appearance" ur="ظاہری شکل" />
                </h2>
              </div>
              <p className="mt-0.5 text-[10px] text-muted">
                <L
                  en="Light theme only — chosen for daylight stadiums, cinema lobbies and motorway terminals."
                  ur="صرف لائٹ تھیم — دن کی روشنی میں اسٹیڈیم، سنیما لابی اور موٹروے ٹرمینل کے لیے منتخب۔"
                />
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {ACCENTS.map((option) => {
                  const active = settings.accent === option.id
                  return (
                    <button
                      key={option.id}
                      onClick={() => change({ accent: option.id })}
                      className={`relative overflow-hidden rounded-2xl border p-3 text-left transition-all ${
                        active ? 'border-navy bg-navy text-cream shadow-[0_14px_26px_-18px_rgba(0,24,72,0.8)]' : 'border-line bg-white/70 hover:border-gold-2'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-7 w-7 rounded-full border-2" style={{ background: option.swatch, borderColor: option.ring }} />
                        {active && <Check size={13} className="ml-auto text-gold" />}
                      </span>
                      <span className={`mt-2 block text-[11px] font-semibold ${active ? 'text-cream' : 'text-ink'}`}>
                        <L en={option.label} ur={option.ur} />
                      </span>
                      <span className={`mt-0.5 block text-[8.5px] leading-3.5 ${active ? 'text-cream/50' : 'text-muted'}`}>
                        <L en={option.note} ur={option.urNote} />
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Toggle
                  icon={Zap}
                  checked={settings.motion}
                  onChange={(value) => change({ motion: value })}
                  label="Interface motion"
                  ur="انٹرفیس موشن"
                  body="Camera flights, card lifts and page fades."
                  urBody="کیمرہ پروازیں، کارڈ اٹھنا اور صفحے کا فید ہونا۔"
                />
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-cream/60 px-3 py-3">
                  <span className="flex items-start gap-2.5">
                    <Sun size={14} className="mt-0.5 text-gold-2" />
                    <span>
                      <span className="block text-[11px] font-semibold text-ink">
                        <L en="Light theme" ur="لائٹ تھیم" />
                      </span>
                      <span className="mt-0.5 block text-[9px] text-muted">
                        <L en="Dark mode is intentionally off." ur="ڈارک موڈ جان بوجھ کر بند ہے۔" />
                      </span>
                    </span>
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-muted ring-1 ring-line">
                    <Moon size={9} /> <L en="Off" ur="بند" />
                  </span>
                </div>
              </div>
            </section>

            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Bell size={15} className="text-navy" />
                <h2 className="font-display text-[19px] text-ink">
                  <L en="Notifications" ur="اطلاعات" />
                </h2>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Toggle
                  checked={settings.reminders}
                  onChange={(value) => change({ reminders: value })}
                  label="Hold & gate reminders"
                  ur="ہولڈ اور گیٹ یاد دہانیاں"
                  body="A nudge before your hold expires and when gates open."
                  urBody="ہولڈ ختم ہونے سے پہلے اور گیٹ کھلنے پر یاد دہانی۔"
                />
                <Toggle
                  checked={settings.offers}
                  onChange={(value) => change({ offers: value })}
                  label="New shows & offers"
                  ur="نئے شوز اور آفرز"
                  body="PSL fixtures, cinema premieres and travel deals."
                  urBody="پی ایس ایل میچ، سنیما پریمیئر اور سفر کی پیشکشیں۔"
                />
              </div>
              <div className="mt-2 text-[8.5px] text-muted/70">
                <L en="Demo only — nothing is sent to your phone or email." ur="صرف ڈیمو — آپ کے فون یا ای میل پر کچھ نہیں بھیجا جاتا۔" />
              </div>
            </section>

            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Lock size={15} className="text-navy" />
                <h2 className="font-display text-[19px] text-ink">
                  <L en="Account & session" ur="اکاؤنٹ اور سیشن" />
                </h2>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-line bg-white/60 px-3 py-2.5">
                  <span className="text-[10px] text-muted">
                    <L en="Email" ur="ایمیل" />
                  </span>
                  <span className="text-[10.5px] font-semibold text-ink">{user.email}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-line bg-white/60 px-3 py-2.5">
                  <span className="text-[10px] text-muted">
                    <L en="Session" ur="سیشن" />
                  </span>
                  <span className="text-[10.5px] font-semibold text-sage">
                    <L en="Persisted in this browser" ur="اسی براؤزر میں محفوظ" />
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button onClick={() => navigate('/account')} className="btn btn-ghost flex-1 !py-2.5 text-[11px]">
                    <UserRound size={12} /> <L en="Edit profile" ur="پروفائل تبدیل کریں" />
                  </button>
                  <button onClick={() => { logout(); navigate('/') }} className="btn btn-ghost flex-1 !py-2.5 text-[11px] text-rose">
                    <LogOut size={12} /> <L en="Sign out" ur="سائن آؤٹ" />
                  </button>
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-3 lg:sticky lg:top-[84px]">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-cream/70 px-4 py-2.5">
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                  <L en="Live preview" ur="لائیو پیش نظارہ" />
                </span>
                <Sparkles size={12} className="text-gold-2" />
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-[10px] font-bold text-gold">{initials(user.name)}</span>
                  <div>
                    <div className="text-[11px] font-semibold text-ink">{user.name}</div>
                    <div className="text-[8.5px] text-muted">
                      {user.city || 'Pakistan'} · <L en={accent.label} ur={accent.ur} />
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-line bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.1em] text-muted">
                      <Ticket size={10} /> <L en="Demo ticket" ur="ڈیمو ٹکٹ" />
                    </span>
                    <span className="rounded-full px-1.5 py-0.5 text-[7.5px] font-bold uppercase text-navy" style={{ background: accent.swatch }}>
                      <L en="Confirmed" ur="تصدیق شدہ" />
                    </span>
                  </div>
                  <div className="mt-2 font-display text-[15px] leading-tight text-ink">Gaddafi Stadium</div>
                  <div className="text-[8.5px] text-muted">
                    <L en="Pavilion · Row 12 · Seat 14" ur="پویلین · قطار 12 · سیٹ 14" />
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2 text-[9px]">
                    <span className="text-muted">
                      <L en="Total" ur="کل" />
                    </span>
                    <span className="font-semibold text-ink">Rs 3,500</span>
                  </div>
                </div>

                <button onClick={() => navigate('/settings')} className="mt-3 flex w-full items-center justify-between rounded-xl bg-navy px-3 py-2.5 text-[10.5px] font-semibold text-cream">
                  <span>
                    <L en={`Accent · ${accent.label}`} ur={`اکسینٹ · ${accent.ur}`} />
                  </span>
                  <ArrowRight size={12} className="text-gold" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-white/55 p-3 text-[8.5px] leading-4 text-muted">
              <span className="flex items-center gap-1.5 font-semibold text-ink-soft">
                <SettingsIcon size={11} /> <L en="Device settings" ur="ڈیوائس سیٹنگز" />
              </span>
              <p className="mt-1">
                <L
                  en="Language, accent and motion are stored with your account in this browser. The light theme is fixed by design."
                  ur="زبان، اکسینٹ اور موشن اسی براؤزر میں آپ کے اکاؤنٹ کے ساتھ محفوظ ہیں۔ لائٹ تھیم ڈیزائن کا حصہ ہے۔"
                />
              </p>
            </div>

            {user.role === 'admin' && (
              <button onClick={() => navigate('/admin')} className="btn btn-gold w-full !py-2.5 text-[11px]">
                <L en="Open admin console" ur="ایڈمن کنسول کھولیں" /> <ArrowRight size={12} />
              </button>
            )}
          </aside>
        </div>
      </motion.main>

      <SiteFooter />
    </div>
  )
}
