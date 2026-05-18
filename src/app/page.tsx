"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";

const scenarioCards = [
  {
    name: "Moonberry Lantern",
    detail: "Cozy woods, glow fruit, friendly lantern clues",
    image: "/scenario-moonberry-lantern.png",
    imageAlt: "Glowing moonberry lantern in a cozy forest",
    starter:
      "Start Moonberry Lantern. My hero follows the warm glow of a moonberry lantern into the cozy woods.",
    className: "from-amber-100 via-orange-50 to-yellow-100 text-amber-950",
    ringClassName: "ring-amber-300",
  },
  {
    name: "Blocky Crystal Caves",
    detail: "Chunky tunnels, crafting ideas, sparkling discoveries",
    image: "/scenario-blocky-crystal-caves.png",
    imageAlt: "Sparkling blocky crystal cave adventure",
    starter:
      "Start Blocky Crystal Caves. My hero steps into the chunky crystal cave and looks for something useful to craft.",
    className: "from-cyan-100 via-sky-50 to-blue-100 text-cyan-950",
    ringClassName: "ring-cyan-300",
  },
  {
    name: "Portal Plaza Panic",
    detail: "Bright portals, mini-games, silly obstacle runs",
    image: "/scenario-portal-plaza-panic.png",
    imageAlt: "Bright portal plaza obstacle adventure",
    starter:
      "Start Portal Plaza Panic. My hero hops toward the brightest portal and checks which mini-challenge is starting.",
    className: "from-fuchsia-100 via-pink-50 to-purple-100 text-fuchsia-950",
    ringClassName: "ring-fuchsia-300",
  },
  {
    name: "Dragonfire Grand Prix",
    detail: "Magical racing, pit crews, daring clean overtakes",
    image: "/scenario-dragonfire-grand-prix.png",
    imageAlt: "Magical Dragonfire Grand Prix raceway",
    starter:
      "Start Dragonfire Grand Prix. My hero checks the glowing raceway and gets ready for a clean magical race.",
    className: "from-red-100 via-orange-50 to-amber-100 text-red-950",
    ringClassName: "ring-red-300",
  },
  {
    name: "Wandwood Academy",
    detail: "School secrets, enchanted halls, gentle mysteries",
    image: "/scenario-wandwood-academy.png",
    imageAlt: "Enchanted Wandwood Academy mystery",
    starter:
      "Start Wandwood Academy. My hero opens a clue notebook and investigates the first friendly academy mystery.",
    className: "from-violet-100 via-indigo-50 to-purple-100 text-violet-950",
    ringClassName: "ring-violet-300",
  },
  {
    name: "The Upside Under Mystery",
    detail: "Neighborhood clues, strange lights, harmless surprises",
    image: "/scenario-upside-under-mystery.png",
    imageAlt: "Gentle Upside Under neighborhood mystery",
    starter:
      "Start The Upside Under Mystery. My hero notices a soft glow under a garden gate and quietly looks for clues.",
    className: "from-emerald-100 via-teal-50 to-slate-100 text-emerald-950",
    ringClassName: "ring-emerald-300",
  },
];

type AdventureMessage = {
  speaker: "player" | "dm";
  text: string;
  tone?: "normal" | "error";
};

