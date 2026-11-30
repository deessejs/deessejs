CREATE TYPE "public"."project_inquiry_email_kind" AS ENUM('acknowledgement', 'support_notification');--> statement-breakpoint
CREATE TYPE "public"."project_inquiry_email_state" AS ENUM('pending', 'processing', 'sent', 'failed');--> statement-breakpoint
CREATE TABLE "project_inquiry_email_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"kind" "project_inquiry_email_kind" NOT NULL,
	"state" "project_inquiry_email_state" DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp with time zone,
	"claim_token" uuid,
	"sent_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_inquiry_email_outbox" ADD CONSTRAINT "project_inquiry_email_outbox_inquiry_id_project_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."project_inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "project_inquiry_email_outbox_inquiry_kind_uidx" ON "project_inquiry_email_outbox" USING btree ("inquiry_id","kind");--> statement-breakpoint
CREATE INDEX "project_inquiry_email_outbox_pending_idx" ON "project_inquiry_email_outbox" USING btree ("state","next_attempt_at");