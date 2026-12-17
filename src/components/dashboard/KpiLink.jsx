import Link from 'next/link';
import StatCard from './StatCard';

// A KPI card that opens the list it counts.
export default function KpiLink({ href, ...card }) {
  return (
    <Link href={href} className="block rounded-xl focus-visible:outline-2 focus-visible:outline-brand">
      <StatCard {...card} />
    </Link>
  );
}
