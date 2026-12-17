import AllRecordsPage from '@/components/clinical/AllRecordsPage';

export const metadata = { title: 'Assessments' };

export default function Page() {
  return <AllRecordsPage kind="assessment" basePath="/assessments" />;
}
