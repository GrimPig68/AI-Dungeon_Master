"use client";

import Image from "next/image";
import { FormEvent, useEffect, useRef, useState } from "react";

const scenarioCards = [
  {
    name: "Runeveil Sorcery Mystery",
    detail: "Mystery and sorcery with rune clues and gentle magic",
    image: "/scenario-runeveil-sorcery-mystery.png",
    imageAlt: "Mystery and sorcery rune archive",
    starter:
      "Start Runeveil Sorcery Mystery. My hero studies the glowing archive and searches for the first rune clue.",
    intro:
      "The Runeveil archive glows with purple candlelight as a rune-locked music box clicks open one tiny note at a time. Silver runes drift above a mystery map, and a feather quill circles three safe clues: a moon-shaped keyhole, a ribbon of sparkles, and a book that hums when you smile. What do you do first: trace the silver rune, listen to the music box, or open the humming book?",
    className: "from-purple-100 via-violet-50 to-amber-100 text-purple-950",
    ringClassName: "ring-purple-300",
  },
  {
    name: "Suntrail Explorer Isles",
    detail: "Adventure and exploration across bright floating islands",
    image: "/scenario-suntrail-explorer-isles.png",
    imageAlt: "Sunny explorer islands adventure",
    starter:
      "Start Suntrail Explorer Isles. My hero checks the bright island map and chooses the first trail to explore.",
    intro:
      "Suntrail Explorer Isles float above a glittering sea, linked by rope bridges, waterfalls, and flags that flap in the warm wind. Your map shows three inviting routes: a bridge to Birdsong Bluff, a waterfall cave behind Misty Steps, and a lookout tower with a shiny signal mirror. What do you do first: cross the rope bridge, study the map with your compass, or wave to the guide bird?",
    className: "from-sky-100 via-cyan-50 to-lime-100 text-sky-950",
    ringClassName: "ring-sky-300",
  },
  {
    name: "Moonshiver Manor",
    detail: "Kid-appropriate horror and dark fantasy with brave lantern choices",
    image: "/scenario-moonshiver-manor.png",
    imageAlt: "Kid-safe Moonshiver Manor horror fantasy",
    starter:
      "Start Moonshiver Manor. My hero lights a brave lantern and steps onto the creaky porch.",
    intro:
      "Moonshiver Manor creaks under a huge silver moon, with warm windows blinking like the house is trying to wink. It is spooky, not gory: curtains flutter, floorboards whisper riddles, and a friendly black cat watches from the gate. What do you do first: knock on the moon-shaped door, ask the cat what it guards, or shine your lantern at the whispering hallway?",
    className: "from-slate-200 via-indigo-100 to-purple-200 text-slate-950",
    ringClassName: "ring-slate-300",
  },
  {
    name: "Starlit Comet Harbor",
    detail: "Sci-fi and space fantasy with comet ships and star maps",
    image: "/scenario-starlit-comet-harbor.png",
    imageAlt: "Space fantasy comet harbor",
    starter:
      "Start Starlit Comet Harbor. My hero studies the star map and prepares a tiny comet ship for launch.",
    intro:
      "Starlit Comet Harbor sparkles beneath a giant moon, where tiny comet ships bob at crystal docks and a friendly robot helper projects a glowing star map. A lost signal twinkles near the Jellymoon Beacon, and three safe launch choices blink on the console. What do you do first: chart the comet route, ask the robot to scan the signal, or prepare the little ship's starlight sails?",
    className: "from-blue-100 via-indigo-50 to-violet-100 text-blue-950",
    ringClassName: "ring-blue-300",
  },
  {
    name: "Clockwork Clue Club",
    detail: "Detective problem solving with gears, puzzles, and clues",
    image: "/scenario-clockwork-clue-club.png",
    imageAlt: "Clockwork detective clue club",
    starter:
      "Start Clockwork Clue Club. My hero joins the club table and examines the first puzzle clue.",
    intro:
      "The Clockwork Clue Club meets around a puzzle table covered in brass gears, button clues, and a toy-like mechanical bird that chirps whenever an idea is close. Tonight's case is harmless but tricky: the clubhouse snack key is hidden inside a sequence of ticking riddles. What do you do first: inspect the gear pattern, ask the clockwork bird for a chirp clue, or sort the puzzle pieces by shape?",
    className: "from-yellow-100 via-orange-50 to-stone-100 text-yellow-950",
    ringClassName: "ring-yellow-300",
  },
  {
    name: "Ashgate Zombie District",
    detail: "Dark ruined-city survival mystery with non-graphic zombie danger",
    image: "/scenario-ashgate-zombie-district.png",
    imageAlt: "Dark post-apocalyptic zombie garden district",
    starter:
      "Start Ashgate Zombie District. My hero enters the overgrown district and looks for a safe route past the shuffling zombies.",
    intro:
      "Ashgate Zombie District lies under a bruised purple sunset, where cracked greenhouse glass glows behind locked iron gates. Shambling zombies tap at the greenhouse gates whenever the old warning lights blink, slow and eerie but never graphic. What do you do first: decode the warning lights, distract the zombies with a clanging seed bell, or climb to the greenhouse roof to look for a safe path?",
    className: "from-zinc-300 via-stone-200 to-lime-100 text-zinc-950",
    ringClassName: "ring-zinc-400",
  },
];

type AdventureMessage = {
  speaker: "player" | "dm";
  text: string;
  tone?: "normal" | "error";
};

