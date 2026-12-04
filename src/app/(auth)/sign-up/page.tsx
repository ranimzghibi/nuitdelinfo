import { SignUpForm } from "@/features/identity/components/auth-forms";

export const metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Join the swell</h1>
      <p className="mt-2 mb-6 text-sm text-muted">
        Every session, observation and beach cleanup becomes part of the community&apos;s impact.
      </p>
      <SignUpForm />
    </>
  );
}
