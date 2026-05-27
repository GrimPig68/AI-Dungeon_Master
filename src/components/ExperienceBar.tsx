import { experienceProgress, xpToNextLevel } from "@/lib/experience";

type ExperienceBarProps = {
  level: number;
  experience: number;
  compact?: boolean;
};

export function ExperienceBar({
  level,
  experience,
  compact = false,
}: ExperienceBarProps) {
  const { current, needed, percent } = experienceProgress(level, experience);
  const ready = experience >= xpToNextLevel(level);

  return (
    <div className={compact ? "grid gap-1" : "grid gap-2"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`font-black text-indigo-950 ${compact ? "text-xs uppercase tracking-[0.15em]" : "text-sm"}`}
        >
          Level {level}
        </p>
        <p className={`font-semibold text-slate-600 ${compact ? "text-xs" : "text-sm"}`}>
          {ready ? "Ready to level up!" : `${current} / ${needed} XP`}
        </p>
      </div>
      <div
        aria-label={`Experience ${current} of ${needed} toward level ${level + 1}`}
        aria-valuemax={needed}
        aria-valuemin={0}
        aria-valuenow={current}
        className={`overflow-hidden rounded-full bg-indigo-100 ${compact ? "h-2" : "h-3"}`}
        role="progressbar"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            ready
              ? "bg-gradient-to-r from-amber-400 to-amber-300"
              : "bg-gradient-to-r from-indigo-500 to-violet-400"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
