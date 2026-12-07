import { countSettlements, pairsFor, reportedTo, stillOwedTo, stillOwes } from '../lib/balances'
import { convertRound, firstName, formatMoney, formatWhen, friendlyRate } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Amount } from '../components/Amount'
import { Avatar, AvatarStack } from '../components/Avatar'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { IconChevron, IconPin, IconPlus, IconTally } from '../components/Icons'

export function HomeScreen() {
  const tally = useTally()
  const me = tally.person(tally.ownerId)
  const display = tally.displayCurrency
  const eventExpenses = tally.expenses
  const pairs = pairsFor(eventExpenses, tally.statuses, display)
  const owed = stillOwedTo(pairs, tally.ownerId)
  const owes = stillOwes(pairs, tally.ownerId)
  const net = owed - owes
  const reported = reportedTo(pairs, tally.ownerId)
  const progress = countSettlements(pairs)

  return (
    <div className="screen">
      <div className="screen-scroll">
        <div className="home-brand">
          <span className="wordmark">
            <IconTally />
            Tally
          </span>
          {me && <Avatar person={me} size={40} />}
        </div>

        <p className="hello">Hi{me ? `, ${firstName(me.name)}` : ''}</p>
        <h2 className="quiet-title">Focus on your quarter abroad, not on payments.</h2>

        <section className="hero-block">
          <p className="eyebrow">
            {progress.total === 0
              ? 'Across your events'
              : net > 0
                ? 'You are owed'
                : net < 0
                  ? 'You owe'
                  : reported > 0
                    ? 'Sent to you'
                    : 'All settled'}
          </p>
          {progress.total === 0 ? (
            <p className="settled-headline">No balances yet.</p>
          ) : (
            <Amount
              value={net === 0 && reported > 0 ? reported : Math.abs(net)}
              currency={display}
              size="xl"
              tone={net > 0 ? 'owed' : net < 0 ? 'owe' : 'settled'}
            />
          )}
          <p className="muted">
            {progress.total === 0
              ? 'No shared bills yet'
              : `${progress.done} of ${progress.total} payments settled`}
            {reported > 0 ? ` · ${formatMoney(reported, display)} already left their balance` : ''}
          </p>
        </section>

        <CurrencySelector
          value={display}
          onChange={tally.setDisplayCurrency}
          hint="Scroll sideways. Star a currency to keep it first."
        />
        {display !== 'KRW' && <p className="rate-note">{friendlyRate('USD', 'KRW')}</p>}

        <div className="section-head">
          <h3>Events</h3>
          <span className="muted">Shared for the night, not a permanent group</span>
        </div>

        {tally.events.length === 0 && (
          <div className="empty">
            <p>Start with the dinner, the trip, or the weekend. People join from a link.</p>
          </div>
        )}

        <div className="stack">
          {tally.events.map((event) => {
            const expenses = tally.expenses.filter((expense) => expense.eventId === event.id)
            const eventPairs = pairsFor(expenses, tally.statuses, display)
            const eventNet = stillOwedTo(eventPairs, tally.ownerId) - stillOwes(eventPairs, tally.ownerId)
            const spent = expenses.reduce((sum, expense) => sum + convertRound(expense.amount, expense.currency, display), 0)
            const sameCurrency = expenses.length > 0 && expenses.every((expense) => expense.currency === expenses[0].currency)
            const originalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0)
            const people = event.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)
            return (
              <button key={event.id} type="button" className="event-card" onClick={() => tally.push({ name: 'event', eventId: event.id })}>
                <span className="between">
                  <span className="list-title">{event.name}</span>
                  <IconChevron />
                </span>
                <span className="place">
                  <IconPin />
                  {event.place || 'No location'} · {formatWhen(event.createdAt)}
                </span>
                <span className="between event-card-foot">
                  <span>
                    <AvatarStack people={people} />
                    <span className="list-sub">
                      {sameCurrency ? `${formatMoney(originalSpent, expenses[0].currency)} spent` : `${formatMoney(spent, display)} spent`}
                      {sameCurrency && expenses[0].currency !== display ? ` · ${formatMoney(spent, display)}` : ''}
                    </span>
                  </span>
                  <span className={eventNet >= 0 ? 'tone-owed mini-balance' : 'tone-owe mini-balance'}>
                    {eventNet === 0 ? 'Settled' : eventNet > 0 ? `${formatMoney(eventNet, display)} owed to you` : `You owe ${formatMoney(Math.abs(eventNet), display)}`}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <button type="button" className="pass-row" onClick={() => tally.push({ name: 'pass' })}>
          <span>
            <span className="list-title">Quarter Pass</span>
            <span className="list-sub">$9.99 for the quarter abroad</span>
          </span>
          <span className="pass-price">
            $9.99
            <IconChevron />
          </span>
        </button>
      </div>
      <div className="screen-footer">
        <Button full onClick={() => tally.push({ name: 'event-form' })}>
          <IconPlus /> New event
        </Button>
      </div>
    </div>
  )
}
