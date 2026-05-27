export type ScenarioLength = "short" | "medium" | "long";

export type ScenarioMilestone = {
  id: string;
  label: string;
};

export type ScenarioCard = {
  name: string;
  detail: string;
  image: string;
  imageAlt: string;
  starter: string;
  intro: string;
  className: string;
  ringClassName: string;
  objective: string;
  milestones: ScenarioMilestone[];
  minTurnsBeforeCompletion: number;
  suggestedLength: ScenarioLength;
};

export type ScenarioCompletionRules = {
  minTurnsBeforeCompletion: number;
  requiredMilestones: number;
};

export function getCompletionRules(scenario: ScenarioCard): ScenarioCompletionRules {
  switch (scenario.suggestedLength) {
    case "short":
      return {
        minTurnsBeforeCompletion: scenario.minTurnsBeforeCompletion,
        requiredMilestones: 2,
      };
    case "medium":
      return {
        minTurnsBeforeCompletion: scenario.minTurnsBeforeCompletion,
        requiredMilestones: 3,
      };
    case "long":
      return {
        minTurnsBeforeCompletion: scenario.minTurnsBeforeCompletion,
        requiredMilestones: scenario.milestones.length,
      };
  }
}

export const scenarioCards: ScenarioCard[] = [
  {
    name: "Runeveil Archive",
    detail: "Occult mystery among sealed stacks, living runes, and hidden vows",
    image: "/scenario-runeveil-sorcery-mystery.png",
    imageAlt: "Mystery and sorcery rune archive",
    starter:
      "Start Runeveil Archive. My hero studies the sealed stacks and searches for the first rune clue.",
    intro:
      "The sealed archive breathes violet light as its rune gates unlock for the first time in decades. A ledger of vanished apprentices lies open beside a cracked astrolabe, and three symbols keep rearranging themselves when no one looks. What do you do first: compare the rune sequence, question the whispering ledger, or trace the astrolabe's shadow map?",
    className: "from-purple-200 via-violet-100 to-amber-100 text-purple-950",
    ringClassName: "ring-violet-400",
    objective: "Uncover why the apprentices vanished and seal the rune gates.",
    suggestedLength: "long",
    minTurnsBeforeCompletion: 15,
    milestones: [
      { id: "find-rune-clue", label: "Find the first rune clue in the stacks" },
      { id: "reach-sealed-vault", label: "Reach the sealed apprentice vault" },
      { id: "confront-rune-warden", label: "Confront or outwit the rune warden" },
      { id: "seal-archive-gates", label: "Seal the archive gates in peace" },
    ],
  },
  {
    name: "Suntrail Lost Isles",
    detail: "Expedition adventure across floating ruins, storm bridges, and old maps",
    image: "/scenario-suntrail-lost-isles.png",
    imageAlt: "Atmospheric lost island expedition",
    starter:
      "Start Suntrail Lost Isles. My hero charts a route through the floating ruins and chooses the first crossing.",
    intro:
      "The Suntrail Lost Isles hang over a sea of clouds, their observatory towers split by weather and time. Your expedition map marks a rope bridge swaying toward the central ruin, a waterfall passage vanishing behind mist, and a signal mirror flashing from a distant lookout. What do you do first: test the rope bridge, decode the map's faded route marks, or investigate the mirror signal?",
    className: "from-sky-200 via-stone-100 to-amber-100 text-sky-950",
    ringClassName: "ring-sky-400",
    objective: "Chart a path through the floating ruins and claim the expedition prize.",
    suggestedLength: "medium",
    minTurnsBeforeCompletion: 10,
    milestones: [
      { id: "cross-storm-bridge", label: "Cross the storm-worn rope bridge" },
      { id: "decode-route-map", label: "Decode the faded expedition map" },
      { id: "reach-central-observatory", label: "Reach the central observatory ruin" },
      { id: "signal-expedition-home", label: "Signal the expedition home" },
    ],
  },
  {
    name: "Moonshiver Manor",
    detail: "Gothic dark fantasy with spectral riddles and non-graphic dread",
    image: "/scenario-moonshiver-manor.png",
    imageAlt: "Moonshiver Manor gothic horror fantasy",
    starter:
      "Start Moonshiver Manor. My hero raises the lantern and crosses the rain-dark porch.",
    intro:
      "Moonshiver Manor leans over the cliff road while rain threads through its iron gate and the manor answers with three slow knocks from the other side. No gore waits here, only cold candles, portraits that turn away, and a stairwell breathing faint silver fog. What do you do first: read the rusted guestbook, follow the candle trail upstairs, or ask the gate's black cat why the manor called your name?",
    className: "from-slate-300 via-indigo-200 to-purple-300 text-slate-950",
    ringClassName: "ring-slate-400",
    objective: "Solve the manor's spectral riddles and lay its restless spirit to rest.",
    suggestedLength: "medium",
    minTurnsBeforeCompletion: 10,
    milestones: [
      { id: "read-guestbook-clues", label: "Read the guestbook for hidden clues" },
      { id: "solve-portrait-riddle", label: "Solve the turning-portrait riddle" },
      { id: "reach-silver-stairwell", label: "Reach the silver fog stairwell" },
      { id: "banish-manor-spirit", label: "Lay the restless spirit to rest" },
    ],
  },
  {
    name: "Starlit Comet Harbor",
    detail: "Space fantasy intrigue among comet skiffs, star charts, and lost signals",
    image: "/scenario-starlit-comet-harbor-teen.png",
    imageAlt: "Cinematic comet harbor starship docks",
    starter:
      "Start Starlit Comet Harbor. My hero studies the star chart and prepares a comet skiff for launch.",
    intro:
      "Starlit Comet Harbor drifts at the edge of a silent nebula, where comet skiffs tug against crystal moorings and a fractured signal repeats from beyond the beacon line. The harbor master has vanished from the launch registry, leaving only a star chart, a coded distress pulse, and a sealed docking bay. What do you do first: plot the signal's origin, question the dock crew, or unlock the sealed bay?",
    className: "from-blue-200 via-indigo-100 to-violet-200 text-blue-950",
    ringClassName: "ring-blue-400",
    objective: "Restore the harbor signal and locate the missing launch master.",
    suggestedLength: "medium",
    minTurnsBeforeCompletion: 10,
    milestones: [
      { id: "decode-distress-pulse", label: "Decode the repeating distress pulse" },
      { id: "unlock-sealed-bay", label: "Unlock the sealed docking bay" },
      { id: "reach-signal-origin", label: "Reach the signal's origin beyond the beacon" },
      { id: "restore-beacon", label: "Restore the harbor beacon" },
    ],
  },
  {
    name: "Clockwork Casefile",
    detail: "Detective problem solving with ciphers, gearwork timelines, and alibis",
    image: "/scenario-clockwork-casefile.png",
    imageAlt: "Clockwork detective casefile room",
    starter:
      "Start Clockwork Casefile. My hero opens the evidence ledger and examines the first cipher clue.",
    intro:
      "The Clockwork Casefile waits under lamplight in a rain-streaked study, its evidence board pinned with timelines, alibis, and a cipher wheel that advances one click every minute. The missing midnight key was taken without force, and every gear in the house stopped at 11:17. What do you do first: reconstruct the gearwork timeline, decode the cipher note, or interview the mechanical raven at the window?",
    className: "from-yellow-200 via-orange-100 to-stone-200 text-yellow-950",
    ringClassName: "ring-yellow-400",
    objective: "Reconstruct the midnight theft and recover the missing key.",
    suggestedLength: "medium",
    minTurnsBeforeCompletion: 10,
    milestones: [
      { id: "decode-cipher-note", label: "Decode the first cipher note" },
      { id: "reconstruct-timeline", label: "Reconstruct the gearwork timeline" },
      { id: "identify-thief", label: "Identify who took the midnight key" },
      { id: "recover-midnight-key", label: "Recover the missing midnight key" },
    ],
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
    objective: "Find a safe route through the district and reach the greenhouse sanctuary.",
    suggestedLength: "short",
    minTurnsBeforeCompletion: 6,
    milestones: [
      { id: "decode-warning-lights", label: "Decode the blinking warning lights" },
      { id: "cross-district-safely", label: "Cross the district without being cornered" },
      { id: "reach-greenhouse-sanctuary", label: "Reach the greenhouse sanctuary" },
    ],
  },
];

export function findScenarioByName(name: string): ScenarioCard | undefined {
  return scenarioCards.find((scenario) => scenario.name === name);
}
