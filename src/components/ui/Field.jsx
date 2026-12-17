import { cn } from '@/lib/utils';
import Select from './Select';

const base =
  'w-full px-4 py-2.5 text-sm bg-white border rounded-lg text-ink placeholder:text-plum-muted focus:outline-none focus:ring-2 transition-all';

export function controlClass(error, className) {
  return cn(
    base,
    error
      ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
      : 'border-plum-muted/70 focus:ring-brand/60 focus:border-brand',
    className
  );
}

// Label, control and inline error/hint, shared by the text input, select and textarea variants.
export function Wrapper({ label, id, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-700 mt-1">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted mt-1">{hint}</p>
      ) : null}
    </div>
  );
}

export const aria = (id, error, hint) => ({
  'aria-invalid': !!error,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

export default function Field({ label, id, error, hint, className, ...props }) {
  return (
    <Wrapper label={label} id={id} error={error} hint={hint}>
      <input id={id} {...aria(id, error, hint)} className={controlClass(error, className)} {...props} />
    </Wrapper>
  );
}

export function TextareaField({ label, id, error, hint, className, rows = 3, ...props }) {
  return (
    <Wrapper label={label} id={id} error={error} hint={hint}>
      <textarea id={id} rows={rows} {...aria(id, error, hint)} className={controlClass(error, cn('resize-none', className))} {...props} />
    </Wrapper>
  );
}

// options: [{ value, label }]; pass `placeholder` for an empty first option. Same props as a <select>:
// value + onChange(e) with e.target.value, plus disabled, required, name.
export function SelectField({ label, id, error, hint, className, options, placeholder, ...props }) {
  return (
    <Wrapper label={label} id={id} error={error} hint={hint}>
      <Select id={id} options={options} placeholder={placeholder} {...aria(id, error, hint)} className={controlClass(error, className)} {...props} />
    </Wrapper>
  );
}
