"use client";

import { useState } from "react";
import type { InventoryItem } from "@/lib/types";

type InventoryPanelProps = {
  items: InventoryItem[];
  compact?: boolean;
};

export function InventoryPanel({ items, compact = false }: InventoryPanelProps) {
  const [open, setOpen] = useState(!compact);

  return (
    <div className={`rounded-2xl border border-indigo-100 bg-white ${compact ? "px-3 py-2" : "px-4 py-3"}`}>
      <button
        className="flex w-full items-center justify-between gap-2 text-left"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className={`font-black text-indigo-950 ${compact ? "text-xs uppercase tracking-[0.15em]" : "text-sm"}`}>
          Backpack ({items.length})
        </span>
        <span className="text-xs font-black text-slate-500">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        items.length === 0 ? (
          <p className="mt-2 text-sm font-semibold text-slate-500">Empty for now.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {items.map((item) => (
              <li
                className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                key={item.id}
              >
                <p className="text-sm font-black text-indigo-950">
                  {item.name}
                  {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                </p>
                {item.description ? (
                  <p className="mt-1 text-xs font-semibold text-slate-600">{item.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
