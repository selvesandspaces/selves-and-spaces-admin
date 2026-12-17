'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Button from '@/components/ui/Button';
import { useTutorial } from './TutorialProvider';

const PAD = 6; // breathing room around the highlighted item
const CARD_W = 340;
const CARD_H = 300; // generous estimate, only used to keep the card on screen
const EDGE = 12;

const typing = (el) =>
  !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);

// A spotlight over the real sidebar item for the current step, with a card beside it. It never blocks
// the page: the rest of the app stays usable, and Esc or Skip ends it. Steps without an anchor (the
// welcome step) sit in the middle of the screen.
export default function TutorialOverlay() {
  const { active, steps, index, next, back, stop } = useTutorial();
  const step = steps[index];
  const [box, setBox] = useState({ ready: false, rect: null });
  const cardRef = useRef(null);
  const anchor = step?.anchor ?? null;

  const find = useCallback(() => (anchor ? document.querySelector(`[data-tour="${anchor}"]`) : null), [anchor]);

  const measure = useCallback(() => {
    const r = find()?.getBoundingClientRect();
    setBox({
      ready: true,
      rect: r && r.width > 0 ? { top: r.top, left: r.left, width: r.width, height: r.height } : null,
    });
  }, [find]);

  // Keep the spotlight on the item through resizes, scrolling and the sidebar collapsing.
  useEffect(() => {
    if (!active) return undefined;
    const el = find();
    el?.scrollIntoView?.({ block: 'nearest' });
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const observer = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      observer?.disconnect();
    };
  }, [active, find, measure, index]);

  // Esc skips; the arrow keys step (unless the person is typing somewhere).
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') return stop();
      if (typing(e.target)) return undefined;
      if (e.key === 'ArrowRight') return next();
      if (e.key === 'ArrowLeft') return back();
      return undefined;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, next, back, stop]);

  // Move focus to the card on each step so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (active && box.ready) cardRef.current?.focus({ preventScroll: true });
  }, [active, index, box.ready]);

  if (!active || !step || !box.ready) return null;

  const { rect } = box;
  const last = index === steps.length - 1;

  let cardStyle;
  if (!rect) {
    cardStyle = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: `min(${CARD_W}px, calc(100vw - ${EDGE * 2}px))` };
  } else {
    const roomRight = window.innerWidth - (rect.left + rect.width) - PAD - EDGE * 2 >= CARD_W;
    const top = Math.min(Math.max(EDGE, rect.top - 8), Math.max(EDGE, window.innerHeight - CARD_H));
    cardStyle = roomRight
      ? { top, left: rect.left + rect.width + PAD + EDGE, width: CARD_W }
      : {
          top: Math.min(rect.top + rect.height + PAD + EDGE, Math.max(EDGE, window.innerHeight - CARD_H)),
          left: Math.max(EDGE, Math.min(rect.left, window.innerWidth - CARD_W - EDGE)),
          width: `min(${CARD_W}px, calc(100vw - ${EDGE * 2}px))`,
        };
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {rect ? (
        <div
          aria-hidden="true"
          className="absolute rounded-lg ring-2 ring-lilac shadow-[0_0_0_9999px_rgba(35,20,48,0.6)] motion-safe:transition-all motion-safe:duration-200"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
          }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(35,20,48,0.6)]" />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-body"
        tabIndex={-1}
        style={cardStyle}
        className="pointer-events-auto absolute bg-white rounded-xl border border-lilac/40 shadow-xl p-5 outline-none"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-plum-muted">
          Step {index + 1} of {steps.length}
        </p>
        <h2 id="tutorial-title" className="mt-1 t-card-title">
          {step.title}
        </h2>
        <p id="tutorial-body" className="mt-2 text-sm leading-relaxed text-plum-muted">
          {step.body}
        </p>

        {step.flow && (
          <ol className="mt-3 flex flex-wrap items-center gap-1 text-xs text-plum" aria-label="The flow">
            {step.flow.map((item, i) => (
              <li key={item} className="inline-flex items-center gap-1">
                <span className="rounded-full bg-lilac-soft px-2 py-0.5 font-medium">{item}</span>
                {i < step.flow.length - 1 && <ChevronRight aria-hidden="true" className="h-3 w-3 text-plum-muted" />}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button size="sm" variant="ghost" onClick={stop}>
            Skip
          </Button>
          <div className="flex gap-2">
            {index > 0 && (
              <Button size="sm" variant="secondary" onClick={back}>
                Back
              </Button>
            )}
            <Button size="sm" onClick={next}>
              {last ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
