import { debtsOf } from '../lib/balances'
import { firstName, formatMoney, friendlyRate } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Amount } from '../components/Amount'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { IconClose, IconLock } from '../components/Icons'
import { StatusPill } from '../components/StatusPill'

export function GuestScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const event = tally.eventById(eventId)
  const viewer = tally.person(tally.viewerId)
  if (!event || !viewer) {
    return (
      <div className="screen">
        <div className="screen-scroll">
          <div className="empty">This link does not match an event.</div>
        </div>
      </div>
    )
  }

  const expenses = tally.expenses.filter((expense) => expense.eventId === event.id)
  const display = tally.displayCurrency
  const mine = expenses.flatMap((expense) => debtsOf(expense, tally.statuses, display).filter((debt) => debt.fromId === viewer.id))
  const openDebts = mine.filter((debt) => debt.status === 'outstanding')
  const sentDebts = mine.filter((debt) => debt.status === 'reported')
  const owed = openDebts.reduce((sum, debt) => sum + debt.displayAmount, 0)
  const sentAmount = sentDebts.reduce((sum, debt) => sum + debt.displayAmount, 0)
  const originalOwed = openDebts.reduce((sum, debt) => sum + debt.amount, 0)
  const originalSent = sentDebts.reduce((sum, debt) => sum + debt.amount, 0)
  const currency = mine[0]?.currency ?? event.currency
  const allSettled = mine.length > 0 && mine.every((debt) => debt.status === 'settled')
  const moved = owed === 0 && sentAmount > 0
  const payer = tally.person(mine[0]?.toId ?? expenses[0]?.paidBy ?? '')

  return (
    <div className="screen guest-screen">
      <div className="preview-bar">
        <span>Preview · {firstName(viewer.name)}&apos;s link</span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close preview"
          onClick={() => {
            tally.setViewer(tally.ownerId)
            tally.back()
          }}
        >
          <IconClose />
        </button>
      </div>
      <div className="browser-bar">
        <IconLock />
        <span>{tally.linkFor(event)}</span>
      </div>
      <div className="screen-scroll">
        <span className="wordmark small">Tally</span>
        <p className="eyebrow">Shared with you</p>
        <h2 className="quiet-title">{event.name}</h2>
        <p className="muted">{event.place}. No account needed.</p>

        <section className="hero-block">
          <p className="eyebrow">{allSettled ? 'You are settled' : moved ? 'You sent' : `${firstName(viewer.name)}, you owe`}</p>
          {allSettled ? (
            <p className="settled-headline">Nothing left to pay.</p>
          ) : (
            <Amount value={moved ? sentAmount : owed} currency={display} size="xl" tone={moved ? 'settled' : 'owe'} />
          )}
          {!allSettled && display !== currency && (
            <p className="muted">Recorded as {formatMoney(moved ? originalSent : originalOwed, currency)}.</p>
          )}
          {moved && <p className="muted">This left your balance. {firstName(payer?.name ?? 'They')} can confirm it arrived.</p>}
          {sentAmount > 0 && owed > 0 && <p className="muted">{formatMoney(sentAmount, display)} already sent. {formatMoney(owed, display)} still open.</p>}
          {!allSettled && <StatusPill status={moved ? 'reported' : owed > 0 ? 'outstanding' : 'reported'} />}
        </section>

        <CurrencySelector value={display} onChange={tally.setDisplayCurrency} label="Your currency" />
        <p className="rate-note">{friendlyRate(currency, display)}</p>

        <div className="section-head">
          <h3>The bill</h3>
        </div>
        <div className="stack">
          {expenses.map((expense) => {
            const debt = mine.find((item) => item.expenseId === expense.id)
            const myShare = debt?.amount
            return (
              <article key={expense.id} className="guest-bill">
                <h3>{expense.translatedDescription}</h3>
                <p className="original-line">{expense.originalDescription}</p>
                <p className="muted">
                  {expense.merchantTranslated || expense.merchantOriginal}
                  {expense.merchantOriginal && expense.merchantTranslated ? ` · ${expense.merchantOriginal}` : ''}
                </p>
                <p className="list-sub">
                  {tally.person(expense.paidBy)?.name ?? 'Someone'} paid {formatMoney(expense.amount, expense.currency)}
                  {myShare ? ` · your share ${formatMoney(myShare, expense.currency)}` : ''}
                </p>
                {expense.items.length > 0 && (
                  <ul className="guest-items">
                    {expense.items
                      .filter((item) => item.assignedTo.includes(viewer.id))
                      .map((item) => (
                        <li key={item.id}>
                          <span>
                            {item.translated}
                            <small>{item.original}</small>
                          </span>
                          <span>{item.assignedTo.length > 1 ? 'Shared' : 'Yours'}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      </div>
      {!allSettled && payer && (owed > 0 || moved) && (
        <div className="screen-footer">
          <Button
            full
            disabled={moved}
            onClick={() => tally.push({ name: 'pay', eventId: event.id, fromId: viewer.id, toId: payer.id })}
          >
            {moved ? `Waiting for ${firstName(payer.name)} to confirm` : `Settle ${formatMoney(owed, display)}`}
          </Button>
        </div>
      )}
    </div>
  )
}
