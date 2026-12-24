import { motion } from 'framer-motion'
import { ArrowUpRight, BusFront, Clapperboard, Sparkles, TrainFront, Plane, Trophy } from 'lucide-react'
import { GROUPS, SPORTS, ENTERTAINMENT } from '../../data/catalog.js'
import { TRAVEL } from '../../data/travel.js'
import { navigate } from '../../lib/router.js'
import { L, useT } from '../../lib/i18n.jsx'

const iconFor = {
  sports: Trophy,
  entertainment: Sparkles,
  travel: BusFront,
}

const topicUrdu = {
  all: 'سب',
  psl: 'پی ایس ایل',
  international: 'بین الاقوامی',
  domestic: 'ملکی',
  cinema: 'سنیما',
  expo: 'ایکسپو',
  public: 'عوامی تقریبات',
  bus: 'بس',
  train: 'ٹرین',
  flight: 'فلائٹ',
}

function countFor(groupId) {
  if (groupId === 'sports') {
    return { en: `${SPORTS.length} fixtures`, ur: `${SPORTS.length} میچ` }
  }
  if (groupId === 'entertainment') {
    return { en: `${ENTERTAINMENT.length} shows & events`, ur: `${ENTERTAINMENT.length} شوز اور تقریبات` }
  }
  if (groupId === 'travel') {
    const bus = TRAVEL.filter((t) => t.mode === 'bus').length
    const train = TRAVEL.filter((t) => t.mode === 'train').length
    const flight = TRAVEL.filter((t) => t.mode === 'flight').length
    return {
      en: `${bus} bus · ${train} train · ${flight} flight`,
      ur: `${bus} بس · ${train} ٹرین · ${flight} فلائٹ`,
    }
  }
  return { en: '', ur: '' }
}

const ease = [0.22, 1, 0.36, 1]

export default function GroupCards() {
  const t = useT()
  return (
    <section className="shell pb-10 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <L en="Three ways to book" ur="بکنگ کے تین راستے" />
          </span>
          <h2 className="mt-3 max-w-[24ch] text-[28px] leading-[1.03] sm:text-[34px]">
            <L
              en="Pick a world, then pick a seat."
              ur="دنیا چنیں، پھر سیٹ چنیں۔"
              stack
              urClassName="mt-1 text-[22px] text-ink/80 sm:text-[26px]"
            />
          </h2>
        </div>
        <p className="max-w-[320px] text-[12px] leading-6 text-muted">
          <L
            en="Cricket, cinema, expos and every way to travel across Pakistan — one login, one ticket wallet, one 5-minute hold."
            ur="کرکٹ، سنیما، نمائشیں اور پاکستان بھر میں سفر کے تمام راستے — ایک لاگ اِن، ایک ٹکٹ والٹ، ایک پانچ منٹ کی ہولڈ۔"
            stack
            urClassName="text-[10.5px] leading-[1.9]"
          />
        </p>
      </div>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map((group, index) => {
          const Icon = iconFor[group.id] || Sparkles
          const count = countFor(group.id)
          return (
            <motion.button
              key={group.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: index * 0.06, ease }}
              onClick={() => navigate(`/explore/${group.id}`)}
              className="group relative overflow-hidden rounded-[24px] p-5 text-left shadow-[0_20px_44px_-30px_rgba(0,24,72,0.55)] ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
              style={{ background: `linear-gradient(150deg, ${group.art.from}, ${group.art.to})` }}
            >
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '16px 16px' }} />

              <div className="relative flex items-start justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-gold ring-1 ring-white/15">
                  <Icon size={17} />
                </span>
                <span className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-white/60">
                  <L en="Open" ur="کھولیں" /> <ArrowUpRight size={10} className="text-gold" />
                </span>
              </div>

              <div className="relative mt-6">
                <div className="flex items-baseline gap-2">
                  <h3 className="font-display text-[23px] leading-none text-cream">{group.name}</h3>
                  <span className="font-urdu text-[13px] leading-[1.7] text-white/45" dir="rtl">{group.urdu}</span>
                </div>
                <p className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-gold/90">
                  {group.tagline}
                </p>
                <p className="mt-2 line-clamp-2 text-[10.5px] leading-5 text-white/55">{group.blurb}</p>
              </div>

              <div className="relative mt-4 flex flex-wrap gap-1">
                {group.topics.filter((topic) => topic.id !== 'all').map((topic) => (
                  <span key={topic.id} className="rounded-full bg-white/8 px-2 py-0.5 text-[8px] font-medium text-white/65 ring-1 ring-white/10">
                    {topic.label}
                    {t.lang !== 'en' && (
                      <span className="ml-1 font-urdu" dir="rtl">{topicUrdu[topic.id] || ''}</span>
                    )}
                  </span>
                ))}
              </div>

              <div className="relative mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[9.5px] text-white/45">
                <L en={count.en} ur={count.ur} />
                <span className="flex items-center gap-1 font-semibold text-gold">
                  <L en="Explore" ur="دیکھیں" /> <ArrowUpRight size={11} />
                </span>
              </div>
            </motion.button>
          )
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-dashed border-line bg-white/40 px-4 py-3 text-[9.5px] text-muted">
        <span className="flex items-center gap-1.5 font-semibold text-ink-soft">
          <BusFront size={12} className="text-gold-2" /> <L en="Real Pakistani names" ur="اصل پاکستانی نام" />
        </span>
        <span className="flex items-center gap-1">
          <TrainFront size={11} /> <L en="Rabta-style train numbers & classes" ur="رباٹہ طرز کے ٹرین نمبر اور کلاسز" />
        </span>
        <span className="flex items-center gap-1">
          <Plane size={11} /> <L en="Bookme-style bus & air schedules" ur="بک می طرز کے بس اور فضائی شیڈول" />
        </span>
        <span className="flex items-center gap-1">
          <Clapperboard size={11} /> <L en="Cinema, Expo Centre & public events" ur="سنیما، ایکسپو سینٹر اور عوامی تقریبات" />
        </span>
      </div>
    </section>
  )
}
