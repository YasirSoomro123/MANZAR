import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Mic, Send, X } from 'lucide-react'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { L, useT } from '../lib/i18n.jsx'
import { CATALOG } from '../data/catalog.js'
import { openEmergency } from './Emergency.jsx'

const T = (en, ur, roman) => [en, ur || en, roman || en]
const GO = (en, ur, roman, to) => ({ label: T(en, ur, roman), to })
const KB = [
  [/^(hi|hello|hey|salam|assalam|aoa)|سلام/i, T('Hello! I can help with booking, payments, refunds, routes, emergency exits and finding events.', 'السلام علیکم! میں بکنگ، ادائیگی، رقم کی واپسی، راستے اور ہنگامی راستوں میں مدد کر سکتا ہوں۔', 'Assalam o alaikum! Main booking, payment, refund, route aur emergency exit mein madad kar sakta hun.')],
  [/who are you|what is manzar|about|manzar kya|kya hai/i, T('MANZAR is a ticketing app for sports, events and travel. You preview your seat in 3D, pay, get verified by the admin, then follow a gate-to-seat route. Emergency exits are one tap away.', 'منظر کھیل، تقریبات اور سفر کی ٹکٹ ایپ ہے۔ آپ 3D میں سیٹ دیکھتے ہیں، ادائیگی کرتے ہیں، ایڈمن تصدیق کرتا ہے، پھر گیٹ سے سیٹ تک راستہ ملتا ہے۔', 'MANZAR sports, events aur travel ki ticket app hai. 3D mein seat dekhein, pay karein, admin verify kare, phir gate se seat tak route milta hai. Emergency exit ek tap par hai.')],
  [/ladies|female|women|woman|male|gender|aurat|khatoon|mard|beside|next to|saath bait|sath bait|bagal/i, T('For bus, train and flight bookings every passenger\'s gender is saved with the seat. Later bookers see a ♂ or ♀ mark on booked seats (never names) and can use "Ladies comfort view" to avoid seats next to a male passenger.', 'بس، ٹرین اور فلائٹ میں ہر مسافر کی جنس سیٹ کے ساتھ محفوظ ہوتی ہے۔ بعد میں بکنگ کرنے والے بُک سیٹوں پر ♂ یا ♀ دیکھتے ہیں (نام نہیں) اور "لیڈیز کمفرٹ" سے مرد کے ساتھ والی سیٹ سے بچ سکتے ہیں۔', 'Bus, train aur flight mein har passenger ka gender seat ke saath save hota hai. Baad mein booking karne wale booked seats par ♂ ya ♀ dekhte hain (naam nahi) aur "Ladies comfort view" se mard ke saath wali seat se bach sakte hain.'), GO('Find a trip', 'سفر تلاش کریں', 'Trip dhoondein', '/explore/travel')],
  [/cancel|refund|wapis|paise|منسوخ/i, T('You can cancel within 30 minutes of booking and get a refund. After 30 minutes the ticket cannot be cancelled.', 'بکنگ کے 30 منٹ کے اندر منسوخ کریں تو رقم واپس ملے گی۔ اس کے بعد منسوخی ممکن نہیں۔', 'Booking ke 30 minute ke andar cancel karein to refund milega. Us ke baad cancel nahi hogi.'), GO('My tickets', 'میری ٹکٹیں', 'Meri tickets', '/account')],
  [/wheel|ramp|escalat|disab|elder|accessib|step.?free|معذور/i, T('Choose Ramp or Escalator on your route map for a step-free path from the gate to your seat.', 'اپنے راستے کے نقشے پر ریمپ یا ایسکلیٹر چنیں تاکہ سیڑھیوں کے بغیر راستہ ملے۔', 'Route map par Ramp ya Escalator chunein, seerhiyon ke baghair rasta milega.'), { label: T('Show ramp route', 'ریمپ کا راستہ', 'Ramp route dikhao'), act: 'ramp' }],
  [/emergency|exit|fire|aag|nikas|evacu|ہنگامی/i, T('Tap the red 🚨 button. Pick your nearest gate and the app draws the way out. You can mark a gate as blocked and it finds another exit. It works for everyone, even without login.', 'سرخ 🚨 بٹن دبائیں، قریبی گیٹ چنیں، ایپ باہر کا راستہ دکھائے گی۔ گیٹ بند ہو تو دوسرا راستہ ملتا ہے۔ لاگ اِن کے بغیر بھی کام کرتا ہے۔', 'Laal 🚨 button dabayein, apna qareebi gate chunein, app bahar ka rasta dikhayegi. Gate band ho to doosra rasta milta hai. Login ke baghair bhi chalta hai.'), { label: T('Open emergency exit', 'ہنگامی راستہ کھولیں', 'Emergency exit kholein'), act: 'emergency' }],
  [/route|rasta|gate|seat tak|navigate|راستہ|where.*seat/i, T('After the admin confirms your payment, your ticket page shows the route from your gate to your seat, with stairs, ramp or escalator options.', 'ایڈمن ادائیگی کنفرم کرے تو ٹکٹ کے صفحے پر گیٹ سے سیٹ تک راستہ ملتا ہے۔', 'Admin payment confirm kare to ticket page par gate se seat tak route milta hai (stairs, ramp ya escalator).'), GO('My tickets', 'میری ٹکٹیں', 'Meri tickets', '/account')],
  [/pending|verify|admin|confirm|approve|status/i, null],
  [/pay|jazz|easypais|raast|card|payment/i, T('You can pay with JazzCash, Easypaisa, Raast or card (demo mode). After payment the ticket stays Pending until the admin verifies it.', 'جاز کیش، ایزی پیسہ، راست یا کارڈ سے ادائیگی ہو سکتی ہے (ڈیمو)۔ ایڈمن تصدیق تک ٹکٹ زیر التوا رہتی ہے۔', 'JazzCash, Easypaisa, Raast ya card se pay kar sakte hain (demo). Admin verify kare tab tak ticket Pending rehti hai.')],
  [/hold|5 ?min|expire|timer/i, T('Selected seats are held for 5 minutes. If you do not pay in time they are released for others.', 'چنی ہوئی سیٹیں 5 منٹ کے لیے روکی جاتی ہیں، وقت ختم ہو تو دوسروں کے لیے کھل جاتی ہیں۔', 'Chuni hui seats 5 minute hold hoti hain, time khatam ho to doosron ke liye khul jati hain.')],
  [/qr|scan|entry|rotat/i, T('Your confirmed ticket has a QR code that refreshes every 30 seconds. Show it at the gate.', 'کنفرم ٹکٹ پر QR کوڈ ہر 30 سیکنڈ میں بدلتا ہے، گیٹ پر دکھائیں۔', 'Confirmed ticket par QR code har 30 second mein badalta hai, gate par dikhayein.')],
  [/night|day|light|raat|floodlight|sun|dhoop|shade/i, T('In the 3D stadium use the Day / Night button to see the floodlights at a night match.', '3D اسٹیڈیم میں دن / رات کا بٹن دبائیں۔', '3D stadium mein Day / Night button dabayein.'), GO('Open 3D stadium', '3D اسٹیڈیم کھولیں', '3D stadium kholein', '/venue/gaddafi-stadium')],
  [/3d|view|sightline|manzar dekh/i, T('Open the 3D stadium, pick a stand and row, then "Look from a seat" to see your exact view before you pay.', '3D اسٹیڈیم کھولیں، اسٹینڈ اور رو چنیں، پھر "Look from a seat" دبائیں۔', '3D stadium kholein, stand aur row chunein, phir "Look from a seat" dabayein.'), GO('Open 3D stadium', '3D اسٹیڈیم کھولیں', '3D stadium kholein', '/venue/gaddafi-stadium')],
  [/language|urdu|roman|zaban|زبان/i, T('MANZAR works in English, Urdu and Roman Urdu. Change it from the language button or Settings.', 'منظر انگریزی، اردو اور رومن اردو میں چلتی ہے۔ زبان سیٹنگز میں بدلیں۔', 'MANZAR English, Urdu aur Roman Urdu mein chalti hai. Settings mein zaban badlein.'), GO('Settings', 'سیٹنگز', 'Settings', '/settings')],
  [/support|contact|complain|shikayat|help me/i, T('This is a demo project, so there is no live support line. For booking problems check My tickets or ask me here.', 'یہ ڈیمو پراجیکٹ ہے، لائیو سپورٹ دستیاب نہیں۔', 'Yeh demo project hai, live support line nahi hai. Booking masle ke liye My tickets dekhein ya yahin poochein.')],
]
const FIND = /match|cricket|psl|cinema|movie|film|concert|event|show|stadium|bus|train|flight|travel|safar|ticket for|lahore|karachi|islamabad|multan|faisalabad/i

