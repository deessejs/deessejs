CREATE TYPE "public"."enterprise_inquiry_request_type" AS ENUM('enterprise', 'delivery');--> statement-breakpoint
CREATE TYPE "public"."enterprise_inquiry_status" AS ENUM('new', 'in_review', 'qualified', 'closed', 'spam');--> statement-breakpoint
CREATE TABLE "enterprise_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_type" "enterprise_inquiry_request_type" NOT NULL,
	"status" "enterprise_inquiry_status" DEFAULT 'new' NOT NULL,
	"full_name" text NOT NULL,
	"work_email" text NOT NULL,
	"company_name" text,
	"message" text,
	"company_size" text,
	"company_website" text,
	"country_code" text,
	"region" text,
	"repository_url" text,
	"architecture" text,
	"target_database_cloud" text,
	"deadline" text,
	"idempotency_key" uuid NOT NULL,
	"request_fingerprint" text NOT NULL,
	"status_updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status_updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enterprise_inquiries_request_fields_check" CHECK ((
    (length(trim("enterprise_inquiries"."full_name")) > 0 AND length(trim("enterprise_inquiries"."work_email")) > 0 AND (
      ("enterprise_inquiries"."request_type" = 'enterprise' AND "enterprise_inquiries"."company_name" IS NOT NULL AND length(trim("enterprise_inquiries"."company_name")) > 0 AND "enterprise_inquiries"."message" IS NOT NULL AND length(trim("enterprise_inquiries"."message")) >= 20 AND "enterprise_inquiries"."repository_url" IS NULL AND "enterprise_inquiries"."architecture" IS NULL AND "enterprise_inquiries"."target_database_cloud" IS NULL AND "enterprise_inquiries"."deadline" IS NULL)
    OR
      ("enterprise_inquiries"."request_type" = 'delivery' AND "enterprise_inquiries"."message" IS NULL AND "enterprise_inquiries"."company_size" IS NULL AND "enterprise_inquiries"."company_website" IS NULL AND "enterprise_inquiries"."country_code" IS NULL AND "enterprise_inquiries"."region" IS NULL AND "enterprise_inquiries"."repository_url" IS NOT NULL AND "enterprise_inquiries"."architecture" IS NOT NULL AND "enterprise_inquiries"."architecture" IN ('saas-multi-tenant', 'e-commerce', 'internal-portal', 'top-of-funnel') AND "enterprise_inquiries"."target_database_cloud" IS NOT NULL AND length(trim("enterprise_inquiries"."target_database_cloud")) > 0 AND "enterprise_inquiries"."deadline" IS NOT NULL AND "enterprise_inquiries"."deadline" IN ('under-2-weeks', '1-month', 'flexible'))
    ))
  )),
	CONSTRAINT "enterprise_inquiries_fingerprint_check" CHECK ("enterprise_inquiries"."request_fingerprint" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "enterprise_inquiries" ADD CONSTRAINT "enterprise_inquiries_status_updated_by_user_id_fk" FOREIGN KEY ("status_updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "enterprise_inquiries_idempotency_key_uidx" ON "enterprise_inquiries" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "enterprise_inquiries_created_at_id_idx" ON "enterprise_inquiries" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "enterprise_inquiries_request_type_created_at_id_idx" ON "enterprise_inquiries" USING btree ("request_type","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "enterprise_inquiries_status_created_at_id_idx" ON "enterprise_inquiries" USING btree ("status","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);