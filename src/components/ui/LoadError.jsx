import { AlertTriangle } from 'lucide-react';
import { friendlyError } from '@/lib/api/errors';
import { buttonClasses } from '@/components/ui/buttonStyles';

// Inline panel for a page that failed to load. 403 gets its own wording; others show friendlyError text.
// `href` is the page itself: a real reload (not <Link>) so the retry re-runs the server render.
export default function LoadError({ error, href, what = 'this page' }) {
  const forbidden = error?.status === 403;
  return (
    <div role="alert" className="max-w-md mx-auto mt-16 text-center bg-white rounded-xl border border-lilac/30 p-8">
      <AlertTriangle className="w-8 h-8 text-red-700 mx-auto mb-3" aria-hidden="true" />
      <h2 className="text-lg font-serif font-semibold text-ink mb-1">
        {forbidden ? "You don't have access" : `Couldn't load ${what}`}
      </h2>
      <p className="text-sm text-plum-muted mb-5">
        {forbidden ? "Your role can't view this. Ask an administrator if you need it." : friendlyError(error)}
      </p>
      {!forbidden && (
        <a
          href={href}
          className={buttonClasses({ size: 'md' })}
        >
          Try again
        </a>
      )}
    </div>
  );
}
