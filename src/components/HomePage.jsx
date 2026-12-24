import { motion } from 'framer-motion'
import AppHeader from './AppHeader.jsx'
import Hero from './home/Hero.jsx'
import BookingSearch from './home/BookingSearch.jsx'
import GroupCards from './home/GroupCards.jsx'
import Rails from './home/Rails.jsx'
import Vision from './home/Vision.jsx'
import SiteFooter from './SiteFooter.jsx'
import { Toast, useToast } from './Toast.jsx'
import { navigate } from '../lib/router.js'

export default function HomePage() {
  const { toast, show } = useToast()

  const openBowl = () => navigate('/venue/gaddafi-stadium?event=gad-psl-08')

  return (
    <div>
      <AppHeader />

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Hero onStart={() => navigate('/explore/sports')} onExploreBowl={openBowl} />

        <div className="relative overflow-hidden border-y border-line/80 bg-cream/50 py-2.5">
          <div className="flex w-max animate-marquee items-center gap-6 whitespace-nowrap px-4 text-[8.5px] font-bold uppercase tracking-[0.2em] text-muted/70">
            {Array.from({ length: 2 }).map((_, group) => (
              <span key={group} className="flex items-center gap-6">
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> PSL Season 11 · 3D bowl live
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> Cinema, Expo Centre & concerts
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> Bookme-style buses & flights
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> Rabta-style trains, classes & times
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> 5-minute seat hold
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> JazzCash · Easypaisa · Raast
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold-2" /> Approximate demo data
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="pt-7 lg:pt-10">
          <BookingSearch />
        </div>
        <GroupCards />
        <Rails />
        <Vision onExplore={openBowl} onToast={show} />
        <SiteFooter />
      </motion.main>

      <Toast toast={toast} />
    </div>
  )
}
