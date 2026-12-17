import { getOrders } from '@/lib/services/orderService';
import { getTasks } from '@/lib/services/taskService';
import { getAdminDashboard, getManagerDashboard, getTherapistDashboard } from '@/lib/services/dashboardService';
import { Suspense } from 'react';
import MagicLoader from '@/components/ui/MagicLoader';
import ReportsPanel from '@/components/dashboard/ReportsPanel';
import DashboardClient from '@/components/dashboard/DashboardClient';
import StaffDashboard from '@/components/dashboard/StaffDashboard';
import { isDateKey } from '@/components/calendar/calUtils';
import { getSession } from '@/lib/session';
import { can, isClinician } from '@/lib/access';

export default async function DashboardPage({ searchParams }) {
  const session = await getSession();
  const sp = await searchParams;
  const { tab, from, to } = sp;

  // Each role reads only its own dashboard endpoint. Orders and products are admin-only.
  if (!can(session.roles, 'orders')) {
    const load = isClinician(session.roles) && !can(session.roles, 'orders') ? getTherapistDashboard : getManagerDashboard;
    const [data, tasks] = await Promise.all([load().catch(() => null), getTasks({ scope: 'mine' }).catch(() => [])]);
    return <StaffDashboard user={session} data={data} tasks={tasks} />;
  }

  // The Reports tab only needs the report, so it skips the orders/tasks/dashboard fetches (each report switch
  // is a new request). Switching back to another tab then navigates, which loads them (`lite`).
  if (tab === 'reports' && can(session.roles, 'reports')) {
    const key = `${sp.report ?? ''}|${sp.from ?? ''}|${sp.to ?? ''}|${sp.therapist ?? ''}`;
    const reports = (
      <Suspense key={key} fallback={<MagicLoader />}>
        <ReportsPanel params={sp} />
      </Suspense>
    );
    return <DashboardClient key="reports" orders={[]} tasks={[]} crm={null} initialTab="reports" reports={reports} lite />;
  }

  const [orders, tasks, crm] = await Promise.all([
    getOrders(),
    getTasks({ scope: 'all' }).catch(() => []),
    // A dashboard outage (or a bad date range) shouldn't take the whole page down; the CRM tab shows its own message.
    getAdminDashboard({
      dateFrom: isDateKey(from) ? from : undefined,
      dateTo: isDateKey(to) ? to : undefined,
    }).catch(() => null),
  ]);

  return <DashboardClient key="dashboard" orders={orders} tasks={tasks} crm={crm} initialTab={tab} />;
}
