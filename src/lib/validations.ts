import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from './money';

// --- Storage / Attachment Constants ---
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
] as const;

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_REQUEST = 3;

// --- Auth Schemas ---
export const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  name: z.string().trim().min(2, 'Name is required').max(120),
  businessName: z.string().trim().max(160).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

// --- Project Schemas ---
export const projectStatusSchema = z.enum(['active', 'completed', 'archived']);

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name is required').max(160),
  clientName: z.string().trim().min(2, 'Client name is required').max(120),
  clientEmail: z
    .string()
    .trim()
    .email('Invalid client email')
    .max(255)
    .optional()
    .or(z.literal('')),
  currency: z.enum(SUPPORTED_CURRENCIES).default('USD'),
  originalBudgetCents: z.number().int().min(0, 'Budget must be 0 or greater'),
  hourlyRateCents: z.number().int().min(0, 'Hourly rate must be 0 or greater'),
});

export const updateProjectSchema = createProjectSchema
  .partial()
  .extend({
    status: projectStatusSchema.optional(),
  });

// --- Scope Item Schemas ---
export const createScopeItemSchema = z.object({
  title: z.string().trim().min(2, 'Deliverable title is required').max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  sortOrder: z.number().int().min(0).optional(),
});

export const updateScopeItemSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isCompleted: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// --- Change Request Schemas ---
export const classificationSchema = z.enum(['in_scope', 'out_of_scope']);
export const changeRequestStatusSchema = z.enum([
  'draft',
  'pending_approval',
  'approved',
  'deferred',
  'rejected',
]);

export const createChangeRequestSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(200),
  description: z.string().trim().min(2, 'Description is required').max(4000),
  classification: classificationSchema.default('out_of_scope'),
  estimatedHours: z.number().min(0).max(9999.99).default(0),
  extraCostCents: z.number().int().min(0).optional(),
});

export const updateChangeRequestSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(2).max(4000).optional(),
  classification: classificationSchema.optional(),
  estimatedHours: z.number().min(0).max(9999.99).optional(),
  extraCostCents: z.number().int().min(0).optional(),
  status: changeRequestStatusSchema.optional(),
});

// --- Public Client Approval Schema ---
export const publicApprovalDecisionSchema = z.object({
  decision: z.enum(['approved', 'deferred']),
  clientName: z.string().trim().min(2, 'Your name is required').max(120),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
});

// --- Attachment Schemas ---
export const presignAttachmentSchema = z.object({
  fileName: z.string().trim().min(1, 'File name is required').max(255),
  mimeType: z.enum(ALLOWED_ATTACHMENT_MIME_TYPES, {
    message: 'Only PNG, JPEG, WEBP, and PDF files are allowed',
  }),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_ATTACHMENT_SIZE_BYTES, 'File size must be 5 MB or less'),
});

export const confirmAttachmentSchema = presignAttachmentSchema.extend({
  storageKey: z.string().trim().min(1, 'Storage key is required').max(512),
});

// --- Profile & Avatar Schemas ---
export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  businessName: z.string().trim().max(160).optional().or(z.literal('')),
});

export const presignAvatarSchema = z.object({
  fileName: z.string().trim().min(1, 'File name is required').max(255),
  mimeType: z.enum(ALLOWED_AVATAR_MIME_TYPES, {
    message: 'Only PNG, JPEG, and WEBP images are allowed',
  }),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_AVATAR_SIZE_BYTES, 'Profile picture must be 2 MB or less'),
});

export const confirmAvatarSchema = z.object({
  storageKey: z.string().trim().min(1, 'Storage key is required').max(512),
});
