import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cx } from './styles'

/** A button that opens a small panel (menus, status details). Closes on Escape, on a click
 *  outside and when something inside asks it to. */
export function Popover({
  trigger,
  label,
  children,
  align = 'end',
  className,
  triggerClassName,
}: {
  trigger: ReactNode
  label: string
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
  className?: string
  triggerClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={id}
          className={cx(
            'absolute top-full z-40 mt-2 min-w-56 animate-pop-in rounded-xl border border-line bg-surface p-1.5 shadow-pop',
            align === 'end' ? 'inset-e-0' : 'inset-s-0',
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
