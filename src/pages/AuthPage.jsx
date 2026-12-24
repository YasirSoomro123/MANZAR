import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Armchair,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  Zap,
} from 'lucide-react'
import Brand from '../components/Brand.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { PK_CITIES } from '../data/catalog.js'
import { initials } from '../lib/format.js'
import { L, useT } from '../lib/i18n.jsx'

const DEMO_ACCOUNTS = [
  {
    role: 'User demo',
    urRole: 'یوزر ڈیمو',
    email: 'demo@manzar.pk',
    password: 'manzar123',
    note: 'Tickets, hold and checkout',
    urNote: 'ٹکٹیں، ہولڈ اور چیک آؤٹ',
  },
  {
    role: 'Admin demo',
    urRole: 'ایڈمن ڈیمو',
    email: 'admin@manzar.pk',
    password: 'admin123',
    note: 'Console, events and bookings',
    urNote: 'کنسول، تقریبات اور بکنگ',
  },
]

const HIGHLIGHTS = [
  {
    icon: Armchair,
    title: '3D seat view',
    urTitle: 'تھری ڈی سیٹ ویو',
    body: 'See the pitch, screen or stage before you pay.',
    urBody: 'ادائیگی سے پہلے پچ، اسکرین یا اسٹیج دیکھیں۔',
  },
  {
    icon: Zap,
    title: '5-minute hold',
    urTitle: 'پانچ منٹ کی ہولڈ',
    body: 'Seats stay yours while you finish checkout.',
    urBody: 'چیک آؤٹ مکمل کرنے تک سیٹیں آپ کی رہتی ہیں۔',
  },
  {
    icon: ShieldCheck,
    title: 'Rotating QR tickets',
    urTitle: 'گھومتے کیو آر ٹکٹ',
    body: 'A fresh code every 30 seconds, gate included.',
    urBody: 'ہر 30 سیکنڈ میں نیا کوڈ، گیٹ کی تفصیل کے ساتھ۔',
  },
]

