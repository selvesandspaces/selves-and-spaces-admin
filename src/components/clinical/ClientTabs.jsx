'use client';

import { usePathname, useRouter } from 'next/navigation';
import Tabs from '@/components/ui/Tabs';

// Tab bar for the client page. The active tab lives in ?tab= so it survives reloads and links; the
// server page renders (and fetches) only the active panel, passed as children.
export default function ClientTabs({ tabs, active, children }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div>
      <div className="px-4 sm:px-8 mt-6 overflow-x-auto">
        <Tabs tabs={tabs} active={active} className="min-w-max"
          onChange={(id) => router.replace(id === 'overview' ? pathname : `${pathname}?tab=${id}`, { scroll: false })} />
      </div>
      {children}
    </div>
  );
}
