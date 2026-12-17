import { PATHWAY_LABELS, RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';
import { reviewStage } from '@/lib/assessmentPlan';

const ORDER = ['consultation', 'assessment', 'therapy'];

// The path a case has taken (and what is expected next), read from the steps it opened, not from the pathway it
// started with: Triaged → Consultation → Awaiting confirmation → Assessment → Awaiting confirmation → Therapy → Closed.
// Returns { nodes: [{ key, label, state: 'done' | 'current' | 'upcoming', note }], summary, lastStep }.
export function journeyOf(c) {
  const have = ORDER.filter((s) => c.steps.some((st) => st.step === s));
  const pending = c.stage === 'awaiting_confirmation' && c.recommendationStatus === 'pending';
  const upcomingStep = pending && ['assessment', 'therapy'].includes(c.recommendedNext) && !have.includes(c.recommendedNext)
    ? c.recommendedNext : null;

  const nodes = [{ key: 'triaged', label: 'Triaged' }];
  have.forEach((step, i) => {
    nodes.push({ key: step, label: PATHWAY_LABELS[step] });
    const hasNext = i < have.length - 1 || upcomingStep;
    const waitingHere = c.stage === 'awaiting_confirmation' && c.recommendationKind === step;
    if (step !== 'therapy' && (hasNext || waitingHere)) nodes.push({ key: `confirm-${step}`, label: 'Awaiting confirmation' });
  });
  if (upcomingStep) nodes.push({ key: upcomingStep, label: PATHWAY_LABELS[upcomingStep] });
  nodes.push({ key: 'closed', label: 'Closed' });

  const closed = c.stage === 'closed';
  const currentKey = {
    triaged: 'triaged', consultation_scheduled: 'consultation', consultation_done: 'consultation',
    assessment: 'assessment', assessment_done: 'assessment', therapy: 'therapy', closed: 'closed',
    awaiting_confirmation: `confirm-${c.recommendationKind || have.at(-1) || 'consultation'}`,
  }[c.stage];
  let at = nodes.findIndex((n) => n.key === currentKey);
  if (at < 0) at = 0;

  const cap = (cat) => c.entitlements.find((e) => e.category === cat);
  const notes = {
    triaged: '',
    consultation_scheduled: 'Scheduled',
    consultation_done: 'Done',
    assessment: `Stage ${c.assessmentStage ?? Math.min(c.assessmentDone + 1, reviewStage(c.assessmentCount))} of ${reviewStage(c.assessmentCount)}`,
    assessment_done: 'Done',
    therapy: cap('therapy')?.paid ? `${cap('therapy').booked} of ${cap('therapy').paid} booked` : 'Payment pending',
  };
  const out = nodes.map((n, i) => ({
    ...n,
    state: closed || i < at ? 'done' : i === at ? 'current' : 'upcoming',
    note: !closed && i === at ? notes[c.stage] ?? '' : '',
  }));

  const lastStep = have.at(-1) ?? null;
  const lastName = lastStep ? PATHWAY_LABELS[lastStep] : 'triage';
  const summary = closed ? `Closed after ${lastName}`
    : c.stage === 'awaiting_confirmation'
      ? `Awaiting confirmation${c.recommendedNext ? ` → ${RECOMMENDED_NEXT_LABELS[c.recommendedNext]}` : ''}`
      : {
          triaged: 'Triaged',
          consultation_scheduled: 'Consultation scheduled',
          consultation_done: 'Consultation done',
          assessment: `Assessment in progress · ${notes.assessment.toLowerCase()}`,
          assessment_done: 'Assessment done',
          therapy: 'Therapy in progress',
        }[c.stage] ?? c.stage;
  return { nodes: out, summary, lastStep };
}
