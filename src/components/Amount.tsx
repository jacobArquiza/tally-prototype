import { cx, formatMoney } from '../lib/money'
import type { CurrencyCode } from '../types'

export function Amount({
  value,
  currency,
  size = 'lg',
  tone = 'ink',
  sign = false,
}: {
  value: number
  currency: CurrencyCode
  size?: 'xl' | 'lg' | 'md' | 'sm'
  tone?: 'ink' | 'owe' | 'owed' | 'settled'
  sign?: boolean
}) {
  return <span className={cx('amount', `amount-${size}`, `tone-${tone}`)}>{formatMoney(value, currency, sign)}</span>
}
