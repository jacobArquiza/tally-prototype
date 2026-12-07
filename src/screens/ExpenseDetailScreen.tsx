import { debtsOf, shareList, unassignedAmount } from '../lib/balances'
import { convertRound, firstName, formatMoney, friendlyRate } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Amount } from '../components/Amount'
import { BalanceRow } from '../components/BalanceRow'
import { Button } from '../components/Button'
import { ReceiptItemRow } from '../components/ReceiptItemRow'
import { TopBar } from '../components/TopBar'

export function ExpenseDetailScreen({ eventId, expenseId }: { eventId: string; expenseId: string }) {
  const tally = useTally()
  const expense = tally.expenseById(expenseId)
  const event = tally.eventById(eventId)
  if (!expense || !event) {
    return (
      <div className="screen">
        <TopBar title="Expense" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">This expense is no longer here.</div>
        </div>
      </div>
    )
  }

  const display = tally.displayCurrency
  const payer = tally.person(expense.paidBy)
  const shares = shareList(expense, display)
  const debts = debtsOf(expense, tally.statuses, display)
  const unassigned = unassignedAmount(expense)
  const converted = convertRound(expense.amount, expense.currency, display)
  const people = expense.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)

  return (
    <div className="screen">
      <TopBar title="Expense" onBack={tally.back} />
      <div className="screen-scroll">
        <p className="eyebrow">{expense.merchantTranslated || event.name}</p>
        <h2 className="quiet-title">{expense.translatedDescription}</h2>
        {expense.originalDescription !== expense.translatedDescription && <p className="original-line">{expense.originalDescription}</p>}
        {expense.merchantOriginal && expense.merchantOriginal !== expense.merchantTranslated && (
          <p className="muted">
            {expense.merchantOriginal}
            {expense.merchantAddressTranslated ? ` · ${expense.merchantAddressTranslated}` : ''}
          </p>
        )}

        <section className="hero-block">
          <p className="eyebrow">Recorded amount</p>
          <Amount value={expense.amount} currency={expense.currency} size="xl" />
          {display !== expense.currency && (
            <p className="converted-line">
              You see <strong>{formatMoney(converted, display)}</strong>
            </p>
          )}
          <p className="rate-note">{friendlyRate(expense.currency, display)}</p>
        </section>

        <div className="currency-compare">
          {people.map((person) => {
            const share = shares.find((item) => item.personId === person.id)
            const seen = convertRound(share?.amount ?? 0, expense.currency, person.currency)
            return (
              <div key={person.id} className="compare-row">
                <span>
                  {firstName(person.name)}
                  <small>{person.id === expense.paidBy ? ' paid, share' : ' owes'}</small>
                </span>
                <span>
                  <strong>{formatMoney(share?.amount ?? 0, expense.currency)}</strong>
                  {person.currency !== expense.currency && <small>{formatMoney(seen, person.currency)}</small>}
                </span>
              </div>
            )
          })}
        </div>
        {unassigned > 0 && <p className="tone-owe">{formatMoney(unassigned, expense.currency)} is not assigned yet.</p>}

        {expense.receiptImage && <img className="receipt-photo" src={expense.receiptImage} alt="Receipt" />}

        {expense.items.length > 0 && (
          <>
            <div className="section-head">
              <h3>Receipt</h3>
            </div>
            <div className="stack">
              {expense.items.map((item) => (
                <ReceiptItemRow key={item.id} item={item} currency={expense.currency} people={people} language="translated" />
              ))}
            </div>
          </>
        )}

        <div className="section-head">
          <h3>Settlement</h3>
        </div>
        <p className="muted">
          {payer ? `${payer.name} paid ${formatMoney(expense.amount, expense.currency)}.` : 'Payment'} Tally does not hold the money.
        </p>
        <div className="list">
          {debts.map((debt) => {
            const person = tally.person(debt.fromId)
            if (!person) return null
            const inTheirCurrency = convertRound(debt.amount, debt.currency, person.currency)
            return (
              <BalanceRow
                key={`${debt.fromId}-${debt.toId}`}
                person={person}
                title={`${person.name} owes ${firstName(payer?.name ?? 'payer')}`}
                original={debt.amount}
                originalCurrency={debt.currency}
                display={inTheirCurrency}
                displayCurrency={person.currency}
                status={debt.status}
                action={
                  debt.status === 'settled' ? (
                    <span className="list-sub">Nothing left on this bill.</span>
                  ) : (
                    <span className="inline-actions">
                      {debt.status === 'reported' && (
                        <button type="button" className="text-btn" onClick={() => tally.setDebtStatus(expense.id, debt.fromId, debt.toId, 'settled')}>
                          Confirm received
                        </button>
                      )}
                      {debt.status === 'outstanding' && (
                        <button type="button" className="text-btn" onClick={() => tally.setDebtStatus(expense.id, debt.fromId, debt.toId, 'settled')}>
                          Mark settled
                        </button>
                      )}
                    </span>
                  )
                }
              />
            )
          })}
        </div>
        <button
          type="button"
          className="text-btn danger"
          onClick={() =>
            tally.ask({
              title: 'Delete this expense?',
              body: 'Balances on the event will update.',
              confirmLabel: 'Delete expense',
              danger: true,
              onConfirm: () => {
                tally.closeConfirm()
                tally.deleteExpense(expense.id)
              },
            })
          }
        >
          Delete expense
        </button>
      </div>
      <div className="screen-footer">
        <Button
          full
          variant="secondary"
          onClick={() => {
            tally.openExpense(event.id, expense.id)
          }}
        >
          Edit expense
        </Button>
      </div>
    </div>
  )
}
