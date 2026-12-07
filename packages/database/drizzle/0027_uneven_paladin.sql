CREATE TYPE "public"."design_system_event_type" AS ENUM('publish', 'rollback', 'unpublish');--> statement-breakpoint
CREATE TYPE "public"."design_system_kind" AS ENUM('component', 'section');--> statement-breakpoint
CREATE TABLE "design_system_drafts" (
	"item_id" uuid PRIMARY KEY NOT NULL,
	"revision" integer NOT NULL,
	"metadata" text NOT NULL,
	"registry_item" text NOT NULL,
	"content_digest" text NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_system_drafts_revision_check" CHECK ("design_system_drafts"."revision" > 0),
	CONSTRAINT "design_system_drafts_digest_check" CHECK ("design_system_drafts"."content_digest" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "design_system_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "design_system_kind" NOT NULL,
	"slug" text NOT NULL,
	"current_version" integer,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_system_items_slug_check" CHECK ("design_system_items"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "design_system_items_current_version_check" CHECK ("design_system_items"."current_version" IS NULL OR "design_system_items"."current_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "design_system_publication_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"event_type" "design_system_event_type" NOT NULL,
	"from_version" integer,
	"to_version" integer,
	"reason" text,
	"actor_id" text NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_system_versions" (
	"item_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"metadata" text NOT NULL,
	"registry_item" text NOT NULL,
	"content_digest" text NOT NULL,
	"published_by" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_system_versions_pk" PRIMARY KEY("item_id","version"),
	CONSTRAINT "design_system_versions_version_check" CHECK ("design_system_versions"."version" > 0),
	CONSTRAINT "design_system_versions_digest_check" CHECK ("design_system_versions"."content_digest" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "design_system_drafts" ADD CONSTRAINT "design_system_drafts_item_id_design_system_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."design_system_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_drafts" ADD CONSTRAINT "design_system_drafts_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_items" ADD CONSTRAINT "design_system_items_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_publication_events" ADD CONSTRAINT "design_system_publication_events_item_id_design_system_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."design_system_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_publication_events" ADD CONSTRAINT "design_system_publication_events_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_versions" ADD CONSTRAINT "design_system_versions_item_id_design_system_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."design_system_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_system_versions" ADD CONSTRAINT "design_system_versions_published_by_user_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_system_items_slug_uidx" ON "design_system_items" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "design_system_publication_events_item_idx" ON "design_system_publication_events" USING btree ("item_id","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "design_system_versions_published_idx" ON "design_system_versions" USING btree ("item_id","published_at" DESC NULLS LAST);