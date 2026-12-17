'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { stepsFor } from '@/lib/tour';
import { setTutorialAction } from '@/lib/actions/tutorialActions';

const TutorialContext = createContext(null);

export function useTutorial() {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error('useTutorial must be used inside <TutorialProvider>');
  return ctx;
}

// `enabled` is the sidebar switch (saved per person); `active` is whether the tour is on screen now.
// On the first visit `initialEnabled` is true, so the tour starts by itself.
export default function TutorialProvider({ roles, initialEnabled, children }) {
  const steps = useMemo(() => stepsFor(roles), [roles]);
  const [enabled, setEnabled] = useState(initialEnabled);
  const [active, setActive] = useState(initialEnabled);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(null);

  // Saves the choice. No optimistic trickery: if it fails, the switch goes back and says why.
  const persist = useCallback(async (next) => {
    const res = await setTutorialAction(next);
    if (!res.ok) {
      setEnabled(!next);
      setActive(false);
      setError(res.error);
    }
  }, []);

  const start = useCallback(() => {
    setError(null);
    setIndex(0);
    setEnabled(true);
    setActive(true);
    persist(true);
  }, [persist]);

  // Finish, skip, Esc and switching off all end here.
  const stop = useCallback(() => {
    setError(null);
    setActive(false);
    setEnabled(false);
    persist(false);
  }, [persist]);

  const toggle = useCallback(() => (enabled ? stop() : start()), [enabled, start, stop]);
  const next = useCallback(() => (index >= steps.length - 1 ? stop() : setIndex(index + 1)), [index, steps.length, stop]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  const value = useMemo(
    () => ({ steps, index, active, enabled, error, toggle, start, stop, next, back }),
    [steps, index, active, enabled, error, toggle, start, stop, next, back]
  );

  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
}
