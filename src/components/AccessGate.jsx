import { ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react'
import AppHeader from './AppHeader.jsx'
import SiteFooter from './SiteFooter.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { L } from '../lib/i18n.jsx'

export default function AccessGate({ title, body, next = '/', admin = false, active = '' }) {
  const { user } = useApp()

  return (
    <div className="min-h-screen">
      <AppHeader active={active} />
      <main className="shell grid min-h-[62vh] place-items-center py-12">
        <div className="w-full max-w-[430px]">
          <div className="card overflow-hidden shadow-premium">
            <div className="relative overflow-hidden bg-navy px-6 pb-6 pt-5 text-cream">
              <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold/20 blur-2xl" />
              <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gold text-navy">
                {admin ? <ShieldCheck size={19} /> : <Lock size={18} />}
              </span>
              <h1 className="relative mt-4 font-display text-[26px] leading-tight text-cream">{title}</h1>
              <p className="relative mt-1.5 text-[11.5px] leading-5 text-cream/60">
                {admin ? (
                  <L en="This area is reserved for Manzar staff accounts." ur="یہ حصہ منظر کے اسٹاف اکاؤنٹس کے لیے مخصوص ہے۔" />
                ) : (
                  <L
                    en="Sign in once and your holds, tickets and settings follow you across every category."
                    ur="ایک بار سائن اِن کریں تو آپ کی ہولڈز، ٹکٹیں اور سیٹنگز ہر شعبے میں ساتھ رہتی ہیں۔"
                  />
                )}
              </p>
            </div>
            <div className="p-6">
              <p className="text-[11.5px] leading-5 text-muted">{body}</p>
              {user ? (
                <div className="mt-5 space-y-2">
                  <div className="rounded-xl border border-line bg-cream/70 px-3 py-2.5 text-[10.5px] text-muted">
                    <L en="Signed in as" ur="بطور سائن اِن" />{' '}
                    <span className="font-semibold text-ink-soft">{user.email}</span> · {user.role}
                  </div>
                  <button onClick={() => navigate('/')} className="btn btn-primary w-full">
                    <ArrowLeft size={14} /> <L en="Back to home" ur="ہوم پر واپس" />
                  </button>
                  <button onClick={() => navigate('/auth')} className="btn btn-ghost w-full text-[12px]">
                    <L en="Switch account" ur="اکاؤنٹ تبدیل کریں" />
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-2">
                  <button onClick={() => navigate(`/auth?next=${encodeURIComponent(next)}`)} className="btn btn-primary w-full">
                    <L en="Sign in" ur="سائن اِن" /> <ArrowRight size={14} className="text-gold" />
                  </button>
                  <button
                    onClick={() => navigate(`/auth?mode=signup&next=${encodeURIComponent(next)}`)}
                    className="btn btn-ghost w-full text-[12px]"
                  >
                    <L en="Create an account" ur="اکاؤنٹ بنائیں" />
                  </button>
                  <div className="rounded-xl bg-gold-soft/40 px-3 py-2.5 text-[9.5px] leading-4 text-[#7a5a00]">
                    <L en="Demo login" ur="ڈیمو لاگ اِن" />: <span className="font-semibold">demo@manzar.pk</span> / manzar123
                  </div>
                </div>
              )}
            </div>
          </div>
          <button onClick={() => navigate('/')} className="mx-auto mt-4 flex items-center gap-1.5 text-[10.5px] font-semibold text-muted hover:text-ink">
            <ArrowLeft size={12} /> <L en="Back to Manzar" ur="منظر پر واپس" />
          </button>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
