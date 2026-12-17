import AllRecordsPage from '@/components/clinical/AllRecordsPage';

export const metadata = { title: 'Sessions' };

export default function Page() {
  return <AllRecordsPage kind="session" basePath="/sessions" />;
}
