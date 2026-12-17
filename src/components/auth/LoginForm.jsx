'use client';

import { useActionState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { login } from '@/lib/auth';
import Button from '@/components/ui/Button';

const QUOTES = [
  'Mental health cannot be viewed as an individual isolated problem',
  'Healing is in the relationship',
  'Trust the process',
  'The best way out is always through',
];

// The left-panel quotes, one at a time, fading from one to the next.
function QuoteRotator() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % QUOTES.length), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div>
      <div className="min-h-[15rem] mb-4 flex items-end" aria-live="off">
        <AnimatePresence mode="wait">
          <motion.h2
            key={i}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-4xl xl:text-5xl text-plum leading-tight w-full"
          >
            {QUOTES[i]}
          </motion.h2>
        </AnimatePresence>
      </div>
      <div className="flex gap-2" aria-hidden="true">
        {QUOTES.map((_, n) => (
          <span key={n} className={`h-1.5 rounded-full transition-all duration-500 ${n === i ? 'w-6 bg-plum' : 'w-1.5 bg-plum/30'}`} />
        ))}
      </div>
    </div>
  );
}

export default function LoginForm({ initialError = null, initialNotice = null }) {
  const [state, action, pending] = useActionState(login, initialError ? { error: initialError } : null);
  const [showPassword, setShowPassword] = useState(false);

  // Supabase sends an invite link to the project's Site URL unless the sender names a redirect, and the
  // tokens arrive in the URL fragment (which survives our server redirects to /login). Hand them on.
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('type=invite') || (hash.includes('error=') && hash.includes('error_code='))) {
      window.location.replace(`/accept-invite${hash}`);
    }
  }, []);

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div
        className="hidden lg:flex lg:w-5/12 flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, var(--color-lilac-soft) 0%, var(--color-lilac-mid) 45%, var(--color-lilac-deep) 100%)' }}
      >
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 shrink-0 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-brand/15">
              <Image src="/selves-and-spaces-full-logo.webp" alt="" width={640} height={632} className="w-full h-full object-contain" />
            </div>
            <span className="text-plum font-serif text-lg font-semibold">Selves &amp; Spaces</span>
          </div>
        </div>

        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <QuoteRotator />
          </motion.div>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center p-8 pb-32 bg-mist relative">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          <Image src="/selves-and-spaces-full-logo.webp" alt="Selves & Spaces, Towards integrated wellness" width={640} height={632}
            className="mx-auto mb-6 w-56 lg:w-64 h-auto mix-blend-multiply" />

          <div className="mb-8">
            <h1 className="t-page-title mb-2">Welcome back</h1>
            <p className="text-plum-muted text-sm">Sign in to your admin portal</p>
          </div>

          <form action={action} className="space-y-4">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full px-4 py-2.5 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink placeholder:text-plum-muted focus:outline-none focus:ring-2 focus:ring-brand/60 focus:border-brand transition-all"
                placeholder="you@example.com"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="w-full px-4 py-2.5 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink placeholder:text-plum-muted focus:outline-none focus:ring-2 focus:ring-brand/60 focus:border-brand transition-all pr-11"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-plum-muted hover:text-plum-muted transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {initialNotice && !state?.error && (
              <p role="status" className="text-sm text-success-ink bg-success-soft border border-success/30 rounded-lg px-3 py-2">
                {initialNotice}
              </p>
            )}

            {/* Error message */}
            {state?.error && (
              <motion.p
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
              >
                {state.error}
              </motion.p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-2"
              disabled={pending}
            >
              {pending ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>
        </motion.div>

        <Image src="/project-aindri-logo.jpg" alt="Project Aindri — Because every classroom holds a heart."
          width={752} height={296}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 w-56 h-auto mix-blend-multiply" />
      </div>
    </div>
  );
}
