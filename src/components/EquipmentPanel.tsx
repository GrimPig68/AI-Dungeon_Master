"use client";

import { useState } from "react";
import {
  EQUIPMENT_SLOTS,
  formatEquipmentSummary,
  getEffectiveStats,
  SLOT_LABELS,
} from "@/lib/equipment";
import { STAT_LABELS, type Character, type EquipmentSlot } from "@/lib/types";

type EquipmentPanelProps = {
  character: Character;
  compact?: boolean;
  onEquip?: (itemId: string) => void;
  onUnequip?: (slot: EquipmentSlot) => void;
};

export function EquipmentPanel({
  character,
  compact = false,
  onEquip,
  onUnequip,
}: EquipmentPanelProps) {
  const [open, setOpen] = useState(!compact);

  return (
    <div
      className={`rounded-2xl border border-indigo-100 bg-white ${compact ? "px-3 py-2" : "px-4 py-3"}`}
    >
      <button
        className="flex w-full items-center justify-between gap-2 text-left"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span
          className={`font-black text-indigo-950 ${compact ? "text-xs uppercase tracking-[0.15em]" : "text-sm"}`}
        >
          Gear
        </span>
        <span className="text-xs font-black text-slate-500">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        <div className="mt-2 space-y-3">
          <div className="space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.15em] text-slate-500">
              Equipped
            </p>
            {EQUIPMENT_SLOTS.map((slot) => {
              const item = character.equipment[slot];
              return (
                <div
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                  key={slot}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.1em] text-indigo-700">
                        {SLOT_LABELS[slot]}
                      </p>
                      {item ? (
                        <>
                          <p className="text-sm font-black text-indigo-950">
                            {formatEquipmentSummary(item)}
                          </p>
                          {item.description ? (
                            <p className="mt-1 text-xs font-semibold text-slate-600">
                              {item.description}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <p className="text-sm font-semibold text-slate-400">Empty</p>
                      )}
                    </div>
                    {item && onUnequip ? (
                      <button
                        className="rounded-full border border-indigo-200 bg-white px-2 py-1 text-xs font-black text-indigo-800"
                        onClick={() => onUnequip(slot)}
                        type="button"
                      >
                        Unequip
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {character.equipmentBag.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-[0.15em] text-slate-500">
                Bag ({character.equipmentBag.length})
              </p>
              <ul className="space-y-2">
                {character.equipmentBag.map((item) => (
                  <li
                    className="rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-2"
                    key={item.id}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-black text-indigo-950">
                          {formatEquipmentSummary(item)}
                        </p>
                        <p className="text-xs font-semibold capitalize text-slate-500">
                          {item.rarity} · {SLOT_LABELS[item.slot]}
                        </p>
                      </div>
                      {onEquip ? (
                        <button
                          className="rounded-full border border-violet-200 bg-white px-2 py-1 text-xs font-black text-violet-800"
                          onClick={() => onEquip(item.id)}
                          type="button"
                        >
                          Equip
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm font-semibold text-slate-500">No unequipped gear yet.</p>
          )}

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2">
            <p className="text-xs font-black uppercase tracking-[0.15em] text-emerald-800">
              Effective stats
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-700">
              {STAT_LABELS.map(({ key, label }) => {
                const effective = getEffectiveStats(character)[key];
                const base = character.stats[key];
                const bonus = effective - base;
                return `${label} ${effective}${bonus > 0 ? ` (+${bonus})` : ""}`;
              }).join(" · ")}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
