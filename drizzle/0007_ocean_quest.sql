CREATE TYPE "public"."draw_kind" AS ENUM('wheel', 'cards');--> statement-breakpoint
CREATE TYPE "public"."mission_category" AS ENUM('environmental', 'learning', 'community', 'surf_knowledge', 'smart_gear');--> statement-breakpoint
CREATE TYPE "public"."mission_status" AS ENUM('active', 'completed');--> statement-breakpoint
CREATE TABLE "missions" (
	"code" text PRIMARY KEY NOT NULL,
	"category" "mission_category" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"trigger_event" text NOT NULL,
	"points" integer NOT NULL,
	"href" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quest_draws" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "draw_kind" NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mission_code" text NOT NULL,
	"status" "mission_status" DEFAULT 'active' NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "quest_draws" ADD CONSTRAINT "quest_draws_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_missions" ADD CONSTRAINT "user_missions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_missions" ADD CONSTRAINT "user_missions_mission_code_missions_code_fk" FOREIGN KEY ("mission_code") REFERENCES "public"."missions"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quest_draws_user_created_idx" ON "quest_draws" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "user_missions_user_idx" ON "user_missions" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_missions_one_active_uq" ON "user_missions" USING btree ("user_id","mission_code") WHERE "user_missions"."status" = 'active';--> statement-breakpoint
-- Reference data: mission catalogue (mirrors src/features/gamification/domain/activity.ts).
INSERT INTO "missions" ("code","category","title","description","trigger_event","points","href") VALUES
  ('env_report','environmental','Report an observation','Put a piece of litter, a bad smell or discoloured water on the map.','report.created',15,'/reports/new'),
  ('env_confirm','environmental','Confirm an observation','Saw something another member reported? Confirm it.','report.confirmed',10,'/reports'),
  ('env_session','environmental','Log a surf session','Add your next session — Surfrider details welcome.','session.logged',10,'/surf/new'),
  ('learn_card','learning','Flip a science card','Reveal a Mystery Card with a sourced ocean fact.','card.read',5,'/quest#cards'),
  ('learn_dashboard','learning','Read the pulse of the coast','Open the Explore dashboard and its Ocean Insights.','dashboard.viewed',5,'/explore'),
  ('com_campaign','community','Join a campaign','Sign up for a cleanup, an awareness day or a surf day.','campaign.joined',15,'/campaigns'),
  ('com_group','community','Join a group','Team up with a local group.','group.joined',10,'/groups'),
  ('surf_safety','surf_knowledge','Learn a water-safety tip','Reveal a safety Mystery Card (rip currents, hazards…).','safety_card.read',5,'/quest#cards'),
  ('gear_sheet','smart_gear','Read a Smart Gear sheet','Open an adaptive product sheet.','gear.viewed',5,'/gear'),
  ('gear_level','smart_gear','Change the knowledge level','Switch a product sheet between Beginner and Expert.','gear.level_changed',5,'/gear'),
  ('gear_compare','smart_gear','Compare two products','Use the side-by-side comparison.','gear.compared',5,'/gear/compare')
ON CONFLICT ("code") DO NOTHING;