export default function Home() {
  const [action, setAction] = useState("");
  const [selectedScenario, setSelectedScenario] = useState(scenarioCards[0].name);
  const [messages, setMessages] = useState<AdventureMessage[]>([
    {
      speaker: "dm",
      text: "Welcome, adventurer. Pick a spark from the worlds below, then tell me what your hero does first.",
    },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function chooseScenario(scenario: (typeof scenarioCards)[number]) {
    setSelectedScenario(scenario.name);
    setAction(scenario.starter);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedAction = action.trim();

    if (!trimmedAction) {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          speaker: "dm",
          text: "Type an action first, then the adventure can continue!",
          tone: "error",
        },
      ]);
      return;
    }

    setIsSubmitting(true);
    setAction("");
    setMessages((currentMessages) => [
      ...currentMessages,
      { speaker: "player", text: trimmedAction },
    ]);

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
        setMessages((currentMessages) => [
          ...currentMessages,
          {
            speaker: "dm",
            text: data.error ?? "Something went wrong. Please try again.",
            tone: "error",
          },
        ]);
        return;
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          speaker: "dm",
          text: data.response ?? "The adventure waits for another try!",
        },
      ]);
    } catch {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          speaker: "dm",
          text: "I could not reach the Dungeon Master. Please try again in a moment.",
          tone: "error",
        },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#130f2e] text-slate-900">
      <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top_left,#fbbf24,transparent_28%),radial-gradient(circle_at_top_right,#34d399,transparent_28%),linear-gradient(135deg,#4c1d95,#1d4ed8)] opacity-90" />
      <section className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="rounded-[2rem] border border-white/30 bg-white/90 p-6 shadow-2xl backdrop-blur sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.35em] text-amber-600">
                Pick a world, play a scene
              </p>
              <h1 className="mt-3 text-5xl font-black tracking-tight text-indigo-950 sm:text-7xl">
                TheChos D&amp;D
              </h1>
              <p className="mt-4 max-w-2xl text-xl leading-8 text-slate-700">
                A bright, local AI Dungeon Master for safe family adventures.
                Choose a starter card, then keep playing from the action box at
                the bottom.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {["Safe", "Silly", "Heroic"].map((item) => (
                  <span
                    className="rounded-2xl bg-indigo-950 px-3 py-2 text-sm font-black text-white shadow-md"
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[2rem] border-4 border-white bg-indigo-950 shadow-2xl">
              <Image
                alt="Young adventurers gathered around a glowing map"
                className="h-full w-full object-cover"
                height={720}
                priority
                src="/thechos-adventure-hero.png"
                width={1024}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/95 to-transparent p-5 text-white">
                <p className="text-lg font-black">
                  Adventure starts with one choice.
                </p>
                <p className="text-sm font-semibold text-amber-100">
                  Scenario cards below are clickable starters.
                </p>
              </div>
            </div>
          </div>
        </header>

        <section
          aria-label="Clickable starter scenarios"
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {scenarioCards.map((scenario) => (
            <button
              aria-label={`Start ${scenario.name}`}
              className={`group overflow-hidden rounded-[1.75rem] bg-gradient-to-br text-left shadow-xl ring-4 transition hover:-translate-y-1 hover:shadow-2xl focus:outline-none focus:ring-8 ${
                selectedScenario === scenario.name
                  ? scenario.ringClassName
                  : "ring-white/40"
              } ${scenario.className}`}
              key={scenario.name}
              onClick={() => chooseScenario(scenario)}
              type="button"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  alt={scenario.imageAlt}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  height={720}
                  src={scenario.image}
                  width={1024}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-indigo-950">
                  Click to start
                </span>
              </div>
              <div className="p-4">
                <h2 className="text-xl font-black">{scenario.name}</h2>
                <p className="mt-2 text-sm font-semibold leading-6 opacity-80">
                  {scenario.detail}
                </p>
              </div>
            </button>
          ))}
        </section>

        <section className="flex flex-1 flex-col overflow-hidden rounded-[2rem] border border-white/30 bg-white/95 shadow-2xl">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
            <h2 className="text-2xl font-black text-indigo-950">
              Adventure log
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Your latest action and the DM response stay together here.
            </p>
          </div>

          <div className="flex max-h-[52vh] flex-1 flex-col gap-4 overflow-y-auto bg-gradient-to-b from-white to-amber-50 p-4 sm:p-6">
            {messages.map((message, index) => (
              <article
                className={`max-w-[90%] rounded-3xl border-2 p-4 shadow-sm ${
                  message.speaker === "player"
                    ? "ml-auto border-cyan-200 bg-cyan-50"
                    : message.tone === "error"
                      ? "border-rose-200 bg-rose-50"
                      : "border-amber-200 bg-white"
                }`}
                key={`${message.speaker}-${index}`}
              >
                <p
                  className={`text-xs font-black uppercase tracking-[0.25em] ${
                    message.speaker === "player"
                      ? "text-cyan-700"
                      : "text-amber-700"
                  }`}
                >
                  {message.speaker === "player" ? "You" : "Dungeon Master"}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-lg leading-8 text-slate-800">
                  {message.text}
                </p>
              </article>
            ))}
          </div>

          <form
            className="sticky bottom-0 border-t border-slate-200 bg-white p-4 shadow-[0_-12px_30px_rgba(15,23,42,0.08)] sm:p-5"
            onSubmit={handleSubmit}
          >
            <label
              className="text-base font-black text-indigo-950"
              htmlFor="next-action"
            >
              Next action
            </label>
            <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
              <textarea
                id="next-action"
                className="min-h-24 rounded-3xl border-2 border-indigo-100 bg-indigo-50 p-4 text-lg outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white"
                value={action}
                onChange={(event) => setAction(event.target.value)}
                placeholder="I zoom toward the glowing bridge and ask the team what they see..."
              />
              <button
                className="rounded-3xl bg-amber-400 px-8 py-4 text-lg font-black text-indigo-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Asking..." : "Submit"}
              </button>
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}
