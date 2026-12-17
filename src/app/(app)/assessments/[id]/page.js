import AssessmentOverview from '@/components/clinical/AssessmentOverview';

export const metadata = { title: 'Assessment' };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  return <AssessmentOverview recordId={id} sp={await searchParams} />;
}
