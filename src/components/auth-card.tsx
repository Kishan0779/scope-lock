'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { useToast } from './toast-provider';

type AuthMode = 'login' | 'register';

export function AuthCard() {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not start demo session.');
        return;
      }
      toast('Welcome to the ScopeLock demo workspace!', 'success');
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error starting demo session.');
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { email, password, name, businessName };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.details?.[0]?.message ||
            data.error ||
            'Authentication failed. Please check your details.'
        );
        return;
      }
      toast(
        mode === 'login' ? 'Signed in successfully.' : 'Account created!',
        'success'
      );
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Sign in or try live demo"
      className="surface-card w-full max-w-md rounded-2xl border border-[#e2e7e4] p-6 sm:p-7 shadow-[0_12px_40px_rgba(12,26,23,0.08)]"
    >
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={demoLoading || loading}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-sm h-11 px-4 transition-all shadow-sm hover:shadow-md disabled:opacity-60 cursor-pointer"
      >
        {demoLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )}
        <span>Try Live Demo (1-Click)</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
      <p className="mt-2.5 text-center text-[11px] text-[#4a5d57]">
        No signup needed &bull; Instant pre-seeded workspace
      </p>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-[#e2e7e4]" />
        <span className="text-[11px] uppercase tracking-wider text-[#4a5d57] font-medium">
          or use email
        </span>
        <div className="h-px flex-1 bg-[#e2e7e4]" />
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 rounded-lg bg-[#f1f5f3] p-1 border border-[#e2e7e4] mb-5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-white text-[#0c1a17] shadow-xs'
              : 'text-[#4a5d57] hover:text-[#0c1a17]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-white text-[#0c1a17] shadow-xs'
              : 'text-[#4a5d57] hover:text-[#0c1a17]'
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate={false}>
        {mode === 'register' && (
          <>
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#0c1a17] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 transition-colors"
              />
            </div>
            <div>
              <label
                htmlFor="auth-business"
                className="block text-xs font-medium text-[#0c1a17] mb-1.5"
              >
                Studio / Agency Name{' '}
                <span className="text-[#4a5d57] font-normal">(optional)</span>
              </label>
              <input
                id="auth-business"
                type="text"
                autoComplete="organization"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Northstar Digital"
                className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 transition-colors"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-[#0c1a17] mb-1.5"
          >
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@studio.com"
            className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-[#0c1a17] mb-1.5"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'register' ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              mode === 'register' ? 'At least 8 characters' : '••••••••'
            }
            className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 transition-colors"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || demoLoading}
          className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-white hover:bg-[#f7f9f8] hover:border-[#0f766e]/40 text-[#0c1a17] text-sm font-medium transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{mode === 'login' ? 'Sign In' : 'Create Free Account'}</span>
        </button>
      </form>
    </section>
  );
}
