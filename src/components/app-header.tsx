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
    <header className="no-print sticky top-0 z-40 border-b border-[#e2e7e4] bg-white/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-[#0c1a17] hover:text-[#0f766e] transition-colors rounded-lg"
          aria-label="ScopeLock Dashboard"
        >
          <div className="h-7 w-7 rounded-lg bg-[#0f766e] flex items-center justify-center text-white shadow-sm">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <span className="font-semibold tracking-tight text-sm sm:text-base">
            ScopeLock
          </span>
        </Link>

        <nav aria-label="Workspace tools and account" className="flex items-center gap-2.5 sm:gap-3">
          <CommandPalette />
          {user.isDemo && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#2563eb]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Demo Mode
            </span>
          )}
          <div className="hidden md:flex flex-col items-end leading-tight">
            <span className="text-xs font-semibold text-[#0c1a17]">
              {user.name}
            </span>
            <span className="text-[11px] text-[#4a5d57]">
              {user.businessName || user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] hover:bg-[#eef2f0] hover:border-[#c8d3cd] px-3 py-1.5 text-xs font-medium text-[#0c1a17] transition-all disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-[#4a5d57]" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
