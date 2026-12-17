import RecordDetailPage from '@/components/clinical/RecordDetailPage';

export const metadata = { title: 'Edit consultation' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <RecordDetailPage kind="consultation" recordId={id} sp={await searchParams} editing />;
}
