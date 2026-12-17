import { Loader2 } from 'lucide-react';

// A small centered "something is loading" notice for switches that wait on the server or a lazy chunk.
export default function MagicLoader({ label = 'Working our magic…' }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-20 text-plum-muted">
      <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-plum" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
