import { itemTotal, shareList, unassignedAmount } from '../lib/balances'
import { formatMoney } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { ReceiptItemRow } from '../components/ReceiptItemRow'
import { TopBar } from '../components/TopBar'
import type { Expense } from '../types'

export function SplitScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const draft = tally.draft
  if (!draft || draft.eventId !== eventId) {
    return (
      <div className="screen">
        <TopBar title="Assign items" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">Add a receipt before assigning dishes.</div>
        </div>
      </div>
    )
  }

  const people = draft.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)
  const preview: Expense = {
    id: 'draft',
    eventId,
    originalDescription: draft.originalDescription,
    translatedDescription: draft.translatedDescription,
    merchantOriginal: draft.merchantOriginal,
    merchantTranslated: draft.merchantTranslated,
    merchantAddressOriginal: draft.merchantAddressOriginal,
    merchantAddressTranslated: draft.merchantAddressTranslated,
    amount: draft.items.length ? itemTotal(draft.items) : draft.amount,
    currency: draft.currency,
    paidBy: draft.paidBy,
    participantIds: draft.participantIds,
    splitType: 'items',
    customShares: draft.customShares,
    items: draft.items,
    createdAt: new Date().toISOString(),
  }
  const shares = shareList(preview, draft.currency)
  const unassigned = unassignedAmount(preview)
  const ready = preview.amount > 0 && unassigned === 0 && draft.items.every((item) => item.assignedTo.length > 0)

  return (
    <div className="screen">
      <TopBar title="Assign items" onBack={tally.back} />
      <div className="screen-scroll">
        <p className="muted">Tap everyone who shared a dish. Their totals stay in {draft.currency} and add up to the bill.</p>
        <div className="stack">
          {draft.items.map((item) => (
            <ReceiptItemRow
              key={item.id}
              item={item}
              currency={draft.currency}
              people={people}
              language={draft.language}
              onToggle={(personId) => {
                const assignedTo = item.assignedTo.includes(personId)
                  ? item.assignedTo.filter((id) => id !== personId)
                  : [...item.assignedTo, personId]
                tally.updateDraft({
                  items: draft.items.map((entry) => (entry.id === item.id ? { ...entry, assignedTo } : entry)),
                })
              }}
            />
          ))}
        </div>
      </div>
      <div className="screen-footer column">
        <div className="split-summary">
          {shares.map((share) => {
            const person = tally.person(share.personId)
            if (!person) return null
            return (
              <div key={share.personId} className="between">
                <span>{person.name}</span>
                <strong>{formatMoney(share.amount, draft.currency)}</strong>
              </div>
            )
          })}
          <div className="between">
            <span>{unassigned > 0 ? 'Unassigned' : 'Bill'}</span>
            <strong>{formatMoney(unassigned > 0 ? unassigned : preview.amount, draft.currency)}</strong>
          </div>
        </div>
        <Button
          full
          disabled={!ready}
          onClick={() => {
            tally.updateDraft({ splitType: 'items', amount: preview.amount })
            tally.saveDraft()
          }}
        >
          {ready ? 'Save this split' : 'Assign every item to continue'}
        </Button>
      </div>
    </div>
  )
}
