import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { OWNER_ID } from '../data/rates'
import { PALETTE, SAMPLE_META, sampleLines, seedEvents, seedExpenses, seedPeople } from '../data/seed'
import { itemTotal } from '../lib/balances'
import { convertRound, parseAmount, slugify, statusKey, uid } from '../lib/money'
import type {
  CurrencyCode,
  Draft,
  Expense,
  PayStatus,
  Person,
  Persisted,
  Screen,
  StatusMap,
  TallyEvent,
  ViewCurrencyMap,
} from '../types'

const STORAGE_KEY = 'tally-proto-v1'
const FAVORITES_KEY = 'tally-favorites'

function readFavorites(): CurrencyCode[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]') as CurrencyCode[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

type ConfirmState = {
  title: string
  body: string
  confirmLabel: string
  danger?: boolean
  onConfirm: () => void
}

type TallyValue = {
  people: Person[]
  events: TallyEvent[]
  expenses: Expense[]
  statuses: StatusMap
  viewerId: string
  screen: Screen
  draft: Draft | null
  toast: string | null
  confirm: ConfirmState | null
  ownerId: string
  isGuest: boolean
  displayCurrency: CurrencyCode
  person: (id: string) => Person | undefined
  eventById: (id: string) => TallyEvent | undefined
  expenseById: (id: string) => Expense | undefined
  setDisplayCurrency: (currency: CurrencyCode) => void
  setViewer: (personId: string) => void
  push: (screen: Screen) => void
  back: () => void
  jump: (screen: Screen) => void
  showToast: (message: string) => void
  ask: (confirm: ConfirmState) => void
  closeConfirm: () => void
  reset: () => void
  saveEvent: (input: { id?: string; name: string; place: string; currency: CurrencyCode; participantIds: string[] }) => string
  deleteEvent: (eventId: string) => void
  addPerson: (input: { name: string; country: string; currency: CurrencyCode }) => Person
  updatePersonCurrency: (personId: string, currency: CurrencyCode) => void
  openExpense: (eventId: string, expenseId?: string) => void
  updateDraft: (patch: Partial<Draft>) => void
    syncEntry: (entryAmount: string, entryCurrency?: CurrencyCode) => void
    setEntryCurrency: (currency: CurrencyCode) => void
    setTransactionCurrency: (currency: CurrencyCode) => void
  prepareDraft: (eventId: string) => void
  loadSampleReceipt: (silent?: boolean) => void
  saveDraft: () => string | null
  deleteExpense: (expenseId: string) => void
  setDebtStatus: (expenseId: string, fromId: string, toId: string, status: PayStatus) => void
  setPairStatus: (eventId: string, fromId: string, toId: string, status: PayStatus) => void
  linkFor: (event: TallyEvent) => string
  favorites: CurrencyCode[]
  toggleFavorite: (currency: CurrencyCode) => void
}

const TallyContext = createContext<TallyValue | null>(null)

function seedView(): ViewCurrencyMap {
  return Object.fromEntries(seedPeople.map((person) => [person.id, person.currency]))
}

function loadPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Persisted
    if (parsed.version !== 1 || !Array.isArray(parsed.people) || !Array.isArray(parsed.events)) return null
    return parsed
  } catch {
    return null
  }
}

function blankDraft(event: TallyEvent): Draft {
  const payer = event.participantIds.includes(OWNER_ID) ? OWNER_ID : event.participantIds[0]
  const shares: Record<string, number> = {}
  event.participantIds.forEach((id) => {
    shares[id] = 0
  })
  return {
    eventId: event.id,
    originalDescription: '',
    translatedDescription: '',
    merchantOriginal: '',
    merchantTranslated: '',
    merchantAddressOriginal: '',
    merchantAddressTranslated: '',
    amount: 0,
    currency: event.currency,
    entryAmount: '',
    entryCurrency: event.currency,
    paidBy: payer,
    participantIds: [...event.participantIds],
    splitType: 'equal',
    customShares: shares,
    items: [],
    language: 'original',
  }
}

function draftFromExpense(expense: Expense): Draft {
  return {
    editingId: expense.id,
    eventId: expense.eventId,
    originalDescription: expense.originalDescription,
    translatedDescription: expense.translatedDescription,
    merchantOriginal: expense.merchantOriginal,
    merchantTranslated: expense.merchantTranslated,
    merchantAddressOriginal: expense.merchantAddressOriginal,
    merchantAddressTranslated: expense.merchantAddressTranslated,
    amount: expense.amount,
    currency: expense.currency,
    entryAmount: String(expense.amount),
    entryCurrency: expense.currency,
    paidBy: expense.paidBy,
    participantIds: [...expense.participantIds],
    splitType: expense.splitType,
    customShares: { ...expense.customShares },
    items: expense.items.map((item) => ({ ...item, assignedTo: [...item.assignedTo] })),
    receiptImage: expense.receiptImage,
    language: 'original',
  }
}

