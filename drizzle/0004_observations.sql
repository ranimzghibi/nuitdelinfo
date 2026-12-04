CREATE TYPE "public"."report_category" AS ENUM('beach_litter', 'floating_litter', 'polluted_water', 'bad_smell', 'other');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('unverified', 'community_confirmed', 'organizer_verified');--> statement-breakpoint
CREATE TYPE "public"."water_clarity" AS ENUM('clear', 'murky', 'discolored');--> statement-breakpoint
CREATE TYPE "public"."wave_size" AS ENUM('flat', 'small', 'medium', 'big');--> statement-breakpoint
CREATE TYPE "public"."wind_kind" AS ENUM('none', 'offshore', 'cross', 'onshore');--> statement-breakpoint
CREATE TABLE "environmental_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"spot_id" uuid,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"category" "report_category" NOT NULL,
	"description" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"photo" text,
	"hazardous" boolean DEFAULT false NOT NULL,
	"status" "report_status" DEFAULT 'unverified' NOT NULL,
	"verified_by" uuid,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_lat_ck" CHECK ("environmental_reports"."lat" between -90 and 90),
	CONSTRAINT "reports_lng_ck" CHECK ("environmental_reports"."lng" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "report_confirmations" (
	"report_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_confirmations_report_id_user_id_pk" PRIMARY KEY("report_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "surf_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"spot_id" uuid NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"wave_size" "wave_size",
	"wind" "wind_kind",
	"water_clarity" "water_clarity",
	"conditions_note" text DEFAULT '' NOT NULL,
	"people_estimate" integer,
	"activities" text[] DEFAULT '{}'::text[] NOT NULL,
	"swimmers" integer,
	"practitioners" integer,
	"boats_fishing" integer,
	"boats_leisure" integer,
	"boats_sailing" integer,
	"products_used" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "surf_sessions_order_ck" CHECK ("surf_sessions"."ended_at" > "surf_sessions"."started_at"),
	CONSTRAINT "surf_sessions_duration_ck" CHECK ("surf_sessions"."duration_minutes" between 1 and 720)
);
--> statement-breakpoint
ALTER TABLE "environmental_reports" ADD CONSTRAINT "environmental_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "environmental_reports" ADD CONSTRAINT "environmental_reports_spot_id_spots_id_fk" FOREIGN KEY ("spot_id") REFERENCES "public"."spots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "environmental_reports" ADD CONSTRAINT "environmental_reports_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_confirmations" ADD CONSTRAINT "report_confirmations_report_id_environmental_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."environmental_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_confirmations" ADD CONSTRAINT "report_confirmations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surf_sessions" ADD CONSTRAINT "surf_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surf_sessions" ADD CONSTRAINT "surf_sessions_spot_id_spots_id_fk" FOREIGN KEY ("spot_id") REFERENCES "public"."spots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reports_observed_idx" ON "environmental_reports" USING btree ("observed_at");--> statement-breakpoint
CREATE INDEX "reports_spot_idx" ON "environmental_reports" USING btree ("spot_id");--> statement-breakpoint
CREATE INDEX "reports_category_idx" ON "environmental_reports" USING btree ("category");--> statement-breakpoint
CREATE INDEX "surf_sessions_user_idx" ON "surf_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "surf_sessions_spot_started_idx" ON "surf_sessions" USING btree ("spot_id","started_at");