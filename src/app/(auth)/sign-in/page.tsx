import { Suspense } from "react";
import { Skeleton } from "@/components/ui/display";
import { SignInForm } from "@/features/identity/components/auth-forms";
import { DEMO_ACCOUNTS } from "@/lib/db/seed/demo-accounts";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  const demoAccounts = process.env.SEED_DEMO_DATA === "false" ? [] : DEMO_ACCOUNTS;
  return (
    <>
      <h1 className="font-display text-3xl">Welcome back</h1>
      <p className="mt-2 mb-6 text-sm text-muted">Sign in to log sessions, join campaigns and play Ocean Quest.</p>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <SignInForm demoAccounts={demoAccounts} />
      </Suspense>
    </>
  );
}
