import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getClient } from '@/lib/services/clientService';
import { getContactAppointments, getTherapistNames } from '@/lib/services/clinicalService';
import { getCases } from '@/lib/services/caseService';
import { friendlyError } from '@/lib/api/errors';
import BackLink from '@/components/ui/BackLink';
import RecordEditor from '@/components/clinical/RecordEditor';
import { KIND_BY_TAB, RECORD_KINDS, AREA_OF } from '@/components/clinical/recordKinds';

export const metadata = { title: 'New clinical record' };

const first = (v) => (Array.isArray(v) ? v[0] : v);

export default async function NewRecordPage({ params, searchParams }) {
  const { id, kind: tab } = await params;
  const sp = await searchParams;
  const kind = KIND_BY_TAB[tab];
  if (!kind) notFound();
  const session = await requireArea(AREA_OF[kind]);
  const cfg = RECORD_KINDS[kind];
  const caseId = first(sp?.case) || undefined;
  const appointmentId = first(sp?.appointment) || undefined;

  let client;
  try {
    client = await getClient(id);
  } catch (e) {
    if (e?.status === 404) notFound();
    return (
      <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-4">
        <BackLink href={`/clients/${id}?tab=${tab}`}>{cfg.plural}</BackLink>
        <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Couldn&apos;t open the form.</p>
          <p className="mt-1">{friendlyError(e)}</p>
          <Link href={`/clients/${id}/${tab}/new`} className="mt-2 inline-block font-medium underline">Try again</Link>
        </div>
      </div>
    );
  }
  if (!client) notFound();

  const [cases, names, appointments] = await Promise.all([
    getCases({ contactId: id }).catch(() => []),
    getTherapistNames(session, id),
    appointmentId ? getContactAppointments(id).catch(() => null) : null,
  ]);
  const appointment = appointmentId ? appointments?.find((a) => a.id === appointmentId) : undefined;

  return (
    <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-5">
      <BackLink href={`/clients/${id}?tab=${tab}`}>{cfg.plural}</BackLink>
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="t-page-title">New {cfg.title.toLowerCase()}</h1>
        </div>
        <p className="mt-1 text-sm text-plum-muted">{client.name}</p>
      </header>
      <RecordEditor kind={kind} contactId={id} record={null} userId={session.id}
        isAdmin={session.roles.includes('admin')} appointment={appointment}
        therapists={names.options} cases={cases} caseId={caseId} />
    </div>
  );
}
