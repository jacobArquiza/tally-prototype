import { useEffect, useRef } from 'react'
import { CURRENCIES } from '../data/rates'
import { cx } from '../lib/money'
import { useTally } from '../state/TallyContext'
import type { CurrencyCode } from '../types'
import { IconStar } from './Icons'

export function CurrencySelector({
  value,
  onChange,
  label = 'See amounts in',
  hint,
}: {
  value: CurrencyCode
  onChange: (currency: CurrencyCode) => void
  label?: string
  hint?: string
}) {
  const tally = useTally()
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef({ down: false, x: 0, left: 0, moved: false })

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const ordered = [...CURRENCIES].sort((a, b) => {
    const af = tally.favorites.includes(a.code) ? 0 : 1
    const bf = tally.favorites.includes(b.code) ? 0 : 1
    return af - bf || CURRENCIES.indexOf(a) - CURRENCIES.indexOf(b)
  })

  return (
    <div className="currency-block">
      <span className="field-label" id="currency-label">
        {label}
      </span>
      {hint && <p className="currency-hint">{hint}</p>}
      <div
        className="currency-scroll"
        role="radiogroup"
        aria-labelledby="currency-label"
        ref={scroller}
        onPointerDown={(event) => {
          const el = scroller.current
          if (!el) return
          drag.current = { down: true, x: event.clientX, left: el.scrollLeft, moved: false }
        }}
        onPointerMove={(event) => {
          const el = scroller.current
          if (!el || !drag.current.down) return
          const dx = event.clientX - drag.current.x
          if (Math.abs(dx) > 5) drag.current.moved = true
          el.scrollLeft = drag.current.left - dx
        }}
        onPointerUp={() => {
          drag.current.down = false
        }}
        onPointerLeave={() => {
          drag.current.down = false
        }}
        onClickCapture={(event) => {
          if (!drag.current.moved) return
          event.preventDefault()
          event.stopPropagation()
          drag.current.moved = false
        }}
      >
        {ordered.map((currency) => {
          const selected = currency.code === value
          const starred = tally.favorites.includes(currency.code)
          return (
            <div key={currency.code} className={cx('currency-pill', selected && 'is-selected', starred && 'is-starred')}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                className="currency-pill-main"
                onClick={() => onChange(currency.code)}
              >
                <strong>{currency.code}</strong>
                <span>{currency.name}</span>
              </button>
              <button
                type="button"
                className={cx('star-btn', starred && 'is-on')}
                aria-pressed={starred}
                aria-label={starred ? `Remove ${currency.name} from favorites` : `Star ${currency.name}`}
                onClick={() => tally.toggleFavorite(currency.code)}
              >
                <IconStar filled={starred} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
