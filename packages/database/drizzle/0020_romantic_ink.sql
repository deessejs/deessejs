CREATE TYPE "public"."project_inquiry_project_type" AS ENUM('mobile_app', 'saas', 'api', 'package_sdk', 'mcp_integration', 'other');--> statement-breakpoint
CREATE TYPE "public"."project_inquiry_status" AS ENUM('new', 'in_review', 'qualified', 'closed', 'spam');--> statement-breakpoint
CREATE TABLE "project_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "project_inquiry_status" DEFAULT 'new' NOT NULL,
	"full_name" text NOT NULL,
	"work_email" text NOT NULL,
	"project_types" "project_inquiry_project_type"[] NOT NULL,
	"message" text NOT NULL,
	"company_name" text,
	"company_size" text,
	"company_website" text,
	"idempotency_key" uuid NOT NULL,
	"request_fingerprint" text NOT NULL,
	"status_updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status_updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_inquiries_required_fields_check" CHECK (length(trim("project_inquiries"."full_name")) > 0 AND length(trim("project_inquiries"."work_email")) > 0 AND length(trim("project_inquiries"."message")) >= 20 AND length(trim("project_inquiries"."message")) <= 2000 AND ("project_inquiries"."company_name" IS NULL OR (length(trim("project_inquiries"."company_name")) > 0 AND length("project_inquiries"."company_name") <= 200)) AND ("project_inquiries"."company_size" IS NULL OR (length(trim("project_inquiries"."company_size")) > 0 AND length("project_inquiries"."company_size") <= 100)) AND ("project_inquiries"."company_website" IS NULL OR (length(trim("project_inquiries"."company_website")) > 0 AND length("project_inquiries"."company_website") <= 2048))),
	CONSTRAINT "project_inquiries_project_types_check" CHECK (cardinality("project_inquiries"."project_types") > 0 AND array_position("project_inquiries"."project_types", NULL) IS NULL),
	CONSTRAINT "project_inquiries_fingerprint_check" CHECK ("project_inquiries"."request_fingerprint" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "project_inquiries" ADD CONSTRAINT "project_inquiries_status_updated_by_user_id_fk" FOREIGN KEY ("status_updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "project_inquiries_idempotency_key_uidx" ON "project_inquiries" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "project_inquiries_created_at_id_idx" ON "project_inquiries" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "project_inquiries_status_created_at_id_idx" ON "project_inquiries" USING btree ("status","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "project_inquiries_project_types_gin_idx" ON "project_inquiries" USING gin ("project_types");