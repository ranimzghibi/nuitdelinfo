CREATE TYPE "public"."ai_engine" AS ENUM('ai', 'rules');--> statement-breakpoint
CREATE TABLE "ai_generations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module" text NOT NULL,
	"input_hash" text NOT NULL,
	"engine" "ai_engine" NOT NULL,
	"model" text,
	"output" jsonb NOT NULL,
	"latency_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_generations_lookup_idx" ON "ai_generations" USING btree ("module","input_hash");