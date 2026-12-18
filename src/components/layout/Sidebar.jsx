'use client';

import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Package,
  UserPlus,
  Workflow,
  Receipt,
  ChevronRight,
  MessageSquareText,
  ClipboardList,
  Activity,
  ListChecks,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { can } from '@/lib/access';

// `area` ties each item to lib/access.js; items (and empty sections) the role can't use are hidden.
const NAV = [
  { type: 'item', href: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true, area: 'dashboard' },
  { type: 'item', href: '/tasks', label: 'Tasks', icon: ListChecks, area: 'tasks' },
  { type: 'section', label: 'CRM' },
  { type: 'item', href: '/leads', label: 'Leads', icon: UserPlus, area: 'leads' },
  { type: 'item', href: '/cases', label: 'Cases', icon: Workflow, area: 'cases' },
  { type: 'item', href: '/clients', label: 'Clients', icon: Users, area: 'clients' },
  { type: 'section', label: 'CLINICAL' },
  { type: 'item', href: '/consultations', label: 'Consultations', icon: MessageSquareText, area: 'consultations' },
  { type: 'item', href: '/assessments', label: 'Assessments', icon: ClipboardList, area: 'assessments' },
  { type: 'item', href: '/sessions', label: 'Sessions', icon: Activity, area: 'clinical' },
  { type: 'section', label: 'SALES' },
  { type: 'item', href: '/orders', label: 'Orders', icon: ShoppingBag, area: 'orders' },
  { type: 'item', href: '/products', label: 'Products', icon: Package, area: 'products' },
  { type: 'item', href: '/invoices', label: 'Invoices', icon: Receipt, area: 'invoices' },
];

function visibleNav(roles) {
  const items = NAV.filter((n) => n.type === 'section' || can(roles, n.area));
  // Drop a section heading when no item follows it before the next heading.
  return items.filter((n, i) => n.type !== 'section' || (items[i + 1] && items[i + 1].type === 'item'));
}

function NavItem({ item, collapsed }) {
  const pathname = usePathname();
  const isActive = item.exact
    ? pathname === item.href
    : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      data-tour={item.area}
      className={cn(
        'relative flex items-center gap-3 px-3 py-2.5 rounded-lg mx-2 transition-colors duration-150',
        'group',
        isActive
          ? 'bg-mist/10 text-mist'
          : 'text-mist/60 hover:text-mist hover:bg-mist/5'
      )}
    >
      {isActive && (
        <motion.div
          layoutId="sidebar-active"
          className="absolute left-0 top-1 bottom-1 w-0.5 bg-brand-soft rounded-full"
          transition={{ duration: 0.2, ease: 'easeOut' }}
        />
      )}
      <Icon className={cn('w-5 h-5 flex-shrink-0', collapsed ? 'mx-auto' : '')} />
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.2 }}
            className="text-sm font-medium whitespace-nowrap overflow-hidden"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}

export default function Sidebar({ collapsed, onToggle, roles }) {
  const nav = visibleNav(roles);
  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 224 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="h-screen bg-plum flex flex-col overflow-hidden flex-shrink-0 border-r border-brand/30 relative z-10"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-brand/20 flex-shrink-0">
        <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
          <Image src="/selves-and-spaces-mark.webp" alt="Selves & Spaces" width={28} height={28} className="rounded-full" />
        </div>
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="ml-3 overflow-hidden"
            >
              <p className="text-mist font-serif text-sm font-semibold leading-tight whitespace-nowrap">
                Selves &amp; Spaces
              </p>
              <p className="text-mist/60 text-xs whitespace-nowrap">Staff Portal</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden">
        {nav.map((item, i) => {
          if (item.type === 'section') {
            return (
              <AnimatePresence key={`section-${i}`} initial={false}>
                {!collapsed && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="px-5 pt-4 pb-1 text-xs font-semibold text-mist/60 tracking-widest uppercase"
                  >
                    {item.label}
                  </motion.p>
                )}
              </AnimatePresence>
            );
          }
          return <NavItem key={item.href} item={item} collapsed={collapsed} />;
        })}
      </nav>

      {/* Collapse */}
      <div className="border-t border-brand/20 py-3 space-y-1">
        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-lg mx-2 w-[calc(100%-16px)]',
            'text-mist/60 hover:text-mist hover:bg-mist/5 transition-colors duration-150'
          )}
        >
          <motion.div
            animate={{ rotate: collapsed ? 0 : 180 }}
            transition={{ duration: 0.25 }}
            className={collapsed ? 'mx-auto' : ''}
          >
            <ChevronRight className="w-5 h-5" />
          </motion.div>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
                className="text-sm whitespace-nowrap overflow-hidden"
              >
                Collapse
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
