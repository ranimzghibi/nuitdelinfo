import Link from "next/link";
import { Badge } from "@/components/ui/display";
import { CAMPAIGN_TYPE_META, type CampaignType } from "../domain/types";
import { CampaignCover } from "./campaign-cover";

type HeroProps = {
  title: string;
  objective: string;
  type: CampaignType;
  coverImage: string;
  groupName: string;
  groupSlug: string;
  isDemo: boolean;
  status: string;
};

/** Full-bleed photo band with the campaign title as a giant white word, like the landing hero. */
export function CampaignHero(c: HeroProps) {
  return (
    <header className="relative left-1/2 -mt-8 w-screen -translate-x-1/2">
      <div className="relative flex min-h-[58svh] items-end overflow-hidden bg-water-800 text-white">
        <div className="absolute inset-0">
          <CampaignCover cover={c.coverImage} sizes="100vw" priority />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,48,61,0.05)_25%,rgba(5,48,61,0.85)_100%)]" aria-hidden />
        <div className="relative mx-auto w-full max-w-7xl px-4 pt-28 pb-10 sm:px-6">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="sand">{CAMPAIGN_TYPE_META[c.type].label}</Badge>
            {c.status === "completed" && <Badge tone="sand">Completed</Badge>}
            {c.isDemo && <Badge tone="sand">Demo data</Badge>}
          </div>
          <h1 className="chapter-word max-w-5xl text-[clamp(2.6rem,7vw,6.5rem)]">{c.title}</h1>
          <p className="mt-4 max-w-2xl text-base text-white/90 sm:text-lg">{c.objective}</p>
          <p className="label-caps mt-4 text-white/80">
            Organised by{" "}
            <Link href={`/groups/${c.groupSlug}`} className="text-teal-300 underline-offset-4 hover:underline">
              {c.groupName}
            </Link>
          </p>
        </div>
      </div>
    </header>
  );
}