function ancestors(screen: Screen): Screen[] {
  switch (screen.name) {
    case 'home':
    case 'gallery':
      return [screen]
    case 'pass':
      return [{ name: 'home' }, screen]
    case 'event-form':
      return screen.eventId
        ? [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, screen]
        : [{ name: 'home' }, screen]
    case 'event':
      return [{ name: 'home' }, screen]
    case 'share':
      return [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, screen]
    case 'guest':
      return [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, { name: 'share', eventId: screen.eventId }, screen]
    case 'expense':
      return [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, screen]
    case 'expense-form':
      return [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, screen]
    case 'receipt':
      return [{ name: 'home' }, { name: 'event', eventId: screen.eventId }, { name: 'expense-form', eventId: screen.eventId }, screen]
    case 'split':
      return [
        { name: 'home' },
        { name: 'event', eventId: screen.eventId },
        { name: 'expense-form', eventId: screen.eventId },
        { name: 'receipt', eventId: screen.eventId },
        screen,
      ]
    case 'pay':
      return [{ name: 'guest', eventId: screen.eventId }, screen]
    case 'external':
      return [{ name: 'guest', eventId: screen.eventId }, { name: 'pay', eventId: screen.eventId, fromId: screen.fromId, toId: screen.toId }, screen]
    default:
      return [screen]
  }
}

