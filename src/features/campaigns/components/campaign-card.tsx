import { CalendarDays, MapPin, UsersRound } from "lucide-react";
import Link from "next/link";
import { MoreRule } from "@/components/shared/editorial";
import { Badge, Progress } from "@/components/ui/display";
import { formatDateTime } from "@/lib/utils";
import { CAMPAIGN_TYPE_META, type CampaignType } from "../domain/types";
import { CampaignCover } from "./campaign-cover";

export type CampaignCardData = {
  id: string;
  title: string;
  type: CampaignType;
  objective: string;
  startsAt: Date;
  maxParticipants: number;
  registered: number;
  coverImage: string;
  groupName: string;
  spotName: string;
  spotCity: string;
  isDemo?: boolean;
  status?: string;
};

/**
 * Accessible card: the title is the link and its ::after stretches over the
 * whole card, so the link has a real name and the card stays fully clickable.
 * `linked={false}` renders it without navigation (e.g. the studio preview).
 */
export function CampaignCard({ campaign, linked = true }: { campaign: CampaignCardData; linked?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col pt-6">
      <div className="relative flex flex-1 flex-col bg-paper pr-5 pb-6 pl-11 transition-colors group-hover:bg-[#eceeed]">
        {/* Photo hangs over the panel with a long soft shadow, as in the reference */}
        <div className="relative -mt-6 -mr-3 mb-5 aspect-[16/10] sm:-mr-8 overflow-hidden shadow-card transition-[transform,box-shadow] duration-500 group-hover:-translate-y-1 group-hover:shadow-lift">
          <div className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]">
            <CampaignCover cover={campaign.coverImage} />
          </div>
          {campaign.isDemo && (
            <Badge tone="sand" className="absolute top-3 left-3">
              Demo data
            </Badge>
          )}
        </div>
        <p className="label-caps label-vertical absolute bottom-6 left-3.5 text-[0.6rem] text-muted">{CAMPAIGN_TYPE_META[campaign.type].label}</p>
        <p className="label-caps text-[0.62rem] text-teal-600">{campaign.groupName}</p>
        <h3 className="mt-2 font-mono text-base leading-snug font-extrabold text-ink">
          {linked ? (
            <Link href={`/campaigns/${campaign.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {campaign.title}
            </Link>
          ) : (
            campaign.title
          )}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{campaign.objective}</p>
        <div className="mt-auto flex flex-col gap-1.5 pt-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden /> {formatDateTime(campaign.startsAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden /> {campaign.spotName}, {campaign.spotCity}
          </span>
          <span className="flex items-center gap-1.5">
            <UsersRound className="size-3.5" aria-hidden /> {campaign.registered} / {campaign.maxParticipants} participants
          </span>
          <Progress value={campaign.registered} max={campaign.maxParticipants} label={`${campaign.title} registrations`} className="mt-1" />
        </div>
        <MoreRule label={linked ? "More" : "Preview"} className="mt-5" />
      </div>
      <span className="pointer-events-none absolute inset-0 outline-offset-4 outline-teal-600 group-has-[:focus-visible]:outline-2" aria-hidden />
    </article>
  );
}
