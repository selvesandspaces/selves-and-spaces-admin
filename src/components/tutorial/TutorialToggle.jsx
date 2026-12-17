'use client';

import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTutorial } from './TutorialProvider';

// The on/off switch in the profile menu. On: the tutorial runs (first visit, or when switched on again).
// It goes off by itself once the tutorial is finished or skipped.
export default function TutorialToggle() {
  const { enabled, toggle, error } = useTutorial();

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Tutorial"
        onClick={toggle}
        className={cn(
          'flex items-center gap-3 px-3 py-2 rounded-lg mx-1 w-[calc(100%-8px)]',
          'text-ink/80 hover:bg-lilac-soft/60 transition-colors duration-150'
        )}
      >
        <GraduationCap className="w-4 h-4 flex-shrink-0" />
        <span className="text-sm font-medium whitespace-nowrap flex-1 text-left">Tutorial</span>
        <span
          aria-hidden="true"
              className={cn(
                'relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors',
                enabled ? 'bg-brand' : 'bg-lilac/60'
              )}
            >
              <span
                className={cn(
                  'inline-block h-4 w-4 rounded-full bg-mist shadow transition-transform motion-reduce:transition-none',
                  enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                )}
              />
            </span>
            <span className="sr-only">{enabled ? 'On' : 'Off'}</span>
      </button>
      {error && (
        <p role="alert" className="mx-3 mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
