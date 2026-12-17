'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import Link from 'next/link';
import Avatar from '@/components/ui/Avatar';
import TutorialToggle from '@/components/tutorial/TutorialToggle';
import { ROLE_LABELS, can } from '@/lib/access';
import { logout } from '@/lib/auth';
import { TOGGLE_ANCHOR } from '@/lib/tour';

const menuItem =
  'flex items-center gap-3 px-3 py-2 rounded-lg mx-1 w-[calc(100%-8px)] text-sm font-medium text-ink/80 hover:bg-lilac-soft/60 transition-colors';

export default function Topbar({ title, user, onMenuToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click or Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className="h-14 bg-mist/80 backdrop-blur-sm border-b border-lilac/30 flex items-center px-5 gap-4 flex-shrink-0 z-10">
      {/* Mobile menu toggle */}
      <button
        onClick={onMenuToggle}
        className="lg:hidden p-1.5 rounded-lg text-ink/60 hover:text-ink hover:bg-lilac-soft transition-colors"
        aria-label="Toggle menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Page title */}
      <p className="text-sm font-semibold text-ink/80 tracking-wide">
        {title}
      </p>

      <div className="flex-1" />

      {can(user?.roles ?? [], 'calendar') && (
        <Link
          href="/calendar"
          data-tour="calendar"
          aria-label="Calendar"
          title="Calendar"
          className="p-2 rounded-lg text-ink/60 hover:text-ink hover:bg-lilac-soft/60 transition-colors"
        >
          <CalendarDays className="w-5 h-5" />
        </Link>
      )}

      {/* Profile menu */}
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Profile menu"
          data-tour={TOGGLE_ANCHOR}
          className="flex items-center gap-2.5 rounded-lg p-1 -m-1 hover:bg-lilac-soft/60 transition-colors"
        >
          <Avatar name={user?.name ?? 'Admin'} size="sm" />
          <div className="hidden sm:block text-left">
            <p className="text-xs font-medium text-ink leading-tight">{user?.name}</p>
            <p className="text-xs text-plum-muted leading-tight">{ROLE_LABELS[user?.role]}</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-ink/70" />
        </button>

        {open && (
          <div role="menu" className="absolute right-0 top-full mt-2 w-56 py-1.5 bg-white rounded-xl border border-lilac/30 shadow-lg z-30">
            <Link href="/settings" role="menuitem" onClick={() => setOpen(false)} className={menuItem}>
              <Settings className="w-4 h-4" /> Account settings
            </Link>
            <TutorialToggle />
            <form action={logout}>
              <button type="submit" role="menuitem" className={`${menuItem} hover:text-red-700`}>
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}
