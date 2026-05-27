"use client";

type AppScreen = "adventures" | "characters";

type AppNavProps = {
  screen: AppScreen;
  onChange: (screen: AppScreen) => void;
  deviceLabel?: string;
};

const navItems: { id: AppScreen; label: string }[] = [
  { id: "adventures", label: "Adventures" },
  { id: "characters", label: "Characters" },
];

export function AppNav({ screen, onChange, deviceLabel }: AppNavProps) {
  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      {deviceLabel ? (
        <p className="text-right text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Playing on {deviceLabel}
        </p>
      ) : null}
      <nav
        aria-label="Main navigation"
        className="flex flex-wrap gap-2 rounded-full border border-white/40 bg-white/80 p-2 shadow-lg"
      >
      {navItems.map((item) => {
        const active = screen === item.id;
        return (
          <button
            key={item.id}
            className={`rounded-full px-4 py-2 text-sm font-black transition ${
              active
                ? "bg-indigo-950 text-amber-100"
                : "text-indigo-900 hover:bg-indigo-100"
            }`}
            onClick={() => onChange(item.id)}
            type="button"
          >
            {item.label}
          </button>
        );
      })}
      </nav>
    </div>
  );
}

export type { AppScreen };
