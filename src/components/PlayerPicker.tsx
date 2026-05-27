import { FormEvent, useState } from "react";
import type { Player } from "@/lib/types";

type PlayerPickerProps = {
  players: Player[];
  onSelect: (player: Player) => void;
  onCreate: (name: string) => Promise<Player | null>;
};

export function PlayerPicker({ players, onSelect, onCreate }: PlayerPickerProps) {
  const [newPlayerName, setNewPlayerName] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = newPlayerName.trim();
    if (!trimmedName) {
      setStatus("Enter a name for this player profile.");
      return;
    }

    setIsCreating(true);
    setStatus(null);
    try {
      const player = await onCreate(trimmedName);
      if (!player) {
        setStatus("Could not create player profile.");
        return;
      }
      setNewPlayerName("");
      onSelect(player);
    } catch {
      setStatus("Could not create player profile.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/80 p-4 backdrop-blur-sm">
      <section className="w-full max-w-lg rounded-[2rem] border border-white/30 bg-white p-6 shadow-2xl sm:p-8">
        <p className="text-sm font-black uppercase tracking-[0.35em] text-amber-600">
          Player profile
        </p>
        <h2 className="mt-2 text-3xl font-black text-indigo-950">Who is playing?</h2>
        <p className="mt-3 text-base font-semibold text-slate-600">
          Each profile keeps its own campaigns and heroes on the home server.
          Any phone, tablet, or laptop on your Wi-Fi can pick a profile and
          play.
        </p>

        {players.length > 0 ? (
          <ul className="mt-6 grid gap-3">
            {players.map((player) => (
              <li key={player.id}>
                <button
                  className="w-full rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-4 text-left transition hover:border-amber-300 hover:bg-amber-50"
                  onClick={() => onSelect(player)}
                  type="button"
                >
                  <p className="text-lg font-black text-indigo-950">{player.name}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Resume this profile
                  </p>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <form className="mt-6 grid gap-3" onSubmit={handleCreate}>
          <label className="grid gap-2">
            <span className="text-sm font-black text-indigo-950">
              {players.length > 0 ? "Or create a new profile" : "Create your profile"}
            </span>
            <input
              className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
              placeholder="e.g. Dad, Alex"
              value={newPlayerName}
              onChange={(event) => setNewPlayerName(event.target.value)}
            />
          </label>
          <button
            className="rounded-2xl bg-amber-400 px-6 py-4 text-lg font-black text-indigo-950 shadow-lg transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={isCreating}
            type="submit"
          >
            {isCreating ? "Creating..." : "Create profile"}
          </button>
        </form>

        {status ? (
          <p className="mt-4 text-sm font-semibold text-rose-700">{status}</p>
        ) : null}
      </section>
    </div>
  );
}
