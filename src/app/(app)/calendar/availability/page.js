import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { requireArea } from '@/lib/guard';
import { can, isClinician } from '@/lib/access';
import { getAllBlocks, getAvailability } from '@/lib/services/scheduleService';
import AvailabilityManager from '@/components/calendar/AvailabilityManager';
import LoadError from '@/components/ui/LoadError';
import { addDays, todayIst, toIsoWithOffset } from '@/lib/utils';

const WINDOW_DAYS = 45;

export default async function AvailabilityPage() {
  const session = await requireArea('calendar');
  const today = todayIst();
  const start = toIsoWithOffset(today, '00:00');
  const end = toIsoWithOffset(addDays(today, WINDOW_DAYS), '00:00');
  const isOps = can(session.roles, 'assignments');
  const isTherapist = isClinician(session.roles);

  let blocks;
  try {
    blocks = await getAllBlocks(start, end);
  } catch (err) {
    return (
      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        <LoadError error={err} href="/calendar/availability" what="blocked time" />
      </div>
    );
  }
  // Bookings only exist for therapists; managers and admins have no calendar of their own.
  const mine = isTherapist ? await getAvailability(session.id, start, end).catch(() => null) : null;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="max-w-5xl mx-auto w-full">
        <Link href="/calendar" className="inline-flex items-center gap-1 text-sm text-plum hover:underline mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to calendar
        </Link>
        <h2 className="t-page-title mb-1">Availability</h2>
        <p className="text-sm text-plum-muted mb-6">Block your own time. {isOps ? 'You can see everyone\u2019s blocked time.' : 'Only your own blocked time is shown.'} All times are IST.</p>
        <AvailabilityManager blocks={blocks} busy={mine?.busy ?? null} windowDays={WINDOW_DAYS} />
      </div>
    </div>
  );
}
