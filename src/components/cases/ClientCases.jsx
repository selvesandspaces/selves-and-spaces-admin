import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { getCases } from '@/lib/services/caseService';
import { friendlyError } from '@/lib/api/errors';
import { formatDate } from '@/lib/utils';
import { PATHWAY_LABELS } from '@/lib/api/enums';
import NewCaseButton from './NewCaseButton';

// A client's cases, for the client page's Overview tab.
export default async function ClientCases({ contactId, canManage, pathways = null }) {
  let cases = [];
  let error = '';
  try {
    cases = await getCases({ contactId });
  } catch (err) {
    error = friendlyError(err);
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="text-sm text-red-700">{error}</p>
      ) : cases.length === 0 ? (
        <p className="text-sm text-plum-muted italic">No cases yet.</p>
      ) : (
        <ul className="space-y-2">
          {cases.map((c) => (
            <li key={c.id}>
              <Link href={`/cases/${c.id}`}
                className="flex items-center gap-3 flex-wrap px-4 py-3 rounded-lg border border-lilac/30 bg-mist/40 hover:bg-mist transition-colors">
                <span className="font-semibold text-ink">{PATHWAY_LABELS[c.pathway] ?? c.pathway}</span>
                <Badge status={c.stage} />
                <span className="text-sm text-plum-muted ml-auto">{formatDate(c.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {canManage && <NewCaseButton contactId={contactId} pathways={pathways} />}
    </div>
  );
}
