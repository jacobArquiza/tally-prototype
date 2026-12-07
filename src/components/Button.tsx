import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../lib/money'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  full?: boolean
  children: ReactNode
}

export function Button({ variant = 'primary', full, className, type = 'button', children, ...props }: Props) {
  return (
    <button type={type} className={cx('btn', `btn-${variant}`, full && 'btn-full', className)} {...props}>
      {children}
    </button>
  )
}
