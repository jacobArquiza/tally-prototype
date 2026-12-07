import type { PayStatus } from '../types'

const LABEL: Record<PayStatus, string> = {
  outstanding: 'Outstanding',
  reported: 'Reported paid',
  settled: 'Settled',
}

export function StatusPill({ status }: { status: PayStatus }) {
  return <span className={`pill pill-${status}`}>{LABEL[status]}</span>
}

export function SettleProgress({ done, total }: { done: number; total: number }) {
  const ratio = total === 0 ? 0 : done / total
  return (
    <div className="progress-block">
      <div className="between">
        <span className="section-label">Settlement</span>
        <span className="muted">
          {done} of {total} settled
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  )
}