export function TallyProvider({ children }: { children: ReactNode }) {
  const persisted = useMemo(loadPersisted, [])
  const [people, setPeople] = useState<Person[]>(persisted?.people ?? seedPeople)
  const [events, setEvents] = useState<TallyEvent[]>(persisted?.events ?? seedEvents)
  const [expenses, setExpenses] = useState<Expense[]>(persisted?.expenses ?? seedExpenses)
  const [statuses, setStatuses] = useState<StatusMap>(persisted?.statuses ?? {})
  const [viewCurrency, setViewCurrency] = useState<ViewCurrencyMap>(persisted?.viewCurrency ?? seedView())
  const [favorites, setFavorites] = useState<CurrencyCode[]>(readFavorites)
  const [viewerId, setViewerId] = useState(OWNER_ID)
  const [stack, setStack] = useState<Screen[]>([{ name: 'home' }])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  useEffect(() => {
    const payload: Persisted = { version: 1, people, events, expenses, statuses, viewCurrency }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      const slim: Persisted = {
        ...payload,
        expenses: expenses.map((expense) => ({ ...expense, receiptImage: undefined })),
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(slim))
      } catch {
        /* Receipt photos stay for this session if storage is full. */
      }
    }
  }, [people, events, expenses, statuses, viewCurrency])

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const screen = stack[stack.length - 1] ?? { name: 'home' }
  const isGuest = screen.name === 'guest' || screen.name === 'pay' || screen.name === 'external'

  const value = useMemo<TallyValue>(() => {
    const person = (id: string) => people.find((item) => item.id === id)
    const eventById = (id: string) => events.find((item) => item.id === id)
    const expenseById = (id: string) => expenses.find((item) => item.id === id)
    const displayCurrency = viewCurrency[viewerId] ?? person(viewerId)?.currency ?? 'USD'

    const showToast = (message: string) => setToast(message)

    const push = (next: Screen) => setStack((current) => [...current, next])
    const back = () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current))
    const jump = (next: Screen) => setStack(ancestors(next))

    const setDisplayCurrency = (currency: CurrencyCode) => {
      setViewCurrency((current) => ({ ...current, [viewerId]: currency }))
    }

    const setViewer = (nextId: string) => setViewerId(nextId)

    const ask = (next: ConfirmState) => setConfirm(next)
    const closeConfirm = () => setConfirm(null)

    const reset = () => {
      setPeople(seedPeople)
      setEvents(seedEvents)
      setExpenses(seedExpenses.map((expense) => ({ ...expense, items: sampleLines() })))
      setStatuses({})
      setViewCurrency(seedView())
      setViewerId(OWNER_ID)
      setDraft(null)
      setStack([{ name: 'home' }])
      setConfirm(null)
      localStorage.removeItem(STORAGE_KEY)
      showToast('Demonstration reset')
    }

    const saveEvent: TallyValue['saveEvent'] = (input) => {
      const id = input.id ?? uid('evt')
      const next: TallyEvent = {
        id,
        name: input.name.trim() || 'Untitled event',
        place: input.place.trim(),
        currency: input.currency,
        participantIds: input.participantIds.length ? input.participantIds : [OWNER_ID],
        createdAt: eventById(id)?.createdAt ?? new Date().toISOString(),
      }
      setEvents((current) => {
        const exists = current.some((event) => event.id === id)
        return exists ? current.map((event) => (event.id === id ? next : event)) : [next, ...current]
      })
      setStack(ancestors({ name: 'event', eventId: id }))
      showToast(input.id ? 'Event updated' : 'Event created')
      return id
    }

    const deleteEvent = (eventId: string) => {
      const removed = new Set(expenses.filter((expense) => expense.eventId === eventId).map((expense) => expense.id))
      setEvents((current) => current.filter((event) => event.id !== eventId))
      setExpenses((current) => current.filter((expense) => expense.eventId !== eventId))
      setStatuses((current) => {
        const next = { ...current }
        Object.keys(next).forEach((key) => {
          if (removed.has(key.split(':')[0] ?? '')) delete next[key]
        })
        return next
      })
      setStack([{ name: 'home' }])
      showToast('Event deleted')
    }

    const addPerson: TallyValue['addPerson'] = (input) => {
      const person: Person = {
        id: uid('p'),
        name: input.name.trim(),
        country: input.country.trim(),
        currency: input.currency,
        color: PALETTE[people.length % PALETTE.length],
      }
      setPeople((current) => [...current, person])
      setViewCurrency((current) => ({ ...current, [person.id]: person.currency }))
      return person
    }

    const updatePersonCurrency = (personId: string, currency: CurrencyCode) => {
      setPeople((current) => current.map((item) => (item.id === personId ? { ...item, currency } : item)))
      setViewCurrency((current) => ({ ...current, [personId]: current[personId] ?? currency }))
    }

    const openExpense = (eventId: string, expenseId?: string) => {
      const event = eventById(eventId)
      if (!event) return
      if (expenseId) {
        const expense = expenseById(expenseId)
        if (expense) setDraft(draftFromExpense(expense))
      } else {
        setDraft(blankDraft(event))
      }
      push({ name: 'expense-form', eventId })
    }

    const updateDraft = (patch: Partial<Draft>) => {
      setDraft((current) => (current ? { ...current, ...patch } : current))
    }

    const syncEntry = (entryAmount: string, entryCurrency?: CurrencyCode) => {
      setDraft((current) => {
        if (!current) return current
        const currency = entryCurrency ?? current.entryCurrency
        const parsed = parseAmount(entryAmount)
        const amount =
          current.splitType === 'items' && current.items.length
            ? current.amount
            : convertRound(parsed, currency, current.currency)
        return { ...current, entryAmount, entryCurrency: currency, amount }
      })
    }

    const setEntryCurrency = (currency: CurrencyCode) => {
      setDraft((current) => {
        if (!current) return current
        const shown = convertRound(current.amount, current.currency, currency)
        return { ...current, entryCurrency: currency, entryAmount: shown ? String(shown) : '' }
      })
    }

    const setTransactionCurrency = (currency: CurrencyCode) => {
      setDraft((current) => {
        if (!current) return current
        const amount = convertRound(current.amount, current.currency, currency)
        const shown = convertRound(amount, currency, current.entryCurrency)
        return {
          ...current,
          currency,
          amount,
          entryAmount: shown ? String(shown) : '',
          items: current.items.map((item) => ({
            ...item,
            amount: convertRound(item.amount, current.currency, currency),
          })),
          customShares: Object.fromEntries(
            Object.entries(current.customShares).map(([id, value]) => [id, convertRound(value, current.currency, currency)]),
          ),
        }
      })
    }

    const prepareDraft = (eventId: string) => {
      const event = eventById(eventId)
      if (event) setDraft(blankDraft(event))
    }

    const loadSampleReceipt = (silent = false) => {
      setDraft((current) => {
        if (!current) return current
        const items = sampleLines().map((item) => ({ ...item, id: uid('line'), assignedTo: [...item.assignedTo] }))
        return {
          ...current,
          ...SAMPLE_META,
          items,
          amount: itemTotal(items),
          entryAmount: String(SAMPLE_META.amount),
          entryCurrency: 'KRW',
          splitType: 'items',
          participantIds: current.participantIds.length ? current.participantIds : [OWNER_ID, 'lukas', 'aiko', 'noah'],
          language: 'original',
        }
      })
      if (!silent) showToast('Sample receipt loaded')
    }

    const saveDraft = () => {
      if (!draft) return null
      const translated = draft.translatedDescription.trim() || draft.originalDescription.trim() || 'Expense'
      const original = draft.originalDescription.trim() || translated
      const amount =
        draft.splitType === 'items' && draft.items.length ? itemTotal(draft.items) : Math.max(0, draft.amount)
      const id = draft.editingId ?? uid('exp')
      const next: Expense = {
        id,
        eventId: draft.eventId,
        originalDescription: original,
        translatedDescription: translated,
        merchantOriginal: draft.merchantOriginal.trim(),
        merchantTranslated: draft.merchantTranslated.trim(),
        merchantAddressOriginal: draft.merchantAddressOriginal.trim(),
        merchantAddressTranslated: draft.merchantAddressTranslated.trim(),
        amount,
        currency: draft.currency,
        paidBy: draft.paidBy,
        participantIds: draft.participantIds,
        splitType: draft.splitType,
        customShares: draft.customShares,
        items: draft.items,
        receiptImage: draft.receiptImage,
        createdAt: expenseById(id)?.createdAt ?? new Date().toISOString(),
      }
      setExpenses((current) => {
        const exists = current.some((expense) => expense.id === id)
        return exists ? current.map((expense) => (expense.id === id ? next : expense)) : [next, ...current]
      })
      setStack(ancestors({ name: 'expense', eventId: next.eventId, expenseId: id }))
      showToast(draft.editingId ? 'Expense updated' : 'Expense added')
      return id
    }

    const deleteExpense = (expenseId: string) => {
      const expense = expenseById(expenseId)
      setExpenses((current) => current.filter((item) => item.id !== expenseId))
      setStatuses((current) => {
        const next = { ...current }
        Object.keys(next).forEach((key) => {
          if (key.startsWith(`${expenseId}:`)) delete next[key]
        })
        return next
      })
      if (expense) setStack(ancestors({ name: 'event', eventId: expense.eventId }))
      showToast('Expense deleted')
    }

    const setDebtStatus = (expenseId: string, fromId: string, toId: string, status: PayStatus) => {
      setStatuses((current) => ({ ...current, [statusKey(expenseId, fromId, toId)]: status }))
    }

    const setPairStatus = (eventId: string, fromId: string, toId: string, status: PayStatus) => {
      const relevant = expenses.filter((expense) => expense.eventId === eventId && expense.paidBy === toId)
      setStatuses((current) => {
        const next = { ...current }
        relevant.forEach((expense) => {
          if (!expense.participantIds.includes(fromId) || expense.paidBy !== toId) return
          const key = statusKey(expense.id, fromId, toId)
          const existing = current[key] ?? 'outstanding'
          if (existing === 'settled') return
          if (status === 'reported' && existing !== 'outstanding') return
          next[key] = status
        })
        return next
      })
      if (status === 'reported') showToast('Payment sent. Balances updated.')
      if (status === 'settled') showToast('Marked settled')
    }

    const linkFor = (event: TallyEvent) => `tally.app/e/${slugify(event.name)}`

    const toggleFavorite = (currency: CurrencyCode) => {
      setFavorites((current) => (current.includes(currency) ? current.filter((code) => code !== currency) : [...current, currency]))
    }

    return {
      people,
      events,
      expenses,
      statuses,
      viewerId,
      screen,
      draft,
      toast,
      confirm,
      ownerId: OWNER_ID,
      isGuest,
      displayCurrency,
      person,
      eventById,
      expenseById,
      setDisplayCurrency,
      setViewer,
      push,
      back,
      jump,
      showToast,
      ask,
      closeConfirm,
      reset,
      saveEvent,
      deleteEvent,
      addPerson,
      updatePersonCurrency,
      openExpense,
      updateDraft,
      syncEntry,
      setEntryCurrency,
      setTransactionCurrency,
      prepareDraft,
      loadSampleReceipt,
      saveDraft,
      deleteExpense,
      setDebtStatus,
      setPairStatus,
      linkFor,
      favorites,
      toggleFavorite,
    }
  }, [people, events, expenses, statuses, viewCurrency, favorites, viewerId, stack, draft, toast, confirm, screen, isGuest])

  return <TallyContext.Provider value={value}>{children}</TallyContext.Provider>
}

export function useTally(): TallyValue {
  const context = useContext(TallyContext)
  if (!context) throw new Error('useTally must be used within TallyProvider')
  return context
}
