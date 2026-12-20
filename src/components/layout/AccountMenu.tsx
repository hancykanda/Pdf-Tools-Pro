'use client';

import Link from 'next/link';
import { LogOut, Settings, LayoutDashboard } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

/**
 * Lightweight account menu for the public site header.
 *
 * The previous `UserButton` from @daveyplate/better-auth-ui pulled zod, three
 * captcha SDKs, sonner and radix into a shared chunk loaded on EVERY page
 * (~363 KB). This uses the existing `authClient` session we already have in
 * SiteHeader, so public pages no longer ship the auth-UI bundle.
 */
export function AccountMenu() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const name = user?.name || 'Account';
  const initials = (user?.name || user?.email || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  async function signOut() {
    try {
      await authClient.signOut();
    } catch {
      // fall through to the redirect below
    }
    window.location.href = '/';
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Account menu for ${name}`}
          className="rounded-full border border-[#ecd8e1] bg-[#fdf9fb] text-xs font-extrabold text-[#5c0632] hover:bg-white"
        >
          {initials || 'U'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px] border-[#ecd8e1]">
        <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">{name}</div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard" className="cursor-pointer font-semibold">
            <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" className="cursor-pointer font-semibold">
            <Settings className="mr-2 h-4 w-4" /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut} className="cursor-pointer font-semibold text-[#9b1c45]">
          <LogOut className="mr-2 h-4 w-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
