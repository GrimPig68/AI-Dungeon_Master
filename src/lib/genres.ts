import type { AdventureGenre } from "./types";

export type GenreTile = {
  id: AdventureGenre;
  name: string;
  detail: string;
  image: string;
  imageAlt: string;
  className: string;
  ringClassName: string;
};

export const genreTiles: GenreTile[] = [
  {
    id: "mystery-sorcery",
    name: "Mystery & Sorcery",
    detail: "Occult riddles, arcane clues, and hidden vows",
    image: "/scenario-runeveil-sorcery-mystery.png",
    imageAlt: "Mystery and sorcery adventure",
    className: "from-purple-200 via-violet-100 to-amber-100 text-purple-950",
    ringClassName: "ring-violet-400",
  },
  {
    id: "exploration",
    name: "Exploration",
    detail: "Expeditions across ruins, wild routes, and lost maps",
    image: "/scenario-suntrail-lost-isles.png",
    imageAlt: "Exploration adventure",
    className: "from-sky-200 via-stone-100 to-amber-100 text-sky-950",
    ringClassName: "ring-sky-400",
  },
  {
    id: "horror-dark-fantasy",
    name: "Horror & Dark Fantasy",
    detail: "Gothic dread, spectral riddles, and non-graphic suspense",
    image: "/scenario-moonshiver-manor.png",
    imageAlt: "Horror and dark fantasy adventure",
    className: "from-slate-300 via-indigo-200 to-purple-300 text-slate-950",
    ringClassName: "ring-slate-400",
  },
  {
    id: "sci-fi",
    name: "Sci-Fi & Space Fantasy",
    detail: "Comet ports, star charts, and signals from the void",
    image: "/scenario-starlit-comet-harbor-teen.png",
    imageAlt: "Sci-fi space fantasy adventure",
    className: "from-blue-200 via-indigo-100 to-violet-200 text-blue-950",
    ringClassName: "ring-blue-400",
  },
  {
    id: "detective",
    name: "Detective",
    detail: "Ciphers, timelines, alibis, and clever deductions",
    image: "/scenario-clockwork-casefile.png",
    imageAlt: "Detective mystery adventure",
    className: "from-yellow-200 via-orange-100 to-stone-200 text-yellow-950",
    ringClassName: "ring-yellow-400",
  },
  {
    id: "post-apocalyptic",
    name: "Post-Apocalyptic",
    detail: "Ruined districts, survival routes, and eerie danger",
    image: "/scenario-ashgate-zombie-district.png",
    imageAlt: "Post-apocalyptic adventure",
    className: "from-zinc-300 via-stone-200 to-lime-100 text-zinc-950",
    ringClassName: "ring-zinc-400",
  },
];

export const DEFAULT_ADVENTURE_IMAGE = "/adventure-table-hero-teen.png";

export function findGenreById(id: AdventureGenre | string | null | undefined): GenreTile | undefined {
  if (!id) {
    return undefined;
  }
  return genreTiles.find((genre) => genre.id === id);
}

export function genreLabel(id: AdventureGenre | string | null | undefined): string {
  return findGenreById(id)?.name ?? "Adventure";
}
