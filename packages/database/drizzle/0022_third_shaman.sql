CREATE TABLE "managed_database_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"database_id" text NOT NULL,
	"actor_id" text NOT NULL,
	"action" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "managed_database_credential" (
	"id" text PRIMARY KEY NOT NULL,
	"database_id" text NOT NULL,
	"purpose" text NOT NULL,
	"role_name" text NOT NULL,
	"encrypted_uri" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "managed_database_operation" (
	"id" text PRIMARY KEY NOT NULL,
	"database_id" text NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"idempotency_key" text NOT NULL,
	"provider_operation_id" text,
	"requested_by" text NOT NULL,
	"error_code" text,
	"safe_error_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "managed_database_resource" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"environment" text NOT NULL,
	"name" text NOT NULL,
	"region_id" text NOT NULL,
	"status" text DEFAULT 'provisioning' NOT NULL,
	"provider_project_id" text,
	"provider_branch_id" text,
	"provider_database_name" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "managed_database_audit" ADD CONSTRAINT "managed_database_audit_database_id_managed_database_resource_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."managed_database_resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_audit" ADD CONSTRAINT "managed_database_audit_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_credential" ADD CONSTRAINT "managed_database_credential_database_id_managed_database_resource_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."managed_database_resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_operation" ADD CONSTRAINT "managed_database_operation_database_id_managed_database_resource_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."managed_database_resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_operation" ADD CONSTRAINT "managed_database_operation_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_resource" ADD CONSTRAINT "managed_database_resource_project_id_github_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."github_project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "managed_database_resource" ADD CONSTRAINT "managed_database_resource_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "managed_database_audit_database_idx" ON "managed_database_audit" USING btree ("database_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "managed_database_credential_database_purpose_uidx" ON "managed_database_credential" USING btree ("database_id","purpose");--> statement-breakpoint
CREATE UNIQUE INDEX "managed_database_operation_idempotency_uidx" ON "managed_database_operation" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "managed_database_operation_database_idx" ON "managed_database_operation" USING btree ("database_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "managed_database_resource_project_env_name_uidx" ON "managed_database_resource" USING btree ("project_id","environment","name");--> statement-breakpoint
CREATE INDEX "managed_database_resource_project_idx" ON "managed_database_resource" USING btree ("project_id");