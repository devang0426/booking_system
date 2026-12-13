import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { fade, spring } from '../../lib/motion';
import { MD_UP, useMediaQuery } from '../../lib/use-media-query';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
};

// A centered panel scales up from 0.96; on mobile a bottom sheet slides up instead.
const panelMotion = {
  centered: { hidden: { opacity: 0, scale: 0.96 }, shown: { opacity: 1, scale: 1 } },
  sheet: { hidden: { y: '100%' }, shown: { y: 0 } },
};

/**
 * A radix Dialog with our styles and enter and exit animations. It is controlled: the parent
 * owns `open`, so AnimatePresence can keep the panel mounted while it animates out.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: DialogProps) {
  const isDesktop = useMediaQuery(MD_UP);
  const panel = isDesktop ? panelMotion.centered : panelMotion.sheet;

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount key="dialog">
            <RadixDialog.Overlay forceMount asChild>
              <motion.div
                className="fixed inset-0 z-40 bg-ink/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              />
            </RadixDialog.Overlay>

            {/* Without a description, radix wants aria-describedby set to undefined explicitly. */}
            <RadixDialog.Content
              forceMount
              asChild
              {...(description ? {} : { 'aria-describedby': undefined })}
            >
              <motion.div
                className={cn(
                  'fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-xl border border-line bg-paper-raised p-5',
                  'md:inset-x-auto md:bottom-auto md:top-1/2 md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:p-6',
                  'focus-visible:outline-none',
                  className,
                )}
                variants={panel}
                initial="hidden"
                animate="shown"
                exit="hidden"
                transition={isDesktop ? fade : spring}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <RadixDialog.Title className="font-display text-2xl leading-tight font-bold">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="text-sm text-ink-muted">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close
                    aria-label="Close"
                    className="-mt-1 -mr-1 rounded-md p-2 text-ink-muted hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </RadixDialog.Close>
                </div>
                {children}
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}
