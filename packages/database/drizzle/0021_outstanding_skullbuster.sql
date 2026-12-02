ALTER TABLE "template_repository_snapshots" ADD COLUMN "source_commit_sha" text;--> statement-breakpoint
ALTER TABLE "template_repository_snapshots" ADD COLUMN "preview_image_path" text;--> statement-breakpoint
ALTER TABLE "template_repository_snapshots" ADD COLUMN "preview_image_object_id" uuid;--> statement-breakpoint
ALTER TABLE "template_publications" ADD COLUMN "preview_image_path" text;--> statement-breakpoint
ALTER TABLE "template_publications" ADD COLUMN "preview_image_object_id" uuid;--> statement-breakpoint
ALTER TABLE "template_repository_snapshots" ADD CONSTRAINT "template_repository_snapshots_preview_image_object_id_storage_objects_id_fk" FOREIGN KEY ("preview_image_object_id") REFERENCES "public"."storage_objects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_publications" ADD CONSTRAINT "template_publications_preview_image_object_id_storage_objects_id_fk" FOREIGN KEY ("preview_image_object_id") REFERENCES "public"."storage_objects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_repository_snapshots" ADD CONSTRAINT "template_repository_snapshots_source_commit_sha_check" CHECK ("template_repository_snapshots"."source_commit_sha" IS NULL OR "template_repository_snapshots"."source_commit_sha" ~ '^[0-9a-f]{40}$');