import { hpProgress } from "@/lib/hit-points";

type HpBarProps = {
  currentHp: number;
  maxHp: number;
  compact?: boolean;
  isDead?: boolean;
};

export function HpBar({
  currentHp,
  maxHp,
  compact = false,
  isDead = false,
}: HpBarProps) {
  const { current, max, percent } = hpProgress(currentHp, maxHp);
  const low = percent <= 25 && !isDead;

  return (
    <div className={compact ? "grid gap-1" : "grid gap-2"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`font-black text-indigo-950 ${compact ? "text-xs uppercase tracking-[0.15em]" : "text-sm"}`}
        >
          Hit points
        </p>
        <p className={`font-semibold ${compact ? "text-xs" : "text-sm"} ${isDead ? "text-rose-700" : low ? "text-amber-700" : "text-slate-600"}`}>
          {isDead ? "Down" : `${current} / ${max} HP`}
        </p>
      </div>
      <div
        aria-label={`Hit points ${current} of ${max}`}
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={current}
        className={`overflow-hidden rounded-full bg-rose-100 ${compact ? "h-2" : "h-3"}`}
        role="progressbar"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isDead
              ? "bg-rose-500"
              : low
                ? "bg-gradient-to-r from-amber-500 to-rose-400"
                : "bg-gradient-to-r from-emerald-500 to-teal-400"
          }`}
          style={{ width: `${isDead ? 0 : percent}%` }}
        />
      </div>
    </div>
  );
}
