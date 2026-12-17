'use client';

import { Clock } from 'lucide-react';
import Select from '@/components/ui/Select';
import { Wrapper, aria, controlClass } from '@/components/ui/Field';

const label12 = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

// Every `step` minutes of the day as 'HH:mm', plus `extra` when it isn't on the grid.
function timeOptions(step, extra) {
  const out = [];
  for (let m = 0; m < 24 * 60; m += step) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  if (extra && !out.includes(extra)) out.push(extra), out.sort();
  return out.map((v) => ({ value: v, label: label12(v) }));
}

// A themed time field in place of <input type="time">. value / onChange(e) use 'HH:mm' (e.target.value).
export default function TimePickerField({ label, id, value = '', onChange, error, hint, disabled, step = 15, className, bare = false }) {
  const select = (
    <div className="relative">
      <Select
        id={id}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder="Select time"
        options={timeOptions(step, value)}
        aria-label={bare ? label : undefined}
        {...aria(id, error, hint)}
        className={controlClass(error, className)}
      />
      <Clock aria-hidden="true" className="pointer-events-none absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-muted" />
    </div>
  );
  return bare ? select : <Wrapper label={label} id={id} error={error} hint={hint}>{select}</Wrapper>;
}
