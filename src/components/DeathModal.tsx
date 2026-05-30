"use client";

import { checkpointSummary } from "@/lib/checkpoints";
import type { CampaignCheckpoint } from "@/lib/types";

type DeathModalProps = {
  heroName: string;
  checkpoint: CampaignCheckpoint | null;
  isRestoring: boolean;
  onRestore: () => void;
  onNewAdventurer: () => void;
};

export function DeathModal({
  heroName,
  checkpoint,
  isRestoring,
  onRestore,
  onNewAdventurer,
}: DeathModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-indigo-950/60 p-4 sm:items-center">
      <div className="w-full max-w-lg rounded-[2rem] border border-rose-200 bg-white p-6 shadow-2xl">
        <p className="text-sm font-black uppercase tracking-[0.25em] text-rose-600">
          Hero down
        </p>
        <h2 className="mt-2 text-3xl font-black text-indigo-950">{heroName} has fallen</h2>
        <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
          Hit points reached zero. Choose how to continue: rewind to your last saved point, or
          start fresh with a new adventurer.
        </p>
        <p className="mt-3 text-sm font-semibold text-slate-500">
          {checkpointSummary(checkpoint)}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            className="rounded-2xl bg-indigo-950 px-4 py-3 text-sm font-black text-amber-100 disabled:cursor-not-allowed disabled:bg-slate-400"
            disabled={!checkpoint || isRestoring}
            onClick={onRestore}
            type="button"
          >
            {isRestoring ? "Restoring..." : "Continue from last save"}
          </button>
          <button
            className="rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 text-sm font-black text-indigo-950"
            onClick={onNewAdventurer}
            type="button"
          >
            Start new adventurer
          </button>
        </div>
      </div>
    </div>
  );
}
