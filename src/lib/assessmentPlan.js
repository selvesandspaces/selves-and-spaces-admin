// A case plans some numbered assessments (3 to start) followed by one "Review & report discussion", which is always
// the last stage. Users can drop or add assessments before the review is booked. Plain data, safe everywhere.

export const DEFAULT_ASSESSMENTS = 3;
export const MAX_ASSESSMENTS = 20;
export const REVIEW_NAME = 'Review & report discussion';

export const assessmentCountOf = (n) => (Number.isInteger(n) && n >= 1 ? n : DEFAULT_ASSESSMENTS);
export const reviewStage = (count) => assessmentCountOf(count) + 1;

// ['Assessment 1', 'Assessment 2', 'Assessment 3', 'Review & report discussion']
export function stageNames(count) {
  const n = assessmentCountOf(count);
  return [...Array.from({ length: n }, (_, i) => `Assessment ${i + 1}`), REVIEW_NAME];
}

export function stageName(stage, count) {
  return stage === reviewStage(count) ? REVIEW_NAME : `Assessment ${stage}`;
}
