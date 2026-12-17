// Plain data shared by the prescription form and its read-only view (safe on the server and in client components).

export const FOOD_TIMING_OPTIONS = [
  { value: 'before_food', label: 'Before food' },
  { value: 'after_food', label: 'After food' },
  { value: 'with_food', label: 'With food' },
];
export const FOOD_TIMING_LABELS = Object.fromEntries(FOOD_TIMING_OPTIONS.map((o) => [o.value, o.label]));

// Morning-noon-evening-night, e.g. "1-0-0-1". Three slots ("1-0-1": morning, noon, night) are accepted too.
export const FREQUENCY_RE = /^\d{1,2}(\.5)?(-\d{1,2}(\.5)?){2,3}$/;

const SLOTS_4 = ['morning', 'noon', 'evening', 'night'];
const SLOTS_3 = ['morning', 'noon', 'night'];

// "1-0-0-1" -> "morning 1 · night 1" (slots with 0 are left out).
export function describeFrequency(freq) {
  if (!FREQUENCY_RE.test(freq ?? '')) return '';
  const parts = freq.split('-');
  const names = parts.length === 3 ? SLOTS_3 : SLOTS_4;
  const taken = parts.map((p, i) => [names[i], p]).filter(([, p]) => Number(p) > 0);
  return taken.map(([n, p]) => `${n} ${p}`).join(' · ');
}

export const blankItem = () => ({ medicine_name: '', dosage: '', frequency: '', duration_days: '', food_timing: 'after_food', instructions: '' });
