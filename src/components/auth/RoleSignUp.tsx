'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

const ACCOUNT_TYPES = [
  {
    value: 'TEACHER',
    title: 'Teacher',
    description: 'Build exams, question banks, and lesson plans with premium AI tools.',
  },
  {
    value: 'STUDENT',
    title: 'Student',
    description: 'Use free PDF tools and access shared study materials.',
  },
] as const;

type AccountType = (typeof ACCOUNT_TYPES)[number]['value'];

export function RoleSignUp() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AccountType>('STUDENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // `role` is accepted by the backend (validated at sign-up) but better-auth
    // 1.7.1 doesn't surface it on the client signUp input type, so pass the
    // payload via a variable to avoid the inline excess-property check.
    const signUpBody = { name, email, password, role };
    const { error: signUpError } = await authClient.signUp.email(signUpBody);

    if (signUpError) {
      setError(signUpError.message ?? 'Unable to create your account. Please try again.');
      setLoading(false);
      return;
    }

    // Better Auth may or may not auto-create a session on sign-up; ensure the
    // user is signed in so they land logged-in (Clerk-style flow).
    const { error: signInError } = await authClient.signIn.email({ email, password });
    if (signInError) {
      router.push('/sign-in');
      router.refresh();
      return;
    }

    router.push('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="font-display font-bold text-2xl text-foreground">Create your account</h1>
          <p className="text-sm text-muted-foreground mt-1">Choose how you&apos;ll use PDF Master.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-foreground">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              placeholder="Jane Doe"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              placeholder="At least 8 characters"
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-foreground">Account type</legend>
            <p className="text-xs text-muted-foreground mb-2">Select how you&apos;ll use PDF Master.</p>
            <div className="grid grid-cols-2 gap-3">
              {ACCOUNT_TYPES.map((t) => {
                const selected = role === t.value;
                return (
                  <label
                    key={t.value}
                    className={`cursor-pointer rounded-lg border p-3 text-sm transition ${
                      selected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={t.value}
                      checked={selected}
                      onChange={() => setRole(t.value)}
                      className="sr-only"
                    />
                    <span className="font-medium text-foreground">{t.title}</span>
                    <span className="block text-xs text-muted-foreground mt-1">{t.description}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-[#F8F9FA] px-2 text-muted-foreground">or</span>
          </div>
        </div>

        <GoogleSignInButton callbackURL="/dashboard" />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
