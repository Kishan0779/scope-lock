'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from 'lucide-react';
import { CommandPalette } from './command-palette';
import { UserAvatar } from './user-avatar';
import { useToast } from './toast-provider';

interface SidebarProject {
  id: string;
  name: string;
  status: string;
  counts?: { pendingApproval: number };
}

interface WorkspaceShellProps {
  user: {
    name: string;
    email: string;
    businessName: string | null;
    avatarUrl?: string | null;
    isDemo: boolean;
  };
  initialProjects?: SidebarProject[];
  children: React.ReactNode;
}

const STORAGE_KEY = 'scopelock_sidebar_collapsed';

export function WorkspaceShell({ user, initialProjects = [], children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [projects, setProjects] = useState<SidebarProject[]>(initialProjects);
  const [currentUser, setCurrentUser] = useState(user);

  useEffect(() => {
    function handleProfileUpdated(e: Event) {
      const detail = (e as CustomEvent<{
        name?: string;
        businessName?: string | null;
        avatarUrl?: string | null;
      }>).detail;
      if (!detail) return;
      setCurrentUser((prev) => ({
        ...prev,
        ...(detail.name !== undefined ? { name: detail.name } : {}),
        ...(detail.businessName !== undefined
          ? { businessName: detail.businessName }
          : {}),
        ...(detail.avatarUrl !== undefined
          ? { avatarUrl: detail.avatarUrl }
          : {}),
      }));
    }
    window.addEventListener('scopelock:profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('scopelock:profile-updated', handleProfileUpdated);
    };
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(STORAGE_KEY) === 'true') setCollapsed(true);
      } catch {
        // Ignore storage access errors
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function refreshProjects() {
      try {
        const res = await fetch('/api/projects');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setProjects(data.projects || []);
      } catch {
        // Non-blocking
      }
    }
    window.addEventListener('scopelock:projects-updated', refreshProjects);
    return () => {
      cancelled = true;
      window.removeEventListener('scopelock:projects-updated', refreshProjects);
    };
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }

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



  const renderNavContent = (isCompact: boolean, closeMobile?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand + Collapse */}
      <div
        className={`flex h-16 items-center border-b border-[#e2e7e4] shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link
          href="/dashboard"
          onClick={closeMobile}
          className="flex items-center gap-2.5 min-w-0 group"
          aria-label="ScopeLock Dashboard"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#138a80] to-[#0f766e] flex items-center justify-center text-white shadow-[0_4px_12px_-2px_rgba(15,118,110,0.4)] shrink-0 group-hover:scale-105 transition-transform">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          {!isCompact && (
            <div className="min-w-0 leading-tight">
              <p className="font-bold tracking-tight text-[15px] text-[#0c1a17]">
                ScopeLock
              </p>
              <p className="text-xs font-medium text-[#465b55] truncate">
                {currentUser.businessName || 'Client Scope OS'}
              </p>
            </div>
          )}
        </Link>

        {!closeMobile && !isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="h-8 w-8 rounded-lg border border-transparent hover:border-[#dce4e0] hover:bg-[#f4f7f6] flex items-center justify-center text-[#465b55] hover:text-[#0c1a17] transition-all cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {closeMobile && (
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation menu"
            className="h-8 w-8 rounded-lg hover:bg-[#f4f7f6] flex items-center justify-center text-[#465b55] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {!closeMobile && isCompact && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="h-9 w-9 rounded-xl border border-[#e2e7e4] bg-[#f7f9f8] hover:bg-[#eef2f0] flex items-center justify-center text-[#465b55] hover:text-[#0f766e] transition-all cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search Trigger */}
      <div className={`px-3 pt-4 ${isCompact ? 'flex justify-center' : ''}`}>
        <CommandPalette compact={isCompact} />
      </div>

      {/* Main Nav */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
      >
        <div className="space-y-1">
          {!isCompact && (
            <p className="px-2.5 pb-1 text-xs font-semibold uppercase tracking-wider text-[#647871]">
              Workspace
            </p>
          )}
          <Link
            href="/dashboard"
            onClick={closeMobile}
            title="Dashboard"
            className={`relative flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium transition-colors ${
              isCompact ? 'justify-center' : ''
            } ${
              pathname === '/dashboard'
                ? 'text-[#0f766e]'
                : 'text-[#334640] hover:bg-[#f4f7f6] hover:text-[#0c1a17]'
            }`}
          >
            {pathname === '/dashboard' && (
              <motion.span
                layoutId={closeMobile ? 'mobileActiveNav' : 'desktopActiveNav'}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-[#f0fdfa] border border-[#99f6e4]/80 -z-0"
              />
            )}
            <LayoutDashboard className="relative z-10 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="relative z-10">Dashboard</span>}
          </Link>
        </div>

        {/* Projects List */}
        {projects.length > 0 && (
          <div className="space-y-1">
            {!isCompact && (
              <p className="px-2.5 pb-1 text-xs font-semibold uppercase tracking-wider text-[#647871]">
                Projects ({projects.length})
              </p>
            )}
            {projects.slice(0, 8).map((p) => {
              const isActive = pathname.startsWith(`/projects/${p.id}`);
              const pending = p.counts?.pendingApproval ?? 0;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  onClick={closeMobile}
                  title={p.name}
                  className={`relative flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                    isCompact ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'text-[#0f766e]'
                      : 'text-[#334640] hover:bg-[#f4f7f6] hover:text-[#0c1a17]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={closeMobile ? 'mobileActiveNav' : 'desktopActiveNav'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#f0fdfa] border border-[#99f6e4]/80 -z-0"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span className="truncate">{p.name}</span>}
                  </span>
                  {!isCompact && pending > 0 && (
                    <span className="relative z-10 rounded-full bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-xs font-bold text-amber-800 shrink-0">
                      {pending}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* Footer Profile & Sign Out */}
      <div className="border-t border-[#e2e7e4] p-3 space-y-2.5 shrink-0 bg-[#fafcfb]">
        {user.isDemo && !isCompact && (
          <div className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-[#1d4ed8]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Live Demo Workspace</span>
          </div>
        )}

        <Link
          href="/profile"
          onClick={closeMobile}
          title="Profile Settings"
          className={`flex items-center gap-2.5 rounded-xl p-1.5 transition-colors ${
            isCompact ? 'justify-center' : ''
          } ${
            pathname === '/profile'
              ? 'bg-[#f0fdfa] ring-1 ring-inset ring-[#99f6e4]'
              : 'hover:bg-[#f1f5f3]'
          }`}
        >
          <UserAvatar
            name={currentUser.name}
            avatarUrl={currentUser.avatarUrl}
            size="sm"
          />
          {!isCompact && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-xs font-semibold text-[#0c1a17] truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-[#465b55] truncate">
                {currentUser.email}
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Sign out"
          className={`btn-secondary w-full h-9 text-xs ${
            isCompact ? 'px-0' : 'px-3'
          }`}
        >
          <LogOut className="h-3.5 w-3.5 text-[#465b55]" aria-hidden="true" />
          {!isCompact && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f8f7]">
      {/* Desktop Animated Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 268 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-[#e2e7e4] shadow-[2px_0_16px_-8px_rgba(12,26,23,0.06)] z-30"
      >
        {renderNavContent(collapsed)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#0c1a17]/35 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative w-[272px] max-w-[85vw] h-full bg-white border-r border-[#e2e7e4] shadow-2xl z-10"
            >
              {renderNavContent(false, () => setMobileOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="no-print lg:hidden sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#e2e7e4] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="h-9 w-9 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] flex items-center justify-center text-[#0c1a17] cursor-pointer"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-[#0f766e] flex items-center justify-center text-white">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="font-bold text-sm text-[#0c1a17]">
                ScopeLock
              </span>
            </Link>
          </div>
          <CommandPalette compact />
        </header>

        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 w-full min-w-0"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
