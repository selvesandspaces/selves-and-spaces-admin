import { assessmentCountOf, reviewStage, stageName } from '@/lib/assessmentPlan';

export const COMPLETED_PHASE = 'Completed';

// One assessment = one case's stage records. Returns one summary per case (a record with no case stands alone).
// `current` is the furthest stage reached; cancelled / no-show records only count when nothing else exists.
// `total` is the case's plan: its numbered assessments plus the review (the API sends it as `plan_count`).
export function groupAssessments(records) {
  const groups = new Map();
  for (const r of records) {
    const key = r.case_id ?? `solo-${r.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups.values()].map((all) => {
    const live = all.filter((r) => r.status !== 'cancelled' && r.status !== 'no_show');
    const pool = live.length ? live : all;
    const plan = assessmentCountOf(all.find((r) => r.plan_count)?.plan_count);
    const total = reviewStage(plan);
    const stageOf = (r) => r.stage ?? total;
    const current = pool.reduce((a, b) =>
      stageOf(b) > stageOf(a) || (stageOf(b) === stageOf(a) && new Date(b.assessment_date) > new Date(a.assessment_date)) ? b : a);
    const stage = stageOf(current);
    const done = new Set(all.filter((r) => r.status === 'completed').map(stageOf)).size;
    const finished = (current.is_review || current.stage == null) && current.status === 'completed';
    return {
      current,
      stage,
      total,
      done,
      when: all.reduce((m, r) => (r.assessment_date > m ? r.assessment_date : m), all[0].assessment_date),
      phase: finished ? COMPLETED_PHASE : stageName(stage, plan),
    };
  });
}
