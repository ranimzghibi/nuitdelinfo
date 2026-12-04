import { ShortcutRail, SiteFooter, SiteHeader } from "@/components/layout/site-header";
import { MobileTabBar } from "@/components/layout/nav-links";
import { UserArea } from "@/components/layout/user-area";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader userArea={<UserArea />} transparent />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
      <ShortcutRail />
      <MobileTabBar />
    </>
  );
}
