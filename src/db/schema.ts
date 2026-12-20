import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// 1. Workspace owners (freelancers / agency leads)
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: varchar('name', { length: 120 }).notNull(),
  businessName: varchar('business_name', { length: 160 }),
  avatarKey: text('avatar_key'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 2. Client projects with baseline budget
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 160 }).notNull(),
    clientName: varchar('client_name', { length: 120 }).notNull(),
    clientEmail: varchar('client_email', { length: 255 }),
    currency: varchar('currency', { length: 3 }).notNull().default('USD'),
    originalBudgetCents: integer('original_budget_cents').notNull(),
    hourlyRateCents: integer('hourly_rate_cents').notNull(),
    status: varchar('status', { length: 20 }).notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_projects_user_id').on(table.userId),
    check('chk_projects_original_budget', sql`${table.originalBudgetCents} >= 0`),
    check('chk_projects_hourly_rate', sql`${table.hourlyRateCents} >= 0`),
    check(
      'chk_projects_status',
      sql`${table.status} IN ('active', 'completed', 'archived')`
    ),
  ]
);

// 3. Original agreed deliverables (the baseline boundary)
export const scopeItems = pgTable(
  'scope_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description'),
    isCompleted: boolean('is_completed').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_scope_items_project_id').on(table.projectId)]
);

// 4. Incoming requests & client approval state
export const changeRequests = pgTable(
  'change_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description').notNull(),
    classification: varchar('classification', { length: 20 })
      .notNull()
      .default('out_of_scope'),
    estimatedHours: numeric('estimated_hours', { precision: 6, scale: 2 })
      .notNull()
      .default('0'),
    extraCostCents: integer('extra_cost_cents').notNull().default(0),
    status: varchar('status', { length: 24 }).notNull().default('draft'),
    approvalToken: varchar('approval_token', { length: 64 }).unique(),
    tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
    clientDecisionNote: text('client_decision_note'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_change_requests_project_id').on(table.projectId),
    index('idx_change_requests_token')
      .on(table.approvalToken)
      .where(sql`${table.approvalToken} IS NOT NULL`),
    check(
      'chk_cr_classification',
      sql`${table.classification} IN ('in_scope', 'out_of_scope')`
    ),
    check('chk_cr_estimated_hours', sql`${table.estimatedHours} >= 0`),
    check('chk_cr_extra_cost', sql`${table.extraCostCents} >= 0`),
    check(
      'chk_cr_status',
      sql`${table.status} IN ('draft', 'pending_approval', 'approved', 'deferred', 'rejected')`
    ),
  ]
);

// 5. Immutable decision history
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    changeRequestId: uuid('change_request_id')
      .notNull()
      .references(() => changeRequests.id, { onDelete: 'cascade' }),
    actorType: varchar('actor_type', { length: 16 }).notNull(),
    actorName: varchar('actor_name', { length: 120 }).notNull(),
    action: varchar('action', { length: 32 }).notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_audit_logs_cr_id').on(table.changeRequestId),
    check(
      'chk_audit_actor_type',
      sql`${table.actorType} IN ('freelancer', 'client')`
    ),
    check(
      'chk_audit_action',
      sql`${table.action} IN ('created', 'sent_for_approval', 'approved', 'deferred', 'rejected')`
    ),
  ]
);

// 6. Proof attachments (decoupled storage_key for dynamic presigned URLs)
export const attachments = pgTable(
  'attachments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    changeRequestId: uuid('change_request_id')
      .notNull()
      .references(() => changeRequests.id, { onDelete: 'cascade' }),
    storageKey: text('storage_key').notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_attachments_cr_id').on(table.changeRequestId),
    check('chk_attachments_size_bytes', sql`${table.sizeBytes} > 0`),
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ScopeItem = typeof scopeItems.$inferSelect;
export type NewScopeItem = typeof scopeItems.$inferInsert;
export type ChangeRequest = typeof changeRequests.$inferSelect;
export type NewChangeRequest = typeof changeRequests.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;
