"use client";

import { useState } from "react";
import {
  buildActionRollPreview,
  buildActionRollResult,
  type ActionRollResult,
} from "@/lib/combat-resolve";
import { rollDie } from "@/lib/dice";
import { STAT_DESCRIPTIONS } from "@/lib/stats";
import type { StatBlock } from "@/lib/types";

type ActionRollPanelProps = {
  action: string;
  stats?: StatBlock;
  onCancel: () => void;
  onComplete: (result: ActionRollResult) => void;
};

export function ActionRollPanel({
  action,
  stats,
  onCancel,
  onComplete,
}: ActionRollPanelProps) {
  const preview = buildActionRollPreview(action, stats);
  const [rollResult, setRollResult] = useState<ActionRollResult | null>(null);

  function handleRoll() {
    if (rollResult) {
      return;
    }

    const d20 = rollDie(20);
    const result = buildActionRollResult(action, d20, stats);
    setRollResult(result);
    onComplete(result);
  }

  return (
    <section className="rounded-3xl border-2 border-violet-300 bg-violet-50 p-4 shadow-lg sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-violet-700">
            Action roll needed
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-700">
            Roll once — your result goes straight to the DM.
          </p>
        </div>
        <button
          className="rounded-full border border-violet-200 bg-white px-3 py-1 text-xs font-black text-violet-800 transition hover:bg-violet-100"
          onClick={onCancel}
          type="button"
        >
          Edit action
        </button>
      </div>

      <p className="mt-3 rounded-2xl border border-violet-200 bg-white/80 px-4 py-3 text-base font-semibold text-slate-800">
        {action}
      </p>

      <div className="mt-4 rounded-2xl border border-violet-200 bg-white/90 p-4">
        <p className="text-sm font-black text-indigo-950">
          Using {preview.statLabel} {preview.statScore} (
          {preview.modifier >= 0 ? `+${preview.modifier}` : preview.modifier})
        </p>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          {STAT_DESCRIPTIONS[preview.statKey]}
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          Target difficulty (DC) {preview.difficulty}. Add your d20 roll + modifier
          to see how the attempt lands.
        </p>

        <ul className="mt-4 space-y-2">
          {preview.bands.map((band) => (
            <li
              className="rounded-xl border border-violet-100 bg-violet-50/70 px-3 py-2"
              key={band.label}
            >
              <p className="text-sm font-black text-indigo-950">
                {band.label}{" "}
                <span className="font-semibold text-slate-600">({band.range})</span>
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                {band.meaning}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          className="rounded-2xl bg-amber-400 px-5 py-3 text-base font-black text-indigo-950 shadow-md transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          disabled={Boolean(rollResult)}
          onClick={handleRoll}
          type="button"
        >
          {rollResult ? "Sending to DM..." : "Roll for action"}
        </button>
      </div>

      {rollResult ? (
        <div className="mt-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-700">
            Your roll
          </p>
          <p className="mt-2 text-3xl font-black text-indigo-950">{rollResult.total}</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">{rollResult.summary}</p>
          <p className="mt-2 text-sm font-black text-indigo-950">{rollResult.outcomeLabel}</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            {rollResult.outcomeMeaning}
          </p>
        </div>
      ) : null}
    </section>
  );
}
