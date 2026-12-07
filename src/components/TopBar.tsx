import type { ReactNode } from 'react'
import { IconBack } from './Icons'

export function TopBar({
  title,
  onBack,
  action,
}: {
  title?: string
  onBack?: () => void
  action?: ReactNode
}) {
  return (
    <header className="topbar">
      {onBack ? (
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
          <IconBack />
        </button>
      ) : (
        <span className="icon-btn icon-spacer" />
      )}
      <h1 tabIndex={-1}>{title}</h1>
      {action ?? <span className="icon-btn icon-spacer" />}
    </header>
  )
}
