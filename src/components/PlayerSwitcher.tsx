"use client";

import { useState } from "react";
import type { Player } from "@/lib/types";

type PlayerSwitcherProps = {
  activePlayer: Player;
  players: Player[];
  onSwitch: (player: Player) => void;
  onCreate: (name: string) => Promise<Player | null>;
};

export function PlayerSwitcher({
  activePlayer,
  players,
  onSwitch,
  onCreate,
}: PlayerSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate() {
    const trimmedName = newPlayerName.trim();
    if (!trimmedName) {
      setStatus("Enter a profile name.");
      return;
    }

    setIsCreating(true);
    setStatus(null);
    try {
      const player = await onCreate(trimmedName);
      if (!player) {
        setStatus("Could not create profile.");
        return;
      }
      setNewPlayerName("");
      setIsOpen(false);
      onSwitch(player);
    } catch {
      setStatus("Could not create profile.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className={`relative ${isOpen ? "z-50" : "z-30"}`}>
      <button
        aria-expanded={isOpen}
        className="rounded-full border border-indigo-200 bg-white px-4 py-2 text-left shadow-sm transition hover:border-amber-300 hover:bg-amber-50"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="block text-[0.65rem] font-black uppercase tracking-[0.2em] text-slate-500">
          Playing as
        </span>
        <span className="block text-sm font-black text-indigo-950">
          {activePlayer.name}
        </span>
      </button>

      {isOpen ? (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-indigo-100 bg-white p-4 shadow-xl">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">
            Switch profile
          </p>
          <ul className="mt-3 grid gap-2">
            {players.map((player) => (
              <li key={player.id}>
                <button
                  className={`w-full rounded-xl px-3 py-2 text-left text-sm font-black transition ${
                    player.id === activePlayer.id
                      ? "bg-indigo-950 text-amber-100"
                      : "bg-indigo-50 text-indigo-950 hover:bg-amber-50"
                  }`}
                  onClick={() => {
                    setIsOpen(false);
                    if (player.id !== activePlayer.id) {
                      onSwitch(player);
                    }
                  }}
                  type="button"
                >
                  {player.name}
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4">
            <input
              className="rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm font-semibold outline-none focus:border-amber-400 focus:bg-white"
              placeholder="New profile name"
              value={newPlayerName}
              onChange={(event) => setNewPlayerName(event.target.value)}
            />
            <button
              className="rounded-xl bg-amber-400 px-3 py-2 text-sm font-black text-indigo-950 disabled:bg-slate-300"
              disabled={isCreating}
              onClick={() => void handleCreate()}
              type="button"
            >
              {isCreating ? "Creating..." : "Add profile"}
            </button>
            {status ? (
              <p className="text-xs font-semibold text-rose-700">{status}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
