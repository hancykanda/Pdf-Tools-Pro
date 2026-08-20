'use client';

import Link from 'next/link';
import { SignInForm } from '@daveyplate/better-auth-ui';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

export function RoleSignIn() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="font-display font-bold text-2xl text-foreground">Welcome back</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Sign in to your PDF Master account.
          </p>
        </div>

        <SignInForm localization={{}} />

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
          Don&apos;t have an account?{' '}
          <Link
            href="/sign-up"
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
