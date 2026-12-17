import { notFound, redirect } from 'next/navigation';
import { KIND_BY_TAB } from '@/components/clinical/recordKinds';

// Old address of a record; records now live at /consultations/[id], /assessments/[id], /sessions/[id].
export default async function RecordRedirect({ params, searchParams }) {
  const { kind: tab, recordId } = await params;
  if (!KIND_BY_TAB[tab]) notFound();
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string')).toString();
  redirect(`/${tab}/${encodeURIComponent(recordId)}${qs ? `?${qs}` : ''}`);
}
