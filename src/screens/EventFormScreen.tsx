import { useState } from 'react'
import { CURRENCIES } from '../data/rates'
import { cx } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { Dialog } from '../components/Dialog'
import { TopBar } from '../components/TopBar'
import type { CurrencyCode } from '../types'

export function EventFormScreen({ eventId }: { eventId?: string }) {
  const tally = useTally()
  const existing = eventId ? tally.eventById(eventId) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [place, setPlace] = useState(existing?.place ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'KRW')
  const [selected, setSelected] = useState<string[]>(existing?.participantIds ?? [tally.ownerId])
  const [adding, setAdding] = useState(false)
  const [personName, setPersonName] = useState('')
  const [country, setCountry] = useState('')
  const [personCurrency, setPersonCurrency] = useState<CurrencyCode>('USD')

  const toggle = (id: string) => {
    if (id === tally.ownerId) return
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  const save = () => {
    if (!name.trim()) return
    tally.saveEvent({ id: existing?.id, name, place, currency, participantIds: selected })
  }

  return (
    <div className="screen">
      <TopBar title={existing ? 'Edit event' : 'New event'} onBack={tally.back} />
      <form
        className="screen-scroll form"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <label className="field">
          <span>Event name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Seoul BBQ" />
        </label>
        <label className="field">
          <span>Location</span>
          <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Yeonnam-dong, Seoul" />
        </label>
        <CurrencySelector value={currency} onChange={setCurrency} label="Event currency" />
        <p className="muted">The currency the bill is charged in. Everyone can still view their share in their own.</p>

        <div className="section-head">
          <h3>People</h3>
          <button type="button" className="text-btn" onClick={() => setAdding(true)}>
            Add someone
          </button>
        </div>
        <div className="stack">
          {tally.people.map((person) => {
            const on = selected.includes(person.id)
            const locked = person.id === tally.ownerId
            return (
              <button
                key={person.id}
                type="button"
                className={cx('select-row', on && 'is-on')}
                aria-pressed={on}
                onClick={() => toggle(person.id)}
              >
                <span>
                  <span className="list-title">{person.name}</span>
                  <span className="list-sub">
                    {person.country || 'Guest'} · prefers {person.currency}
                    {locked ? ' · you' : ''}
                  </span>
                </span>
                <span className="check">{on ? 'In' : 'Add'}</span>
              </button>
            )
          })}
        </div>
        {existing && (
          <button
            type="button"
            className="text-btn danger"
            onClick={() =>
              tally.ask({
                title: `Delete ${existing.name}?`,
                body: 'The event and its expenses will leave this prototype.',
                confirmLabel: 'Delete event',
                danger: true,
                onConfirm: () => {
                  tally.closeConfirm()
                  tally.deleteEvent(existing.id)
                },
              })
            }
          >
            Delete event
          </button>
        )}
      </form>
      <div className="screen-footer">
        <Button full disabled={!name.trim()} onClick={save}>
          {existing ? 'Save event' : 'Create event'}
        </Button>
      </div>
      <Dialog
        open={adding}
        title="Add someone"
        confirmLabel="Add"
        onClose={() => setAdding(false)}
        onConfirm={() => {
          if (!personName.trim()) return
          const person = tally.addPerson({ name: personName, country, currency: personCurrency })
          setSelected((current) => [...current, person.id])
          setPersonName('')
          setCountry('')
          setAdding(false)
        }}
      >
        <label className="field">
          <span>Name</span>
          <input value={personName} onChange={(event) => setPersonName(event.target.value)} />
        </label>
        <label className="field">
          <span>Where they are from</span>
          <input value={country} onChange={(event) => setCountry(event.target.value)} />
        </label>
        <label className="field">
          <span>Preferred currency</span>
          <select value={personCurrency} onChange={(event) => setPersonCurrency(event.target.value as CurrencyCode)}>
            {CURRENCIES.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code} · {currency.name}
              </option>
            ))}
          </select>
        </label>
      </Dialog>
    </div>
  )
}
