'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CornerDownLeft,
  FileDown,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Search,
  User,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import { useToast } from './toast-provider';

interface PaletteProject {
  id: string;
  name: string;
  clientName: string;
  currency: string;
  budget: { updatedTotalCents: number };
}

interface PaletteItem {
  id: string;
  group: 'Navigation' | 'Projects' | 'Billing Summaries';
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  onSelect: () => void | Promise<void>;
}

export function CommandPalette({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [projects, setProjects] = useState<PaletteProject[]>([]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => { if (!prev) { setQuery(''); setActiveIndex(0); } return !prev; });
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // Fetch projects & reset query when palette opens
  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 0);

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/projects');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setProjects(data.projects || []);
      } catch {
        // Silent fail — navigation items remain usable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      {
        id: 'nav-dashboard',
        group: 'Navigation',
        label: 'Go to Dashboard',
        sublabel: 'Portfolio KPIs & projects overview',
        icon: <LayoutDashboard className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />,
        onSelect: () => {
          setOpen(false);
          router.push('/dashboard');
        },
      },
      {
        id: 'nav-profile',
        group: 'Navigation',
        label: 'Profile Settings',
        sublabel: 'Update name, studio & profile picture',
        icon: <User className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />,
        onSelect: () => {
          setOpen(false);
          router.push('/profile');
        },
      },
      {
        id: 'nav-logout',
        group: 'Navigation',
        label: 'Sign out',
        sublabel: 'End current session',
        icon: <LogOut className="h-4 w-4 text-rose-600" aria-hidden="true" />,
        onSelect: async () => {
          setOpen(false);
          try {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/');
            router.refresh();
          } catch {
            toast('Could not sign out.', 'error');
          }
        },
      },
    ];

    const projectItems: PaletteItem[] = projects.map((p) => ({
      id: `proj-${p.id}`,
      group: 'Projects',
      label: p.name,
      sublabel: `${p.clientName} • ${formatCents(p.budget.updatedTotalCents, p.currency)}`,
      icon: <FolderKanban className="h-4 w-4 text-[#2563eb]" aria-hidden="true" />,
      onSelect: () => {
        setOpen(false);
        router.push(`/projects/${p.id}`);
      },
    }));

    const summaryItems: PaletteItem[] = projects.map((p) => ({
      id: `sum-${p.id}`,
      group: 'Billing Summaries',
      label: `Billing Summary: ${p.name}`,
      sublabel: 'Print-ready PDF & CSV export',
      icon: <FileDown className="h-4 w-4 text-amber-600" aria-hidden="true" />,
      onSelect: () => {
        setOpen(false);
        router.push(`/projects/${p.id}/summary`);
      },
    }));

    const all = [...projectItems, ...summaryItems, ...base];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel && item.sublabel.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    );
  }, [projects, query, router, toast]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(items.length - 1, 0));

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev + 1) % items.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
      );
    } else if (e.key === 'Enter' && items[safeActiveIndex]) {
      e.preventDefault();
      items[safeActiveIndex].onSelect();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setQuery(''); setActiveIndex(0); setOpen(true); }}
        title="Search projects & actions (Ctrl+K)"
        className={`inline-flex items-center rounded-xl border border-[#dce4e0] bg-[#f4f7f6] hover:bg-white hover:border-[#0f766e]/40 text-sm text-[#465b55] hover:text-[#0c1a17] transition-all cursor-pointer shadow-[0_1px_2px_rgba(12,26,23,0.03)] ${
          compact
            ? 'h-9 w-9 justify-center'
            : 'w-full justify-between px-3 h-9.5'
        }`}
        aria-label="Open command palette"
      >
        <span className="inline-flex items-center gap-2">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && <span className="text-[13px] font-medium">Search...</span>}
        </span>
        {!compact && (
          <kbd className="inline-flex items-center rounded-md border border-[#d5ddd9] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#465b55]">
            Ctrl K
          </kbd>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-[#0c1a17]/30 backdrop-blur-xs px-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-lg rounded-2xl border border-[#e2e7e4] shadow-[0_20px_60px_rgba(12,26,23,0.16)] overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 border-b border-[#e2e7e4]">
              <Search className="h-4 w-4 text-[#4a5d57] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Jump to a project, billing summary, or action..."
                aria-label="Search commands and projects"
                className="flex-1 h-12 bg-transparent text-sm text-[#0c1a17] placeholder:text-[#647871] focus:outline-none"
              />
              <kbd className="rounded border border-[#e2e7e4] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#4a5d57]">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-72 overflow-y-auto p-2" role="listbox">
              {items.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#4a5d57]">
                  No matching projects or commands for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                items.map((item, idx) => {
                  const isActive = idx === safeActiveIndex;
                  const showGroup =
                    idx === 0 || items[idx - 1].group !== item.group;
                  return (
                    <React.Fragment key={item.id}>
                      {showGroup && (
                        <p className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#647871]">
                          {item.group}
                        </p>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => item.onSelect()}
                        className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-teal-50 text-[#0c1a17] ring-1 ring-inset ring-teal-200'
                            : 'text-[#0c1a17] hover:bg-[#f7f9f8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.icon}
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {item.label}
                            </p>
                            {item.sublabel && (
                              <p className="text-[11px] text-[#4a5d57] truncate">
                                {item.sublabel}
                              </p>
                            )}
                          </div>
                        </div>
                        {isActive ? (
                          <CornerDownLeft className="h-3.5 w-3.5 text-[#0f766e] shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 text-[#9fb0a8] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between px-4 py-2 border-t border-[#e2e7e4] bg-[#f7f9f8] text-[10px] text-[#4a5d57] font-mono">
              <div className="flex items-center gap-3">
                <span>↑↓ navigate</span>
                <span>↵ select</span>
              </div>
              <span>esc close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
