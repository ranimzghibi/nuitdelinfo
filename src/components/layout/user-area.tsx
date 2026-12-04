import Link from "next/link";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/features/identity/components/user-menu";
import { getCurrentUser } from "@/lib/auth/current-user";

/** Session-aware header actions (streams in behind the header's Suspense boundary). */
export async function UserArea() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/sign-up">Join</Link>
        </Button>
      </div>
    );
  }
  return <UserMenu displayName={user.displayName} avatar={user.avatar} />;
}
