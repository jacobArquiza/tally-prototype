import { formatMoney } from '../lib/money'
import type { CurrencyCode, Person, ReceiptLine } from '../types'
import { cx, firstName } from '../lib/money'

export function ReceiptItemRow({
  item,
  currency,
  people,
  language,
  onToggle,
  onChange,
  onRemove,
}: {
  item: ReceiptLine
  currency: CurrencyCode
  people: Person[]
  language: 'original' | 'translated'
  onToggle?: (personId: string) => void
  onChange?: (patch: Partial<ReceiptLine>) => void
  onRemove?: () => void
}) {
  const shared = item.assignedTo.length > 1
  const name = language === 'original' ? item.original : item.translated
  const other = language === 'original' ? item.translated : item.original
  return (
    <article className="item-card">
      <div className="between item-head">
        <div>
          {onChange ? (
            <div className="item-edit">
              <input
                aria-label="Item name in Korean"
                value={item.original}
                onChange={(event) => onChange({ original: event.target.value })}
                placeholder="한국어"
              />
              <input
                aria-label="Item name in English"
                value={item.translated}
                onChange={(event) => onChange({ translated: event.target.value })}
                placeholder="English"
              />
            </div>
          ) : (
            <>
              <h3>{name || 'Item'}</h3>
              {other && other !== name && <p className="list-sub">{other}</p>}
            </>
          )}
        </div>
        {onChange ? (
          <label className="item-price">
            <span className="sr-only">Price</span>
            <input
              inputMode="decimal"
              aria-label="Item price"
              value={item.amount ? String(item.amount) : ''}
              onChange={(event) => onChange({ amount: Number(event.target.value.replace(/[^0-9.]/g, '')) || 0 })}
            />
          </label>
        ) : (
          <strong>{formatMoney(item.amount, currency)}</strong>
        )}
      </div>
      {!onToggle && item.assignedTo.length > 0 && (
        <p className="list-sub">
          {item.assignedTo
            .map((id) => firstName(people.find((person) => person.id === id)?.name ?? ''))
            .filter(Boolean)
            .join(', ')}
          {shared ? ' · shared' : ''}
        </p>
      )}
      {onToggle && (
        <>
          <div className="chip-row" role="group" aria-label={`Who had ${item.translated || item.original || 'this item'}`}>
            {people.map((person) => {
              const on = item.assignedTo.includes(person.id)
              return (
                <button
                  key={person.id}
                  type="button"
                  className={cx('chip', on && 'is-on')}
                  aria-pressed={on}
                  onClick={() => onToggle(person.id)}
                >
                  {firstName(person.name)}
                </button>
              )
            })}
          </div>
          <p className="list-sub">
            {item.assignedTo.length === 0
              ? 'Unassigned'
              : shared
                ? `Shared ${item.assignedTo.length} ways · ${formatMoney(item.amount / item.assignedTo.length, currency)} each`
                : `${firstName(people.find((p) => p.id === item.assignedTo[0])?.name ?? '')} · this item`}
          </p>
        </>
      )}
      {onRemove && (
        <button type="button" className="text-btn" onClick={onRemove}>
          Remove item
        </button>
      )}
    </article>
  )
}
