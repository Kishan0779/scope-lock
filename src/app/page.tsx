import { redirect } from 'next/navigation';
import {
  FileCheck2,
  Link2,
  Lock,
  Paperclip,
  ShieldCheck,
} from 'lucide-react';
import { getSessionUser } from '@/lib/auth';
import { AuthCard } from '@/components/auth-card';

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0d10] bg-ambient-grid text-zinc-100">
      <header className="border-b border-[#242b35]/80 bg-[#0b0d10]/75 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="font-semibold tracking-tight text-base">
              ScopeLock
            </span>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            For Freelancers &amp; Agencies
          </span>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex items-center">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 w-full grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.12)]">
              Stop losing revenue to &ldquo;one quick tweak&rdquo;
            </span>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Turn scope creep into{' '}
              <span className="bg-gradient-to-r from-emerald-300 to-teal-400 bg-clip-text text-transparent">
                signed-off extras
              </span>
              .
            </h1>

            <p className="text-base sm:text-lg text-zinc-300/90 max-w-xl leading-relaxed">
              Lock baseline deliverables, attach proof screenshots or PDFs, and
              send clients a zero-login approval link with an immutable audit
              trail and accurate integer-cent billing totals.
            </p>

            <ul className="grid sm:grid-cols-2 gap-3 pt-2 max-w-xl">
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#242b35] hover:border-sky-500/35 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0">
                  <Link2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">
                    Zero-Login Client Portal
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                    Clients approve or defer extra cost in one click.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#242b35] hover:border-emerald-500/35 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <Paperclip className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">
                    Private Proof Attachments
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                    Direct-to-Tigris uploads with 15-min signed URLs.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#242b35] hover:border-amber-500/35 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">
                    Immutable Audit Trail
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                    Every link share and decision is timestamped in UTC.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#242b35] hover:border-indigo-500/35 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <FileCheck2 className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-100">
                    Integer-Cent Billing Math
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                    Zero rounding drift across CSV &amp; print-ready PDF.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <AuthCard />
          </div>
        </div>
      </main>
    </div>
  );
}
