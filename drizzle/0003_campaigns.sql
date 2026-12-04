CREATE TYPE "public"."campaign_status" AS ENUM('published', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."campaign_type" AS ENUM('beach_cleanup', 'awareness', 'community_surf_day', 'waste_reduction', 'educational');--> statement-breakpoint
CREATE TYPE "public"."goal_unit" AS ENUM('participants', 'bags', 'kg', 'people_reached', 'actions');--> statement-breakpoint
CREATE TYPE "public"."impact_status" AS ENUM('declared', 'verified');--> statement-breakpoint
CREATE TYPE "public"."participant_status" AS ENUM('registered', 'attended', 'no_show');--> statement-breakpoint
CREATE TYPE "public"."update_kind" AS ENUM('launch', 'preparation', 'update', 'result', 'photos', 'upcoming');--> statement-breakpoint
CREATE TABLE "campaign_impact_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"participants_present" integer NOT NULL,
	"bags_collected" integer,
	"estimated_kg" double precision,
	"people_reached" integer,
	"waste_categories" text[] DEFAULT '{}'::text[] NOT NULL,
	"before_image" text,
	"after_image" text,
	"comment" text DEFAULT '' NOT NULL,
	"status" "impact_status" DEFAULT 'declared' NOT NULL,
	"declared_by" uuid,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_impact_reports_campaign_id_unique" UNIQUE("campaign_id"),
	CONSTRAINT "impact_two_person_ck" CHECK ("campaign_impact_reports"."verified_by" is null or "campaign_impact_reports"."verified_by" <> "campaign_impact_reports"."declared_by"),
	CONSTRAINT "impact_non_negative_ck" CHECK ("campaign_impact_reports"."participants_present" >= 0 and coalesce("campaign_impact_reports"."bags_collected", 0) >= 0 and coalesce("campaign_impact_reports"."estimated_kg", 0) >= 0)
);
--> statement-breakpoint
CREATE TABLE "campaign_participants" (
	"campaign_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "participant_status" DEFAULT 'registered' NOT NULL,
	"attendance_marked_by" uuid,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_participants_campaign_id_user_id_pk" PRIMARY KEY("campaign_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "campaign_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"author_id" uuid,
	"kind" "update_kind" NOT NULL,
	"body" text NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"created_by" uuid,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"objective" text NOT NULL,
	"type" "campaign_type" NOT NULL,
	"spot_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"max_participants" integer NOT NULL,
	"goal_target" integer NOT NULL,
	"goal_unit" "goal_unit" NOT NULL,
	"cover_image" text DEFAULT 'preset:waves' NOT NULL,
	"status" "campaign_status" DEFAULT 'published' NOT NULL,
	"safety_ack_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaigns_capacity_ck" CHECK ("campaigns"."max_participants" between 1 and 500),
	CONSTRAINT "campaigns_duration_ck" CHECK ("campaigns"."duration_minutes" between 15 and 1440),
	CONSTRAINT "campaigns_goal_ck" CHECK ("campaigns"."goal_target" > 0)
);
--> statement-breakpoint
ALTER TABLE "campaign_impact_reports" ADD CONSTRAINT "campaign_impact_reports_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_impact_reports" ADD CONSTRAINT "campaign_impact_reports_declared_by_users_id_fk" FOREIGN KEY ("declared_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_impact_reports" ADD CONSTRAINT "campaign_impact_reports_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_participants" ADD CONSTRAINT "campaign_participants_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_participants" ADD CONSTRAINT "campaign_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_participants" ADD CONSTRAINT "campaign_participants_attendance_marked_by_users_id_fk" FOREIGN KEY ("attendance_marked_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_updates" ADD CONSTRAINT "campaign_updates_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_updates" ADD CONSTRAINT "campaign_updates_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_spot_id_spots_id_fk" FOREIGN KEY ("spot_id") REFERENCES "public"."spots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_participants_user_idx" ON "campaign_participants" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "campaign_updates_created_idx" ON "campaign_updates" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "campaign_updates_campaign_idx" ON "campaign_updates" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "campaigns_status_starts_idx" ON "campaigns" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "campaigns_group_idx" ON "campaigns" USING btree ("group_id");