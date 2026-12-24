export default function Brand({ invert = false, compact = false, onClick }) {
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      onClick={onClick}
      className={`flex items-center gap-2.5 text-left ${onClick ? 'transition-opacity hover:opacity-85' : ''}`}
      aria-label="Manzar home"
    >
      <span
        className={`relative grid h-10 w-10 place-items-center rounded-[13px] shadow-[0_10px_20px_-12px_rgba(0,24,72,0.7)] ${
          invert ? 'bg-gold text-navy' : 'bg-navy text-gold'
        }`}
      >
        <svg viewBox="0 0 32 32" className="h-[23px] w-[23px]" fill="none" aria-hidden="true">
          <path
            d="M5.5 24.5V13.2C5.5 7.8 10.2 4 16 4s10.5 3.8 10.5 9.2v11.3"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M11 24.5V15.7c0-2.9 2.2-5.2 5-5.2s5 2.3 5 5.2v8.8"
            stroke={invert ? '#001848' : '#f6f1e7'}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <circle cx="16" cy="25" r="2.2" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[1.18rem] font-semibold leading-none tracking-[0.16em] ${
            invert ? 'text-cream' : 'text-ink'
          }`}
        >
          MANZAR
        </span>
        {!compact && (
          <span
            className={`mt-1.5 text-[8px] font-semibold uppercase leading-none tracking-[0.3em] ${
              invert ? 'text-cream/50' : 'text-muted'
            }`}
          >
            See the view first
          </span>
        )}
      </span>
    </Wrapper>
  )
}
