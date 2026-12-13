import { Loader2 } from 'lucide-react';
import { Slot } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variantClasses: Record<ButtonVariant, string> = {
  // Ink text on coral: white on coral fails AA.
  primary: 'bg-coral text-ink hover:not-disabled:brightness-[0.94]',
  secondary: 'bg-paper-raised border border-ink text-ink hover:not-disabled:bg-paper-sunken',
  ghost: 'text-ink hover:not-disabled:bg-paper-sunken',
  danger: 'bg-danger text-paper-raised hover:not-disabled:brightness-[0.94]',
};

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  /** Shows a spinner and `loadingText`, and disables the button. */
  loading?: boolean;
  loadingText?: ReactNode;
  /** Renders the child (e.g. a Link) with button styles instead of a <button>. */
  asChild?: boolean;
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingText,
  asChild = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn(
    'inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 font-semibold whitespace-nowrap',
    'transition-[filter,background-color] duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
    'disabled:cursor-not-allowed disabled:opacity-50',
    variantClasses[variant],
    className,
  );

  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
      {loading ? (loadingText ?? children) : children}
    </button>
  );
}
