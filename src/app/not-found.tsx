import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/layout/logo";

export const metadata = { title: "Lost at sea" };

/** Casino-themed 404 (CGI bonus reference): the card you drew isn't in the deck. */
export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
      <div className="relative flex h-56 w-40 rotate-[-6deg] flex-col justify-between rounded-sm border border-teal-600/40 bg-gradient-to-br from-paper to-paper p-4 shadow-glow">
        <span className="text-left font-display text-3xl text-coral-600">4</span>
        <LogoMark className="mx-auto size-16" />
        <span className="rotate-180 text-left font-display text-3xl text-coral-600">4</span>
      </div>
      <div className="max-w-md">
        <p className="text-xs font-semibold tracking-[0.25em] text-teal-600 uppercase">Lost at sea · 404</p>
        <h1 className="mt-3 font-display text-4xl text-ink">This card isn&apos;t in the deck.</h1>
        <p className="mt-3 text-muted">
          The tide carried this page away. No chips lost — in Ocean Pulse the house always protects the
          ocean, never your points.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Back to shore</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/quest">Spin the Mission Wheel</Link>
        </Button>
      </div>
    </main>
  );
}
