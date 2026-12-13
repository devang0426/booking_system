import { motion } from 'motion/react';
import { Outlet, useLocation } from 'react-router';

import { fade } from '../../lib/motion';
import { NavBar } from './NavBar';

/** The nav bar over the current page. Each page fades in when the route changes. */
export function AppShell() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-dvh">
      <NavBar />
      <motion.main
        key={pathname}
        className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={fade}
      >
        <Outlet />
      </motion.main>
    </div>
  );
}
