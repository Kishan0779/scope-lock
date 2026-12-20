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
    <div className="min-h-screen flex flex-col bg-ambient-grid text-[#0c1a17]">
      <header className="border-b border-[#e2e7e4] bg-white/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-[#0f766e] flex items-center justify-center text-white shadow-sm">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="font-semibold tracking-tight text-base">
              ScopeLock
            </span>
          </div>
          <span className="text-xs font-mono text-[#4a5d57]">
            For Freelancers &amp; Agencies
          </span>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 w-full grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-[#0f766e]">
              Stop losing revenue to &ldquo;one quick tweak&rdquo;
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0c1a17] leading-[1.1]">
              Turn scope creep into{' '}
              <span className="bg-gradient-to-r from-[#0f766e] to-[#2563eb] bg-clip-text text-transparent">
                signed-off extras
              </span>
              .
            </h1>

            <p className="text-base sm:text-lg text-[#4a5d57] max-w-xl leading-relaxed">
              Lock baseline deliverables, attach proof screenshots or PDFs, and
              send clients a zero-login approval link with an immutable audit
              trail and accurate integer-cent billing totals.
            </p>

            <ul className="grid sm:grid-cols-2 gap-3 pt-2 max-w-xl">
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#e2e7e4] hover:border-blue-300 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                  <Link2 className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0c1a17]">
                    Zero-Login Client Portal
                  </p>
                  <p className="text-[11px] text-[#4a5d57] mt-0.5 leading-relaxed">
                    Clients approve or defer extra cost in one click.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#e2e7e4] hover:border-teal-300 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                  <Paperclip className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0c1a17]">
                    Private Proof Attachments
                  </p>
                  <p className="text-[11px] text-[#4a5d57] mt-0.5 leading-relaxed">
                    Direct-to-Tigris uploads with 15-min signed URLs.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#e2e7e4] hover:border-amber-300 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0c1a17]">
                    Immutable Audit Trail
                  </p>
                  <p className="text-[11px] text-[#4a5d57] mt-0.5 leading-relaxed">
                    Every link share and decision is timestamped in UTC.
                  </p>
                </div>
              </li>
              <li className="surface-card flex items-start gap-3 rounded-xl border border-[#e2e7e4] hover:border-teal-300 p-3.5 transition-colors">
                <div className="h-7 w-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0c1a17]">
                    Integer-Cent Billing Math
                  </p>
                  <p className="text-[11px] text-[#4a5d57] mt-0.5 leading-relaxed">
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
