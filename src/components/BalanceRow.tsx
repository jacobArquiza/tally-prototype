import type { ReactNode } from 'react'
import { formatMoney } from '../lib/money'
import type { CurrencyCode, PayStatus, Person } from '../types'
import { Avatar } from './Avatar'
import { StatusPill } from './StatusPill'

export function BalanceRow({
  person,
  title,
  original,
  originalCurrency,
  display,
  displayCurrency,
  status,
  action,
}: {
  person: Person
  title: string
  original: number
  originalCurrency: CurrencyCode
  display?: number
  displayCurrency?: CurrencyCode
  status?: PayStatus
  action?: ReactNode
}) {
  const showDisplay = displayCurrency && displayCurrency !== originalCurrency && display !== undefined
  return (
    <div className="balance-row">
      <Avatar person={person} size={42} />
      <div className="list-copy">
        <div className="between">
          <span className="list-title">{title}</span>
          {status && <StatusPill status={status} />}
        </div>
        <span className="list-sub">
          {formatMoney(original, originalCurrency)}
          {showDisplay ? ` · ${formatMoney(display ?? 0, displayCurrency)}` : ''}
        </span>
        {action && <div className="row-actions">{action}</div>}
      </div>
    </div>
  )
}
