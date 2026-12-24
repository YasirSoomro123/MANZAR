import { useApp } from './store.jsx'

export const LANGUAGES = [
  {
    id: 'both',
    short: 'EN · اردو',
    label: 'English + اردو',
    en: 'English + Urdu',
    ur: 'انگریزی اور اردو',
    note: 'Both languages on every screen',
    urNote: 'ہر اسکرین پر دونوں زبانیں',
  },
  {
    id: 'en',
    short: 'EN',
    label: 'English',
    en: 'English',
    ur: 'انگریزی',
    note: 'English only',
    urNote: 'صرف انگریزی',
  },
  {
    id: 'ur',
    short: 'اردو',
    label: 'اردو',
    en: 'Urdu',
    ur: 'اردو',
    note: 'Urdu only, right to left',
    urNote: 'صرف اردو، دائیں سے بائیں',
  },
  {
    id: 'roman',
    short: 'Roman',
    label: 'Roman Urdu',
    en: 'Roman Urdu',
    ur: 'رومن اردو',
    note: 'Roman Urdu only',
    urNote: 'صرف رومن اردو',
  },
]

export function useLanguage() {
  const { settings } = useApp()
  return settings?.language || 'both'
}

/** Single-string translator for placeholders, aria labels and native controls. */
export function useT() {
  const lang = useLanguage()
  const t = (en, ur, roman) => {
    if (lang === 'ur') return ur || en
    if (lang === 'roman') return roman || en
    return en
  }
  t.lang = lang
  t.isUrdu = lang === 'ur'
  t.isBoth = lang === 'both'
  return t
}

/**
 * Renders a string in the selected language mode.
 * In "both" mode English is shown first with the Urdu copy alongside or beneath it.
 */
export function L({
  en,
  ur,
  roman,
  as: Tag = 'span',
  className = '',
  urClassName = '',
  stack = false,
  ...rest
}) {
  const lang = useLanguage()
  const urdu = ur || en

  if (lang === 'ur') {
    return (
      <Tag {...rest} className={`${className} font-urdu`} dir="rtl">
        {urdu}
      </Tag>
    )
  }

  if (lang === 'roman') {
    return (
      <Tag {...rest} className={className}>
        {roman || en}
      </Tag>
    )
  }

  if (lang === 'both') {
    if (stack) {
      return (
        <Tag {...rest} className={className}>
          <span className="block">{en}</span>
          <span className={`mt-0.5 block font-urdu leading-[1.9] ${urClassName}`} dir="rtl">
            {urdu}
          </span>
        </Tag>
      )
    }
    return (
      <Tag {...rest} className={className}>
        {en}
        <span className={`ml-1.5 font-urdu leading-[1.8] ${urClassName}`} dir="rtl">
          {urdu}
        </span>
      </Tag>
    )
  }

  return (
    <Tag {...rest} className={className}>
      {en}
    </Tag>
  )
}
