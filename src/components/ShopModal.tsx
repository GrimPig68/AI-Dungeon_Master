"use client";

import { formatEquipmentSummary } from "@/lib/equipment";
import { itemBuyPrice, itemSellPrice } from "@/lib/economy";
import { getShopInventory } from "@/lib/loot";
import type { Character, EquipmentItem } from "@/lib/types";
import { GoldDisplay } from "./GoldDisplay";

type ShopModalProps = {
  character: Character;
  scenarioName?: string;
  onClose: () => void;
  onBuy: (item: EquipmentItem) => void;
  onSell: (itemId: string) => void;
  status?: string | null;
};

export function ShopModal({
  character,
  scenarioName,
  onClose,
  onBuy,
  onSell,
  status,
}: ShopModalProps) {
  const inventory = getShopInventory(scenarioName);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-700">
              Traveling shop
            </p>
            <h2 className="mt-1 text-2xl font-black text-indigo-950">Buy & sell gear</h2>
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

        <section className="mt-5">
          <h3 className="text-sm font-black uppercase tracking-[0.15em] text-indigo-800">
            For sale
          </h3>
          <ul className="mt-2 space-y-2">
            {inventory.map((item) => {
              const price = itemBuyPrice(item);
              const canAfford = character.gold >= price;
              return (
                <li
                  className="rounded-2xl border border-indigo-100 bg-indigo-50/50 px-3 py-3"
                  key={item.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-black text-indigo-950">
                        {formatEquipmentSummary(item)}
                      </p>
                      {item.description ? (
                        <p className="mt-1 text-xs font-semibold text-slate-600">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      className="rounded-full bg-amber-400 px-3 py-2 text-xs font-black text-indigo-950 disabled:bg-slate-200 disabled:text-slate-500"
                      disabled={!canAfford}
                      onClick={() => onBuy(item)}
                      type="button"
                    >
                      Buy {price}g
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {character.equipmentBag.length > 0 ? (
          <section className="mt-5">
            <h3 className="text-sm font-black uppercase tracking-[0.15em] text-indigo-800">
              Sell from bag
            </h3>
            <ul className="mt-2 space-y-2">
              {character.equipmentBag.map((item) => (
                <li
                  className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-3"
                  key={item.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-black text-indigo-950">
                      {formatEquipmentSummary(item)}
                    </p>
                    <button
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700"
                      onClick={() => onSell(item.id)}
                      type="button"
                    >
                      Sell {itemSellPrice(item)}g
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
