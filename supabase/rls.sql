-- Row Level Security for a Supabase deployment of Ocean Pulse.
--
-- Architecture: every read and write goes through the Next.js server (Server
-- Actions / Route Handlers) connected with DATABASE_URL as the service role,
-- where authorization is enforced and tested in the service layer
-- (requireGroupRole, ownership checks, two-person verification).
--
-- Defense in depth: enabling RLS with NO permissive policy for the `anon` and
-- `authenticated` roles means the public Supabase API (anon key) can neither
-- read nor modify any table directly. The table owner used by the server
-- (DATABASE_URL) is not subject to RLS (no FORCE), so the app keeps working.
--
-- Apply after the Drizzle migrations:  psql "$DATABASE_URL" -f supabase/rls.sql
-- Per-user policies on auth.uid() come with the Supabase Auth adapter (deferred,
-- see docs/adr/0003-auth-and-authorization.md).

ALTER TABLE public."ai_generations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."ai_generations" FROM anon, authenticated;
ALTER TABLE public."auth_sessions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."auth_sessions" FROM anon, authenticated;
ALTER TABLE public."badges" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."badges" FROM anon, authenticated;
ALTER TABLE public."campaign_impact_reports" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."campaign_impact_reports" FROM anon, authenticated;
ALTER TABLE public."campaign_participants" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."campaign_participants" FROM anon, authenticated;
ALTER TABLE public."campaign_updates" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."campaign_updates" FROM anon, authenticated;
ALTER TABLE public."campaigns" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."campaigns" FROM anon, authenticated;
ALTER TABLE public."challenge_participants" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."challenge_participants" FROM anon, authenticated;
ALTER TABLE public."challenges" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."challenges" FROM anon, authenticated;
ALTER TABLE public."environmental_reports" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."environmental_reports" FROM anon, authenticated;
ALTER TABLE public."group_members" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."group_members" FROM anon, authenticated;
ALTER TABLE public."groups" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."groups" FROM anon, authenticated;
ALTER TABLE public."missions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."missions" FROM anon, authenticated;
ALTER TABLE public."notifications" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."notifications" FROM anon, authenticated;
ALTER TABLE public."point_events" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."point_events" FROM anon, authenticated;
ALTER TABLE public."profiles" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."profiles" FROM anon, authenticated;
ALTER TABLE public."quest_draws" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."quest_draws" FROM anon, authenticated;
ALTER TABLE public."report_confirmations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."report_confirmations" FROM anon, authenticated;
ALTER TABLE public."spots" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."spots" FROM anon, authenticated;
ALTER TABLE public."surf_sessions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."surf_sessions" FROM anon, authenticated;
ALTER TABLE public."user_badges" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."user_badges" FROM anon, authenticated;
ALTER TABLE public."user_missions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."user_missions" FROM anon, authenticated;
ALTER TABLE public."users" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."users" FROM anon, authenticated;

-- Drizzle's migration journal is internal too.
REVOKE ALL ON SCHEMA drizzle FROM anon, authenticated;
