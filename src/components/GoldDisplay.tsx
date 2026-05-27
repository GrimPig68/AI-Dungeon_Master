"use client";

type GoldDisplayProps = {
  gold: number;
  compact?: boolean;
};

export function GoldDisplay({ gold, compact = false }: GoldDisplayProps) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 ${compact ? "px-3 py-2" : "px-4 py-3"}`}
    >
      <span
        className={`font-black uppercase tracking-[0.15em] text-amber-800 ${compact ? "text-xs" : "text-sm"}`}
      >
        Gold
      </span>
      <span className={`font-black text-indigo-950 ${compact ? "text-base" : "text-xl"}`}>
        {gold}
      </span>
    </div>
  );
}
