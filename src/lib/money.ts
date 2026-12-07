import { CURRENCIES, DECIMALS, PER_USD } from '../data/rates'
import type { CurrencyCode } from '../types'

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-2)}`
}

export function decimals(currency: CurrencyCode): number {
  return DECIMALS[currency]
}

export function roundMoney(amount: number, currency: CurrencyCode): number {
  const factor = 10 ** DECIMALS[currency]
  return Math.round(amount * factor) / factor
}

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to || !Number.isFinite(amount)) return amount
  const usd = amount / PER_USD[from]
  return usd * PER_USD[to]
}

export function convertRound(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  return roundMoney(convert(amount, from, to), to)
}

export function formatMoney(amount: number, currency: CurrencyCode, sign = false): string {
  const rounded = roundMoney(amount, currency)
  const negative = rounded < 0
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: DECIMALS[currency],
    maximumFractionDigits: DECIMALS[currency],
  }).format(Math.abs(rounded))
  if (negative) return `−${formatted}`
  if (sign && rounded > 0) return `+${formatted}`
  return formatted
}

export function formatPlain(amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: DECIMALS[currency],
    maximumFractionDigits: DECIMALS[currency],
  }).format(roundMoney(amount, currency))
}

/** Prefer the direction that reads as a whole-ish rate, e.g. 1 USD = ₩1,500. */
export function friendlyRate(a: CurrencyCode, b: CurrencyCode): string {
  if (a === b) return `Amounts stay in ${a}`
  const direct = convert(1, a, b)
  if (direct >= 1) return `1 ${a} = ${formatMoney(direct, b)}`
  return `1 ${b} = ${formatMoney(convert(1, b, a), a)}`
}

export function currencyName(code: CurrencyCode): string {
  return CURRENCIES.find((c) => c.code === code)?.name ?? code
}

export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '')
  if (!cleaned || cleaned === '.') return 0
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

export function toMinor(amount: number, currency: CurrencyCode): number {
  return Math.round(amount * 10 ** DECIMALS[currency])
}

export function fromMinor(minor: number, currency: CurrencyCode): number {
  return minor / 10 ** DECIMALS[currency]
}

export function splitMinor(totalMinor: number, count: number): number[] {
  if (count <= 0) return []
  const base = Math.floor(totalMinor / count)
  let remainder = totalMinor - base * count
  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0
    remainder -= extra
    return base + extra
  })
}

export function firstName(name: string): string {
  return name.split(' ')[0] || name
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?'
}

export function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function statusKey(expenseId: string, fromId: string, toId: string): string {
  return `${expenseId}:${fromId}:${toId}`
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return slug || 'event'
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
