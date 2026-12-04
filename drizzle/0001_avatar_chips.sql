ALTER TABLE "profiles" ALTER COLUMN "avatar" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "avatar" SET DEFAULT 'turtle'::text;--> statement-breakpoint
DROP TYPE "public"."avatar_kind";--> statement-breakpoint
CREATE TYPE "public"."avatar_kind" AS ENUM('turtle', 'fish', 'shell', 'shrimp', 'anchor', 'sailboat', 'waves', 'sun');--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "avatar" SET DEFAULT 'turtle'::"public"."avatar_kind";--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "avatar" SET DATA TYPE "public"."avatar_kind" USING "avatar"::"public"."avatar_kind";