"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { DiceRoller } from "@/components/DiceRoller";
import { ExperienceBar } from "@/components/ExperienceBar";
import { EquipmentPanel } from "@/components/EquipmentPanel";
import { GoldDisplay } from "@/components/GoldDisplay";
import { HpBar } from "@/components/HpBar";
import { LevelUpPanel } from "@/components/LevelUpPanel";
import {
  CHARACTER_CLASS_LIST,
  formatCharacterClass,
  getCharacterClass,
  type CharacterClassId,
} from "@/lib/classes";
import { isReadyToLevelUp } from "@/lib/experience";
import {
  rollStatBlock,
  STAT_DESCRIPTIONS,
  sumStats,
} from "@/lib/stats";
import { STAT_LABELS, type Character, type EquipmentSlot, type StatBlock } from "@/lib/types";
import { withPlayerQuery } from "@/lib/active-player";

const emptyStats: StatBlock = {
  might: 0,
  agility: 0,
  grit: 0,
  wits: 0,
  insight: 0,
  spirit: 0,
};

type CharacterWorkbenchProps = {
  playerId: string;
  campaignId?: string | null;
  campaignName?: string | null;
  onCharacterSaved?: (character: Character) => void;
};

export function CharacterWorkbench({
  playerId,
  campaignId = null,
  campaignName = null,
  onCharacterSaved,
}: CharacterWorkbenchProps) {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [playerName, setPlayerName] = useState("");
  const [characterName, setCharacterName] = useState("");
  const [characterClass, setCharacterClass] = useState<CharacterClassId>("warrior");
  const [stats, setStats] = useState<StatBlock | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [levelUpCharacterId, setLevelUpCharacterId] = useState<string | null>(null);
  const [isLevelingUp, setIsLevelingUp] = useState(false);

  const loadCharacters = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = withPlayerQuery("/api/characters", playerId);
      if (campaignId) {
        query += `&campaignId=${encodeURIComponent(campaignId)}`;
      }
      const response = await fetch(query);
      const data = (await response.json()) as { characters?: Character[] };
      setCharacters(data.characters ?? []);
    } catch {
      setStatus("Could not load saved characters.");
    } finally {
      setIsLoading(false);
    }
  }, [campaignId, playerId]);

  useEffect(() => {
    void loadCharacters();
  }, [loadCharacters]);

  function handleRollStats() {
    setStats(rollStatBlock(characterClass));
    const cls = getCharacterClass(characterClass);
    setStatus(
      cls
        ? `Stats rolled with 4d6 drop lowest. ${cls.name} gains +2 ${STAT_LABELS.find((stat) => stat.key === cls.primaryStat)?.label ?? cls.primaryStat} and +1 ${STAT_LABELS.find((stat) => stat.key === cls.secondaryStat)?.label ?? cls.secondaryStat}.`
        : "Stats rolled with 4d6 drop lowest for each ability.",
    );
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    if (!stats || Object.values(stats).some((value) => value < 3)) {
      setStatus("Roll stats before saving your hero.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId,
          playerName,
          characterName,
          characterClass,
          stats,
          ...(campaignId ? { campaignId } : {}),
        }),
      });
      const data = (await response.json()) as {
        character?: Character;
        error?: string;
      };

      if (!response.ok || data.error) {
        setStatus(data.error ?? "Could not save character.");
        return;
      }

      setPlayerName("");
      setCharacterName("");
      setCharacterClass("warrior");
      setStats(null);
      setStatus(
        campaignId
          ? `${data.character?.characterName ?? "Hero"} saved for this campaign.`
          : `${data.character?.characterName ?? "Hero"} saved and ready for a new adventure.`,
      );
      await loadCharacters();
      if (data.character) {
        onCharacterSaved?.(data.character);
      }
    } catch {
      setStatus("Could not save character.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(characterId: string) {
    setStatus(null);
    try {
      const response = await fetch(
        withPlayerQuery(`/api/characters/${characterId}`, playerId),
        {
          method: "DELETE",
        },
      );
      if (!response.ok) {
        setStatus("Could not delete character.");
        return;
      }
      if (levelUpCharacterId === characterId) {
        setLevelUpCharacterId(null);
      }
      await loadCharacters();
    } catch {
      setStatus("Could not delete character.");
    }
  }

  async function handleLevelUp(character: Character, statKey: keyof StatBlock) {
    setStatus(null);
    setIsLevelingUp(true);
    try {
      const response = await fetch(`/api/characters/${character.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId,
          levelUp: { statKey },
        }),
      });
      const data = (await response.json()) as {
        character?: Character;
        error?: string;
      };

      if (!response.ok || data.error) {
        setStatus(data.error ?? "Could not level up this hero.");
        return;
      }

      setLevelUpCharacterId(null);
      setStatus(
        `${data.character?.characterName ?? character.characterName} reached level ${data.character?.level ?? character.level + 1}.`,
      );
      await loadCharacters();
      if (data.character) {
        onCharacterSaved?.(data.character);
      }
    } catch {
      setStatus("Could not level up this hero.");
    } finally {
      setIsLevelingUp(false);
    }
  }

  async function handleEquip(characterId: string, itemId: string) {
    try {
      const response = await fetch(`/api/characters/${characterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, equipItem: { itemId } }),
      });
      if (response.ok) {
        await loadCharacters();
      }
    } catch {
      setStatus("Could not equip that item.");
    }
  }

  async function handleUnequip(characterId: string, slot: EquipmentSlot) {
    try {
      const response = await fetch(`/api/characters/${characterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, unequipItem: { slot } }),
      });
      if (response.ok) {
        await loadCharacters();
      }
    } catch {
      setStatus("Could not unequip that item.");
    }
  }

  const displayStats = stats ?? emptyStats;
  const statsReady = stats !== null && sumStats(stats) > 0;
  const selectedClass = getCharacterClass(characterClass);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-[2rem] border border-white/30 bg-white/95 p-6 shadow-2xl">
        <h2 className="text-3xl font-black text-indigo-950">Create a hero</h2>
        <p className="mt-2 text-lg font-semibold text-slate-600">
          Choose a class, roll six stats with 4d6 drop lowest, then save the hero
          for your table.
        </p>
        {campaignId ? (
          <p className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-900">
            Saving heroes for{" "}
            <span className="font-black">{campaignName ?? "this campaign"}</span>.
          </p>
        ) : (
          <p className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-900">
            Save a hero here first, then pick a genre on the Adventures tab to
            generate a new story.
          </p>
        )}

        <form className="mt-6 grid gap-4" onSubmit={handleSave}>
          <label className="grid gap-2">
            <span className="text-sm font-black text-indigo-950">Player name</span>
            <input
              className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
              required
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-black text-indigo-950">Hero name</span>
            <input
              className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
              required
              value={characterName}
              onChange={(event) => setCharacterName(event.target.value)}
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-black text-indigo-950">Class</span>
            <select
              className="rounded-2xl border-2 border-indigo-100 bg-indigo-50 px-4 py-3 text-base font-semibold outline-none focus:border-amber-400 focus:bg-white"
              value={characterClass}
              onChange={(event) =>
                setCharacterClass(event.target.value as CharacterClassId)
              }
            >
              {CHARACTER_CLASS_LIST.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
            {selectedClass ? (
              <p className="text-sm font-semibold text-slate-600">
                {selectedClass.description}
              </p>
            ) : null}
          </label>

          <div className="rounded-[1.5rem] border-2 border-amber-200 bg-amber-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-amber-700">
                  Stat block
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-600">
                  {statsReady ? `Total ${sumStats(displayStats)}` : "Roll to generate stats"}
                </p>
              </div>
              <button
                className="rounded-full bg-indigo-950 px-4 py-2 text-sm font-black text-amber-100"
                onClick={handleRollStats}
                type="button"
              >
                Roll all stats
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {STAT_LABELS.map((stat) => (
                <div
                  className="rounded-2xl border border-white bg-white/90 p-3 text-center shadow-sm"
                  key={stat.key}
                  title={STAT_DESCRIPTIONS[stat.key]}
                >
                  <dt className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 text-3xl font-black text-indigo-950">
                    {displayStats[stat.key] || "—"}
                  </dd>
                  <p className="mt-2 text-[0.65rem] font-semibold leading-snug text-slate-500">
                    {STAT_DESCRIPTIONS[stat.key]}
                  </p>
                </div>
              ))}
            </dl>
          </div>

          <button
            className="rounded-2xl bg-amber-400 px-6 py-4 text-lg font-black text-indigo-950 shadow-lg transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={isSaving || !statsReady}
            type="submit"
          >
            {isSaving ? "Saving..." : "Save hero"}
          </button>
        </form>

        {status ? (
          <p className="mt-4 text-sm font-semibold text-slate-700">{status}</p>
        ) : null}

        <div className="mt-6">
          <DiceRoller compact />
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/30 bg-white/95 p-6 shadow-2xl">
        <h2 className="text-3xl font-black text-indigo-950">Saved heroes</h2>
        <p className="mt-2 text-lg font-semibold text-slate-600">
          {campaignId
            ? "Heroes linked to this campaign appear here and in the adventure log."
            : "Your saved heroes appear here and can join new adventures."}
        </p>

        {isLoading ? (
          <p className="mt-6 text-sm font-semibold text-slate-500">Loading heroes...</p>
        ) : characters.length === 0 ? (
          <p className="mt-6 text-sm font-semibold text-slate-500">
            {campaignId
              ? "No heroes saved for this campaign yet. Roll stats and save your first hero."
              : "No heroes saved yet. Roll stats and save your first hero."}
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {characters.map((character) => {
              const isLevelUpOpen = levelUpCharacterId === character.id;
              const readyToLevel = isReadyToLevelUp(character);

              return (
              <li
                className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4"
                key={character.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-xl font-black text-indigo-950">
                      {character.characterName}
                    </p>
                    <p className="text-sm font-semibold text-slate-600">
                      {character.playerName} ·{" "}
                      {formatCharacterClass(character.characterClass)} · Level{" "}
                      {character.level}
                    </p>
                    <div className="mt-3 max-w-md grid gap-2">
                      <GoldDisplay compact gold={character.gold} />
                      <ExperienceBar
                        compact
                        experience={character.experience}
                        level={character.level}
                      />
                      <HpBar
                        compact
                        currentHp={character.currentHp}
                        isDead={character.isDead}
                        maxHp={character.maxHp}
                      />
                      <EquipmentPanel
                        compact
                        character={character}
                        onEquip={(itemId) => void handleEquip(character.id, itemId)}
                        onUnequip={(slot) => void handleUnequip(character.id, slot)}
                      />
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-500">
                      Total stats {sumStats(character.stats)}
                    </p>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                      {STAT_LABELS.map((stat) => (
                        <div
                          className="rounded-xl border border-white bg-white/80 px-2 py-2"
                          key={stat.key}
                          title={STAT_DESCRIPTIONS[stat.key]}
                        >
                          <dt className="text-[0.65rem] font-black uppercase tracking-[0.15em] text-slate-500">
                            {stat.label}
                          </dt>
                          <dd className="mt-1 text-lg font-black text-indigo-950">
                            {character.stats[stat.key]}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      className="rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-black text-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!readyToLevel}
                      onClick={() =>
                        setLevelUpCharacterId(isLevelUpOpen ? null : character.id)
                      }
                      type="button"
                    >
                      {isLevelUpOpen ? "Close" : readyToLevel ? "Level up" : "Need more XP"}
                    </button>
                    <button
                      className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-black text-rose-700"
                      onClick={() => void handleDelete(character.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {isLevelUpOpen && readyToLevel ? (
                  <div className="mt-4">
                    <LevelUpPanel
                      character={character}
                      isSubmitting={isLevelingUp}
                      onConfirm={(statKey) => void handleLevelUp(character, statKey)}
                      variant="inline"
                    />
                  </div>
                ) : null}
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
