import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

import { cx } from './styles'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary: 'border border-brand bg-brand text-on-brand hover:border-brand-hover hover:bg-brand-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-ink-3',
  danger: 'border border-bad-fill bg-bad-fill text-white hover:brightness-110',
  ghost: 'text-ink-2 hover:bg-surface-3 hover:text-ink',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 gap-1.5 px-3.5 text-[13px]',
  md: 'h-11 gap-2 px-[18px] text-sm',
  lg: 'h-13 gap-2.5 px-6 text-base',
}

function classes(variant: Variant, size: Size, className = '') {
  return cx(
    'inline-flex shrink-0 items-center justify-center rounded-full font-bold whitespace-nowrap transition-[background-color,border-color,color,filter] select-none disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    className,
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  /** An icon before the label. */
  icon?: ReactNode
  /** Shows a spinner and disables the button while an action runs. */
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classes(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

/** A round button holding only an icon; `label` is its accessible name and tooltip. */
export function IconButton({
  label,
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}: Omit<ButtonProps, 'icon' | 'aria-label'> & { label: string }) {
  return (
    <Button
      variant={variant}
      size={size}
      aria-label={label}
      title={label}
      className={cx(size === 'sm' ? 'w-9' : 'w-11', 'px-0! [&>svg]:shrink-0', className)}
      {...props}
    >
      {children}
    </Button>
  )
}

/** A router link that looks like a button. */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...props
}: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return (
    <Link className={classes(variant, size, className)} {...props}>
      {icon}
      {children}
    </Link>
  )
}
