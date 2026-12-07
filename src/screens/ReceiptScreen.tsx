import { useRef } from 'react'
import { itemTotal } from '../lib/balances'
import { cx, formatMoney, uid } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { IconCamera } from '../components/Icons'
import { ReceiptItemRow } from '../components/ReceiptItemRow'
import { TopBar } from '../components/TopBar'
import type { ReceiptLine } from '../types'

export function ReceiptScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const draft = tally.draft
  const fileRef = useRef<HTMLInputElement>(null)
  const event = tally.eventById(eventId)

  if (!draft || draft.eventId !== eventId || !event) {
    return (
      <div className="screen">
        <TopBar title="Receipt" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">Start from Add expense to attach a receipt.</div>
        </div>
      </div>
    )
  }

  const people = draft.participantIds.map((id) => tally.person(id)).filter((person) => person !== undefined)
  const total = itemTotal(draft.items)
  const language = draft.language

  const updateItem = (id: string, patch: Partial<ReceiptLine>) => {
    const items = draft.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    tally.updateDraft({ items, amount: itemTotal(items), splitType: 'items' })
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') tally.updateDraft({ receiptImage: reader.result })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="screen">
      <TopBar title="Receipt" onBack={tally.back} />
      <div className="screen-scroll">
        <div className="segmented" role="radiogroup" aria-label="Receipt language">
          <button type="button" role="radio" aria-checked={language === 'original'} className={cx(language === 'original' && 'is-selected')} onClick={() => tally.updateDraft({ language: 'original' })}>
            한국어
          </button>
          <button type="button" role="radio" aria-checked={language === 'translated'} className={cx(language === 'translated' && 'is-selected')} onClick={() => tally.updateDraft({ language: 'translated' })}>
            English
          </button>
        </div>
        <p className="muted">Switch the receipt between the original Korean and a prepared English translation.</p>

        {draft.receiptImage && <img className="receipt-photo" src={draft.receiptImage} alt="Uploaded receipt" />}

        <article className="receipt-paper" aria-label="Receipt">
          <header>
            <strong>{language === 'original' ? draft.merchantOriginal || '가게' : draft.merchantTranslated || 'Restaurant'}</strong>
            <span>{language === 'original' ? draft.merchantAddressOriginal : draft.merchantAddressTranslated}</span>
            <span>{language === 'original' ? '2026-12-05 19:42 · 테이블 4' : 'Dec 5, 2026 · 7:42 PM · Table 4'}</span>
          </header>
          <ul>
            {draft.items.length === 0 && <li className="muted">No line items yet.</li>}
            {draft.items.map((item) => (
              <li key={item.id}>
                <span>{language === 'original' ? item.original : item.translated}</span>
                <span>{formatMoney(item.amount, draft.currency)}</span>
              </li>
            ))}
          </ul>
          <footer>
            <span>{language === 'original' ? '합계' : 'Total'}</span>
            <strong>{formatMoney(total || draft.amount, draft.currency)}</strong>
          </footer>
        </article>

        <div className="inline-actions">
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <IconCamera /> Upload photo
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (draft.items.length) {
                tally.ask({
                  title: 'Replace line items?',
                  body: 'This loads the Yeonnam Alley Korean BBQ receipt prepared for the demonstration. It is not text recognition.',
                  confirmLabel: 'Load sample',
                  onConfirm: () => {
                    tally.closeConfirm()
                    tally.loadSampleReceipt()
                  },
                })
                return
              }
              tally.loadSampleReceipt()
            }}
          >
            Use sample
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
        <p className="muted">Photos stay in this browser. Line items are typed or loaded from the sample. Tally is not reading the image.</p>

        <div className="section-head">
          <h3>Line items</h3>
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              const items = [
                ...draft.items,
                { id: uid('line'), original: '', translated: '', amount: 0, assignedTo: [...draft.participantIds] },
              ]
              tally.updateDraft({ items, splitType: 'items' })
            }}
          >
            Add item
          </button>
        </div>
        <div className="stack">
          {draft.items.map((item) => (
            <ReceiptItemRow
              key={item.id}
              item={item}
              currency={draft.currency}
              people={people}
              language={language}
              onChange={(patch) => updateItem(item.id, patch)}
              onRemove={() => {
                const items = draft.items.filter((entry) => entry.id !== item.id)
                tally.updateDraft({ items, amount: itemTotal(items) })
              }}
            />
          ))}
        </div>

        <div className="field-grid">
          <label className="field">
            <span>Place, Korean</span>
            <input value={draft.merchantOriginal} onChange={(event) => tally.updateDraft({ merchantOriginal: event.target.value })} />
          </label>
          <label className="field">
            <span>Place, English</span>
            <input value={draft.merchantTranslated} onChange={(event) => tally.updateDraft({ merchantTranslated: event.target.value })} />
          </label>
        </div>
      </div>
      <div className="screen-footer">
        <Button
          full
          disabled={!draft.items.length}
          onClick={() => {
            tally.updateDraft({ amount: total, splitType: 'items', entryAmount: String(total), entryCurrency: draft.currency })
            tally.push({ name: 'split', eventId })
          }}
        >
          Assign {formatMoney(total, draft.currency)}
        </Button>
      </div>
    </div>
  )
}
