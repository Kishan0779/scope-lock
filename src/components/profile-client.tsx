'use client';

import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Camera,
  Check,
  Loader2,
  Mail,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import {
  ALLOWED_AVATAR_MIME_TYPES,
  MAX_AVATAR_SIZE_BYTES,
} from '@/lib/validations';
import { SectionDivider } from './ui/section-divider';
import { UserAvatar } from './user-avatar';
import { useToast } from './toast-provider';

interface ProfileClientProps {
  initialUser: {
    id: string;
    name: string;
    email: string;
    businessName: string | null;
    avatarUrl: string | null;
    isDemo: boolean;
  };
}

export function ProfileClient({ initialUser }: ProfileClientProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialUser.name);
  const [businessName, setBusinessName] = useState(
    initialUser.businessName || ''
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialUser.avatarUrl
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function notifySidebar(next: {
    name?: string;
    businessName?: string | null;
    avatarUrl?: string | null;
  }) {
    window.dispatchEvent(
      new CustomEvent('scopelock:profile-updated', { detail: next })
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          businessName: businessName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.details?.[0]?.message ||
            data.error ||
            'Could not save profile changes.'
        );
        return;
      }
      setName(data.user.name);
      setBusinessName(data.user.businessName || '');
      notifySidebar({
        name: data.user.name,
        businessName: data.user.businessName,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast('Profile updated!', 'success');
    } catch {
      setError('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarSelect(file: File | undefined) {
    if (!file) return;

    if (initialUser.isDemo) {
      toast(
        'Sign up for a free account to upload a custom profile picture.',
        'info'
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (
      !(ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      toast('Only PNG, JPEG, and WEBP images are allowed.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      toast('Profile picture must be 2 MB or smaller.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      const presignRes = await fetch('/api/profile/avatar/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });
      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        toast(presignData.error || 'Could not start upload.', 'error');
        return;
      }

      const putRes = await fetch(presignData.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!putRes.ok) {
        toast(
          'Upload to Tigris failed. Check bucket CORS rules and credentials.',
          'error'
        );
        return;
      }

      const confirmRes = await fetch('/api/profile/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storageKey: presignData.storageKey }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) {
        toast(confirmData.error || 'Could not save profile picture.', 'error');
        return;
      }

      setAvatarUrl(confirmData.avatarUrl);
      notifySidebar({ avatarUrl: confirmData.avatarUrl });
      toast('Profile picture updated!', 'success');
    } catch {
      toast('Network error uploading profile picture.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleRemoveAvatar() {
    if (!avatarUrl) return;
    setRemoving(true);
    try {
      const res = await fetch('/api/profile/avatar', { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast(data.error || 'Could not remove profile picture.', 'error');
        return;
      }
      setAvatarUrl(null);
      notifySidebar({ avatarUrl: null });
      toast('Profile picture removed. Using initials fallback.', 'success');
    } catch {
      toast('Network error removing profile picture.', 'error');
    } finally {
      setRemoving(false);
    }
  }

  return (
    <main
      id="main-content"
      className="w-full px-5 sm:px-8 lg:px-10 py-7 space-y-7"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-1"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0f766e]">
          <User className="h-3.5 w-3.5" aria-hidden="true" />
          Account Settings
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0c1a17]">
          Your{' '}
          <span className="bg-gradient-to-r from-[#0f766e] to-[#2563eb] bg-clip-text text-transparent">
            Profile
          </span>
        </h1>
        <p className="text-sm text-[#465b55]">
          Manage your display info and profile picture shown across ScopeLock.
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Profile Picture Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04 }}
          className="lg:col-span-5 surface-card rounded-2xl border border-[#dfe6e3] p-6 space-y-5"
        >
          <div className="flex items-center gap-4">
            <UserAvatar
              name={name || initialUser.name}
              avatarUrl={avatarUrl}
              size="xl"
              className="ring-4 ring-teal-50"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="text-lg font-bold text-[#0c1a17] truncate">
                {name || initialUser.name}
              </h2>
              <p className="text-sm text-[#465b55] truncate">
                {businessName || 'No studio name set'}
              </p>
              <p className="text-xs text-[#647871]">
                {avatarUrl
                  ? 'Custom photo active (15-min signed URL)'
                  : 'Showing initials fallback'}
              </p>
            </div>
          </div>

          <SectionDivider />

          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleAvatarSelect(e.target.files?.[0])}
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  if (initialUser.isDemo) {
                    toast(
                      'Sign up for a free account to upload a custom profile picture.',
                      'info'
                    );
                    return;
                  }
                  fileInputRef.current?.click();
                }}
                className="btn-primary h-10 px-4 text-sm"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  disabled={removing}
                  onClick={handleRemoveAvatar}
                  className="btn-secondary h-10 px-4 text-sm text-rose-700 hover:border-rose-300"
                >
                  {removing ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  Remove
                </button>
              )}
            </div>
            <p className="text-xs text-[#647871]">
              PNG, JPEG, or WEBP &bull; max 2 MB &bull; Stored privately in Tigris.
              Falls back to your initials automatically if removed.
            </p>
          </div>
        </motion.section>

        {/* Basic Info Form */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="lg:col-span-7 surface-card rounded-2xl border border-[#dfe6e3] p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#0c1a17]">
              Basic Information
            </h2>
            <p className="text-sm text-[#465b55] mt-0.5">
              These details appear in your workspace sidebar and on client-facing billing summaries.
            </p>
          </div>

          <SectionDivider />

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5"
              >
                <User className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full h-11 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
              />
            </div>

            <div>
              <label
                htmlFor="profile-business"
                className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5"
              >
                <Building2 className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                Studio / Agency Name
              </label>
              <input
                id="profile-business"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Enter studio or agency name"
                className="w-full h-11 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={initialUser.email}
                className="w-full h-11 rounded-xl border border-[#e2e7e4] bg-[#f1f5f3] px-3.5 text-sm text-[#465b55] cursor-not-allowed"
              />
            </div>

            {initialUser.isDemo && (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/75 px-4 py-3 text-sm text-[#1d4ed8]">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Demo mode allows previewing this page; sign up for a free account to upload a custom profile picture.
                </span>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary h-10 px-5 text-sm"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : saved ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : null}
                <span>
                  {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
                </span>
              </button>
            </div>
          </form>
        </motion.section>
      </div>
    </main>
  );
}
