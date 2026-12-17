import { redirect } from 'next/navigation';

// Reports now live in the dashboard's Reports tab; old links and bookmarks land there.
export default async function ReportsPage({ searchParams }) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string'));
  qs.set('tab', 'reports');
  redirect(`/?${qs.toString()}`);
}