export default function ChatBot() {
  const { user, bookings } = useApp()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [log, setLog] = useState([{ bot: true, msg: T('How may I help you?', 'میں آپ کی کیا مدد کر سکتا ہوں؟', 'Main aap ki kya madad karun?'), chips: ['Book a ticket', 'Cancel and refund', 'Emergency exit', 'Ladies seating on buses', 'Find a match'] }])
  const end = useRef(null)
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('manzar:chat', show)
    return () => window.removeEventListener('manzar:chat', show)
  }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, open])

  const reply = (q) => {
    const mine = bookings.filter((b) => b.userId === user?.id && b.status !== 'cancelled')
    const latest = mine[0]
    if (/book|buy|kharid|order|lena|kaise/i.test(q) && !/cancel/i.test(q)) return { msg: T('1) Choose Sports, Events or Travel. 2) Pick your seats (3D for stadiums). 3) Enter passenger details and pay. 4) The admin verifies, then your ticket is Confirmed.', '1) کھیل، تقریبات یا سفر چنیں۔ 2) سیٹیں چنیں۔ 3) تفصیلات بھر کر ادائیگی کریں۔ 4) ایڈمن تصدیق کرے تو ٹکٹ کنفرم۔', '1) Sports, Events ya Travel chunein. 2) Seats chunein. 3) Details bhar kar pay karein. 4) Admin verify kare to ticket Confirmed.'), link: GO('Start booking', 'بکنگ شروع کریں', 'Booking shuru karein', '/explore/sports') }
    for (const [re, msg, link] of KB) {
      if (!re.test(q)) continue
      if (msg === null) return { msg: latest ? (latest.status === 'pending' ? T(`${latest.title}: payment is waiting for admin verification (${latest.ref}).`, `${latest.title}: ادائیگی ایڈمن کی تصدیق کی منتظر ہے (${latest.ref})`, `${latest.title}: payment admin verification ka intezar kar rahi hai (${latest.ref}).`) : T(`${latest.title} is confirmed (${latest.ref}).`, `${latest.title} کنفرم ہے (${latest.ref})`, `${latest.title} confirmed hai (${latest.ref}).`)) : T('No booking found yet. A new booking stays Pending until the admin verifies the payment.', 'ابھی کوئی بکنگ نہیں۔ نئی بکنگ ایڈمن کی تصدیق تک زیر التوا رہتی ہے۔', 'Abhi koi booking nahi. Nayi booking admin verify kare tab tak Pending rehti hai.'), link: latest && GO('Open ticket', 'ٹکٹ کھولیں', 'Ticket kholein', `/tickets/${latest.ref}`) }
      return { msg, link }
    }
    if (FIND.test(q)) {
      const words = q.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !/the|for|find|show|any|ticket|tickets|book/.test(w))
      const hits = CATALOG.map((i) => ({ i, n: words.filter((w) => `${i.title} ${i.venue} ${i.city} ${i.subtitle} ${i.group}`.toLowerCase().includes(w)).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.i)
      const group = /bus|train|flight|travel|safar/i.test(q) ? 'travel' : hits[0]?.group || (/movie|cinema|film|concert|show|event/i.test(q) ? 'entertainment' : 'sports')
      const list = hits.map((i) => `• ${i.title} · ${i.venue}`).join('\n')
      return { msg: T(list ? `I found:\n${list}` : 'Here is where to look:', list ? `ملے:\n${list}` : 'یہاں دیکھیں:', list ? `Mile:\n${list}` : 'Yahan dekhein:'), link: GO('See all', 'سب دیکھیں', 'Sab dekhein', `/explore/${group}`) }
    }
    return { msg: T('I can help with booking, payments, refunds, routes, emergency exits, wheelchair access, ladies seating on buses and finding events. Try one of these:', 'میں بکنگ، ادائیگی، رقم کی واپسی، راستے، ہنگامی راستے، ویل چیئر، بسوں میں خواتین کی سیٹنگ اور ایونٹس تلاش کرنے میں مدد کر سکتا ہوں۔', 'Main booking, payment, refund, route, emergency exit, wheelchair, bus mein ladies seating aur events dhoondne mein madad kar sakta hun. Inmein se chunein:'), chips: ['Book a ticket', 'Cancel and refund', 'Emergency exit', 'Find a match'] }
  }
  const send = (q) => {
    if (!q.trim()) return
    setLog((l) => [...l, { msg: q }, { bot: true, ...reply(q) }])
    setText('')
  }
  const run = (l) => { if (l.act === 'emergency') openEmergency(); else if (l.act === 'ramp') openEmergency({ emergency: false, access: 'ramp' }); else navigate(l.to); setOpen(false) }
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const listen = () => { const r = new Speech(); r.lang = 'en-PK'; r.onresult = (e) => send(e.results[0][0].transcript); r.start() }

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2">
      {open && (
        <div className="flex h-[440px] w-[min(340px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
          <div className="bg-navy px-4 py-3 text-[13px] font-bold text-gold">MANZAR Assistant</div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
            {log.map((m, i) => (
              <div key={i} className={m.bot ? '' : 'flex justify-end'}>
                <div className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3 py-2 text-[12px] leading-5 text-ink ${m.bot ? 'bg-cream' : 'bg-sage-soft'}`}>
                  {Array.isArray(m.msg) ? <L stack en={m.msg[0]} ur={m.msg[1]} roman={m.msg[2]} /> : m.msg}
                  {m.link && <button onClick={() => run(m.link)} className="mt-1 block font-bold underline">{t(...m.link.label)}</button>}
                </div>
                {m.chips && <div className="mt-1.5 flex flex-wrap gap-1.5">{m.chips.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-line bg-white px-2.5 py-1 text-[10.5px] font-semibold text-ink-soft hover:border-gold-2">{c}</button>)}</div>}
              </div>
            ))}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(text) }} className="flex gap-1.5 border-t border-line p-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Type here…', 'یہاں لکھیں…', 'Yahan likhein…')} className="min-w-0 flex-1 rounded-full border border-line px-3 text-[12px] text-ink" />
            {Speech && <button type="button" onClick={listen} aria-label="Voice" className="grid h-8 w-8 place-items-center rounded-full bg-cream text-ink"><Mic size={14} /></button>}
            <button aria-label="Send" className="grid h-8 w-8 place-items-center rounded-full bg-navy text-gold"><Send size={14} /></button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-label="Chatbot" className="grid h-14 w-14 place-items-center rounded-full bg-navy text-gold shadow-lift">{open ? <X size={22} /> : <MessageCircle size={22} />}</button>
    </div>
  )
}