type ScenarioCard = (typeof scenarioCards)[number];

const landingMessage: AdventureMessage = {
  speaker: "dm",
  text: "Welcome, adventurer. Pick a world card first, then we will start your story.",
};

export default function Home() {
  const [action, setAction] = useState("");
  const [selectedScenario, setSelectedScenario] = useState<ScenarioCard | null>(
    null,
  );
  const [messages, setMessages] = useState<AdventureMessage[]>([landingMessage]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const shouldScrollToLatestDmRef = useRef(false);
  const latestDmMessageRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!shouldScrollToLatestDmRef.current) {
      return;
    }

    latestDmMessageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    shouldScrollToLatestDmRef.current = false;
  }, [messages]);

  function chooseScenario(scenario: ScenarioCard) {
    setSelectedScenario(scenario);
    setAction(scenario.starter);
    setMessages([
      {
        speaker: "dm",
        text: scenario.intro,
      },
    ]);
  }

  function changeScenario() {
    setSelectedScenario(null);
    setAction("");
    setMessages([landingMessage]);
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
        shouldScrollToLatestDmRef.current = true;
        return;
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          speaker: "dm",
          text: data.response ?? "The adventure waits for another try!",
        },
      ]);
      shouldScrollToLatestDmRef.current = true;
    } catch {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          speaker: "dm",
          text: "I could not reach the Dungeon Master. Please try again in a moment.",
          tone: "error",
        },
      ]);
      shouldScrollToLatestDmRef.current = true;
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#130f2e] text-slate-900">
      <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top_left,#fbbf24,transparent_28%),radial-gradient(circle_at_top_right,#34d399,transparent_28%),linear-gradient(135deg,#4c1d95,#1d4ed8)] opacity-90" />
      <section className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {!selectedScenario ? (
          <>
            <header className="rounded-[2rem] border border-white/30 bg-white/90 p-6 shadow-2xl backdrop-blur sm:p-8">
              <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.35em] text-amber-600">
                    Pick a world, play a scene
                  </p>
                  <h1 className="mt-3 text-5xl font-black tracking-tight text-indigo-950 sm:text-7xl">
                    The Adventure Table
                  </h1>
                  <p className="mt-4 max-w-2xl text-xl leading-8 text-slate-700">
                    A bright, local AI Dungeon Master for safe family
                    adventures. Start by choosing one adventure card.
                  </p>
                </div>

                <div className="relative overflow-hidden rounded-[2rem] border-4 border-white bg-indigo-950 shadow-2xl">
                  <Image
                    alt="Young adventurers gathered around a glowing map"
                    className="h-full w-full object-cover"
                    height={720}
                    priority
                    src="/adventure-table-hero.png"
                    width={1024}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/95 to-transparent p-5 text-white">
                    <p className="text-lg font-black">
                      Adventure starts with one choice.
                    </p>
                    <p className="text-sm font-semibold text-amber-100">
                      Tap a card below to open its play screen.
                    </p>
                  </div>
                </div>
              </div>
            </header>

            <section aria-label="Choose an adventure" className="space-y-4">
              <div className="rounded-[2rem] border border-white/30 bg-white/90 p-5 shadow-xl">
                <h2 className="text-3xl font-black text-indigo-950">
                  Choose an adventure
                </h2>
                <p className="mt-2 text-lg font-semibold text-slate-600">
                  Each card starts a different kid-safe story world.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {scenarioCards.map((scenario) => (
                  <button
                    aria-label={`Start ${scenario.name}`}
                    className={`group overflow-hidden rounded-[1.75rem] bg-gradient-to-br text-left shadow-xl ring-4 ring-white/40 transition hover:-translate-y-1 hover:shadow-2xl focus:outline-none focus:ring-8 ${scenario.ringClassName} ${scenario.className}`}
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
                      <h3 className="text-xl font-black">{scenario.name}</h3>
                      <p className="mt-2 text-sm font-semibold leading-6 opacity-80">
                        {scenario.detail}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <section
              className={`overflow-hidden rounded-[2rem] bg-gradient-to-br shadow-2xl ring-4 ${selectedScenario.ringClassName} ${selectedScenario.className}`}
            >
              <div className="grid gap-0 lg:grid-cols-[1fr_0.85fr]">
                <div className="relative min-h-72">
                  <Image
                    alt={selectedScenario.imageAlt}
                    className="h-full w-full object-cover"
                    height={720}
                    priority
                    src={selectedScenario.image}
                    width={1024}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>

                <div className="flex flex-col justify-center p-6 sm:p-8">
                  <p className="text-sm font-black uppercase tracking-[0.3em] opacity-70">
                    Selected adventure
                  </p>
                  <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
                    {selectedScenario.name}
                  </h1>
                  <p className="mt-4 text-lg font-semibold leading-8 opacity-80">
                    {selectedScenario.detail}
                  </p>
                  <button
                    className="mt-6 w-fit rounded-full bg-white/80 px-5 py-3 text-sm font-black text-indigo-950 shadow-md transition hover:bg-white"
                    onClick={changeScenario}
                    type="button"
                  >
                    Change adventure
                  </button>
                </div>
              </div>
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
                    ref={
                      message.speaker === "dm" && index === messages.length - 1
                        ? latestDmMessageRef
                        : null
                    }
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
                    placeholder="What does your hero do next?"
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
          </>
        )}
      </section>
    </main>
  );
}
