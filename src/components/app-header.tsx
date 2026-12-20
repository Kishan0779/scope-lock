'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, LogOut, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CommandPalette } from './command-palette';
import { useToast } from './toast-provider';

interface AppHeaderProps {
  user: {
    name: string;
    email: string;
    businessName: string | null;
    isDemo: boolean;
  };
}

export function AppHeader({ user }: AppHeaderProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch {
      toast('Could not sign out. Please try again.', 'error');
      setLoggingOut(false);
    }
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#242b35]/90 bg-[#0b0d10]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-zinc-100 hover:text-white transition-colors rounded-lg"
          aria-label="ScopeLock Dashboard"
        >
          <div className="h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <span className="font-semibold tracking-tight text-sm sm:text-base">
            ScopeLock
          </span>
        </Link>

        <nav aria-label="Workspace tools and account" className="flex items-center gap-2.5 sm:gap-3">
          <CommandPalette />
          {user.isDemo && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-200">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Demo Mode
            </span>
          )}
          <div className="hidden md:flex flex-col items-end leading-tight">
            <span className="text-xs font-medium text-zinc-100">
              {user.name}
            </span>
            <span className="text-[11px] text-zinc-400">
              {user.businessName || user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#242b35] bg-[#13171e] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#1b212b] hover:text-white hover:border-zinc-600 transition-all disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
