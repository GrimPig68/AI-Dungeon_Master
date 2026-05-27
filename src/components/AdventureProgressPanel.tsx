"use client";

import type { CampaignStoryContext } from "@/lib/campaign-story";
import type { Campaign } from "@/lib/types";

type AdventureProgressPanelProps = {
  story: Pick<CampaignStoryContext, "objective" | "milestones">;
  campaign: Campaign;
  compact?: boolean;
};

export function AdventureProgressPanel({
  story,
  campaign,
  compact = false,
}: AdventureProgressPanelProps) {
  const completed = new Set(campaign.completedMilestones);
  const visibleMilestones = story.milestones.filter((milestone) =>
    completed.has(milestone.id),
  );
  const hiddenCount = story.milestones.length - visibleMilestones.length;

  return (
    <div
      className={`rounded-2xl border border-indigo-100 bg-white/90 ${
        compact ? "px-4 py-3" : "px-5 py-4"
      }`}
    >
      <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-500">
        Story progress
      </p>
      <p className="mt-2 text-sm font-semibold leading-6 text-indigo-950">
        {story.objective}
      </p>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs font-black uppercase tracking-[0.15em] text-slate-500">
          <span>Objective progress</span>
          <span>{campaign.objectiveProgress}%</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-indigo-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-amber-300 transition-all"
            style={{ width: `${campaign.objectiveProgress}%` }}
          />
        </div>
      </div>

      {visibleMilestones.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm font-semibold text-slate-700">
          {visibleMilestones.map((milestone) => (
            <li key={milestone.id}>✓ {milestone.label}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm font-semibold text-slate-500">
          The path forward is still unfolding.
        </p>
      )}

      {hiddenCount > 0 ? (
        <p className="mt-2 text-xs font-semibold text-slate-400">
          {hiddenCount} more story beat{hiddenCount === 1 ? "" : "s"} ahead
        </p>
      ) : null}
    </div>
  );
}
