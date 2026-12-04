"use server";

import { z } from "zod";
import { authedAction } from "@/lib/actions";
import { runAi } from "@/services/ai";
import { campaignAssistantTask } from "@/services/ai/modules/campaign-assistant";
import { CAMPAIGN_TYPES } from "../domain/types";

/** Ocean Campaign Assistant: returns an editable draft (AI-assisted or rules-based). */
export const assistCampaignAction = authedAction(
  "campaign-assistant",
  z.object({ idea: z.string().trim().min(10, "Describe your idea in a sentence or two.").max(400), type: z.enum(CAMPAIGN_TYPES).optional(), place: z.string().max(80).optional() }),
  async (input, { user }) => runAi(campaignAssistantTask(input, user.id)),
);
