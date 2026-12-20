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
      className="surface-card w-full max-w-md rounded-2xl border border-[#242b35] p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
    >
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={demoLoading || loading}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#042f2e] font-semibold text-sm h-11 px-4 transition-all shadow-[0_0_24px_rgba(16,185,129,0.22)] hover:shadow-[0_0_28px_rgba(16,185,129,0.35)] disabled:opacity-60 cursor-pointer"
      >
        {demoLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )}
        <span>Try Live Demo (1-Click)</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
      <p className="mt-2.5 text-center text-[11px] text-zinc-400">
        No signup needed &bull; Instant pre-seeded workspace
      </p>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-[#242b35]" />
        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">
          or use email
        </span>
        <div className="h-px flex-1 bg-[#242b35]" />
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 rounded-lg bg-[#0b0d10] p-1 border border-[#242b35] mb-5"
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
              ? 'bg-[#1b212b] text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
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
              ? 'bg-[#1b212b] text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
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
                className="block text-xs font-medium text-zinc-200 mb-1.5"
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
                className="w-full h-10 rounded-lg border border-[#242b35] bg-[#0b0d10] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
              />
            </div>
            <div>
              <label
                htmlFor="auth-business"
                className="block text-xs font-medium text-zinc-200 mb-1.5"
              >
                Studio / Agency Name{' '}
                <span className="text-zinc-400 font-normal">(optional)</span>
              </label>
              <input
                id="auth-business"
                type="text"
                autoComplete="organization"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Northstar Digital"
                className="w-full h-10 rounded-lg border border-[#242b35] bg-[#0b0d10] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-zinc-200 mb-1.5"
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
            className="w-full h-10 rounded-lg border border-[#242b35] bg-[#0b0d10] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-zinc-200 mb-1.5"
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
            className="w-full h-10 rounded-lg border border-[#242b35] bg-[#0b0d10] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || demoLoading}
          className="w-full h-10 rounded-lg border border-[#242b35] bg-[#1b212b] hover:bg-[#242c38] hover:border-zinc-600 text-zinc-100 text-sm font-medium transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{mode === 'login' ? 'Sign In' : 'Create Free Account'}</span>
        </button>
      </form>
    </section>
  );
}
