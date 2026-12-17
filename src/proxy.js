import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isStaff } from '@/lib/access';

const CACHE_HEADERS = ['cache-control', 'expires', 'pragma'];

export async function proxy(request) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: { httpOnly: true },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    }
  );

  // Verifies the JWT and refreshes the session cookie when needed.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const signedIn = !!claims;
  // The backend reads roles from app_metadata too; pages re-verify through /me.
  const staff = isStaff(claims?.app_metadata?.roles);

  const { pathname } = request.nextUrl;
  const redirectTo = (path) => {
    const res = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    CACHE_HEADERS.forEach((h) => {
      const v = response.headers.get(h);
      if (v) res.headers.set(h, v);
    });
    return res;
  };

  const isProtected = pathname !== '/login';
  if (isProtected && !signedIn) return redirectTo('/login');
  // Already signed in as staff: skip the login form. Signed-in non-admins stay on /login
  // (the admin layout sends them back there, so redirecting them would loop).
  // `?error=` means we were just sent here for a reason, so show the form.
  if (pathname === '/login' && staff && !request.nextUrl.searchParams.has('error')) {
    return redirectTo('/');
  }

  return response;
}

export const config = {
  // The app lives at the site root: guard everything except Next internals, static files, the public
  // invite page and the sign-out route.
  matcher: ['/((?!_next/|favicon\\.ico|accept-invite|auth/|.*\\..*).*)'],
};
