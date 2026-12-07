import { BBQ_EXPENSE_ID, OWNER_ID, SEOUL_EVENT_ID } from './rates'
import type { Expense, Person, ReceiptLine, TallyEvent } from '../types'

export const PALETTE = ['#0E6B5C', '#2C4A6E', '#8A5A12', '#5C3D6E', '#8E3D32', '#1F5C45', '#3E5468']

export const seedPeople: Person[] = [
  {
    id: OWNER_ID,
    name: 'Maya Chen',
    country: 'United States',
    currency: 'USD',
    color: '#0E6B5C',
  },
  {
    id: 'lukas',
    name: 'Lukas Weber',
    country: 'Germany',
    currency: 'EUR',
    color: '#2C4A6E',
  },
  {
    id: 'aiko',
    name: 'Aiko Tanaka',
    country: 'Japan',
    currency: 'JPY',
    color: '#8A5A12',
  },
  {
    id: 'noah',
    name: 'Noah Williams',
    country: 'United Kingdom',
    currency: 'GBP',
    color: '#5C3D6E',
  },
]

export const sampleLines = (): ReceiptLine[] => [
  {
    id: 'line-pork',
    original: '삼겹살',
    translated: 'Grilled pork belly',
    amount: 48000,
    assignedTo: [OWNER_ID, 'lukas'],
  },
  {
    id: 'line-rib',
    original: '소갈비',
    translated: 'Beef short ribs',
    amount: 40000,
    assignedTo: ['aiko'],
  },
  {
    id: 'line-stew',
    original: '김치찌개',
    translated: 'Kimchi stew',
    amount: 16000,
    assignedTo: ['noah'],
  },
  {
    id: 'line-rice',
    original: '공기밥',
    translated: 'Steamed rice',
    amount: 8000,
    assignedTo: [OWNER_ID, 'lukas', 'aiko', 'noah'],
  },
  {
    id: 'line-drink',
    original: '음료',
    translated: 'Beverages',
    amount: 8000,
    assignedTo: [OWNER_ID, 'lukas', 'aiko', 'noah'],
  },
]

export const seedEvents: TallyEvent[] = [
  {
    id: SEOUL_EVENT_ID,
    name: 'Seoul BBQ',
    place: 'Yeonnam-dong, Seoul',
    currency: 'KRW',
    participantIds: [OWNER_ID, 'lukas', 'aiko', 'noah'],
    createdAt: '2026-12-05T19:42:00',
  },
]

export const seedExpenses: Expense[] = [
  {
    id: BBQ_EXPENSE_ID,
    eventId: SEOUL_EVENT_ID,
    originalDescription: '고기 저녁',
    translatedDescription: 'Korean BBQ dinner',
    merchantOriginal: '연남골목',
    merchantTranslated: 'Yeonnam Alley',
    merchantAddressOriginal: '서울 마포구 연남로 18',
    merchantAddressTranslated: '18 Yeonnam-ro, Mapo-gu, Seoul',
    amount: 120000,
    currency: 'KRW',
    paidBy: OWNER_ID,
    participantIds: [OWNER_ID, 'lukas', 'aiko', 'noah'],
    splitType: 'items',
    customShares: {},
    items: sampleLines(),
    createdAt: '2026-12-05T19:42:00',
  },
]

export const SAMPLE_META = {
  originalDescription: '고기 저녁',
  translatedDescription: 'Korean BBQ dinner',
  merchantOriginal: '연남골목',
  merchantTranslated: 'Yeonnam Alley',
  merchantAddressOriginal: '서울 마포구 연남로 18',
  merchantAddressTranslated: '18 Yeonnam-ro, Mapo-gu, Seoul',
  amount: 120000,
  currency: 'KRW' as const,
}
