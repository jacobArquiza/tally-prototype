import { itemTotal, shareList } from '../lib/balances'
import { convertRound, cx, firstName, formatMoney, friendlyRate, parseAmount } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { IconCamera } from '../components/Icons'
import { TopBar } from '../components/TopBar'
import type { Expense, SplitType } from '../types'

export function ExpenseFormScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const event = tally.eventById(eventId)
  const draft = tally.draft
  if (!event || !draft || draft.eventId !== eventId) {
    return (
      <div className="screen">
        <TopBar title="Expense" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">Open this screen from an event to start a bill.</div>
          <Button onClick={() => tally.openExpense(eventId)}>Start an expense</Button>
        </div>
      </div>
    )
  }

  const people = event.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)
  const recorded =
    draft.splitType === 'items' && draft.items.length ? itemTotal(draft.items) : draft.amount
  const preferred = tally.person(tally.ownerId)?.currency ?? 'USD'
  const equivalent = convertRound(recorded, draft.currency, preferred)
  const entryValue = parseAmount(draft.entryAmount)
  const showRecorded = draft.entryCurrency !== draft.currency && entryValue > 0

  const setSplit = (splitType: SplitType) => {
    if (splitType === 'custom') {
      const basis: Expense = {
        id: 'draft',
        eventId,
        originalDescription: draft.originalDescription,
        translatedDescription: draft.translatedDescription,
        merchantOriginal: draft.merchantOriginal,
        merchantTranslated: draft.merchantTranslated,
        merchantAddressOriginal: draft.merchantAddressOriginal,
        merchantAddressTranslated: draft.merchantAddressTranslated,
        amount: recorded,
        currency: draft.currency,
        paidBy: draft.paidBy,
        participantIds: draft.participantIds,
        splitType: 'equal',
        customShares: {},
        items: [],
        createdAt: '',
      }
      const shares = shareList(basis, draft.currency)
      const customShares = Object.fromEntries(shares.map((share) => [share.personId, share.amount]))
      tally.updateDraft({ splitType, customShares })
      return
    }
    tally.updateDraft({ splitType })
  }

  const togglePerson = (id: string) => {
    if (id === draft.paidBy) return
    const participantIds = draft.participantIds.includes(id)
      ? draft.participantIds.filter((item) => item !== id)
      : [...draft.participantIds, id]
    tally.updateDraft({ participantIds })
  }

  const canSave = recorded > 0 && (draft.translatedDescription.trim() || draft.originalDescription.trim()) && draft.participantIds.length > 0

  return (
    <div className="screen">
      <TopBar title={draft.editingId ? 'Edit expense' : 'Add expense'} onBack={tally.back} />
      <div className="screen-scroll form">
        <label className="field">
          <span>Description in English</span>
          <input
            value={draft.translatedDescription}
            onChange={(event) => tally.updateDraft({ translatedDescription: event.target.value })}
            placeholder="Korean BBQ dinner"
          />
        </label>
        <label className="field">
          <span>Original description</span>
          <input
            value={draft.originalDescription}
            onChange={(event) => tally.updateDraft({ originalDescription: event.target.value })}
            placeholder="고기 저녁"
          />
        </label>

        <div className="amount-entry">
          <span className="field-label">Amount</span>
          <div className="amount-line">
            <span>{draft.entryCurrency}</span>
            <input
              inputMode="decimal"
              aria-label={`Amount in ${draft.entryCurrency}`}
              value={draft.entryAmount}
              onChange={(event) => tally.syncEntry(event.target.value)}
              placeholder="0"
            />
          </div>
          <p className="muted">
            {draft.splitType === 'items' && draft.items.length
              ? `Receipt items total ${formatMoney(recorded, draft.currency)}.`
              : showRecorded
                ? `Records as ${formatMoney(recorded, draft.currency)}.`
                : `About ${formatMoney(equivalent, preferred)} in your currency.`}
          </p>
          <button
            type="button"
            className="text-btn"
            onClick={() => tally.setEntryCurrency(draft.entryCurrency === draft.currency ? preferred : draft.currency)}
          >
            {draft.entryCurrency === draft.currency ? `Enter in ${preferred} instead` : `Enter in ${draft.currency}`}
          </button>
        </div>

        <CurrencySelector value={draft.currency} onChange={tally.setTransactionCurrency} label="Bill currency" />
        <p className="rate-note">{friendlyRate(draft.currency, preferred)}</p>

        <div className="section-head">
          <h3>Who paid</h3>
        </div>
        <div className="chip-row">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className={cx('chip', draft.paidBy === person.id && 'is-on')}
              aria-pressed={draft.paidBy === person.id}
              onClick={() => {
                const participantIds = draft.participantIds.includes(person.id) ? draft.participantIds : [...draft.participantIds, person.id]
                tally.updateDraft({ paidBy: person.id, participantIds })
              }}
            >
              {firstName(person.name)}
            </button>
          ))}
        </div>

        <div className="section-head">
          <h3>Split with</h3>
        </div>
        <div className="chip-row">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className={cx('chip', draft.participantIds.includes(person.id) && 'is-on')}
              aria-pressed={draft.participantIds.includes(person.id)}
              onClick={() => togglePerson(person.id)}
            >
              {firstName(person.name)}
            </button>
          ))}
        </div>

        <div className="section-head">
          <h3>How to split</h3>
        </div>
        <div className="segmented" role="radiogroup" aria-label="How to split">
          {(
            [
              ['equal', 'Equally'],
              ['items', 'By item'],
              ['custom', 'Custom'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={draft.splitType === id} className={cx(draft.splitType === id && 'is-selected')} onClick={() => setSplit(id)}>
              {label}
            </button>
          ))}
        </div>

        {draft.splitType === 'equal' && recorded > 0 && (
          <p className="muted">
            {formatMoney(recorded / Math.max(draft.participantIds.length, 1), draft.currency)} each, before rounding to the nearest{' '}
            {draft.currency === 'KRW' || draft.currency === 'JPY' ? 'whole unit' : 'cent'}.
          </p>
        )}

        {draft.splitType === 'custom' && (
          <div className="stack">
            {draft.participantIds.map((id) => {
              const person = tally.person(id)
              if (!person) return null
              const value = draft.customShares[id] ?? 0
              return (
                <label key={id} className="field">
                  <span>{person.name}</span>
                  <input
                    inputMode="decimal"
                    value={value ? String(value) : ''}
                    onChange={(event) =>
                      tally.updateDraft({
                        customShares: { ...draft.customShares, [id]: parseAmount(event.target.value) },
                      })
                    }
                  />
                </label>
              )
            })}
            <CustomSum draftAmount={recorded} currency={draft.currency} shares={draft.customShares} ids={draft.participantIds} />
          </div>
        )}

        {draft.splitType === 'items' && (
          <p className="muted">
            {draft.items.length
              ? `${draft.items.length} receipt items · ${formatMoney(itemTotal(draft.items), draft.currency)}`
              : 'Add the receipt, then assign each dish.'}
          </p>
        )}

        <button type="button" className="receipt-link" onClick={() => tally.push({ name: 'receipt', eventId })}>
          <IconCamera />
          <span>
            <span className="list-title">{draft.receiptImage || draft.items.length ? 'Receipt added' : 'Add a receipt'}</span>
            <span className="list-sub">Upload a photo or use the Yeonnam Alley sample</span>
          </span>
        </button>
      </div>
      <div className="screen-footer">
        {draft.splitType === 'items' ? (
          <Button full onClick={() => tally.push({ name: draft.items.length ? 'split' : 'receipt', eventId })}>
            {draft.items.length ? 'Assign items' : 'Add receipt items'}
          </Button>
        ) : (
          <Button full disabled={!canSave} onClick={() => tally.saveDraft()}>
            Save expense
          </Button>
        )}
      </div>
    </div>
  )
}

function CustomSum({
  draftAmount,
  currency,
  shares,
  ids,
}: {
  draftAmount: number
  currency: import('../types').CurrencyCode
  shares: Record<string, number>
  ids: string[]
}) {
  const sum = ids.reduce((total, id) => total + (shares[id] ?? 0), 0)
  const gap = draftAmount - sum
  return (
    <p className={cx('muted', Math.abs(gap) > 0.5 && 'tone-owe')}>
      Assigned {formatMoney(sum, currency)}
      {Math.abs(gap) < 0.5 ? ' · matches the bill' : ` · ${formatMoney(Math.abs(gap), currency)} ${gap > 0 ? 'left' : 'over'}`}
    </p>
  )
}
