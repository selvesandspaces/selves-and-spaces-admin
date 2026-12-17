import RecordOverview from '@/components/clinical/RecordOverview';

export const metadata = { title: 'Session' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <RecordOverview kind="session" recordId={id} sp={await searchParams} />;
}
