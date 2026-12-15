CREATE TABLE "managed_vercel_project" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"project_id" text NOT NULL,
	"vercel_team_id" text NOT NULL,
	"vercel_project_id" text,
	"operation_key" text NOT NULL,
	"project_name" text NOT NULL,
	"state" text DEFAULT 'provisioning' NOT NULL,
	"create_requested_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "managed_vercel_project" ADD CONSTRAINT "managed_vercel_project_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_vercel_project" ADD CONSTRAINT "managed_vercel_project_project_id_github_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."github_project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "managed_vercel_project_org_project_uidx" ON "managed_vercel_project" USING btree ("organization_id","project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "managed_vercel_project_team_project_uidx" ON "managed_vercel_project" USING btree ("vercel_team_id","vercel_project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "managed_vercel_project_operation_uidx" ON "managed_vercel_project" USING btree ("operation_key");