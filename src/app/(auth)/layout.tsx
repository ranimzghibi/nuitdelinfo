import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main
      id="main"
      className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(8,126,149,0.45),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(77,224,208,0.12),transparent_55%)]"
      />
      <div className="relative w-full max-w-md">
        <Logo className="mb-8 justify-center" />
        <div className="rounded-sm border border-line bg-white p-6 shadow-glow backdrop-blur-md sm:p-8">
          {children}
        </div>
      </div>
    </main>
  );
}
