import { convertRound, fromMinor, splitMinor, statusKey, toMinor } from './money'
import type { CurrencyCode, Expense, PayStatus, ReceiptLine, StatusMap } from '../types'

export type Debt = {
  expenseId: string
  fromId: string
  toId: string
  amount: number
  currency: CurrencyCode
  status: PayStatus
  displayAmount: number
}

export type Share = {
  personId: string
  amount: number
  displayAmount: number
}

export function itemTotal(items: ReceiptLine[]): number {
  return items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
}

export function sharesOf(expense: Expense): Record<string, number> {
  const ids = expense.participantIds
  const shares: Record<string, number> = {}
  ids.forEach((id) => {
    shares[id] = 0
  })

  if (expense.splitType === 'equal') {
    const parts = splitMinor(toMinor(expense.amount, expense.currency), ids.length)
    ids.forEach((id, index) => {
      shares[id] = fromMinor(parts[index] ?? 0, expense.currency)
    })
    return shares
  }

  if (expense.splitType === 'custom') {
    ids.forEach((id) => {
      shares[id] = expense.customShares[id] ?? 0
    })
    return shares
  }

  for (const item of expense.items) {
    const who = item.assignedTo.filter((id) => ids.includes(id))
    if (!who.length || !item.amount) continue
    const parts = splitMinor(toMinor(item.amount, expense.currency), who.length)
    who.forEach((id, index) => {
      shares[id] = (shares[id] ?? 0) + fromMinor(parts[index] ?? 0, expense.currency)
    })
  }
  return shares
}

export function assignedMinor(expense: Expense): number {
  const shares = sharesOf(expense)
  return Object.values(shares).reduce((sum, amount) => sum + toMinor(amount, expense.currency), 0)
}

export function unassignedAmount(expense: Expense): number {
  const gap = toMinor(expense.amount, expense.currency) - assignedMinor(expense)
  return fromMinor(Math.max(0, gap), expense.currency)
}

export function debtsOf(expense: Expense, statuses: StatusMap, display: CurrencyCode): Debt[] {
  const shares = sharesOf(expense)
  return expense.participantIds
    .filter((id) => id !== expense.paidBy && (shares[id] ?? 0) > 0)
    .map((id) => {
      const amount = shares[id] ?? 0
      const status = statuses[statusKey(expense.id, id, expense.paidBy)] ?? 'outstanding'
      return {
        expenseId: expense.id,
        fromId: id,
        toId: expense.paidBy,
        amount,
        currency: expense.currency,
        status,
        displayAmount: convertRound(amount, expense.currency, display),
      }
    })
}

export function shareList(expense: Expense, display: CurrencyCode): Share[] {
  const shares = sharesOf(expense)
  return expense.participantIds.map((personId) => ({
    personId,
    amount: shares[personId] ?? 0,
    displayAmount: convertRound(shares[personId] ?? 0, expense.currency, display),
  }))
}

export type Pair = {
  fromId: string
  toId: string
  debts: Debt[]
  openAmount: number
  reportedAmount: number
  settledAmount: number
  status: PayStatus
}

export function pairsFor(expenses: Expense[], statuses: StatusMap, display: CurrencyCode): Pair[] {
  const map = new Map<string, Debt[]>()
  for (const expense of expenses) {
    for (const debt of debtsOf(expense, statuses, display)) {
      const key = `${debt.fromId}:${debt.toId}`
      const list = map.get(key) ?? []
      list.push(debt)
      map.set(key, list)
    }
  }
  return [...map.entries()].map(([, debts]) => {
    const outstanding = debts.filter((d) => d.status === 'outstanding')
    const reported = debts.filter((d) => d.status === 'reported')
    const settled = debts.filter((d) => d.status === 'settled')
    const status: PayStatus =
      outstanding.length > 0 ? 'outstanding' : reported.length > 0 ? 'reported' : 'settled'
    return {
      fromId: debts[0].fromId,
      toId: debts[0].toId,
      debts,
      openAmount: outstanding.reduce((sum, d) => sum + d.displayAmount, 0),
      reportedAmount: reported.reduce((sum, d) => sum + d.displayAmount, 0),
      settledAmount: settled.reduce((sum, d) => sum + d.displayAmount, 0),
      status,
    }
  })
}

/** Outstanding only. A reported payment has already left the sender and lowered what the receiver is owed. */
export function stillOwedTo(pairs: Pair[], personId: string): number {
  return pairs.filter((pair) => pair.toId === personId).reduce((sum, pair) => sum + pair.openAmount, 0)
}

export function stillOwes(pairs: Pair[], personId: string): number {
  return pairs.filter((pair) => pair.fromId === personId).reduce((sum, pair) => sum + pair.openAmount, 0)
}

export function reportedTo(pairs: Pair[], personId: string): number {
  return pairs.filter((pair) => pair.toId === personId).reduce((sum, pair) => sum + pair.reportedAmount, 0)
}

export function countSettlements(pairs: Pair[]): { done: number; total: number } {
  const debts = pairs.flatMap((pair) => pair.debts)
  return {
    done: debts.filter((d) => d.status === 'settled').length,
    total: debts.length,
  }
}
