'use client';

import React, { useRef, useState } from 'react';
import {
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_ATTACHMENTS_PER_REQUEST,
} from '@/lib/validations';
import { AttachmentLightbox, type LightboxAttachment } from './attachment-lightbox';
import { useToast } from './toast-provider';

export interface AttachmentItem {
  id: string;
  changeRequestId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  downloadUrl: string | null;
}

interface AttachmentUploaderProps {
  changeRequestId: string;
  attachments: AttachmentItem[];
  isDemo: boolean;
  onChange: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentUploader({
  changeRequestId,
  attachments,
  isDemo,
  onChange,
}: AttachmentUploaderProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewAtt, setPreviewAtt] = useState<LightboxAttachment | null>(null);

  const atLimit = attachments.length >= MAX_ATTACHMENTS_PER_REQUEST;

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;

    if (isDemo) {
      toast('Sign up for a free account to upload custom files.', 'info');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (atLimit) {
      toast(
        `Maximum of ${MAX_ATTACHMENTS_PER_REQUEST} proof files per request.`,
        'error'
      );
      return;
    }

    if (
      !(ALLOWED_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      toast('Only PNG, JPEG, WEBP, and PDF files are allowed.', 'error');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      toast('File must be 5 MB or smaller.', 'error');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      // 1. Request presigned PUT URL from API
      const presignRes = await fetch(
        `/api/change-requests/${changeRequestId}/attachments/presign`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        }
      );
      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        toast(presignData.error || 'Could not start file upload.', 'error');
        return;
      }

      // 2. Upload directly to Tigris (bypasses Vercel 4.5 MB body limit)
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

      // 3. Confirm metadata in PostgreSQL
      const confirmRes = await fetch(
        `/api/change-requests/${changeRequestId}/attachments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            storageKey: presignData.storageKey,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        }
      );
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) {
        toast(confirmData.error || 'Could not save attachment.', 'error');
        return;
      }

      toast('Proof attachment uploaded!', 'success');
      await onChange();
    } catch {
      toast('Network error uploading file.', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleDelete(attachmentId: string) {
    setDeletingId(attachmentId);
    try {
      const res = await fetch(`/api/attachments/${attachmentId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast(data.error || 'Could not delete attachment.', 'error');
        return;
      }
      toast('Attachment removed.', 'success');
      await onChange();
    } catch {
      toast('Network error deleting attachment.', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-2.5 pt-3 border-t border-[#e2e7e4]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4a5d57]">
          <Paperclip className="h-3.5 w-3.5" />
          <span>
            Proof Attachments ({attachments.length}/{MAX_ATTACHMENTS_PER_REQUEST})
          </span>
          <span className="text-[11px] text-[#647871] hidden sm:inline">
            &bull; PNG, JPEG, WEBP, PDF &bull; max 5 MB
          </span>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading || (!isDemo && atLimit)}
            onClick={() => {
              if (isDemo) {
                toast(
                  'Sign up for a free account to upload custom files.',
                  'info'
                );
                return;
              }
              inputRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:bg-[#eef2f0] hover:border-[#0f766e]/40 px-2.5 py-1 text-[11px] font-medium text-[#0c1a17] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Upload className="h-3 w-3" />
            )}
            <span>{uploading ? 'Uploading...' : 'Attach proof'}</span>
          </button>
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((att) => {
            const isPdf = att.mimeType === 'application/pdf';
            return (
              <div
                key={att.id}
                className="inline-flex items-center gap-2 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] hover:border-[#0f766e]/35 px-2.5 py-1.5 transition-colors text-xs max-w-full"
              >
                {isPdf ? (
                  <FileText className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-[#2563eb] shrink-0" />
                )}
                {att.downloadUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewAtt({
                        id: att.id,
                        fileName: att.fileName,
                        mimeType: att.mimeType,
                        sizeBytes: att.sizeBytes,
                        downloadUrl: att.downloadUrl!,
                      })
                    }
                    className="text-[#0c1a17] hover:text-[#0f766e] truncate max-w-[180px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title={`Preview ${att.fileName} (15-min signed link)`}
                  >
                    <span className="truncate">{att.fileName}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#647871]" aria-hidden="true" />
                  </button>
                ) : (
                  <span
                    className="text-[#4a5d57] truncate max-w-[180px]"
                    title="Tigris storage not configured yet"
                  >
                    {att.fileName}
                  </span>
                )}
                <span className="text-[10px] font-mono text-[#647871] shrink-0">
                  {formatBytes(att.sizeBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(att.id)}
                  disabled={deletingId === att.id}
                  className="text-[#647871] hover:text-rose-600 transition-colors disabled:opacity-50"
                  aria-label={`Remove ${att.fileName}`}
                >
                  {deletingId === att.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {previewAtt && (
        <AttachmentLightbox
          attachment={previewAtt}
          onClose={() => setPreviewAtt(null)}
        />
      )}
    </div>
  );
}
