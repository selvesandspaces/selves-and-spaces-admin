'use client';

import DatePickerField from '@/components/ui/DatePickerField';
import TimePickerField from '@/components/ui/TimePickerField';

// A themed date + time pair. onChange({ date, time }) gets both values ('YYYY-MM-DD', 'HH:mm').
export default function DateTimeField({ label, id, error, hint, className, date = '', time = '', onChange, disabled }) {
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2 items-start">
        <DatePickerField label={label} id={`${id}-date`} value={date} error={error}
          onChange={(d) => onChange?.({ date: d, time })} />
        <TimePickerField label="Time" id={`${id}-time`} value={time} disabled={disabled} className={className} onChange={(e) => onChange?.({ date, time: e.target.value })} />
      </div>
      {hint && !error ? <p className="text-xs text-muted mt-1">{hint}</p> : null}
    </div>
  );
}
