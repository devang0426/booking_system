import { Toaster as Sonner } from 'sonner';

import { MD_UP, useMediaQuery } from '../../lib/use-media-query';

/** Toasts at the bottom on mobile and the top right on desktop. */
export function Toaster() {
  const isDesktop = useMediaQuery(MD_UP);

  return (
    <Sonner
      position={isDesktop ? 'top-right' : 'bottom-center'}
      toastOptions={{
        classNames: {
          toast: 'bg-paper-raised! border-line! text-ink! font-sans! rounded-lg!',
          description: 'text-ink-muted!',
          success: '[&_[data-icon]]:text-success!',
          error: '[&_[data-icon]]:text-danger!',
        },
      }}
    />
  );
}
