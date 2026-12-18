// Does a chosen window clash with the therapist's own calendar? `avail` is their availability
// ({ blocks, busy }); `skip` is an appointment's current { startAt, endAt } to ignore (when rescheduling it).
// Working hours play no part: only blocked ("unavailable") time and other bookings count.
export function timeConflicts(avail, startMs, endMs, skip = null) {
  const hit = (i) => Date.parse(i.startAt) < endMs && startMs < Date.parse(i.endAt);
  const own = (i) => skip && Date.parse(i.startAt) === Date.parse(skip.startAt) && Date.parse(i.endAt) === Date.parse(skip.endAt);
  const out = [];
  if (avail.blocks.some(hit)) out.push('This time is marked unavailable. Choose a different time.');
  if (avail.busy.some((i) => hit(i) && !own(i))) out.push('The therapist already has a session at this time. Choose a different time.');
  return out;
}
