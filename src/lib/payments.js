export const TEST_CARDS = {
  success: '4242424242424242',
  decline: '4000000000000002',
}

const BRANDS = [
  { id: 'visa', label: 'Visa', pattern: /^4/, lengths: [16, 19], groups: [4, 4, 4, 4, 3], cvv: 3 },
  {
    id: 'mastercard',
    label: 'Mastercard',
    pattern: /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/,
    lengths: [16],
    groups: [4, 4, 4, 4],
    cvv: 3,
  },
  { id: 'amex', label: 'Amex', pattern: /^3[47]/, lengths: [15], groups: [4, 6, 5], cvv: 4 },
  { id: 'unionpay', label: 'UnionPay', pattern: /^62/, lengths: [16, 17, 18, 19], groups: [4, 4, 4, 4, 3], cvv: 3 },
]

export function cardDigits(value) {
  return String(value ?? '').replace(/\D/g, '').slice(0, 19)
}

export function detectCardBrand(value) {
  const digits = cardDigits(value)
  if (!digits) return null
  return BRANDS.find((brand) => brand.pattern.test(digits)) || null
}

export function formatCardNumber(value) {
  const digits = cardDigits(value)
  const brand = detectCardBrand(digits)
  const groups = brand?.groups || [4, 4, 4, 4, 3]
  const max = brand ? Math.max(...brand.lengths) : 19
  const capped = digits.slice(0, max)
  let out = ''
  let index = 0
  for (const size of groups) {
    if (index >= capped.length) break
    if (out) out += ' '
    out += capped.slice(index, index + size)
    index += size
  }
  return out
}

export function luhnValid(value) {
  const digits = cardDigits(value)
  if (digits.length < 12) return false
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

export function formatExpiry(value) {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

export function expiryValid(value) {
  const match = /^(\d{2})\/(\d{2})$/.exec(String(value ?? '').trim())
  if (!match) return false
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false
  return new Date(year, month, 1).getTime() > Date.now()
}

function phoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export function phoneValid(value) {
  return /^03\d{9}$/.test(phoneDigits(value))
}

export function formatPhone(value) {
  const digits = phoneDigits(value).slice(0, 11)
  return digits.length > 4 ? `${digits.slice(0, 4)} ${digits.slice(4)}` : digits
}

export function ibanValid(value) {
  return /^PK\d{2}[A-Z]{4}\d{16}$/.test(String(value ?? '').toUpperCase().replace(/\s+/g, ''))
}

export function formatWalletInput(method, value) {
  const raw = String(value ?? '').trim()
  if (method === 'Raast' && /^[A-Za-z]/.test(raw)) {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24)
    return clean.replace(/(.{4})(?=.)/g, '$1 ')
  }
  return formatPhone(raw)
}

export function maskWallet(method, value) {
  if (method === 'Raast' && /^PK/i.test(String(value ?? '').trim())) {
    const clean = String(value).toUpperCase().replace(/[^A-Z0-9]/g, '')
    return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`
  }
  const digits = phoneDigits(value)
  return digits.length >= 7 ? `${digits.slice(0, 4)} •••• ${digits.slice(-3)}` : String(value ?? '').trim()
}

function failure(en, ur) {
  return { en, ur }
}

export function validatePayment(method, fields) {
  const errors = {}

  if (method === 'Card') {
    const digits = cardDigits(fields.number)
    const brand = detectCardBrand(digits)

    if (!digits) errors.number = failure('Enter the card number.', 'کارڈ نمبر درج کریں۔')
    else if (!brand) errors.number = failure('Use a Visa, Mastercard, Amex or UnionPay demo card.', 'ویزا، ماسٹر کارڈ، ایمیکس یا یونین پے ڈیمو کارڈ استعمال کریں۔')
    else if (!brand.lengths.includes(digits.length)) errors.number = failure('This card number is incomplete.', 'یہ کارڈ نمبر مکمل نہیں ہے۔')
    else if (!luhnValid(digits)) errors.number = failure('This card number failed the checksum. Check the digits.', 'یہ کارڈ نمبر جانچ میں ناکام رہا۔ ہندسے دیکھیں۔')

    const name = String(fields.name ?? '').trim()
    if (!name) errors.name = failure('Add the name printed on the card.', 'کارڈ پر لکھا نام شامل کریں۔')
    else if (name.length < 3) errors.name = failure('That name looks too short.', 'یہ نام بہت مختصر لگتا ہے۔')

    if (!expiryValid(fields.expiry)) errors.expiry = failure('Use a future date as MM/YY.', 'مستقبل کی تاریخ MM/YY میں درج کریں۔')

    const cvvLength = brand?.cvv || 3
    if (!new RegExp(`^\\d{${cvvLength}}$`).test(String(fields.cvv ?? '').trim())) {
      errors.cvv = failure(`CVV must be ${cvvLength} digits.`, `CVV ${cvvLength} ہندسوں کا ہونا چاہیے۔`)
    }

    if (Object.keys(errors).length) return { ok: false, errors }

    return {
      ok: true,
      errors,
      record: {
        method: 'Card',
        label: `${brand.label} •••• ${digits.slice(-4)}`,
        detail: `•••• •••• •••• ${digits.slice(-4)}`,
        brand: brand.label,
        last4: digits.slice(-4),
      },
    }
  }

  const wallet = String(fields.wallet ?? '').trim()

  if (!wallet) {
    errors.wallet = method === 'Raast'
      ? failure('Enter your Raast mobile number or PK IBAN.', 'اپنا راست موبائل نمبر یا PK IBAN درج کریں۔')
      : failure(`Enter your ${method} number.`, `اپنا ${method} نمبر درج کریں۔`)
  } else if (method === 'Raast') {
    if (!phoneValid(wallet) && !ibanValid(wallet)) {
      errors.wallet = failure('Use a 03… mobile number or a complete PK IBAN.', '03… موبائل نمبر یا مکمل PK IBAN استعمال کریں۔')
    }
  } else if (!phoneValid(wallet)) {
    errors.wallet = failure('Use an 11-digit number starting with 03.', '03 سے شروع ہونے والا 11 ہندسوں کا نمبر استعمال کریں۔')
  }

  if (Object.keys(errors).length) return { ok: false, errors }

  return {
    ok: true,
    errors,
    record: {
      method,
      label: `${method} · ${maskWallet(method, wallet)}`,
      detail: maskWallet(method, wallet),
      wallet: maskWallet(method, wallet),
    },
  }
}

export function isDeclineTest(method, fields) {
  return method === 'Card' && cardDigits(fields.number) === TEST_CARDS.decline
}

export function makeReceiptRef() {
  const now = new Date()
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `TXN-${day}-${rand}`
}
