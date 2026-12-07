import { seedPeople } from '../data/seed'
import { Amount } from '../components/Amount'
import { AvatarStack } from '../components/Avatar'
import { BalanceRow } from '../components/BalanceRow'
import { Button } from '../components/Button'
import { CurrencySelector } from '../components/CurrencySelector'
import { StatusPill } from '../components/StatusPill'
import { TopBar } from '../components/TopBar'
import { useTally } from '../state/TallyContext'
import type { Expense } from '../types'
import { ExpenseRow } from '../components/ExpenseRow'

const sampleExpense: Expense = {
  id: 'gallery',
  eventId: 'gallery',
  originalDescription: '고기 저녁',
  translatedDescription: 'Korean BBQ dinner',
  merchantOriginal: '연남골목',
  merchantTranslated: 'Yeonnam Alley',
  merchantAddressOriginal: '',
  merchantAddressTranslated: '',
  amount: 120000,
  currency: 'KRW',
  paidBy: 'maya',
  participantIds: ['maya', 'lukas', 'aiko', 'noah'],
  splitType: 'items',
  customShares: {},
  items: [],
  createdAt: '2026-12-05T19:42:00',
}

export function GalleryScreen() {
  const tally = useTally()
  return (
    <div className="screen">
      <TopBar title="Components" onBack={tally.back} />
      <div className="screen-scroll stack">
        <p className="muted">States for visual iteration. These controls are not part of the product flow.</p>
        <div className="inline-actions">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <Amount value={92000} currency="KRW" size="xl" tone="owed" />
        <Amount value={17.17} currency="EUR" size="lg" tone="owe" />
        <Amount value={0} currency="USD" size="md" tone="settled" />
        <AvatarStack people={seedPeople} size={36} />
        <div className="inline-actions">
          <StatusPill status="outstanding" />
          <StatusPill status="reported" />
          <StatusPill status="settled" />
        </div>
        <CurrencySelector value="USD" onChange={() => undefined} />
        <ExpenseRow expense={sampleExpense} payer={seedPeople[0]} displayCurrency="USD" onClick={() => undefined} />
        <BalanceRow
          person={seedPeople[1]}
          title="Lukas Weber"
          original={28000}
          originalCurrency="KRW"
          display={17.17}
          displayCurrency="EUR"
          status="outstanding"
        />
      </div>
    </div>
  )
}
