const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NUMBER = /^\+[1-9][\d ()-]{7,20}$/

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim())
}

/** A phone number with its country code. The server checks the exact length. */
export function isPhone(value: string): boolean {
  return NUMBER.test(value.trim())
}

/** Opens the phone or the mail app: "+92 300 1234567" → "tel:+923001234567". */
export function contactLink(value: string): string {
  return isEmail(value) ? `mailto:${value.trim()}` : `tel:${value.replace(/[^\d+]/g, '')}`
}
