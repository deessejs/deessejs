CREATE TYPE "public"."design_system_review_decision" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TABLE "design_system_image_uploads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"object_id" uuid NOT NULL,
	"staged_key" text NOT NULL,
	"created_by" text NOT NULL,
	"expected_content_type" text NOT NULL,
	"expected_byte_size" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_system_image_uploads_object_id_unique" UNIQUE("object_id"),
	CONSTRAINT "design_system_image_uploads_staged_key_unique" UNIQUE("staged_key")
);
--> statement-breakpoint
CREATE TABLE "design_system_reviews" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"item_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"content_digest" text NOT NULL,
	"decision" "design_system_review_decision" NOT NULL,
	"comment" text,
	"reviewer_id" text NOT NULL,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_system_reviews_revision_check" CHECK ("design_system_reviews"."revision" > 0),
	CONSTRAINT "design_system_reviews_digest_check" CHECK ("design_system_reviews"."content_digest" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "design_system_drafts" ADD COLUMN "preview_image_object_id" uuid;--> statement-breakpoint
ALTER TABLE "design_system_versions" ADD COLUMN "preview_image_object_id" uuid;--> statement-breakpoint
ALTER TABLE "design_system_image_uploads" ADD CONSTRAINT "design_system_image_uploads_item_id_design_system_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."design_system_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_image_uploads" ADD CONSTRAINT "design_system_image_uploads_object_id_storage_objects_id_fk" FOREIGN KEY ("object_id") REFERENCES "public"."storage_objects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_image_uploads" ADD CONSTRAINT "design_system_image_uploads_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_reviews" ADD CONSTRAINT "design_system_reviews_item_id_design_system_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."design_system_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_reviews" ADD CONSTRAINT "design_system_reviews_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "design_system_reviews_item_idx" ON "design_system_reviews" USING btree ("item_id","reviewed_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "design_system_drafts" ADD CONSTRAINT "design_system_drafts_preview_image_object_id_storage_objects_id_fk" FOREIGN KEY ("preview_image_object_id") REFERENCES "public"."storage_objects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_versions" ADD CONSTRAINT "design_system_versions_preview_image_object_id_storage_objects_id_fk" FOREIGN KEY ("preview_image_object_id") REFERENCES "public"."storage_objects"("id") ON DELETE restrict ON UPDATE no action;