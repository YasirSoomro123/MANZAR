import { motion } from 'framer-motion'
import { Armchair, ArrowRight, CalendarDays, MapPin, Play, ShieldCheck, Wallet } from 'lucide-react'
import { EVENTS, venueById } from '../../data/venues.js'
import { L, useLanguage } from '../../lib/i18n.jsx'

const ease = [0.22, 1, 0.36, 1]

const trust = [
  {
    icon: Armchair,
    label: 'Seats in 3D',
    ur: 'تھری ڈی میں سیٹیں',
    sub: 'stadium, cinema, travel',
    subUr: 'اسٹیڈیم، سنیما، سفر',
  },
  {
    icon: ShieldCheck,
    label: '5-minute hold',
    ur: 'پانچ منٹ کی ہولڈ',
    sub: 'released if unpaid',
    subUr: 'ادائیگی نہ ہو تو خود بخود چھوٹ',
  },
  {
    icon: Wallet,
    label: 'Wallets & cards',
    ur: 'والٹ اور کارڈ',
    sub: 'demo mode only',
    subUr: 'صرف ڈیمو موڈ میں',
  },
]

export default function Hero({ onStart, onExploreBowl }) {
  const venue = venueById('gaddafi-stadium')
  const event = EVENTS[0]
  const lang = useLanguage()

  return (
    <section className="relative overflow-hidden pb-10 pt-9 lg:pb-16 lg:pt-14">
      <div className="pointer-events-none absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-gold/15 blur-3xl" />
      <div className="pointer-events-none absolute left-1/3 top-0 h-64 w-64 rounded-full bg-sage/10 blur-3xl" />

      <div className="shell relative grid items-center gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-12">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-2 pr-3.5 shadow-[0_10px_24px_-20px_rgba(8,26,51,0.6)] backdrop-blur"
          >
            <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft">
              <span className="absolute h-2 w-2 rounded-full bg-sage" />
              <span className="absolute h-2 w-2 animate-ping rounded-full bg-sage/60" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.19em] text-ink-soft">
              <L
                en="Sports · cinema · travel · one app"
                ur="کھیل · سنیما · سفر · ایک ایپ"
                urClassName="hidden text-[9px] font-semibold sm:inline"
              />
            </span>
            <span className="rounded-full bg-gold px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-navy">
              <L en="live" ur="لائیو" />
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease }}
            className="mt-5 max-w-[16ch] font-display text-[3rem] font-medium leading-[0.97] tracking-[-0.045em] text-ink sm:text-[4rem] lg:text-[4.5rem]"
          >
            {lang === 'ur' ? (
              <span dir="rtl" className="font-urdu text-[2.1rem] leading-[1.7] sm:text-[2.8rem] lg:text-[3.2rem]">
                پہلے منظر دیکھو، پھر سیٹ لو
              </span>
            ) : (
              <>
                Pehle <span className="relative isolate italic text-navy">manzar</span>
                <br className="hidden sm:block" /> dekho, phir{' '}
                <span className="relative inline-block">
                  seat lo.
                  <span className="absolute -bottom-1 left-0 h-2 w-full rounded-full bg-gold/70" />
                </span>
              </>
            )}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease }}
            className="mt-3 text-[15px] text-muted sm:text-base"
          >
            <L
              en="See the view first, then pick your seat."
              ur="پہلے منظر دیکھیں، پھر اپنی سیٹ چنیں۔"
              roman="Pehle manzar dekho, phir seat lo."
              stack
              urClassName="text-urdu text-[15px] sm:text-base"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease }}
            className="mt-5 max-w-[520px] text-[14.5px] leading-7 text-muted sm:text-[15.5px]"
          >
            <L
              en="Step inside before you book. PSL cricket at Gaddafi, cinema and Expo Centre shows, plus Bookme-style buses, Rabta trains and domestic flights — pick the exact seat or berth, hold it for 5 minutes, pay in demo mode and carry a rotating QR ticket. One booking app for every seated venue and every route in Pakistan."
              ur="بکنگ سے پہلے اندر قدم رکھیں۔ غدافی میں پی ایس ایل کرکٹ، سنیما اور ایکسپو سینٹر کے شوز، ساتھ ہی بک می طرز کی بسیں، رباٹہ ٹرینیں اور ملکی پروازیں — بالکل اپنی سیٹ یا برتھ چنیں، پانچ منٹ کے لیے ہولڈ کریں، ڈیمو موڈ میں ادائیگی کریں اور گھومتا ہوا کیو آر ٹکٹ ساتھ رکھیں۔ پاکستان کی ہر بیٹھک اور ہر روٹ کے لیے ایک ہی بکنگ ایپ۔"
              stack
              urClassName="text-urdu mt-2 text-[13.5px] leading-[2.1] sm:text-[14.5px]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <button onClick={onStart} className="btn btn-primary group">
              <L en="Start booking" ur="بکنگ شروع کریں" />
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gold text-navy transition-transform group-hover:translate-x-0.5">
                <ArrowRight size={13} strokeWidth={2.5} />
              </span>
            </button>
            <button onClick={onExploreBowl} className="btn btn-ghost group">
              <span className="grid h-6 w-6 place-items-center rounded-full border border-ink/15 bg-white transition-colors group-hover:border-gold">
                <Play size={10} className="ml-0.5 fill-ink text-ink" />
              </span>
              <L en="See the 3D bowl" ur="تھری ڈی اسٹیڈیم دیکھیں" />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-8 grid max-w-[560px] grid-cols-1 gap-2.5 border-t border-line/80 pt-5 sm:grid-cols-3 sm:gap-4"
          >
            {trust.map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/80 text-ink-soft shadow-[0_6px_14px_-10px_rgba(8,26,51,.5)]">
                  <item.icon size={14} />
                </span>
                <div className="leading-tight">
                  <div className="text-[11.5px] font-semibold text-ink">
                    <L en={item.label} ur={item.ur} />
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted">
                    <L en={item.sub} ur={item.subUr} />
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.975 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.12, ease }}
          className="relative mx-auto w-full max-w-[600px] lg:mx-0"
        >
          <div className="pointer-events-none absolute -inset-4 rounded-[42px] border border-gold/25 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
          <div className="absolute -right-2 -top-5 z-20 grid h-[70px] w-[70px] -rotate-6 place-items-center rounded-full border-[3px] border-navy bg-gold text-center shadow-[0_16px_30px_-16px_rgba(0,24,72,.7)] sm:-right-4">
            <div>
              <div className="font-display text-[20px] font-semibold leading-none text-navy">3D</div>
              <div className={`mt-0.5 text-[7px] font-bold leading-tight text-navy/80 ${lang === 'ur' ? 'font-urdu' : ''}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
                {lang === 'ur' ? 'سیٹ ویو' : 'seat view'}
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[30px] border border-line bg-white p-2.5 shadow-premium">
            <div className="relative overflow-hidden rounded-[23px]">
              <img
                src={venue.photo}
                alt={venue.photoAlt}
                fetchPriority="high"
                className="aspect-[4/3] w-full scale-[1.01] object-cover transition-transform duration-[1.5s] hover:scale-[1.045]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent" />

              <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full border border-white/30 bg-navy/45 px-2.5 py-1.5 backdrop-blur-md">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#65e0a8]" />
                <span className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-white">
                  <L en="Live 3D map" ur="لائیو تھری ڈی نقشہ" />
                </span>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
                      <MapPin size={11} /> {venue.address}
                    </div>
                    <h2 className="mt-1.5 font-display text-[26px] leading-none text-cream sm:text-[30px]">
                      {venue.name}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-cream/75">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={11} />
                        {event.weekday} {event.day} {event.month} · {event.time}
                      </span>
                      <span className="hidden text-cream/40 sm:inline">|</span>
                      <span>{event.series}</span>
                    </div>
                  </div>
                  <button
                    onClick={onExploreBowl}
                    aria-label="Open the Gaddafi Stadium 3D map"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 bg-white/15 text-cream backdrop-blur-md transition-transform hover:scale-105 hover:bg-gold hover:text-navy"
                  >
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6, ease }}
            className="animate-floaty-slow absolute -left-3 bottom-[88px] z-20 hidden w-[244px] rounded-2xl border border-white/70 bg-cream/95 p-3.5 shadow-[0_26px_50px_-20px_rgba(0,24,72,0.45)] backdrop-blur-xl sm:block"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.17em] text-muted">
                <Armchair size={12} className="text-sage" />
                <L en="Your pick" ur="آپ کا انتخاب" />
              </div>
              <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-sage">
                <L en="available" ur="دستیاب" />
              </span>
            </div>
            <div className="mt-2 font-display text-[16px] leading-tight text-ink">
              <L en="Pavilion · Row 12 · Seat 14" ur="پویلین · قطار 12 · سیٹ 14" />
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line/80 pt-2">
              <span className="text-[10px] text-muted">
                <L en="Pitch straight on" ur="پچ کے سامنے" />
              </span>
              <span className="text-[12px] font-semibold text-ink">Rs 3,500</span>
            </div>
          </motion.div>

          <div className="mt-3 flex items-center justify-between gap-3 px-1 text-[10px] text-muted/80">
            <span>
              <L en="Illustrative photo-real render" ur="مثالی فوٹو رئیل منظر" />
            </span>
            <span className="hidden sm:inline">
              <L en="Approximate demo layout" ur="تخمینی ڈیمو ترتیب" />
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
