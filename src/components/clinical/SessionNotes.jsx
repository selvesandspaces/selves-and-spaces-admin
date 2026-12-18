'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, History, Pencil, Play, Plus } from 'lucide-react';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { TextareaField } from '@/components/ui/Field';
import { formatDateTime } from '@/lib/utils';
import { listNotesAction, addNoteAction, reviseNoteAction, noteHistoryAction, updateRecordAction } from '@/lib/actions/clinicalActions';
import { buildChanges } from '@/lib/formDiff';

const NOTE_FIELDS = [
  { key: 'summary', label: 'Summary', required: true },
  { key: 'observations', label: 'Observations' },
  { key: 'activities_performed', label: 'Activities performed' },
  { key: 'progress', label: 'Progress' },
  { key: 'recommendations', label: 'Recommendations' },
];
const LIMIT = 10000;
const API_MAP = {
  summary: 'summary', observations: 'observations', activities_performed: 'activities_performed',
  progress: 'progress', recommendations: 'recommendations', follow_up_required: 'follow_up_required',
  private_notes: 'private_notes',
};

function NoteBody({ note }) {
  return (
    <div className="text-ink">
      <p className="whitespace-pre-line text-sm font-medium pb-3">{note.summary}</p>
      {NOTE_FIELDS.slice(1).map((f) => note[f.key] && (
        <div key={f.key} className="border-t border-lilac/30 py-4 first:border-t-0">
          <p className="text-sm font-semibold text-plum-muted">{f.label}</p>
          <p className="whitespace-pre-line mt-1">{note[f.key]}</p>
        </div>
      ))}
      {note.follow_up_required && <p className="text-xs font-medium text-brand">Follow-up required</p>}
      {note.private_notes && (
        <div className="rounded-lg bg-lilac-soft/60 border border-lilac/40 px-3 py-2">
          <p className="text-xs font-semibold text-plum-muted uppercase tracking-wider">Private notes</p>
          <p className="whitespace-pre-line">{note.private_notes}</p>
        </div>
      )}
    </div>
  );
}

