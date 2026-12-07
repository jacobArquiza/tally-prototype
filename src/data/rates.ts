import type { CurrencyCode } from '../types'

/**
 * Illustrative rates for the prototype.
 * 1 USD = 1,500 KRW, so the ₩120,000 BBQ bill is exactly $80.00.
 * Values are "how many of this currency equal 1 US dollar".
 */
export const PER_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  KRW: 1500,
  JPY: 150,
  CNY: 7.2,
}

export const CURRENCIES: { code: CurrencyCode; name: string }[] = [
  { code: 'KRW', name: 'Korean won' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British pound' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'CNY', name: 'Chinese yuan' },
]

export const DECIMALS: Record<CurrencyCode, number> = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CNY: 2,
  KRW: 0,
  JPY: 0,
}

export const OWNER_ID = 'maya'
export const SEOUL_EVENT_ID = 'evt-seoul'
export const BBQ_EXPENSE_ID = 'exp-bbq'
