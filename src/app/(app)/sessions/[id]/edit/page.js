import RecordDetailPage from '@/components/clinical/RecordDetailPage';

export const metadata = { title: 'Edit session' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <RecordDetailPage kind="session" recordId={id} sp={await searchParams} editing />;
}