// Form body, mounted fresh each time the dialog opens so its state starts from the note.
function NoteForm({ sessionId, note, onSaved, onBusy }) {
  const [form, setForm] = useState(() => {
    const v = { follow_up_required: !!note?.follow_up_required, private_notes: note?.private_notes ?? '' };
    for (const f of NOTE_FIELDS) v[f.key] = note?.[f.key] ?? '';
    return v;
  });
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const isRevision = !!note;

  const set = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function save(e) {
    e.preventDefault();
    const found = {};
    if (!form.summary?.trim()) found.summary = 'A summary is required.';
    for (const k of Object.keys(API_MAP)) if (typeof form[k] === 'string' && form[k].length > LIMIT) found[k] = `Keep this under ${LIMIT} characters.`;
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = buildChanges(API_MAP, form, note);
    if (isRevision && Object.keys(payload).length === 0) {
      setError('Nothing has changed.');
      return;
    }
    setError(null);
    onBusy(true);
    const res = isRevision
      ? await reviseNoteAction(sessionId, note.note_group, payload)
      : await addNoteAction(sessionId, payload);
    onBusy(false);
    if (res.ok) onSaved(res.data);
    else setError(res.error);
  }

  return (
    <form id="note-form" onSubmit={save} className="space-y-4" noValidate>
      {NOTE_FIELDS.map((f) => (
        <TextareaField key={f.key} id={`note-${f.key}`} label={f.required ? `${f.label} *` : f.label}
          rows={f.key === 'summary' ? 4 : 3} value={form[f.key] ?? ''} onChange={set(f.key)} error={errors[f.key]} />
      ))}
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={!!form.follow_up_required} onChange={set('follow_up_required')} className="h-4 w-4 accent-plum" />
        Follow-up required
      </label>
      <TextareaField id="note-private_notes" label="Private notes" value={form.private_notes ?? ''} onChange={set('private_notes')}
        error={errors.private_notes} hint="Visible only to the author and the admin." />
      {isRevision && !note.private_notes && (
        <p className="text-xs text-plum-muted">Existing private notes are hidden unless you wrote the note or are the admin.</p>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}

// Add (note = null) or revise a note. A revision keeps the earlier text in the history.
function NoteDialog({ open, onClose, sessionId, note, onSaved }) {
  const [busy, setBusy] = useState(false);
  const isRevision = !!note;
  return (
    <Modal open={open} onClose={() => !busy && onClose()} size="lg" title={isRevision ? `Revise note (revision ${note.revision + 1})` : 'Add session note'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="note-form" disabled={busy}>{busy ? 'Saving…' : isRevision ? 'Save revision' : 'Add note'}</Button>
        </>
      }>
      <NoteForm sessionId={sessionId} note={note} onSaved={onSaved} onBusy={setBusy} />
    </Modal>
  );
}

function HistoryList({ sessionId, noteGroup }) {
  const [state, setState] = useState({ loading: true, error: null, items: [] });

  useEffect(() => {
    let live = true;
    noteHistoryAction(sessionId, noteGroup).then((res) => {
      if (!live) return;
      setState(res.ok ? { loading: false, error: null, items: res.data } : { loading: false, error: res.error, items: [] });
    });
    return () => { live = false; };
  }, [sessionId, noteGroup]);

  const items = [...state.items].sort((a, b) => b.revision - a.revision);
  return (
    <>
      {state.loading && <p className="text-sm text-plum-muted">Loading…</p>}
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <ol className="space-y-4">
        {items.map((n, i) => (
          <li key={n.id} className="rounded-lg border border-lilac/40 bg-white p-4">
            <p className="text-xs text-plum-muted mb-2">
              Revision {n.revision}{i === 0 ? ' (current)' : ''} · {formatDateTime(n.created_at)}
            </p>
            <NoteBody note={n} />
          </li>
        ))}
      </ol>
    </>
  );
}

function HistoryDialog({ target, sessionId, onClose }) {
  return (
    <Modal open={!!target} onClose={onClose} size="lg" title="Note history" footer={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      {target && <HistoryList sessionId={sessionId} noteGroup={target.note_group} />}
    </Modal>
  );
}

// Timeline of the session's notes (latest revision of each). `canWrite`: the recording therapist or admin.
// Notes are accepted only once a session has started (in_progress, completed) or the client didn't show (no_show).
const NOTE_STATUSES = ['in_progress', 'completed', 'no_show'];

export default function SessionNotes({ sessionId, contactId, canWrite, status, blockedBy = null }) {
  const router = useRouter();
  const canAdd = canWrite && NOTE_STATUSES.includes(status);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState(null);
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, note = revise
  const [history, setHistory] = useState(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let live = true;
    listNotesAction(sessionId).then((res) => {
      if (!live) return;
      if (res.ok) { setNotes(res.data); setError(null); }
      else { setError(res.error); setNotes((n) => n ?? []); }
    });
    return () => { live = false; };
  }, [sessionId, reloadKey]);

  function saved() {
    setEditing(undefined);
    setReloadKey((k) => k + 1);
  }

  // A session is completed only after a note is written: Start, add the note, then Mark completed.
  const hasNote = (notes?.length ?? 0) > 0;
  async function move(next) {
    setMoving(true);
    setMoveError(null);
    const res = await updateRecordAction('session', sessionId, contactId, { status: next });
    setMoving(false);
    if (!res.ok) {
      setMoveError(res.error);
      if (res.status === 409) router.refresh();
      return;
    }
    router.refresh();
  }

  const sorted = [...(notes ?? [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return (
    <section className="space-y-4" aria-label="Session notes">
      <div className="flex items-center justify-between gap-2">
        <h3 className="t-card-title">Session notes</h3>
        <div className="flex flex-wrap items-center gap-2">
          {canWrite && status === 'scheduled' && (
            <Button variant="secondary" onClick={() => move('in_progress')} disabled={moving || blockedBy !== null}>
              <Play className="w-4 h-4" /> {moving ? 'Starting…' : 'Start session'}
            </Button>
          )}
          {canAdd && (
            <Button variant={hasNote ? 'secondary' : 'primary'} onClick={() => setEditing(null)}><Plus className="w-4 h-4" /> Add note</Button>
          )}
          {canWrite && status === 'in_progress' && (
            <Button onClick={() => move('completed')} disabled={moving || !hasNote || notes === null || blockedBy !== null}>
              <CheckCircle2 className="w-4 h-4" /> {moving ? 'Completing…' : 'Mark completed'}
            </Button>
          )}
        </div>
      </div>
      {canWrite && status === 'in_progress' && notes !== null && !hasNote && (
        <p className="text-xs text-plum-muted bg-lilac-soft/50 rounded-lg px-3 py-2">
          Add a session note first. A session can only be marked completed once its note is written.
        </p>
      )}
      {canWrite && blockedBy !== null && ['scheduled', 'in_progress'].includes(status) && (
        <p role="status" className="text-xs text-plum-muted bg-lilac-soft/50 rounded-lg px-3 py-2">
          Complete session {blockedBy} first. Sessions are completed in order.
        </p>
      )}
      {moveError && <p role="alert" className="text-sm text-red-700">{moveError}</p>}
      {!canAdd && (
        <p className="text-xs text-plum-muted bg-lilac-soft/50 rounded-lg px-3 py-2">
          {!NOTE_STATUSES.includes(status)
            ? `Notes open once the session is in progress, completed or marked no show. This session is ${String(status).replace('_', ' ')}.`
            : 'Only the recording therapist or an admin can add notes to this session.'}
        </p>
      )}
      {notes === null && <p className="text-sm text-plum-muted">Loading…</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notes?.length === 0 && !error && <p className="text-sm text-plum-muted italic">No notes yet.</p>}
      <ul className="space-y-3">
        {sorted.map((n) => (
          <li key={n.id} className="rounded-xl border border-lilac/30 bg-white p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <p className="text-sm text-plum-muted">
                {formatDateTime(n.created_at)}{n.revision > 1 ? ` · revision ${n.revision}` : ''}
              </p>
              <div className="flex gap-1">
                {n.revision > 1 && (
                  <Button size="sm" variant="ghost" onClick={() => setHistory(n)}><History className="w-3.5 h-3.5" /> History</Button>
                )}
                {canWrite && (
                  <Button size="sm" variant="ghost" onClick={() => setEditing(n)}><Pencil className="w-3.5 h-3.5" /> Revise</Button>
                )}
              </div>
            </div>
            <NoteBody note={n} />
          </li>
        ))}
      </ul>
      <NoteDialog open={editing !== undefined} onClose={() => setEditing(undefined)} sessionId={sessionId}
        note={editing ?? null} onSaved={saved} />
      <HistoryDialog target={history} sessionId={sessionId} onClose={() => setHistory(null)} />
    </section>
  );
}
