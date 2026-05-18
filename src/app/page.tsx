"use client";

import { FormEvent, useState } from "react";

export default function Home() {
  const [action, setAction] = useState("");
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedAction = action.trim();

    if (!trimmedAction) {
      setError("Type an action first, then the adventure can continue!");
      setResponse("");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setResponse("");

    try {
      const apiResponse = await fetch("/api/dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: trimmedAction }),
      });
      const data = (await apiResponse.json()) as {
        response?: string;
        error?: string;
      };

      if (!apiResponse.ok || data.error) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      setResponse(data.response ?? "The adventure waits for another try!");
    } catch {
      setError(
        "I could not reach the Dungeon Master. Please try again in a moment.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 px-6 py-10 text-slate-900">
      <section className="mx-auto flex max-w-3xl flex-col gap-8 rounded-3xl border-4 border-amber-200 bg-white p-6 shadow-xl sm:p-10">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber-600">
            Local AI Adventure
          </p>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-emerald-800 sm:text-5xl">
            TheChos D&amp;D
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Tell the Dungeon Master what your hero tries next.
          </p>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <label
            className="text-lg font-bold text-slate-800"
            htmlFor="player-action"
          >
            Player action
          </label>
          <textarea
            id="player-action"
            className="min-h-36 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-lg outline-none transition focus:border-emerald-500 focus:bg-white"
            value={action}
            onChange={(event) => setAction(event.target.value)}
            placeholder="I tiptoe up to the glowing door and listen..."
          />
          <button
            className="rounded-full bg-emerald-700 px-6 py-3 text-lg font-bold text-white shadow-md transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Asking the Dungeon Master..." : "Submit"}
          </button>
        </form>

        <div className="rounded-2xl border-2 border-emerald-100 bg-emerald-50 p-5">
          <h2 className="text-xl font-bold text-emerald-900">DM response</h2>
          <div className="mt-3 whitespace-pre-wrap text-lg leading-8 text-slate-700">
            {error ||
              response ||
              "Your adventure response will appear here after you submit an action."}
          </div>
        </div>
      </section>
    </main>
  );
}
