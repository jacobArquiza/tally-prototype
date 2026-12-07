import { countSettlements, pairsFor, reportedTo, shareList, stillOwedTo, stillOwes, unassignedAmount } from '../lib/balances'
import { firstName, formatMoney, friendlyRate } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Amount } from '../components/Amount'
import { BalanceRow } from '../components/BalanceRow'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { ExpenseRow } from '../components/ExpenseRow'
import { IconPin, IconPlus, IconShare } from '../components/Icons'
import { PersonPill } from '../components/Avatar'
import { SettleProgress } from '../components/StatusPill'
import { TopBar } from '../components/TopBar'
import type { PayStatus } from '../types'

export function EventScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const event = tally.eventById(eventId)
  if (!event) return <Missing onBack={tally.back} />

  const expenses = tally.expenses.filter((expense) => expense.eventId === event.id)
  const display = tally.displayCurrency
  const pairs = pairsFor(expenses, tally.statuses, display)
  const owed = stillOwedTo(pairs, tally.ownerId)
  const owes = stillOwes(pairs, tally.ownerId)
  const net = owed - owes
  const reported = reportedTo(pairs, tally.ownerId)
  const progress = countSettlements(pairs)
  const people = event.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)
  const settledUp = progress.total > 0 && progress.done === progress.total
  const inTransit = !settledUp && net === 0 && reported > 0
  const headline =
    progress.total === 0
      ? 'Nothing spent yet'
      : settledUp
        ? 'All settled'
        : inTransit
          ? 'Sent to you'
          : net >= 0
            ? 'Still owed to you'
            : 'You still owe'

  return (
    <div className="screen">
      <TopBar
        title={event.name}
        onBack={tally.back}
        action={
          <button type="button" className="icon-btn" aria-label="Share event" onClick={() => tally.push({ name: 'share', eventId: event.id })}>
            <IconShare />
          </button>
        }
      />
      <div className="screen-scroll">
        <p className="place">
          <IconPin /> {event.place || 'Location not set'}
        </p>
        <section className="hero-block">
          <p className="eyebrow">{headline}</p>
          {settledUp ? (
            <p className="settled-headline">Everyone is square.</p>
          ) : (
            <Amount value={inTransit ? reported : Math.abs(net)} currency={display} size="xl" tone={inTransit ? 'settled' : net >= 0 ? 'owed' : 'owe'} />
          )}
          <p className="muted">
            {expenses.length === 0
              ? 'Add the first bill whenever you are ready.'
              : `${progress.done} of ${progress.total} payments settled`}
            {reported > 0 ? ` · ${formatMoney(reported, display)} already left their balance` : ''}
          </p>
        </section>

        <CurrencySelector value={display} onChange={tally.setDisplayCurrency} />
        <p className="rate-note">
          Recorded in {event.currency}. {friendlyRate(event.currency, display)}.
        </p>

        <div className="people-row">
          {people.map((person) => {
            const pair = pairs.find((item) => item.fromId === person.id && item.toId === tally.ownerId)
            const caption =
              person.id === tally.ownerId ? 'Paid' : pair ? (pair.status === 'settled' ? 'Settled' : pair.status === 'reported' ? 'Reported' : 'Owes') : 'In'
            const tone = person.id === tally.ownerId ? 'owed' : pair?.status === 'settled' ? 'settled' : pair ? 'owe' : 'muted'
            return <PersonPill key={person.id} person={person} caption={caption} tone={tone as 'owe'} />
          })}
        </div>

        {progress.total > 0 && <SettleProgress done={progress.done} total={progress.total} />}

        <div className="section-head">
          <h3>Expenses</h3>
          <button type="button" className="text-btn" onClick={() => tally.push({ name: 'event-form', eventId: event.id })}>
            Edit event
          </button>
        </div>
        {expenses.length === 0 && <div className="empty">Nothing on this event yet.</div>}
        <div className="list">
          {expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              payer={tally.person(expense.paidBy)}
              displayCurrency={display}
              onClick={() => tally.push({ name: 'expense', eventId: event.id, expenseId: expense.id })}
            />
          ))}
        </div>

        <div className="section-head">
          <h3>Balances</h3>
        </div>
        <div className="list">
          {expenses.flatMap((expense) => {
            const shares = shareList(expense, display)
            return shares.map((share) => {
              const person = tally.person(share.personId)
              if (!person) return null
              const debt = pairs.flatMap((pair) => pair.debts).find((item) => item.expenseId === expense.id && item.fromId === person.id)
              const status: PayStatus | undefined = person.id === expense.paidBy ? undefined : debt?.status
              const unassigned = unassignedAmount(expense)
              return (
                <BalanceRow
                  key={`${expense.id}-${person.id}`}
                  person={person}
                  title={
                    person.id === expense.paidBy
                      ? `${person.name}'s share`
                      : `${person.name} owes ${firstName(tally.person(expense.paidBy)?.name ?? 'the payer')}`
                  }
                  original={share.amount}
                  originalCurrency={expense.currency}
                  display={share.displayAmount}
                  displayCurrency={display}
                  status={status}
                  action={
                    person.id === expense.paidBy ? (
                      <span className="list-sub">
                        Share of the bill
                        {unassigned > 0 ? ` · ${formatMoney(unassigned, expense.currency)} still unassigned` : ''}
                      </span>
                    ) : debt && debt.status !== 'settled' ? (
                      <span className="inline-actions">
                        {debt.status === 'reported' && (
                          <button type="button" className="text-btn" onClick={() => tally.setDebtStatus(expense.id, person.id, expense.paidBy, 'settled')}>
                            Confirm {formatMoney(debt.displayAmount, display)} received
                          </button>
                        )}
                        {debt.status === 'outstanding' && (
                          <button type="button" className="text-btn" onClick={() => tally.setDebtStatus(expense.id, person.id, expense.paidBy, 'settled')}>
                            Mark settled
                          </button>
                        )}
                      </span>
                    ) : (
                      <span className="list-sub">
                        Owes {firstName(tally.person(expense.paidBy)?.name ?? 'the payer')} {formatMoney(share.amount, expense.currency)}
                      </span>
                    )
                  }
                />
              )
            })
          })}
        </div>
      </div>
      <div className="screen-footer footer-split">
        <Button variant="secondary" onClick={() => tally.push({ name: 'share', eventId: event.id })}>
          <IconShare /> Share
        </Button>
        <Button onClick={() => tally.openExpense(event.id)}>
          <IconPlus /> Add expense
        </Button>
      </div>
    </div>
  )
}

function Missing({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen">
      <TopBar title="Event" onBack={onBack} />
      <div className="screen-scroll">
        <div className="empty">This event is no longer on the prototype.</div>
      </div>
    </div>
  )
}
