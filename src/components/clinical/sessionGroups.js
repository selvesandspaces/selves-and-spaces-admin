// One therapy = one case's sessions. Returns one summary per case (a session with no case stands alone), with the
// sessions numbered in time order. `latest` is the most recent session that wasn't cancelled / missed.
export function groupSessions(records) {
  const groups = new Map();
  for (const r of records) {
    const key = r.case_id ?? `solo-${r.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups.values()].map((all) => {
    const sessions = [...all].sort((a, b) => new Date(a.start_at) - new Date(b.start_at)).map((r, i) => ({ ...r, number: i + 1 }));
    const live = sessions.filter((r) => r.status !== 'cancelled' && r.status !== 'no_show');
    const latest = (live.length ? live : sessions).at(-1);
    const next = sessions.map((r) => r.next_session_date).filter(Boolean).sort().at(-1) ?? '';
    return { sessions, latest, next, completed: sessions.filter((r) => r.status === 'completed').length };
  });
}
