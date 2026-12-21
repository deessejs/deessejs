CREATE TYPE "public"."playbook_email_status" AS ENUM('pending', 'accepted', 'failed', 'unknown');--> statement-breakpoint
CREATE TABLE "playbook_signups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"request_id" text NOT NULL,
	"consent_marketing" boolean,
	"email_status" "playbook_email_status" DEFAULT 'pending' NOT NULL,
	"provider_email_id" text
);
--> statement-breakpoint
CREATE INDEX "playbook_signups_submitted_at_id_idx" ON "playbook_signups" USING btree ("submitted_at" DESC NULLS LAST,"id" DESC NULLS LAST);