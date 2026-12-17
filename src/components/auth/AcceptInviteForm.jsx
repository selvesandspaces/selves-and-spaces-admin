'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { Leaf } from 'lucide-react';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';

const MIN_PASSWORD = 8;

// The invite email links here with the sign-in tokens in the URL fragment (#access_token=...), which the
// server never sees, so this runs in the browser. The session is kept in memory only: once the password
// is set we sign out and send the person to the normal login, which sets the app's httpOnly cookies.
export default function AcceptInviteForm() {
  const router = useRouter();
  const supabase = useRef(null);
  const [status, setStatus] = useState('checking'); // checking | ready | invalid
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: true } }
    );
    supabase.current = client;

    async function init() {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      if (fragment.get('error')) return setStatus('invalid'); // e.g. otp_expired
      const { data } = await client.auth.getSession(); // waits for the fragment to be read
      // Keep the tokens out of the address bar and history.
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setStatus(data.session ? 'ready' : 'invalid');
    }
    init();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);
    const found = {};
    if (password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (confirm !== password) found.confirm = 'The passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    const { error } = await supabase.current.auth.updateUser({ password });
    if (error) {
      setSaving(false);
      setServerError(error.message || 'Could not set your password. Please try again.');
      return;
    }
    await supabase.current.auth.signOut();
    router.push('/login?notice=password-set');
  }

  return (
    <div className="min-h-screen bg-mist flex items-center justify-center p-8">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
            <Leaf className="w-4 h-4 text-mist" />
          </div>
          <span className="text-plum font-serif text-lg font-semibold">Selves &amp; Spaces</span>
        </div>

        {status === 'checking' && <p className="text-sm text-plum-muted">Checking your invitation…</p>}

        {status === 'invalid' && (
          <div>
            <h1 className="t-page-title mb-2">This link can’t be used</h1>
            <p className="text-sm text-plum-muted leading-relaxed">
              The invitation link is invalid or has expired. Ask your admin to send a new one.
            </p>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <h1 className="t-page-title mb-1">Set your password</h1>
              <p className="text-sm text-plum-muted">Choose a password to finish setting up your account.</p>
            </div>
            <Field label="New password" id="password" type="password" autoComplete="new-password" value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })); }} error={errors.password} />
            <Field label="Confirm password" id="confirm" type="password" autoComplete="new-password" value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setErrors((p) => ({ ...p, confirm: undefined })); }} error={errors.confirm} />
            {serverError && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
            )}
            <Button type="submit" variant="primary" className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Set password'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
