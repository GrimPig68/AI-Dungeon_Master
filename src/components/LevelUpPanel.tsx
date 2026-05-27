"use client";

import { useState } from "react";
import { formatCharacterClass, getCharacterClass } from "@/lib/classes";
import { isReadyToLevelUp } from "@/lib/experience";
import {
  canApplyLevelUpStat,
  levelUpStatGain,
  STAT_DESCRIPTIONS,
} from "@/lib/stats";
import { STAT_LABELS, type Character, type StatBlock } from "@/lib/types";
import { ExperienceBar } from "./ExperienceBar";

type LevelUpPanelProps = {
  character: Character;
  isSubmitting?: boolean;
  onConfirm: (statKey: keyof StatBlock) => void | Promise<void>;
  onDismiss?: () => void;
  variant?: "inline" | "modal";
};

export function LevelUpPanel({
  character,
  isSubmitting = false,
  onConfirm,
  onDismiss,
  variant = "inline",
}: LevelUpPanelProps) {
  const heroClass = getCharacterClass(character.characterClass);
  const defaultStat = heroClass?.primaryStat ?? "might";
  const [selectedStat, setSelectedStat] = useState<keyof StatBlock>(defaultStat);
  const selectedGain = levelUpStatGain(selectedStat, character.characterClass);
  const canConfirm = canApplyLevelUpStat(
    character.stats,
    selectedStat,
    selectedGain,
  );
  const ready = isReadyToLevelUp(character);

  const panel = (
    <div
      className={`rounded-2xl border border-amber-200 bg-amber-50 p-4 ${
        variant === "modal" ? "shadow-2xl" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-black text-indigo-950">Level up!</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            {character.characterName} ({formatCharacterClass(character.characterClass)})
            can reach level {character.level + 1}. Choose one stat to raise, then
            continue the adventure.
          </p>
        </div>
        {onDismiss ? (
          <button
            className="rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-black text-indigo-800"
            onClick={onDismiss}
            type="button"
          >
            Later
          </button>
        ) : null}
      </div>

      <div className="mt-4">
        <ExperienceBar
          compact
          experience={character.experience}
          level={character.level}
        />
      </div>

      <p className="mt-4 text-sm font-black text-indigo-950">Choose one stat to raise</p>
      <p className="mt-1 text-sm font-semibold text-slate-600">
        Class primary stat (
        {heroClass
          ? STAT_LABELS.find((stat) => stat.key === heroClass.primaryStat)?.label
          : "Primary"}
        ) gains +2. Any other stat gains +1. Stats cap at 18.
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {STAT_LABELS.map((stat) => {
          const gain = levelUpStatGain(stat.key, character.characterClass);
          const canRaise = canApplyLevelUpStat(character.stats, stat.key, gain);

          return (
            <label
              className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 ${
                selectedStat === stat.key
                  ? "border-indigo-300 bg-white"
                  : "border-amber-100 bg-white/70"
              } ${canRaise ? "" : "opacity-50"}`}
              key={stat.key}
            >
              <span className="grid gap-0.5">
                <span className="text-sm font-black text-indigo-950">
                  {stat.label} (+{gain})
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {STAT_DESCRIPTIONS[stat.key]}
                </span>
              </span>
              <input
                checked={selectedStat === stat.key}
                disabled={!canRaise}
                name={`level-up-${character.id}`}
                onChange={() => setSelectedStat(stat.key)}
                type="radio"
                value={stat.key}
              />
            </label>
          );
        })}
      </div>

      <button
        className="mt-4 w-full rounded-2xl bg-indigo-950 px-4 py-3 text-sm font-black text-amber-100 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
        disabled={isSubmitting || !canConfirm || !ready}
        onClick={() => void onConfirm(selectedStat)}
        type="button"
      >
        {isSubmitting
          ? "Leveling up..."
          : `Confirm level ${character.level + 1} and continue`}
      </button>
    </div>
  );

  if (variant === "modal") {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-indigo-950/50 p-4 sm:items-center">
        <div className="w-full max-w-lg">{panel}</div>
      </div>
    );
  }

  return panel;
}
