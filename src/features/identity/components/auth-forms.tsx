"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import { signInAction, signUpAction } from "../server/actions";

export type DemoAccount = { email: string; password: string; name: string; role: string };

export function SignInForm({ demoAccounts }: { demoAccounts: DemoAccount[] }) {
  const next = useSearchParams().get("next") ?? "";
  const [state, onSubmit, pending] = useFormAction(signInAction);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const errors = fieldErrorsOf(state);

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <Field id="email" label="Email" errors={errors.email}>
          <Input
            {...fieldAria("email", errors.email)}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field id="password" label="Password" errors={errors.password}>
          <Input
            {...fieldAria("password", errors.password)}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <FormMessage state={state} />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      {demoAccounts.length > 0 && (
        <section aria-labelledby="demo-heading" className="rounded-sm border border-line bg-paper p-4">
          <h2 id="demo-heading" className="text-sm font-semibold text-ink">
            Demo accounts <span className="font-normal text-muted">(fictional data)</span>
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {demoAccounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                  className="w-full rounded-sm border border-line px-3 py-2 text-left text-sm hover:border-teal-600/60"
                >
                  <span className="block text-ink">{account.name}</span>
                  <span className="block text-xs text-muted">{account.role}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-sm text-muted">
        New to Ocean Pulse?{" "}
        <Link className="text-teal-600 underline-offset-4 hover:underline" href="/sign-up">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function SignUpForm() {
  const [state, onSubmit, pending] = useFormAction(signUpAction);
  const errors = fieldErrorsOf(state);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field id="displayName" label="Display name" errors={errors.displayName} hint="Shown to your groups.">
        <Input {...fieldAria("displayName", errors.displayName)} autoComplete="nickname" required />
      </Field>
      <Field id="email" label="Email" errors={errors.email} hint="Never shown publicly or exported.">
        <Input {...fieldAria("email", errors.email)} type="email" autoComplete="email" required />
      </Field>
      <Field id="password" label="Password" errors={errors.password} hint="At least 8 characters.">
        <Input {...fieldAria("password", errors.password)} type="password" autoComplete="new-password" required />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-sm text-muted">
        Already a member?{" "}
        <Link className="text-teal-600 underline-offset-4 hover:underline" href="/sign-in">
          Sign in
        </Link>
      </p>
    </form>
  );
}
