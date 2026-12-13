import { LogOut, Menu, Ticket, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router';

import { useAuth } from '../../auth/useAuth';
import { cn } from '../../lib/cn';
import { fade } from '../../lib/motion';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

type NavItem = { to: string; label: string };

const userLinks: NavItem[] = [
  { to: '/', label: 'Events' },
  { to: '/bookings', label: 'My Bookings' },
];

const adminLink: NavItem = { to: '/admin/events', label: 'Admin' };

const linkClasses = cn(
  'rounded-md px-3 py-2 font-medium text-ink-muted transition-colors hover:text-ink',
  'aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-coral aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
);

/** The top bar: wordmark, page links (Admin only for admins), the user's name and Log out. */
export function NavBar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = user?.role === 'admin' ? [...userLinks, adminLink] : userLinks;
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper-raised">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8"
      >
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Ticket className="h-5 w-5 -rotate-12 text-coral-ink" aria-hidden />
          <span className="font-display text-2xl font-extrabold tracking-wide uppercase">
            Admit One
          </span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end className={linkClasses}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <span className="flex items-center gap-2 text-sm text-ink-muted">
            {user?.name}
            {user?.role === 'admin' && <Badge tone="warning">Admin</Badge>}
          </span>
          <Button variant="ghost" className="px-3" onClick={logout}>
            <LogOut className="h-5 w-5" aria-hidden />
            Log out
          </Button>
        </div>

        <button
          type="button"
          className="rounded-md p-2 hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden />
          ) : (
            <Menu className="h-5 w-5" aria-hidden />
          )}
        </button>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="border-t border-line bg-paper-raised px-4 pt-2 pb-4 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            <ul className="flex flex-col">
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end
                    className={cn(linkClasses, 'block')}
                    onClick={closeMenu}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
              <span className="flex items-center gap-2 text-sm text-ink-muted">
                {user?.name}
                {user?.role === 'admin' && <Badge tone="warning">Admin</Badge>}
              </span>
              <Button variant="ghost" className="px-3" onClick={logout}>
                <LogOut className="h-5 w-5" aria-hidden />
                Log out
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
