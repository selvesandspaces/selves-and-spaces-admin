import Link from 'next/link';
import { CalendarPlus, FolderOpen, Receipt } from 'lucide-react';
import { reviewStage } from '@/lib/assessmentPlan';
import { buttonClasses } from '@/components/ui/buttonStyles';

const linkCls =
  'inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg border border-lilac/50 text-plum-muted hover:bg-lilac-soft/50 transition-colors';

const BOOKS = { triaged: 'consultation', consultation_scheduled: 'consultation', assessment: 'assessment', therapy: 'therapy' };
const TABS = { consultation: 'consultations', assessment: 'assessments', therapy: 'sessions' };

// What can be booked now, and why not. Mirrors the API's rules (it still has the last word): the stage must
// match, something paid for must be left (counted from the invoice lines), and assessment stages go in order.
export function bookingState(c) {
  const type = BOOKS[c.stage];
  if (!type) return { type: null };
  const cap = c.entitlements.find((e) => e.category === type);
  if (!cap || cap.paid === 0) return { type, reason: 'Raise an invoice and mark it paid (or waived) before booking.' };
  if (cap.remaining <= 0) return { type, reason: (type === 'assessment' ? 'Every assessment in the plan is booked. Add an assessment to the plan to book another.' : `All ${cap.paid} paid ${type === 'therapy' ? 'therapy sessions' : 'consultations'} are booked. Invoice more to book again.`) };
  if (type === 'assessment' && c.assessmentStage === null) {
    return { type, reason: c.assessmentDone >= reviewStage(c.assessmentCount) ? 'Every assessment, including the review, is done.' : 'Complete the booked assessment before booking the next.' };
  }
  return { type };
}

// Links only (server-compatible). Booking contract: calendar `?book=1&contact&type&case[&therapist]`.
export default function CaseActions({ c, canBook, canClinical, canInvoice }) {
  const { type, reason } = bookingState(c);
  const tab = TABS[BOOKS[c.stage] ?? c.pathway];
  const therapist = c.therapistId ? `&therapist=${c.therapistId}` : '';
  return (
    <div className="space-y-2">
      <div className="flex gap-2 flex-wrap">
        {canBook && type && !reason && (
          <Link href={`/calendar?book=1&contact=${c.contactId}&type=${type}&case=${c.id}${therapist}${type === 'therapy' && c.nextSessionDate ? `&date=${c.nextSessionDate}` : ''}`} className={linkCls}>
            <CalendarPlus className="w-4 h-4" /> Book {type}
          </Link>
        )}
        {canInvoice && type && reason && !(type === 'assessment' && !c.assessmentCoordinatorId) && (
          <Link href={`/invoices/new?contact=${encodeURIComponent(c.contactId)}&case=${encodeURIComponent(c.id)}&step=${type}`}
            className={buttonClasses({ size: 'md' })}>
            <Receipt className="w-4 h-4" /> Create invoice
          </Link>
        )}
        {canClinical && (
          <Link href={`/clients/${c.contactId}?tab=${tab}`} className={linkCls}>
            <FolderOpen className="w-4 h-4" /> Open records
          </Link>
        )}
      </div>
      {canBook && type && reason && <p role="status" className="text-sm text-muted">{type === 'assessment' && !c.assessmentCoordinatorId && c.entitlements.find((e) => e.category === 'assessment')?.paid === 0 ? 'Assign the assessment coordinator, then create the assessment invoice.' : reason}</p>}
    </div>
  );
}
