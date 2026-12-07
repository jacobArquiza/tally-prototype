export type CurrencyCode = 'KRW' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CNY'

export type PayStatus = 'outstanding' | 'reported' | 'settled'

export type SplitType = 'equal' | 'custom' | 'items'

export type Person = {
  id: string
  name: string
  country: string
  currency: CurrencyCode
  color: string
}

export type ReceiptLine = {
  id: string
  original: string
  translated: string
  amount: number
  assignedTo: string[]
}

export type TallyEvent = {
  id: string
  name: string
  place: string
  currency: CurrencyCode
  participantIds: string[]
  createdAt: string
}

export type Expense = {
  id: string
  eventId: string
  originalDescription: string
  translatedDescription: string
  merchantOriginal: string
  merchantTranslated: string
  merchantAddressOriginal: string
  merchantAddressTranslated: string
  amount: number
  currency: CurrencyCode
  paidBy: string
  participantIds: string[]
  splitType: SplitType
  customShares: Record<string, number>
  items: ReceiptLine[]
  receiptImage?: string
  createdAt: string
}

export type StatusMap = Record<string, PayStatus>

export type ViewCurrencyMap = Record<string, CurrencyCode>

export type Draft = {
  editingId?: string
  eventId: string
  originalDescription: string
  translatedDescription: string
  merchantOriginal: string
  merchantTranslated: string
  merchantAddressOriginal: string
  merchantAddressTranslated: string
  amount: number
  currency: CurrencyCode
  entryAmount: string
  entryCurrency: CurrencyCode
  paidBy: string
  participantIds: string[]
  splitType: SplitType
  customShares: Record<string, number>
  items: ReceiptLine[]
  receiptImage?: string
  language: 'original' | 'translated'
}

export type Screen =
  | { name: 'home' }
  | { name: 'event-form'; eventId?: string }
  | { name: 'event'; eventId: string }
  | { name: 'expense-form'; eventId: string }
  | { name: 'receipt'; eventId: string }
  | { name: 'split'; eventId: string }
  | { name: 'expense'; eventId: string; expenseId: string }
  | { name: 'share'; eventId: string }
  | { name: 'guest'; eventId: string }
  | { name: 'pay'; eventId: string; fromId: string; toId: string }
  | {
      name: 'external'
      eventId: string
      fromId: string
      toId: string
      provider: string
    }
  | { name: 'pass' }
  | { name: 'gallery' }

export type Persisted = {
  version: 1
  people: Person[]
  events: TallyEvent[]
  expenses: Expense[]
  statuses: StatusMap
  viewCurrency: ViewCurrencyMap
}
