import { useState } from 'react'
import { debtsOf } from '../lib/balances'
import { formatMoney } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { IconCheck, IconLock } from '../components/Icons'

export function ExternalPayScreen({
  eventId,
  fromId,
  toId,
  provider,
}: {
  eventId: string
  fromId: string
  toId: string
  provider: string
}) {
  const tally = useTally()
  const [sent, setSent] = useState(false)
  const event = tally.eventById(eventId)
  const from = tally.person(fromId)
  const to = tally.person(toId)
  const expenses = tally.expenses.filter((expense) => expense.eventId === eventId)
  const debts = expenses.flatMap((expense) =>
    debtsOf(expense, tally.statuses, tally.displayCurrency).filter((debt) => debt.fromId === fromId && debt.toId === toId && debt.status === 'outstanding'),
  )
  const displayTotal = debts.reduce((sum, debt) => sum + debt.displayAmount, 0)
  const original = debts.reduce((sum, debt) => sum + debt.amount, 0)
  const originalCurrency = debts[0]?.currency ?? 'KRW'

  const finish = () => {
    tally.setPairStatus(eventId, fromId, toId, 'reported')
    tally.setViewer(fromId)
    tally.jump({ name: 'guest', eventId })
  }

  return (
    <div className="screen external-screen">
      <div className="demo-strip">Demonstration only. No money moves.</div>
      <div className="browser-bar">
        <IconLock />
        <span>pay.example/{provider.toLowerCase().replace(/\s/g, '')}</span>
      </div>
      <div className="screen-scroll">
        <p className="eyebrow">Leaving Tally</p>
        <h2 className="quiet-title">{sent ? 'Payment recorded' : provider}</h2>
        {sent ? (
          <div className="sent-block">
            <span className="sent-check">
              <IconCheck size={28} />
            </span>
            <p>
              {formatMoney(displayTotal, tally.displayCurrency)} left {from?.name.split(' ')[0] ?? 'your'} balance and lowered what {to?.name.split(' ')[0] ?? 'they'} are owed. Both screens update now. {to?.name.split(' ')[0]} can still confirm it arrived.
            </p>
          </div>
        ) : (
          <>
            <p className="quiet-copy">This stands in for {provider}. In the real product, you would finish the transfer there, then return.</p>
            <div className="external-amount">
              <span>To {to?.name}</span>
              <strong>{formatMoney(displayTotal || original, displayTotal ? tally.displayCurrency : originalCurrency)}</strong>
              <span>
                For {event?.name ?? 'the event'} · {formatMoney(original, originalCurrency)} recorded
              </span>
            </div>
          </>
        )}
      </div>
      <div className="screen-footer column">
        {sent ? (
          <Button full onClick={finish}>
            Return to Tally
          </Button>
        ) : (
          <>
            <Button
              full
              onClick={() => {
                if (!debts.length) {
                  finish()
                  return
                }
                setSent(true)
              }}
            >
              Record a {provider} payment
            </Button>
            <Button full variant="secondary" onClick={tally.back}>
              Back to Tally
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
