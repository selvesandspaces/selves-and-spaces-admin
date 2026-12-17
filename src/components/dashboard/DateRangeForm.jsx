import Link from 'next/link';
import { buttonClasses } from '@/components/ui/buttonStyles';

const input = 'px-3 py-2 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/60';
const labelCls = 'block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5';

// GET form that keeps the range in the URL (?from&to). `hidden` carries extra params (tab, therapist).
export default function DateRangeForm({ action, from, to, hidden = {}, resetHref, children }) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div>
        <label htmlFor="from" className={labelCls}>From</label>
        <input id="from" name="from" type="date" defaultValue={from} required className={input} />
      </div>
      <div>
        <label htmlFor="to" className={labelCls}>To</label>
        <input id="to" name="to" type="date" defaultValue={to} required className={input} />
      </div>
      {children}
      <button type="submit" className={buttonClasses({ size: 'md' })}>Apply</button>
      {resetHref && <Link href={resetHref} className="px-3 py-2 text-sm text-plum-muted hover:text-plum">Reset</Link>}
    </form>
  );
}
