import { debtsOf } from '../lib/balances'
import { formatMoney, friendlyRate } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Amount } from '../components/Amount'
import { IconChevron } from '../components/Icons'
import { TopBar } from '../components/TopBar'

const PROVIDERS = [
  { id: 'wise', name: 'Wise', note: 'A clear way to send abroad' },
  { id: 'revolut', name: 'Revolut', note: 'If you already use it' },
  { id: 'paypal', name: 'PayPal', note: 'An email is enough' },
  { id: 'venmo', name: 'Venmo', note: 'Handy for US accounts' },
  { id: 'kakaopay', name: 'KakaoPay', note: 'Common in Korea' },
  { id: 'bank', name: 'Bank transfer', note: 'Any bank you have' },
]

export function PayScreen({ eventId, fromId, toId }: { eventId: string; fromId: string; toId: string }) {
  const tally = useTally()
  const event = tally.eventById(eventId)
  const from = tally.person(fromId)
  const to = tally.person(toId)
  const expenses = tally.expenses.filter((expense) => expense.eventId === eventId)
  const debts = expenses.flatMap((expense) =>
    debtsOf(expense, tally.statuses, tally.displayCurrency).filter((debt) => debt.fromId === fromId && debt.toId === toId && debt.status === 'outstanding'),
  )
  const displayTotal = debts.reduce((sum, debt) => sum + debt.displayAmount, 0)
  const original = debts.reduce((sum, debt) => sum + debt.amount, 0)
  const originalCurrency = debts[0]?.currency ?? event?.currency ?? 'KRW'

  if (!event || !from || !to) {
    return (
      <div className="screen">
        <TopBar title="Settle" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">This payment is no longer open.</div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <TopBar title="Settle up" onBack={tally.back} />
      <div className="screen-scroll">
        <p className="eyebrow">Pay {to.name}</p>
        <Amount value={displayTotal} currency={tally.displayCurrency} size="xl" tone="owe" />
        {tally.displayCurrency !== originalCurrency && (
          <p className="muted">
            Recorded as {formatMoney(original, originalCurrency)}. {friendlyRate(originalCurrency, tally.displayCurrency)}
          </p>
        )}
        <p className="quiet-copy">Tally does not take or hold the money. Choose a service you already use, then come back and record that you paid.</p>
        <div className="stack">
          {PROVIDERS.map((provider) => (
            <button
              key={provider.id}
              type="button"
              className="select-row"
              onClick={() =>
                tally.push({
                  name: 'external',
                  eventId,
                  fromId,
                  toId,
                  provider: provider.name,
                })
              }
            >
              <span className="row-with-avatar">
                <span className="provider-mark" aria-hidden="true">
                  {provider.name.slice(0, 1)}
                </span>
                <span>
                  <span className="list-title">{provider.name}</span>
                  <span className="list-sub">{provider.note}</span>
                </span>
              </span>
              <IconChevron />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
