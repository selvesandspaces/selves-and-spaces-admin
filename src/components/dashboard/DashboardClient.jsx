'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Tabs from '@/components/ui/Tabs';
import OverviewTab from './OverviewTab';
import MagicLoader from '@/components/ui/MagicLoader';

// Overview is the landing view, so it stays eager; the other tabs load when first opened.
const OrdersTab = dynamic(() => import('./OrdersTab'), { loading: () => <MagicLoader /> });
const CrmTab = dynamic(() => import('./CrmTab'), { loading: () => <MagicLoader /> });

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'orders', label: 'Orders' },
  { id: 'crm', label: 'CRM' },
  { id: 'reports', label: 'Reports' },
];

export default function DashboardClient({ orders, tasks = [], crm, initialTab = 'overview', reports = null, lite = false }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState(TABS.some((t) => t.id === initialTab) ? initialTab : 'overview');

  function changeTab(id) {
    // Reports are fetched on the server for the range chosen, so that tab is a real navigation; so is leaving
    // it for another tab, because the page then loads without that tab's data (`lite`). The loader shows meanwhile.
    if (id === 'reports' || lite) {
      if (id === tab) return;
      return startTransition(() => router.push(id === 'reports' ? '/?tab=reports' : id === 'overview' ? '/' : `/?tab=${id}`));
    }
    setTab(id);
    // Keep the tab in the URL so it survives a refresh and can be linked to, without a navigation.
    // The chosen date range travels with it.
    const next = new URLSearchParams();
    if (id !== 'overview') next.set('tab', id);
    const current = new URLSearchParams(window.location.search);
    for (const k of ['from', 'to']) if (current.get(k)) next.set(k, current.get(k));
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
  }

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div>
        <h2 className="t-page-title">Dashboard</h2>
        <p className="text-sm text-plum-muted mt-0.5">
          Welcome back — here&apos;s how things are going.
        </p>
      </div>

      <Tabs tabs={TABS} active={tab} onChange={changeTab} />

      {pending && <MagicLoader />}
      {!pending && tab === 'overview' && <OverviewTab data={crm} />}
      {!pending && tab === 'orders' && <OrdersTab orders={orders} />}
      {!pending && tab === 'crm' && <CrmTab data={crm} tasks={tasks} />}
      {!pending && tab === 'reports' && (reports ?? <MagicLoader />)}
    </div>
  );
}