function Field({ label, icon: Icon, error, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
        {label}
        {error && <span className="font-semibold normal-case tracking-normal text-rose">{error}</span>}
      </span>
      <span className="relative block">
        {Icon && <Icon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/70" />}
        <input
          {...props}
          className={`w-full rounded-xl border bg-white/85 py-3 text-[13px] text-ink outline-none transition-all placeholder:text-muted/50 focus:border-gold-2 focus:bg-white focus:ring-4 focus:ring-gold/15 ${
            Icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${error ? 'border-rose/50' : 'border-line'}`}
        />
      </span>
    </label>
  )
}

function strengthOf(password) {
  let score = 0
  if (password.length >= 6) score += 1
  if (password.length >= 10) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  return Math.min(score, 4)
}

export default function AuthPage({ mode: initialMode = 'login', next = '/' }) {
  const { user, login, signup, logout } = useApp()
  const t = useT()
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Lahore',
    password: '',
    confirm: '',
  })
  const [show, setShow] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }))
    setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    setError('')
  }

  const destination = next && next !== '/' ? next : '/account'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setFieldErrors({})
  }

  const fillDemo = (account) => {
    setMode('login')
    setForm({
      name: '',
      email: account.email,
      phone: '',
      city: 'Lahore',
      password: account.password,
      confirm: '',
    })
    setError('')
    setFieldErrors({})
  }

  const submit = async (event) => {
    event.preventDefault()
    const issues = {}
    if (!form.email.trim()) issues.email = t('Required', 'ضروری')
    if (!form.password) issues.password = t('Required', 'ضروری')
    if (mode === 'signup') {
      if (!form.name.trim()) issues.name = t('Required', 'ضروری')
      if (form.password.length < 6) issues.password = t('Min 6', 'کم از کم 6')
      if (form.confirm !== form.password) issues.confirm = t('No match', 'مطابقت نہیں')
      if (!terms) issues.terms = t('Accept to continue', 'جاری رکھنے کے لیے قبول کریں')
    }
    if (Object.keys(issues).length) {
      setFieldErrors(issues)
      return
    }

    setBusy(true)
    setError('')
    const result =
      mode === 'login'
        ? await login(form.email, form.password)
        : await signup({
            name: form.name,
            email: form.email,
            phone: form.phone,
            city: form.city,
            password: form.password,
          })
    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate(mode === 'signup' && next === '/' ? '/account' : destination)
  }

  const strength = strengthOf(form.password)

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.02fr_0.98fr]">
      <aside className="relative hidden overflow-hidden bg-navy px-10 py-10 text-cream lg:flex lg:flex-col lg:justify-between xl:px-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-sage/25 blur-3xl" />
        <div className="relative">
          <Brand invert onClick={() => navigate('/')} />
        </div>

        <div className="relative max-w-[520px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
            <Sparkles size={11} />
            <L en="One account · every seat" ur="ایک اکاؤنٹ · ہر سیٹ" />
          </div>
          <h1 className="mt-6 font-display text-[46px] leading-[0.98] tracking-[-0.04em] xl:text-[56px]">
            {t.isUrdu ? (
              <span dir="rtl" className="font-urdu text-[34px] leading-[1.7] xl:text-[42px]">
                سائن اِن کریں، پھر اپنا منظر چنیں۔
              </span>
            ) : (
              <>
                Sign in, then
                <br />
                pick your <span className="italic text-gold">manzar.</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-[420px] text-[13px] leading-6 text-cream/60">
            <L
              en="Cricket under lights, the centre seat at the cinema, or a window berth on the Karakoram Express — your tickets, holds and settings live in one place."
              ur="روشنیوں میں کرکٹ، سنیما کی درمیانی سیٹ، یا قراقرم ایکسپریس کی کھڑکی والی برتھ — آپ کی ٹکٹیں، ہولڈز اور سیٹنگز ایک ہی جگہ۔"
              stack
              urClassName="mt-2 text-urdu text-[12px] text-cream/60"
            />
          </p>

          <div className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
                  <item.icon size={16} />
                </span>
                <div>
                  <div className="text-[12px] font-semibold text-cream">
                    <L en={item.title} ur={item.urTitle} />
                  </div>
                  <div className="mt-0.5 text-[10.5px] leading-4 text-cream/50">
                    <L en={item.body} ur={item.urBody} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-6 text-[10px] text-cream/40">
          <span className="flex items-center gap-1.5">
            <MapPin size={11} className="text-gold" /> <L en="12+ venues across Pakistan" ur="پاکستان بھر میں 12+ مقامات" />
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span>
            <L en="Demo accounts · local device" ur="ڈیمو اکاؤنٹس · مقامی ڈیوائس" />
          </span>
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col bg-paper">
        <div className="flex items-center justify-between px-5 pt-5 lg:px-8">
          <div className="lg:hidden">
            <Brand onClick={() => navigate('/')} />
          </div>
          <button
            onClick={() => navigate('/')}
            className="ml-auto flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-2 text-[11px] font-semibold text-ink-soft transition-colors hover:border-ink/20 hover:text-ink"
          >
            <ArrowLeft size={13} /> <L en="Back to Manzar" ur="منظر پر واپس" />
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-[440px]">
            {user ? (
              <div className="card p-6 shadow-premium">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-navy text-sm font-bold text-gold">
                    {initials(user.name)}
                  </span>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                      <L en="Already signed in" ur="پہلے سے سائن اِن" />
                    </div>
                    <div className="font-display text-[19px] leading-tight text-ink">{user.name}</div>
                  </div>
                </div>
                <p className="mt-3 text-[12px] leading-5 text-muted">
                  <L en="You are signed in as" ur="آپ بطور سائن اِن ہیں" />{' '}
                  <span className="font-semibold text-ink-soft">{user.email}</span>
                  {user.role === 'admin' ? t(' with admin access.', ' ایڈمن رسائی کے ساتھ۔') : t('.', '۔')}
                </p>
                <div className="mt-5 space-y-2">
                  <button onClick={() => navigate(destination)} className="btn btn-primary w-full">
                    <L en="Continue" ur="جاری رکھیں" /> <ArrowRight size={15} />
                  </button>
                  {user.role === 'admin' && (
                    <button onClick={() => navigate('/admin')} className="btn btn-gold w-full">
                      <L en="Open admin console" ur="ایڈمن کنسول کھولیں" /> <ShieldCheck size={15} />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      logout()
                      setMode('login')
                    }}
                    className="btn btn-ghost w-full"
                  >
                    <L en="Use a different account" ur="دوسرا اکاؤنٹ استعمال کریں" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <div className="eyebrow">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                    {mode === 'login' ? <L en="Welcome back" ur="خوش آمدید" /> : <L en="Join Manzar" ur="منظر میں شامل ہوں" />}
                  </div>
                  <h2 className="mt-2 font-display text-[32px] leading-tight tracking-[-0.03em] text-ink sm:text-[36px]">
                    {mode === 'login' ? (
                      <L en="Sign in to your seats." ur="اپنے سیٹوں میں سائن اِن کریں۔" stack urClassName="mt-1 text-[24px] leading-[1.7]" />
                    ) : (
                      <L en="Create your account." ur="اپنا اکاؤنٹ بنائیں۔" stack urClassName="mt-1 text-[24px] leading-[1.7]" />
                    )}
                  </h2>
                  <p className="mt-1.5 text-[12px] leading-5 text-muted">
                    {mode === 'login' ? (
                      <L
                        en="Your holds, tickets and settings are waiting on this device."
                        ur="آپ کی ہولڈز، ٹکٹیں اور سیٹنگز اسی ڈیوائس پر منتظر ہیں۔"
                      />
                    ) : (
                      <L
                        en="One account for cricket, cinema, events and travel."
                        ur="کرکٹ، سنیما، تقریبات اور سفر کے لیے ایک اکاؤنٹ۔"
                      />
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-white/60 p-1">
                  {[
                    { id: 'login', label: 'Sign in', ur: 'سائن اِن' },
                    { id: 'signup', label: 'Create account', ur: 'اکاؤنٹ بنائیں' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => switchMode(tab.id)}
                      className={`rounded-full py-2.5 text-[12px] font-semibold transition-all ${
                        mode === tab.id ? 'bg-navy text-cream shadow-[0_10px_20px_-14px_rgba(0,24,72,0.7)]' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      <L en={tab.label} ur={tab.ur} />
                    </button>
                  ))}
                </div>

                <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
                  <AnimatePresence initial={false}>
                    {mode === 'signup' && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="space-y-3.5"
                      >
                        <Field
                          label={<L en="Full name" ur="پورا نام" />}
                          icon={UserRound}
                          placeholder={t('Ayesha Khan', 'عائشہ خان')}
                          value={form.name}
                          onChange={set('name')}
                          error={fieldErrors.name}
                          autoComplete="name"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <Field
                            label={<L en="Phone" ur="فون" />}
                            icon={Phone}
                            placeholder="03xx xxxxxxx"
                            value={form.phone}
                            onChange={set('phone')}
                            autoComplete="tel"
                          />
                          <label className="block">
                            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                              <L en="City" ur="شہر" />
                            </span>
                            <select
                              value={form.city}
                              onChange={set('city')}
                              className="w-full appearance-none rounded-xl border border-line bg-white/85 px-3.5 py-3 text-[13px] text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15"
                            >
                              {PK_CITIES.slice(0, 8).map((city) => (
                                <option key={city.id} value={city.name}>
                                  {t(city.name, `${city.name} · ${city.urdu}`)}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Field
                    label={<L en="Email" ur="ایمیل" />}
                    icon={Mail}
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={set('email')}
                    error={fieldErrors.email}
                    autoComplete="email"
                  />

                  <div>
                    <span className="relative block">
                      <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/70" />
                      <input
                        type={show ? 'text' : 'password'}
                        value={form.password}
                        onChange={set('password')}
                        placeholder={t('Password', 'پاس ورڈ')}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        className={`w-full rounded-xl border bg-white/85 py-3 pl-10 pr-11 text-[13px] text-ink outline-none transition-all placeholder:text-muted/50 focus:border-gold-2 focus:bg-white focus:ring-4 focus:ring-gold/15 ${
                          fieldErrors.password ? 'border-rose/50' : 'border-line'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShow((v) => !v)}
                        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-cream hover:text-ink"
                        aria-label={show ? t('Hide password', 'پاس ورڈ چھپائیں') : t('Show password', 'پاس ورڈ دکھائیں')}
                      >
                        {show ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </span>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-muted">
                        {mode === 'signup' ? (
                          <L en="At least 6 characters." ur="کم از کم 6 حروف۔" />
                        ) : (
                          <L en="Salted and hashed on this device." ur="اسی ڈیوائس پر سالٹ اور ہیش۔" />
                        )}
                      </span>
                      {mode === 'signup' && (
                        <span className="flex items-center gap-1" aria-hidden="true">
                          {[0, 1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={`h-1 w-6 rounded-full transition-colors ${
                                strength > step ? (strength < 2 ? 'bg-rose/70' : strength < 4 ? 'bg-amber' : 'bg-sage') : 'bg-line'
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    {fieldErrors.password && (
                      <span className="mt-1 block text-[10px] font-semibold text-rose">
                        {fieldErrors.password} {t('characters', 'حروف')}
                      </span>
                    )}
                  </div>

                  {mode === 'signup' && (
                    <Field
                      label={<L en="Confirm password" ur="پاس ورڈ دہرائیں" />}
                      icon={Lock}
                      type={show ? 'text' : 'password'}
                      value={form.confirm}
                      onChange={set('confirm')}
                      error={fieldErrors.confirm}
                      autoComplete="new-password"
                      placeholder={t('Repeat password', 'پاس ورڈ دوبارہ لکھیں')}
                    />
                  )}

                  {mode === 'signup' ? (
                    <label className="flex items-start gap-2.5 rounded-xl border border-line bg-white/50 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={terms}
                        onChange={(event) => {
                          setTerms(event.target.checked)
                          setFieldErrors((prev) => ({ ...prev, terms: '' }))
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#001848]"
                      />
                      <span className="text-[10.5px] leading-4 text-muted">
                        <L
                          en="I understand Manzar is a demo. No real card, wallet or CNIC details are collected."
                          ur="میں سمجھتا ہوں کہ منظر ایک ڈیمو ہے۔ کوئی حقیقی کارڈ، والٹ یا شناختی تفصیل جمع نہیں کی جاتی۔"
                        />
                      </span>
                    </label>
                  ) : (
                    <div className="flex items-center justify-between px-0.5">
                      <label className="flex items-center gap-2 text-[11px] text-ink-soft">
                        <input type="checkbox" defaultChecked className="h-3.5 w-3.5 accent-[#001848]" />
                        <L en="Keep me signed in" ur="مجھے سائن اِن رکھیں" />
                      </label>
                      <span className="text-[10px] text-muted">
                        <L en="Demo build" ur="ڈیمو ورژن" />
                      </span>
                    </div>
                  )}

                  {fieldErrors.terms && <div className="text-[10px] font-semibold text-rose">{fieldErrors.terms}</div>}

                  {error && (
                    <div className="rounded-xl border border-rose/25 bg-rose/5 px-3 py-2.5 text-[11px] font-medium text-rose" role="alert">
                      {error}
                    </div>
                  )}

                  <button type="submit" disabled={busy} className="btn btn-primary w-full !py-3.5 text-[13px] disabled:opacity-70">
                    {busy ? (
                      <span className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gold/40 border-t-gold" />
                        {mode === 'login' ? <L en="Signing in…" ur="سائن اِن ہو رہا ہے…" /> : <L en="Creating account…" ur="اکاؤنٹ بن رہا ہے…" />}
                      </span>
                    ) : (
                      <>
                        {mode === 'login' ? <L en="Sign in" ur="سائن اِن" /> : <L en="Create account" ur="اکاؤنٹ بنائیں" />}
                        <ArrowRight size={15} className="text-gold" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-5 rounded-2xl border border-line bg-cream/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
                      <L en="Demo accounts" ur="ڈیمو اکاؤنٹس" />
                    </span>
                    <span className="flex items-center gap-1 text-[8.5px] text-muted/70">
                      <ShieldCheck size={10} /> <L en="one tap" ur="ایک ٹیپ" />
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        key={account.email}
                        onClick={() => fillDemo(account)}
                        className="rounded-xl border border-line bg-white/80 p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-gold-2 hover:bg-white"
                      >
                        <div className="flex items-center gap-1 text-[10.5px] font-semibold text-ink">
                          <Check size={10} className="shrink-0 text-sage" /> <L en={account.role} ur={account.urRole} />
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-muted">{account.email}</div>
                        <div className="text-[8.5px] text-muted/70">
                          <L en={account.note} ur={account.urNote} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-center text-[9.5px] leading-4 text-muted/70">
                  <L
                    en="Demo authentication · accounts are stored only in this browser. Passwords are salted and SHA-256 hashed."
                    ur="ڈیمو تصدیق · اکاؤنٹس صرف اسی براؤزر میں محفوظ ہیں۔ پاس ورڈ سالٹ اور SHA-256 ہیش کیے جاتے ہیں۔"
                  />
                </p>
              </>
            )}
          </div>
        </div>

        <div className="px-5 pb-4 text-center text-[9px] text-muted/50 lg:px-8">
          © 2026 Manzar · A SOLVYN TECH demo
        </div>
      </main>
    </div>
  )
}
