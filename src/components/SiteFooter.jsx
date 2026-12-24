import { ArrowUpRight, Clapperboard, Heart, Trophy, BusFront } from 'lucide-react'
import Brand from './Brand.jsx'
import { navigate } from '../lib/router.js'
import { L } from '../lib/i18n.jsx'

const exploreLinks = [
  { label: 'Sports & PSL', ur: 'کھیل اور پی ایس ایل', path: '/explore/sports', icon: Trophy },
  { label: 'Cinema & events', ur: 'سنیما اور تقریبات', path: '/explore/entertainment', icon: Clapperboard },
  { label: 'Bus, train & flight', ur: 'بس، ٹرین اور پرواز', path: '/explore/travel', icon: BusFront },
]

const accountLinks = [
  { label: 'Sign in', ur: 'سائن اِن', path: '/auth' },
  { label: 'My tickets', ur: 'میری ٹکٹیں', path: '/account' },
  { label: 'Settings', ur: 'سیٹنگز', path: '/settings' },
  { label: 'Admin console', ur: 'ایڈمن کنسول', path: '/admin' },
]

export default function SiteFooter() {
  return (
    <footer className="mt-6 bg-navy text-cream">
      <div className="shell py-10 lg:py-14">
        <div className="grid gap-9 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              Manzar · پہلے منظر دیکھو
            </div>
            <h2 className="mt-4 max-w-[18ch] font-display text-[36px] leading-[0.98] tracking-[-0.04em] text-cream sm:text-[46px]">
              <L en="Your seat, before you pay." ur="اپنی سیٹ، ادائیگی سے پہلے۔" stack urClassName="mt-1 text-[24px] leading-[1.8] text-cream/80 sm:text-[30px]" />
            </h2>
            <p className="mt-3 max-w-[440px] text-[12px] leading-6 text-cream/55">
              <L
                en="Cricket, cinema, expos and travel across Pakistan — one account, one seat map, one rotating QR ticket."
                ur="پاکستان بھر میں کرکٹ، سنیما، نمائشیں اور سفر — ایک اکاؤنٹ، ایک سیٹ میپ، ایک گھومتا ہوا کیو آر ٹکٹ۔"
                stack
                urClassName="text-[11px] text-cream/55"
              />
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => navigate('/explore/sports')}
                className="flex items-center gap-2 rounded-full bg-gold px-4 py-3 text-[11.5px] font-semibold text-navy transition-transform hover:-translate-y-0.5"
              >
                <L en="Start booking" ur="بکنگ شروع کریں" /> <ArrowUpRight size={14} />
              </button>
              <button
                onClick={() => navigate('/settings')}
                className="rounded-full border border-white/15 px-4 py-3 text-[11.5px] font-semibold text-cream/80 transition-colors hover:border-gold/40 hover:text-cream"
              >
                <L en="Settings & theme" ur="سیٹنگز اور تھیم" />
              </button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-[10px] text-cream/40">
              <span className="flex items-center gap-1.5">
                <Heart size={11} className="text-gold" /> <L en="Built for Pakistani venues" ur="پاکستانی مقامات کے لیے" />
              </span>
              <span className="hidden h-3 w-px bg-white/15 sm:block" />
              <span>
                <L en="Sports · Cinema · Events · Travel" ur="کھیل · سنیما · تقریبات · سفر" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-10">
            <div>
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-cream/35">
                <L en="Explore" ur="دریافت کریں" />
              </div>
              <div className="mt-3 space-y-1">
                {exploreLinks.map((link) => (
                  <button
                    key={link.path}
                    onClick={() => navigate(link.path)}
                    className="flex items-center gap-2 py-1.5 text-left text-[11px] text-cream/60 transition-colors hover:text-gold"
                  >
                    <link.icon size={11} className="shrink-0 text-cream/35" />
                    <L en={link.label} ur={link.ur} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-cream/35">
                <L en="Account" ur="اکاؤنٹ" />
              </div>
              <div className="mt-3 space-y-1">
                {accountLinks.map((link) => (
                  <button
                    key={link.label}
                    onClick={() => navigate(link.path)}
                    className="block py-1.5 text-left text-[11px] text-cream/60 transition-colors hover:text-gold"
                  >
                    <L en={link.label} ur={link.ur} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Brand invert compact />
          <div className="max-w-[560px] text-[9px] leading-4 text-cream/35">
            <L
              en="Manzar is a demonstration. Venue layouts, availability, schedules and fares are approximate demo data. Crowd and gate figures are simulated. Checkout is simulated too — card and wallet entries are never stored in full. Photos and posters are illustrative, not official venue imagery."
              ur="منظر ایک مظاہرہ ہے۔ مقامات کی ترتیب، دستیابی، شیڈول اور کرایہ تخمینی ڈیمو ڈیٹا ہے۔ رش اور گیٹ کے اعداد و شمار فرضی ہیں۔ چیک آؤٹ بھی فرضی ہے — کارڈ اور والٹ اندراجات مکمل طور پر محفوظ نہیں کیے جاتے۔ تصاویر اور پوسٹر مثالی ہیں، سرکاری تصاویر نہیں۔"
              stack
              urClassName="text-[9.5px] leading-[1.9] text-cream/35"
            />
          </div>
          <div className="text-[9px] text-cream/30">
            © 2026 Manzar
            <span className="mx-1.5 text-cream/15">·</span>
            A <span className="font-semibold text-cream/50">SOLVYN TECH</span> demo
          </div>
        </div>
      </div>
    </footer>
  )
}
