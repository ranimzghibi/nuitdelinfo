import { ShortcutRail, SiteFooter, SiteHeader } from "@/components/layout/site-header";
import { MobileTabBar } from "@/components/layout/nav-links";
import { UserArea } from "@/components/layout/user-area";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader userArea={<UserArea />} />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 pb-28 sm:px-6 lg:pb-12">
        {children}
      </main>
      <SiteFooter />
      <ShortcutRail />
      <MobileTabBar />
    </>
  );
}
