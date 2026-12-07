import { convertRound, firstName, formatMoney } from '../lib/money'
import type { CurrencyCode, Expense, Person } from '../types'
import { IconReceipt } from './Icons'

export function ExpenseRow({
  expense,
  payer,
  displayCurrency,
  onClick,
}: {
  expense: Expense
  payer?: Person
  displayCurrency: CurrencyCode
  onClick: () => void
}) {
  const converted = convertRound(expense.amount, expense.currency, displayCurrency)
  const showConverted = displayCurrency !== expense.currency
  return (
    <button type="button" className="list-row" onClick={onClick}>
      <span className="list-icon">
        <IconReceipt />
      </span>
      <span className="list-copy">
        <span className="list-title">{expense.translatedDescription}</span>
        <span className="list-sub">
          {expense.originalDescription !== expense.translatedDescription ? `${expense.originalDescription} · ` : ''}
          {payer ? `${firstName(payer.name)} paid` : 'Expense'}
        </span>
      </span>
      <span className="list-amount">
        <span>{formatMoney(expense.amount, expense.currency)}</span>
        {showConverted && <span className="list-sub">{formatMoney(converted, displayCurrency)}</span>}
      </span>
    </button>
  )
}
