import Link from 'next/link';
import { ListTodo, AlertCircle, CalendarClock } from 'lucide-react';
import StatCard from './StatCard';
import Panel from './Panel';
import Badge from '@/components/ui/Badge';
import { isOpenTask } from '@/lib/tasks';
import { cn, formatDate, todayIst } from '@/lib/utils';

const MAX_ROWS = 5;

// Open tasks at a glance: a short list (overdue first, then by due date) beside three counts.
// `tasks` are the caller's own, or everyone's for the admin; `mine` only changes the wording.
export default function TasksSection({ tasks = [], mine = true }) {
  const open = tasks.filter(isOpenTask).sort((a, b) => (Number(b.overdue) - Number(a.overdue)) || String(a.dueDate).localeCompare(String(b.dueDate)));
  const today = todayIst();
  const overdue = open.filter((t) => t.overdue).length;
  const dueToday = open.filter((t) => !t.overdue && t.dueDate === today).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Panel title={mine ? 'My tasks' : 'Open tasks'} href="/tasks" empty="No open tasks. Nothing is waiting on you.">
          {open.slice(0, MAX_ROWS).map((t) => (
            <Link key={t.id} href={`/tasks/${t.id}`}
              className="flex items-center justify-between gap-3 px-5 py-3 border-b border-lilac/10 last:border-0 hover:bg-mist/60 transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{t.title}</p>
                <p className="text-xs text-plum-muted truncate">
                  {!mine && t.assigneeName ? `${t.assigneeName} · ` : ''}{t.contactName ? `Client: ${t.contactName}` : 'No client linked'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {t.priority === 'high' && <Badge status="high" />}
                <span className={cn('text-xs', t.overdue ? 'text-red-700 font-medium' : 'text-plum-muted')}>
                  {t.overdue ? 'Overdue · ' : ''}{formatDate(t.dueDate)}
                </span>
              </div>
            </Link>
          ))}
        </Panel>
      </div>
      <div className="grid grid-cols-3 gap-4 lg:grid-cols-1">
        <StatCard title="Open tasks" value={open.length.toString()} icon={ListTodo} accentColor="text-plum" />
        <StatCard title="Overdue" value={overdue.toString()} icon={AlertCircle} accentColor={overdue ? 'text-red-700' : 'text-brand'} />
        <StatCard title="Due today" value={dueToday.toString()} icon={CalendarClock} accentColor="text-plum-muted" />
      </div>
    </div>
  );
}
