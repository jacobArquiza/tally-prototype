import { useEffect, useState } from 'react'
import { Dialog } from './components/Dialog'
import { IconBattery, IconSignal, IconTally } from './components/Icons'
import { PrototypePanel } from './components/PrototypePanel'
import { ExpenseDetailScreen } from './screens/ExpenseDetailScreen'
import { ExpenseFormScreen } from './screens/ExpenseFormScreen'
import { EventFormScreen } from './screens/EventFormScreen'
import { EventScreen } from './screens/EventScreen'
import { ExternalPayScreen } from './screens/ExternalPayScreen'
import { GalleryScreen } from './screens/GalleryScreen'
import { GuestScreen } from './screens/GuestScreen'
import { HomeScreen } from './screens/HomeScreen'
import { PayScreen } from './screens/PayScreen'
import { QuarterPassScreen } from './screens/QuarterPassScreen'
import { ReceiptScreen } from './screens/ReceiptScreen'
import { ShareScreen } from './screens/ShareScreen'
import { SplitScreen } from './screens/SplitScreen'
import { TallyProvider, useTally } from './state/TallyContext'

const PHONE_SCALE_MIN = 0.5
const PHONE_SCALE_MAX = 1.6

function readPhoneScale() {
  const raw = localStorage.getItem('tally-phone-scale')
  if (raw == null || raw === '') return 1
  const saved = Number(raw)
  if (!Number.isFinite(saved)) return 1
  return Math.min(PHONE_SCALE_MAX, Math.max(PHONE_SCALE_MIN, Math.round(saved * 10) / 10))
}

function Stage() {
  const tally = useTally()
  const [panelHidden, setPanelHidden] = useState(() => window.matchMedia('(max-width: 860px)').matches)
  const [look, setLook] = useState<'deck' | 'original'>(() => (localStorage.getItem('tally-look') === 'original' ? 'original' : 'deck'))
  const [scale, setScale] = useState(readPhoneScale)
  const screen = tally.screen

  useEffect(() => {
    document.documentElement.dataset.theme = look
    localStorage.setItem('tally-look', look)
  }, [look])

  useEffect(() => {
    localStorage.setItem('tally-phone-scale', String(scale))
  }, [scale])

  let body
  switch (screen.name) {
    case 'home':
      body = <HomeScreen />
      break
    case 'event-form':
      body = <EventFormScreen eventId={screen.eventId} />
      break
    case 'event':
      body = <EventScreen eventId={screen.eventId} />
      break
    case 'expense-form':
      body = <ExpenseFormScreen eventId={screen.eventId} />
      break
    case 'receipt':
      body = <ReceiptScreen eventId={screen.eventId} />
      break
    case 'split':
      body = <SplitScreen eventId={screen.eventId} />
      break
    case 'expense':
      body = <ExpenseDetailScreen eventId={screen.eventId} expenseId={screen.expenseId} />
      break
    case 'share':
      body = <ShareScreen eventId={screen.eventId} />
      break
    case 'guest':
      body = <GuestScreen eventId={screen.eventId} />
      break
    case 'pay':
      body = <PayScreen eventId={screen.eventId} fromId={screen.fromId} toId={screen.toId} />
      break
    case 'external':
      body = <ExternalPayScreen eventId={screen.eventId} fromId={screen.fromId} toId={screen.toId} provider={screen.provider} />
      break
    case 'pass':
      body = <QuarterPassScreen />
      break
    case 'gallery':
      body = <GalleryScreen />
      break
    default:
      body = <HomeScreen />
  }

  return (
    <div className={panelHidden ? 'stage stage-solo' : 'stage'}>
      <PrototypePanel
        hidden={panelHidden}
        onToggle={() => setPanelHidden((value) => !value)}
        look={look}
        onLook={setLook}
        scale={scale}
        onScale={setScale}
      />
      <main className="stage-main">
        <div className={scale === 1 ? 'phone-slot' : 'phone-slot is-scaled'} style={{ ['--phone-scale' as string]: String(scale) }}>
          <div className="phone" id="tally-phone">
          <div className="statusbar" aria-hidden="true">
            <span>9:41</span>
            <span className="statusbar-icons">
              <IconSignal />
              <IconBattery />
            </span>
          </div>
          <div className="phone-view" key={`${screen.name}-${tally.viewerId}`}>
            {body}
          </div>
          <div className="home-indicator" aria-hidden="true">
            <span />
          </div>
          {tally.toast && (
            <div className="toast" role="status">
              {tally.toast}
            </div>
          )}
          {tally.confirm && (
            <Dialog
              open
              title={tally.confirm.title}
              confirmLabel={tally.confirm.confirmLabel}
              danger={tally.confirm.danger}
              onConfirm={tally.confirm.onConfirm}
              onClose={tally.closeConfirm}
            >
              {tally.confirm.body}
            </Dialog>
          )}
          </div>
        </div>
        <p className="stage-caption">
          <IconTally size={16} /> Tally · a quarter abroad
        </p>
      </main>
    </div>
  )
}

export function App() {
  return (
    <TallyProvider>
      <Stage />
    </TallyProvider>
  )
}
