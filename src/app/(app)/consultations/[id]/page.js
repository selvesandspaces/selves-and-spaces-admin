import RecordOverview from '@/components/clinical/RecordOverview';

export const metadata = { title: 'Consultation' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <RecordOverview kind="consultation" recordId={id} sp={await searchParams} />;
}
