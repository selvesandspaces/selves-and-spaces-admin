'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import RecordForm from './RecordForm';
import { RECORD_KINDS } from './recordKinds';

const COMPLETED_NOTICE = 'Completed. Its appointment is now closed and the coordinator will confirm the recommended next step.';

// The record page body: notices, the "complete and recommend" card, the form inline with a sticky save bar, and
// (sessions) the notes. `record` is null in create mode. `initialNotice` carries a notice across the redirect after create.
export default function RecordEditor({
  kind, contactId, record, userId, isAdmin, appointment, therapists, cases = [], caseId, initialNotice = null, focusKey,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const cfg = RECORD_KINDS[kind];
  const isEdit = !!record;
  const [notice, setNotice] = useState(initialNotice);
  const [busy, setBusy] = useState(false);
  const noticeRef = useRef(null);

  // Move focus to the notice when it appears (e.g. after "Complete" unmounts the finish card).
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  // The ?notice= / ?warning= banner is one-shot: drop the params so a reload doesn't show it again.
  useEffect(() => {
    if (initialNotice) router.replace(pathname, { scroll: false });
  }, [initialNotice, pathname, router]);

  const canWrite = isAdmin || (isEdit && record.therapist_id === userId);
  const readOnly = isEdit && (record.status === 'cancelled' || !canWrite);
  const formId = `record-form-${kind}`;
  const tabHref = isEdit ? `/${cfg.tab}/${record.id}` : `/clients/${contactId}?tab=${cfg.tab}`;

  function saved(data) {
    const justCompleted = kind !== 'session' && data?.status === 'completed' && (!isEdit || record.status !== 'completed');
    if (!isEdit) {
      const text = data?.warning ?? (justCompleted ? COMPLETED_NOTICE : null);
      const qs = data?.warning ? `?warning=${encodeURIComponent(String(data.warning).slice(0, 200))}` : justCompleted ? '?notice=completed' : '';
      router.replace(data?.id ? `/${cfg.tab}/${data.id}${qs}` : tabHref);
      if (!data?.id) setNotice(text);
      return;
    }
    // Saving closes the form: back to the record's page, which shows the saved values and a banner.
    const qs = data?.warning
      ? `?warning=${encodeURIComponent(String(data.warning).slice(0, 200))}`
      : justCompleted ? (kind === 'assessment' ? '?notice=stage-completed' : '?notice=completed') : '?notice=saved';
    router.push(`/${cfg.tab}/${record.id}${qs}`);
  }

  return (
    <div className="space-y-5">
      {notice && (
        <p ref={noticeRef} tabIndex={-1} role="status" className="text-sm text-plum bg-brand/20 rounded-lg px-3 py-2 focus:outline-none">
          {notice}
        </p>
      )}
      <div className="bg-white rounded-xl border border-lilac/30">
        <div className="p-5">
          <RecordForm key={record ? `${record.id}-${record.updated_at}` : 'new'} formId={formId} kind={kind} contactId={contactId}
            record={record ?? undefined} appointment={isEdit ? undefined : appointment}
            therapists={isAdmin ? therapists ?? [] : null} cases={cases} caseId={isEdit ? undefined : caseId}
            readOnly={readOnly} focusKey={focusKey} onSaved={saved} onBusy={setBusy} onConflict={() => router.refresh()} />
        </div>
        <div className="sticky bottom-0 flex items-center justify-end gap-2 rounded-b-xl border-t border-lilac/30 bg-white/95 backdrop-blur px-5 py-3">
          <Link href={tabHref} className="px-4 py-2 text-sm font-medium rounded-lg text-plum hover:bg-lilac-soft/60">{readOnly ? 'Close' : 'Cancel'}</Link>
          {!readOnly && (
            <Button type="submit" form={formId} disabled={busy}>
              {busy ? 'Saving…' : isEdit ? 'Save changes' : `Create ${cfg.title.toLowerCase()}`}
            </Button>
          )}
        </div>
      </div>

    </div>
  );
}
