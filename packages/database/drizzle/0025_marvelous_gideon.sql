CREATE TABLE "feature_flag_state" (
	"environment" text NOT NULL,
	"key" text NOT NULL,
	"enabled" boolean NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flag_state_pk" PRIMARY KEY("environment","key"),
	CONSTRAINT "feature_flag_state_key_check" CHECK ("feature_flag_state"."key" = 'managed-databases'),
	CONSTRAINT "feature_flag_state_environment_check" CHECK ("feature_flag_state"."environment" IN ('development', 'test', 'preview', 'production'))
);
