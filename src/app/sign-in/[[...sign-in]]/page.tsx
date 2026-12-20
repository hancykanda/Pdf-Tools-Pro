import { RoleSignIn } from '@/components/auth/RoleSignIn';
import { AuthUIProviderClient } from '@/components/auth/AuthUIProviderClient';

export const metadata = {
  title: 'Sign in — ZevPdf',
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return <AuthUIProviderClient><RoleSignIn /></AuthUIProviderClient>;
}
