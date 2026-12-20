CREATE TABLE "attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"change_request_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_attachments_size_bytes" CHECK ("attachments"."size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"change_request_id" uuid NOT NULL,
	"actor_type" varchar(16) NOT NULL,
	"actor_name" varchar(120) NOT NULL,
	"action" varchar(32) NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_audit_actor_type" CHECK ("audit_logs"."actor_type" IN ('freelancer', 'client')),
	CONSTRAINT "chk_audit_action" CHECK ("audit_logs"."action" IN ('created', 'sent_for_approval', 'approved', 'deferred', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"classification" varchar(20) DEFAULT 'out_of_scope' NOT NULL,
	"estimated_hours" numeric(6, 2) DEFAULT '0' NOT NULL,
	"extra_cost_cents" integer DEFAULT 0 NOT NULL,
	"status" varchar(24) DEFAULT 'draft' NOT NULL,
	"approval_token" varchar(64),
	"token_expires_at" timestamp with time zone,
	"client_decision_note" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "change_requests_approval_token_unique" UNIQUE("approval_token"),
	CONSTRAINT "chk_cr_classification" CHECK ("change_requests"."classification" IN ('in_scope', 'out_of_scope')),
	CONSTRAINT "chk_cr_estimated_hours" CHECK ("change_requests"."estimated_hours" >= 0),
	CONSTRAINT "chk_cr_extra_cost" CHECK ("change_requests"."extra_cost_cents" >= 0),
	CONSTRAINT "chk_cr_status" CHECK ("change_requests"."status" IN ('draft', 'pending_approval', 'approved', 'deferred', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"client_name" varchar(120) NOT NULL,
	"client_email" varchar(255),
	"currency" varchar(3) DEFAULT 'USD' NOT NULL,
	"original_budget_cents" integer NOT NULL,
	"hourly_rate_cents" integer NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_projects_original_budget" CHECK ("projects"."original_budget_cents" >= 0),
	CONSTRAINT "chk_projects_hourly_rate" CHECK ("projects"."hourly_rate_cents" >= 0),
	CONSTRAINT "chk_projects_status" CHECK ("projects"."status" IN ('active', 'completed', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "scope_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	"is_completed" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"business_name" varchar(160),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_change_request_id_change_requests_id_fk" FOREIGN KEY ("change_request_id") REFERENCES "public"."change_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_change_request_id_change_requests_id_fk" FOREIGN KEY ("change_request_id") REFERENCES "public"."change_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scope_items" ADD CONSTRAINT "scope_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_attachments_cr_id" ON "attachments" USING btree ("change_request_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_cr_id" ON "audit_logs" USING btree ("change_request_id");--> statement-breakpoint
CREATE INDEX "idx_change_requests_project_id" ON "change_requests" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "idx_change_requests_token" ON "change_requests" USING btree ("approval_token") WHERE "change_requests"."approval_token" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_projects_user_id" ON "projects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_scope_items_project_id" ON "scope_items" USING btree ("project_id");