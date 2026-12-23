export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'SGD', 'JPY'] as const

/** The largest amount the database column can hold. */
const MAX_CENTS = 999_999_999_999

const GROUPED = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d{1,2})?$/ // 1,250.50 or 1,25,000
const PLAIN = /^\d*([.,]\d{1,2})?$/ // 1250.5 or 12,50

/** Reads a typed amount as cents, or null if it isn't a clear amount above zero. */
export function parseAmount(text: string): number | null {
  const typed = text.replace(/\s/g, '')
  if (!/\d/.test(typed)) return null
  let plain: string
  if (GROUPED.test(typed)) plain = typed.replaceAll(',', '')
  else if (PLAIN.test(typed)) plain = typed.replace(',', '.')
  else return null
  const cents = Math.round(Number(plain) * 100)
  return cents > 0 && cents <= MAX_CENTS ? cents : null
}

/** Rupees are always grouped as 1,25,000, whatever language the device uses. */
const localeFor = (currency: string) => (currency === 'INR' ? 'en-IN' : undefined)

/** Whole amounts drop the decimals, so lists stay easy to scan. */
export function formatMoney(cents: number, currency: string): string {
  const whole = cents % 100 === 0
  return new Intl.NumberFormat(localeFor(currency), {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100)
}

/** The sign shown in front of an amount, such as ₹. */
export function currencySymbol(currency: string): string {
  const parts = new Intl.NumberFormat(localeFor(currency), { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
  return parts.find((part) => part.type === 'currency')?.value ?? currency
}

export const amountText = (cents: number) =>
  cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
