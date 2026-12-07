import { useState, type ReactNode } from 'react'
import { BBQ_EXPENSE_ID, OWNER_ID, SEOUL_EVENT_ID } from '../data/rates'
import { cx } from '../lib/money'
import { savePhoneFrame } from '../lib/saveFrame'
import { useTally } from '../state/TallyContext'
import type { Screen } from '../types'

const PHONE_SCALE_MIN = 0.5
const PHONE_SCALE_MAX = 1.6

function stepScale(scale: number, delta: number) {
  const next = Math.round((scale + delta) * 10) / 10
  return Math.min(PHONE_SCALE_MAX, Math.max(PHONE_SCALE_MIN, next))
}

export function PrototypePanel({
  hidden,
  onToggle,
  look,
  onLook,
  scale,
  onScale,
}: {
  hidden: boolean
  onToggle: () => void
  look: 'deck' | 'original'
  onLook: (look: 'deck' | 'original') => void
  scale: number
  onScale: (scale: number) => void
}) {
  const tally = useTally()
  const [saving, setSaving] = useState(false)
  const seoul = tally.events.some((event) => event.id === SEOUL_EVENT_ID)
  const eventId = seoul ? SEOUL_EVENT_ID : tally.events[0]?.id

  const go = (screen: Screen, viewer = OWNER_ID) => {
    tally.setViewer(viewer)
    if ((screen.name === 'expense-form' || screen.name === 'receipt' || screen.name === 'split') && eventId) {
      tally.prepareDraft(eventId)
    }
    if ((screen.name === 'receipt' || screen.name === 'split') && eventId) tally.loadSampleReceipt(true)
    tally.jump(screen)
  }

  if (hidden) {
    return (
      <button type="button" className="proto-reveal" onClick={onToggle}>
        Prototype
      </button>
    )
  }

  return (
    <aside className="proto">
      <div className="proto-head">
        <div>
          <p className="proto-kicker">Prototype tools</p>
          <strong>Tally</strong>
        </div>
        <button type="button" className="proto-hide" onClick={onToggle}>
          Hide
        </button>
      </div>
      <p className="proto-label">Look</p>
      <div className="proto-links">
        <ProtoButton current={look === 'deck'} onClick={() => onLook('deck')}>
          Presentation
        </ProtoButton>
        <ProtoButton current={look === 'original'} onClick={() => onLook('original')}>
          Original checkpoint
        </ProtoButton>
      </div>
      <ol className="proto-path">
        <li>Home shows Maya owed for Seoul BBQ.</li>
        <li>Open the bill, receipt, and item split.</li>
        <li>Share the link and preview Lukas.</li>
        <li>Settle through a payment service.</li>
        <li>Return as Maya and confirm.</li>
      </ol>
      <p className="proto-label">Jump to</p>
      <div className="proto-links">
        <ProtoButton current={tally.screen.name === 'home'} onClick={() => go({ name: 'home' })}>
          Home
        </ProtoButton>
        <ProtoButton current={tally.screen.name === 'event-form' && !('eventId' in tally.screen && tally.screen.eventId)} onClick={() => go({ name: 'event-form' })}>
          New event
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'event'} onClick={() => eventId && go({ name: 'event', eventId })}>
          Seoul BBQ
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'expense-form'} onClick={() => eventId && go({ name: 'expense-form', eventId })}>
          Add expense
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'receipt'} onClick={() => eventId && go({ name: 'receipt', eventId })}>
          Receipt
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'split'} onClick={() => eventId && go({ name: 'split', eventId })}>
          Split items
        </ProtoButton>
        <ProtoButton
          disabled={!tally.expenseById(BBQ_EXPENSE_ID)}
          current={tally.screen.name === 'expense'}
          onClick={() => go({ name: 'expense', eventId: SEOUL_EVENT_ID, expenseId: BBQ_EXPENSE_ID })}
        >
          Expense detail
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'share'} onClick={() => eventId && go({ name: 'share', eventId })}>
          Share
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'guest'} onClick={() => eventId && go({ name: 'guest', eventId }, 'lukas')}>
          Guest · Lukas
        </ProtoButton>
        <ProtoButton disabled={!eventId} current={tally.screen.name === 'pay'} onClick={() => eventId && go({ name: 'pay', eventId, fromId: 'lukas', toId: 'maya' }, 'lukas')}>
          Pay · Lukas
        </ProtoButton>
        <ProtoButton
          disabled={!eventId}
          current={tally.screen.name === 'external'}
          onClick={() => eventId && go({ name: 'external', eventId, fromId: 'lukas', toId: 'maya', provider: 'Wise' }, 'lukas')}
        >
          External payment
        </ProtoButton>
        <ProtoButton current={tally.screen.name === 'pass'} onClick={() => go({ name: 'pass' })}>
          Quarter Pass
        </ProtoButton>
        <ProtoButton current={tally.screen.name === 'gallery'} onClick={() => go({ name: 'gallery' })}>
          Component states
        </ProtoButton>
      </div>
      <p className="proto-label">View as</p>
      <div className="proto-links">
        {tally.people.slice(0, 4).map((person) => (
          <ProtoButton
            key={person.id}
            current={tally.viewerId === person.id && (person.id === OWNER_ID ? !tally.isGuest : tally.isGuest)}
            onClick={() => {
              if (person.id === OWNER_ID) go({ name: 'home' })
              else if (eventId) go({ name: 'guest', eventId }, person.id)
            }}
          >
            {person.name}
            {person.id === OWNER_ID ? ' · organizer' : ' · guest'}
          </ProtoButton>
        ))}
      </div>
      <p className="proto-label">Frame size</p>
      <div className="proto-scale" role="group" aria-label="Phone size">
        <button
          type="button"
          className="proto-scale-btn"
          aria-label="Shrink phone"
          disabled={scale <= PHONE_SCALE_MIN}
          onClick={() => onScale(stepScale(scale, -0.1))}
        >
          −
        </button>
        <button type="button" className="proto-scale-readout" title="Reset to 100%" disabled={scale === 1} onClick={() => onScale(1)}>
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          className="proto-scale-btn"
          aria-label="Magnify phone"
          disabled={scale >= PHONE_SCALE_MAX}
          onClick={() => onScale(stepScale(scale, 0.1))}
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="proto-save"
        disabled={saving}
        onClick={async () => {
          setSaving(true)
          try {
            await savePhoneFrame(`tally-${tally.screen.name}.png`)
            tally.showToast('Frame saved')
          } catch {
            tally.showToast('Could not save the frame')
          } finally {
            setSaving(false)
          }
        }}
      >
        {saving ? 'Saving frame…' : 'Save frame'}
      </button>
      <button type="button" className="proto-reset" onClick={tally.reset}>
        Reset demonstration
      </button>
    </aside>
  )
}

function ProtoButton({
  children,
  onClick,
  current,
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  current?: boolean
  disabled?: boolean
}) {
  return (
    <button type="button" className={cx('proto-btn', current && 'is-current')} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
