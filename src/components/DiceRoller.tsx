"use client";

import { useState } from "react";
import {
  formatRollResult,
  rollDice,
  type DieSides,
  type RollResult,
} from "@/lib/dice";

const dieOptions: { label: string; sides: DieSides }[] = [
  { label: "d4", sides: 4 },
  { label: "d6", sides: 6 },
  { label: "d8", sides: 8 },
  { label: "d10", sides: 10 },
  { label: "d12", sides: 12 },
  { label: "d20", sides: 20 },
];

type DiceRollerProps = {
  compact?: boolean;
};

export function DiceRoller({ compact = false }: DiceRollerProps) {
  const [sides, setSides] = useState<DieSides>(20);
  const [count, setCount] = useState(1);
  const [history, setHistory] = useState<RollResult[]>([]);

  function handleRoll() {
    const result = rollDice(count, sides);
    setHistory((current) => [result, ...current].slice(0, 5));
  }

  return (
    <section
      className={`rounded-[1.75rem] border border-white/30 bg-white/95 shadow-xl ${
        compact ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <div>
        <h2 className={`font-black text-indigo-950 ${compact ? "text-xl" : "text-2xl"}`}>
          Dice roller
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Roll at the table anytime. Results stay on this device.
        </p>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="text-sm font-black text-indigo-950" htmlFor="die-type">
          Die type
        </label>
        <select
          id="die-type"
          className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
          value={sides}
          onChange={(event) => setSides(Number(event.target.value) as DieSides)}
        >
          {dieOptions.map((option) => (
            <option key={option.sides} value={option.sides}>
              {option.label}
            </option>
          ))}
        </select>

        <label className="text-sm font-black text-indigo-950" htmlFor="die-count">
          How many dice
        </label>
        <input
          id="die-count"
          className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
          min={1}
          max={12}
          type="number"
          value={count}
          onChange={(event) =>
            setCount(Math.min(12, Math.max(1, Number(event.target.value) || 1)))
          }
        />

        <button
          className="rounded-2xl bg-amber-400 px-5 py-3 text-base font-black text-indigo-950 shadow-md transition hover:bg-amber-300"
          onClick={handleRoll}
          type="button"
        >
          Roll {count > 1 ? `${count}d${sides}` : `d${sides}`}
        </button>
      </div>

      {history[0] ? (
        <div className="mt-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-700">
            Latest roll
          </p>
          <p className="mt-2 text-4xl font-black text-indigo-950">{history[0].total}</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            {formatRollResult(history[0])}
          </p>
        </div>
      ) : null}

      {history.length > 1 ? (
        <ul className="mt-4 space-y-2 text-sm font-semibold text-slate-600">
          {history.slice(1).map((result, index) => (
            <li key={`${result.total}-${index}`}>
              {result.count > 1 ? `${result.count}d${result.sides}` : `d${result.sides}`}:{" "}
              {formatRollResult(result)}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
