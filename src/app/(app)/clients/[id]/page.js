import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { can, allowedPathways } from '@/lib/access';
import { getClient, getAssignments, getTherapists } from '@/lib/services/clientService';
import { listRecords, getContactAppointments, getTherapistNames, therapistNamer } from '@/lib/services/clinicalService';
import ClientDetail from '@/components/clients/ClientDetail';
import AppointmentsTab from '@/components/clinical/AppointmentsTab';
import RecordsTable from '@/components/clinical/RecordsTable';
import BackLink from '@/components/ui/BackLink';
import { KIND_BY_TAB } from '@/components/clinical/recordKinds';
import { friendlyError } from '@/lib/api/errors';
import ClientCases from '@/components/cases/ClientCases';
import ClientInvoices from '@/components/billing/ClientInvoices';

export default async function ClientDetailPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await getSession();
  const canAssign = can(session.roles, 'assignments');
  const canClinical = can(session.roles, 'clinical');
  const canInvoices = can(session.roles, 'invoices');
  const canConsult = can(session.roles, 'consultations'); // specialists and fellows do therapy only

  // Tabs this role may see; managers never get (or fetch) the clinical ones or invoices.
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'appointments', label: 'Appointments' },
    ...(canClinical
      ? [...(canConsult ? [{ id: 'consultations', label: 'Consultations' }] : []), { id: 'assessments', label: 'Assessments' }, { id: 'sessions', label: 'Sessions' }]
      : []),
    ...(canInvoices ? [{ id: 'invoices', label: 'Invoices' }] : []),
  ];
  const first = (v) => (Array.isArray(v) ? v[0] : v);
  const caseId = canClinical ? first(sp?.case) : undefined;
  const openNew = canClinical && first(sp?.new) === '1';
  const appointmentId = canClinical ? first(sp?.appointment) : undefined;
  let tab = first(sp?.tab);

  let appointmentsError = '';
  const [clientResult, assignments, therapists, appointments] = await Promise.all([
    getClient(id).then((c) => ({ client: c }), (e) => ({ error: friendlyError(e) })),
    getAssignments(id).catch(() => []),
    canAssign ? getTherapists().catch(() => []) : null,
    tab === 'appointments' || appointmentId
      ? getContactAppointments(id).catch((e) => {
          appointmentsError = e?.message || 'Could not load appointments.';
          return null;
        })
      : null,
  ]);
  const { client, error: clientError } = clientResult;
  if (clientError) {
    return (
      <div className="p-4 sm:p-6">
        <BackLink href="/clients">Clients</BackLink>
        <div role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Couldn&apos;t load this client.</p>
          <p className="mt-1">{clientError}</p>
          <Link href={`/clients/${encodeURIComponent(id)}`} className="mt-2 inline-block font-medium underline">Try again</Link>
        </div>
      </div>
    );
  }
  if (!client) notFound();
  if (!canClinical) client.clinicianRecommendations = '';

  // Old URL contracts (?tab=…&case=…&new=1 and ?appointment=…) now live on the new-record page.
  const appointment = appointmentId ? appointments?.find((a) => a.id === appointmentId) : undefined;
  if (canClinical && (appointmentId || (openNew && KIND_BY_TAB[tab]))) {
    let target = KIND_BY_TAB[tab] ? tab : null;
    if (!target) {
      // Guess the record type from the appointment type when the link names none.
      const t = String(appointment?.appointment_type ?? '').toLowerCase();
      target = t.includes('assess') ? 'assessments' : t.includes('consult') ? 'consultations' : 'sessions';
    }
    const qs = new URLSearchParams();
    if (caseId) qs.set('case', caseId);
    if (appointmentId) qs.set('appointment', appointmentId);
    redirect(`/clients/${encodeURIComponent(id)}/${target}/new${qs.size ? `?${qs}` : ''}`);
  }
  if (!tabs.some((t) => t.id === tab)) tab = 'overview';

  let panel = null;
  if (KIND_BY_TAB[tab]) {
    const kind = KIND_BY_TAB[tab];
    let loadError = null;
    let records = [];
    try {
      records = await listRecords(kind, id);
    } catch (e) {
      if (e?.status === 404) notFound(); // a therapist's client that isn't theirs does not exist to them
      loadError = friendlyError(e);
    }
    const names = await getTherapistNames(session, id);
    const nameOf = therapistNamer(session, names.all);
    panel = loadError ? (
      <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
        <p className="font-medium">Couldn&apos;t load the {tab}.</p>
        <p className="mt-1">{loadError}</p>
        <Link href={`/clients/${id}?tab=${tab}`} className="mt-2 inline-block font-medium underline">Try again</Link>
      </div>
    ) : (
      <RecordsTable key={tab} kind={kind} contactId={id} records={records} nameOf={nameOf} />
    );
  } else if (tab === 'appointments') {
    panel = <AppointmentsTab contactId={id} appointments={appointments ?? []} canRecord={canClinical} error={appointmentsError} />;
  } else if (tab === 'invoices') {
    panel = <ClientInvoices contactId={id} />;
  }

  return (
    <ClientDetail backLink={<BackLink href="/clients">Clients</BackLink>} key={client.id} client={client} assignments={assignments} therapists={therapists}
      user={session} tabs={tabs} activeTab={tab ?? 'overview'} panel={panel}
      casesSection={tab === 'overview' || !tab ? <ClientCases contactId={id} canManage={can(session.roles, 'casesOpen')} pathways={allowedPathways(session.roles)} /> : null} />
  );
}
