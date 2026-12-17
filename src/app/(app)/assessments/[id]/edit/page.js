import RecordDetailPage from '@/components/clinical/RecordDetailPage';

export const metadata = { title: 'Edit assessment' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <RecordDetailPage kind="assessment" recordId={id} sp={await searchParams} editing />;
}
