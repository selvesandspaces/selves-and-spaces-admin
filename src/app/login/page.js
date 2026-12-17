import LoginForm from '@/components/auth/LoginForm';

const MESSAGES = {
  forbidden: 'This account does not have staff access.',
  expired: 'Your session has expired. Please sign in again.',
  reauth: 'Your account details changed. Please sign in again.',
};

const NOTICES = {
  'password-set': 'Your password is set. Sign in with your email and the new password.',
};

export default async function LoginPage({ searchParams }) {
  const { error, notice } = await searchParams;
  return <LoginForm initialError={MESSAGES[error] ?? null} initialNotice={NOTICES[notice] ?? null} />;
}
