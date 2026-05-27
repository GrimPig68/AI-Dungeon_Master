"use client";

import { enhancementCost } from "@/lib/economy";
import {
  EQUIPMENT_SLOTS,
  formatEquipmentSummary,
  MAX_ENHANCEMENT_LEVEL,
  SLOT_LABELS,
} from "@/lib/equipment";
import type { Character, EquipmentSlot } from "@/lib/types";
import { GoldDisplay } from "./GoldDisplay";

type BlacksmithModalProps = {
  character: Character;
  onClose: () => void;
  onEnhance: (slot: EquipmentSlot) => void;
  status?: string | null;
};

export function BlacksmithModal({
  character,
  onClose,
  onEnhance,
  status,
}: BlacksmithModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-orange-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-orange-700">
              Blacksmith
            </p>
            <h2 className="mt-1 text-2xl font-black text-indigo-950">
              Enhance equipped gear
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              Pay gold to add +{1} to an item&apos;s best stat bonus (max +{MAX_ENHANCEMENT_LEVEL}).
            </p>
          </div>
          <button
            className="rounded-full border border-slate-200 px-3 py-1 text-sm font-black text-slate-600"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        <div className="mt-4">
          <GoldDisplay gold={character.gold} />
        </div>

        {status ? (
          <p className="mt-3 text-sm font-semibold text-violet-700">{status}</p>
        ) : null}

        <ul className="mt-5 space-y-2">
          {EQUIPMENT_SLOTS.map((slot) => {
            const item = character.equipment[slot];
            const cost = item ? enhancementCost(item) : 0;
            const canAfford = item && character.gold >= cost && cost > 0;

            return (
              <li
                className="rounded-2xl border border-orange-100 bg-orange-50/40 px-3 py-3"
                key={slot}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.1em] text-orange-800">
                      {SLOT_LABELS[slot]}
                    </p>
                    {item ? (
                      <p className="text-sm font-black text-indigo-950">
                        {formatEquipmentSummary(item)}
                      </p>
                    ) : (
                      <p className="text-sm font-semibold text-slate-400">Nothing equipped</p>
                    )}
                  </div>
                  {item ? (
                    <button
                      className="rounded-full bg-orange-400 px-3 py-2 text-xs font-black text-indigo-950 disabled:bg-slate-200 disabled:text-slate-500"
                      disabled={!canAfford}
                      onClick={() => onEnhance(slot)}
                      type="button"
                    >
                      {cost > 0 ? `Enhance ${cost}g` : "Maxed"}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
