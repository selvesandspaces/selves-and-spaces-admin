import AllRecordsPage from '@/components/clinical/AllRecordsPage';

export const metadata = { title: 'Consultations' };

export default function Page() {
  return <AllRecordsPage kind="consultation" basePath="/consultations" />;
}
