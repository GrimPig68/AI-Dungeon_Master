"use client";

import Image from "next/image";
import { FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { ActionRollPanel } from "@/components/ActionRollPanel";
import { AdventureProgressPanel } from "@/components/AdventureProgressPanel";
import { AppNav, type AppScreen } from "@/components/AppNav";
import { BlacksmithModal } from "@/components/BlacksmithModal";
import { CharacterWorkbench } from "@/components/CharacterWorkbench";
import { DeathModal } from "@/components/DeathModal";
import { EndGameModal } from "@/components/EndGameModal";
import { EquipmentPanel } from "@/components/EquipmentPanel";
import { ExperienceBar } from "@/components/ExperienceBar";
import { GoldDisplay } from "@/components/GoldDisplay";
import { HpBar } from "@/components/HpBar";
import { InventoryPanel } from "@/components/InventoryPanel";
import { LevelUpPanel } from "@/components/LevelUpPanel";
import { PlayerPicker } from "@/components/PlayerPicker";
import { PlayerSwitcher } from "@/components/PlayerSwitcher";
import { ShopModal } from "@/components/ShopModal";
import {
  findStoredPlayer,
  readActivePlayerId,
  withPlayerQuery,
  writeActivePlayerId,
} from "@/lib/active-player";
import { latestCheckpoint } from "@/lib/checkpoints";
import {
  needsActionRoll,
  type ActionRollResult,
} from "@/lib/combat-resolve";
import { formatCharacterClass } from "@/lib/classes";
import type { DmGamePayload } from "@/lib/dm-payload";
import { needsRestHealRoll } from "@/lib/adventure-healing";
import { getDeviceLabel } from "@/lib/device-label";
import { formatEquipmentSummary, getEffectiveStats } from "@/lib/equipment";
import { isReadyToLevelUp, xpAwardForAction } from "@/lib/experience";
import { applyEncounterBonus, applyTurnEffects } from "@/lib/game-effects";
import { isCharacterDead } from "@/lib/hit-points";
import {
  formatEncounterHint,
  rollRandomEncounter,
  shouldTriggerRandomEncounter,
} from "@/lib/loot";
import {
  resolveCampaignDisplay,
  resolveCampaignStory,
  type CampaignDisplay,
} from "@/lib/campaign-story";
import { genreTiles, type GenreTile } from "@/lib/genres";
import { pickDefaultHeroId } from "@/lib/hero-linking";
import type { GeneratedStory } from "@/lib/story-generation";
import type {
  AdventureMessage,
  Campaign,
  Character,
  EquipmentItem,
  EquipmentSlot,
  Player,
  StatBlock,
} from "@/lib/types";

const landingMessage: AdventureMessage = {
  speaker: "dm",
  text: "Welcome, adventurer. Pick a genre, add an optional twist, then generate a unique story.",
};

type SaveState = "idle" | "saving" | "saved" | "error";

export default function Home() {
  const [screen, setScreen] = useState<AppScreen>("adventures");
  const [action, setAction] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<GenreTile | null>(null);
  const [adventurePrompt, setAdventurePrompt] = useState("");
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [activeAdventureDisplay, setActiveAdventureDisplay] =
    useState<CampaignDisplay | null>(null);
  const [messages, setMessages] = useState<AdventureMessage[]>([landingMessage]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [campaignName, setCampaignName] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [playerHeroes, setPlayerHeroes] = useState<Character[]>([]);
  const [activeCharacterId, setActiveCharacterId] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [showLevelUpPanel, setShowLevelUpPanel] = useState(false);
  const [levelUpDismissed, setLevelUpDismissed] = useState(false);
  const [isLevelingUp, setIsLevelingUp] = useState(false);
  const [levelUpNotice, setLevelUpNotice] = useState<string | null>(null);
  const [turnNotice, setTurnNotice] = useState<string | null>(null);
  const [showDeathModal, setShowDeathModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showBlacksmithModal, setShowBlacksmithModal] = useState(false);
  const [economyNotice, setEconomyNotice] = useState<string | null>(null);
  const [isRestoringCheckpoint, setIsRestoringCheckpoint] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [activePlayer, setActivePlayer] = useState<Player | null>(null);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(true);
  const [deviceLabel, setDeviceLabel] = useState<string | null>(null);
  const shouldScrollToLatestDmRef = useRef(false);
  const forceScrollToLatestDmRef = useRef(false);
  const userScrolledUpInLogRef = useRef(false);
  const logScrollRef = useRef<HTMLDivElement>(null);
  const latestDmMessageRef = useRef<HTMLElement | null>(null);

  function isNearLogBottom(container: HTMLElement, threshold = 96): boolean {
    return (
      container.scrollHeight - container.scrollTop - container.clientHeight <=
      threshold
    );
  }

  function handleLogScroll() {
    const container = logScrollRef.current;
    if (!container) {
      return;
    }
    userScrolledUpInLogRef.current = !isNearLogBottom(container);
  }

  const loadPlayers = useCallback(async () => {
    setIsLoadingPlayers(true);
    try {
      const response = await fetch("/api/players");
      if (!response.ok) {
        setPlayers([]);
        return;
      }
      const data = (await response.json()) as { players?: Player[] };
      const nextPlayers = data.players ?? [];
      setPlayers(nextPlayers);

      const storedPlayer = findStoredPlayer(nextPlayers, readActivePlayerId());
      if (storedPlayer) {
        setActivePlayer(storedPlayer);
      }
    } catch {
      setPlayers([]);
    } finally {
      setIsLoadingPlayers(false);
    }
  }, []);

  const createPlayerProfile = useCallback(async (name: string) => {
    const response = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = (await response.json()) as { player?: Player; error?: string };
    if (!response.ok || !data.player) {
      return null;
    }

    setPlayers((current) => [...current, data.player!]);
    return data.player;
  }, []);

  const resetAdventureState = useCallback(() => {
    setSelectedGenre(null);
    setActiveAdventureDisplay(null);
    setAdventurePrompt("");
    setStoryError(null);
    setAction("");
    setMessages([landingMessage]);
    setCampaignId(null);
    setCampaignName("");
    setActiveCharacterId("");
    setSaveState("idle");
    setTurnNotice(null);
    setShowDeathModal(false);
    setShowShopModal(false);
    setShowBlacksmithModal(false);
    setEconomyNotice(null);
    setPendingAction(null);
    setShowLevelUpPanel(false);
    setLevelUpDismissed(false);
    setLevelUpNotice(null);
    userScrolledUpInLogRef.current = false;
  }, []);

  const handleSelectPlayer = useCallback(
    (player: Player) => {
      writeActivePlayerId(player.id);
      setActivePlayer(player);
      resetAdventureState();
    },
    [resetAdventureState],
  );

  const loadCampaigns = useCallback(async () => {
    if (!activePlayer) {
      setCampaigns([]);
      return;
    }

    try {
      const response = await fetch(withPlayerQuery("/api/campaigns", activePlayer.id));
      const data = (await response.json()) as { campaigns?: Campaign[] };
      setCampaigns(data.campaigns ?? []);
    } catch {
      setCampaigns([]);
    }
  }, [activePlayer]);

  const loadCharacters = useCallback(async (forCampaignId?: string | null) => {
    if (!activePlayer) {
      setCharacters([]);
      return;
    }

    try {
      let query = withPlayerQuery("/api/characters", activePlayer.id);
      if (forCampaignId) {
        query += `&campaignId=${encodeURIComponent(forCampaignId)}`;
      }
      const response = await fetch(query);
      const data = (await response.json()) as { characters?: Character[] };
      setCharacters(data.characters ?? []);
    } catch {
      setCharacters([]);
    }
  }, [activePlayer]);

  const loadPlayerHeroes = useCallback(async () => {
    if (!activePlayer) {
      setPlayerHeroes([]);
      return [];
    }

    try {
      const response = await fetch(
        withPlayerQuery("/api/characters", activePlayer.id),
      );
      const data = (await response.json()) as { characters?: Character[] };
      const heroes = data.characters ?? [];
      setPlayerHeroes(heroes);
      return heroes;
    } catch {
      setPlayerHeroes([]);
      return [];
    }
  }, [activePlayer]);

  useEffect(() => {
    void loadPlayers();
  }, [loadPlayers]);

  useEffect(() => {
    setDeviceLabel(getDeviceLabel(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (!activePlayer) {
      return;
    }

    void loadCampaigns();
    void loadCharacters();
    void loadPlayerHeroes();
  }, [activePlayer, loadCampaigns, loadCharacters, loadPlayerHeroes]);

  useEffect(() => {
    if (campaignId) {
      void loadCharacters(campaignId);
    }
  }, [campaignId, loadCharacters]);

  useEffect(() => {
    if (!shouldScrollToLatestDmRef.current) {
      return;
    }

    const shouldForceScroll = forceScrollToLatestDmRef.current;
    if (
      !shouldForceScroll &&
      userScrolledUpInLogRef.current &&
      logScrollRef.current &&
      !isNearLogBottom(logScrollRef.current)
    ) {
      shouldScrollToLatestDmRef.current = false;
      forceScrollToLatestDmRef.current = false;
      return;
    }

    latestDmMessageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    shouldScrollToLatestDmRef.current = false;
    forceScrollToLatestDmRef.current = false;
    userScrolledUpInLogRef.current = false;
  }, [messages]);

  const activeCharacter = characters.find(
    (character) => character.id === activeCharacterId,
  );
  const hasPlayerHeroes = playerHeroes.length > 0;
  const activeCampaign = campaigns.find((campaign) => campaign.id === campaignId) ?? null;
  const campaignHasLinkedHeroes =
    (activeCampaign?.characterIds.length ?? 0) > 0 || characters.length > 0;
  const activeStory = activeCampaign ? resolveCampaignStory(activeCampaign) : null;
  const adventureDisplay =
    activeCampaign != null
      ? resolveCampaignDisplay(activeCampaign)
      : activeAdventureDisplay;
  const activeCheckpoint = latestCheckpoint(activeCampaign?.checkpoints ?? []);
  const activeHeroReadyToLevel =
    activeCharacter !== undefined && isReadyToLevelUp(activeCharacter);
  const heroIsDead = activeCharacter ? isCharacterDead(activeCharacter) : false;
  const campaignEnded =
    activeCampaign?.status === "completed" || activeCampaign?.status === "failed";

  useEffect(() => {
    if (activeHeroReadyToLevel && !levelUpDismissed) {
      setShowLevelUpPanel(true);
    }
  }, [activeHeroReadyToLevel, levelUpDismissed]);

  useEffect(() => {
    if (heroIsDead && campaignId && activeCampaign?.status === "active") {
      setShowDeathModal(true);
    } else {
      setShowDeathModal(false);
    }
  }, [heroIsDead, campaignId, activeCampaign?.status]);

  const persistCampaign = useCallback(
    async (
      nextMessages: AdventureMessage[],
      options?: {
        characterIds?: string[];
        sceneSummary?: string;
        activeMonsters?: Campaign["activeMonsters"];
        status?: Campaign["status"];
        completionSummary?: string;
        completedMilestones?: string[];
        turnCount?: number;
        objectiveProgress?: number;
      },
    ) => {
      if (!campaignId || !activePlayer) {
        return null;
      }

      setSaveState("saving");
      try {
        const response = await fetch(`/api/campaigns/${campaignId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId: activePlayer.id,
            messages: nextMessages,
            characterIds: options?.characterIds,
            sceneSummary: options?.sceneSummary,
            activeMonsters: options?.activeMonsters,
            status: options?.status,
            completionSummary: options?.completionSummary,
            completedMilestones: options?.completedMilestones,
            turnCount: options?.turnCount,
            objectiveProgress: options?.objectiveProgress,
          }),
        });

        if (!response.ok) {
          setSaveState("error");
          return null;
        }

        const data = (await response.json()) as { campaign?: Campaign };
        setSaveState("saved");
        await loadCampaigns();
        return data.campaign ?? null;
      } catch {
        setSaveState("error");
        return null;
      }
    },
    [campaignId, activePlayer, loadCampaigns],
  );

  async function saveCheckpointBeforeAction() {
    if (!campaignId || !activePlayer) {
      return;
    }

    try {
      await fetch(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: activePlayer.id, saveCheckpoint: true }),
      });
      await loadCampaigns();
    } catch {
      // Checkpoint is best-effort; play can continue.
    }
  }

  async function startGeneratedCampaign(
    story: GeneratedStory,
    genre: GenreTile,
    linkedHeroId: string,
  ) {
    if (!activePlayer) {
      return;
    }

    if (linkedHeroId) {
      setActiveCharacterId(linkedHeroId);
    }

    const introMessages: AdventureMessage[] = [
      { speaker: "dm", text: story.openingNarration },
    ];
    const defaultName = `${story.title} campaign`;
    const generatedAt = new Date().toISOString();

    setActiveAdventureDisplay({
      title: story.title,
      detail: story.hook,
      image: genre.image,
      imageAlt: genre.imageAlt,
      className: genre.className,
      ringClassName: genre.ringClassName,
    });
    setAction("");
    setMessages(introMessages);
    setScreen("adventures");
    setSaveState("saving");
    setStoryError(null);

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: activePlayer.id,
          name: defaultName,
          scenarioName: story.title,
          scenarioStarter: story.starter,
          messages: introMessages,
          characterIds: linkedHeroId ? [linkedHeroId] : [],
          genre: genre.id,
          storyTitle: story.title,
          storyHook: story.hook,
          setting: story.setting,
          objective: story.objective,
          milestones: story.milestones,
          generatedAt,
          playerPrompt: adventurePrompt.trim() || undefined,
          minTurnsBeforeCompletion: story.minTurnsBeforeCompletion,
          suggestedLength: story.suggestedLength,
        }),
      });
      const data = (await response.json()) as { campaign?: Campaign; error?: string };

      if (!response.ok || !data.campaign) {
        setSaveState("error");
        setStoryError(data.error ?? "Could not start the campaign. Please try again.");
        setActiveAdventureDisplay(null);
        return;
      }

      setCampaignId(data.campaign.id);
      setCampaignName(data.campaign.name);
      setCampaigns((current) => {
        const withoutNew = current.filter((entry) => entry.id !== data.campaign!.id);
        return [...withoutNew, data.campaign!];
      });
      setSaveState("saved");
      await loadCampaigns();
      await loadCharacters(data.campaign.id);
      if (linkedHeroId) {
        const linkedHero =
          playerHeroes.find((hero) => hero.id === linkedHeroId) ??
          (await loadPlayerHeroes()).find((hero) => hero.id === linkedHeroId);
        if (linkedHero) {
          setCharacters([linkedHero]);
        }
      }
    } catch {
      setSaveState("error");
      setStoryError("Could not start the campaign. Please try again.");
      setActiveAdventureDisplay(null);
    }
  }

  async function generateAdventure() {
    if (!activePlayer || !selectedGenre || isGeneratingStory) {
      return;
    }

    const heroes = await loadPlayerHeroes();
    if (heroes.length === 0) {
      setStoryError(
        "Create a hero in the Characters tab before generating a new adventure.",
      );
      return;
    }

    const linkedHeroId = pickDefaultHeroId(heroes, activeCharacterId);
    if (linkedHeroId !== activeCharacterId) {
      setActiveCharacterId(linkedHeroId);
    }

    setIsGeneratingStory(true);
    setStoryError(null);

    try {
      const heroName =
        heroes.find((character) => character.id === linkedHeroId)?.characterName ??
        heroes[0]?.characterName;

      const response = await fetch("/api/story/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          genre: selectedGenre.id,
          playerPrompt: adventurePrompt.trim() || undefined,
          heroName,
        }),
      });

      const data = (await response.json()) as {
        story?: GeneratedStory;
        error?: string;
        errorCode?: string;
        fallbackUsed?: boolean;
      };

      if (!response.ok || !data.story) {
        if (response.status === 503 || data.errorCode === "ollama_unreachable") {
          setStoryError(
            data.error ??
              "Could not reach Ollama. Make sure Ollama is running, then try again.",
          );
        } else {
          setStoryError(
            data.error ??
              "The storyteller could not weave a new adventure. Please try again.",
          );
        }
        return;
      }

      if (data.fallbackUsed) {
        setStoryError(
          "The AI outline was unreadable, so a starter adventure template was used. You can regenerate or edit details after starting.",
        );
      }

      await startGeneratedCampaign(data.story, selectedGenre, linkedHeroId);
    } catch {
      setStoryError("The storyteller could not weave a new adventure. Please try again.");
    } finally {
      setIsGeneratingStory(false);
    }
  }

  function chooseGenre(genre: GenreTile) {
    setSelectedGenre(genre);
    setStoryError(null);
  }

  function resumeCampaign(campaign: Campaign) {
    setActiveAdventureDisplay(resolveCampaignDisplay(campaign));
    setCampaignId(campaign.id);
    setCampaignName(campaign.name);
    setMessages(campaign.messages);
    setAction("");
    setActiveCharacterId(campaign.characterIds[0] ?? "");
    setScreen("adventures");
    setSaveState("saved");
    setTurnNotice(null);
    setShowDeathModal(false);
    setSelectedGenre(null);
    setStoryError(null);
    userScrolledUpInLogRef.current = false;
    shouldScrollToLatestDmRef.current = true;
    forceScrollToLatestDmRef.current = true;
    void loadCharacters(campaign.id);
  }

  function changeAdventure() {
    resetAdventureState();
  }

  function handleGenreCardKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    genre: GenreTile,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseGenre(genre);
    }
  }

  async function handleCharacterChange(characterId: string) {
    setActiveCharacterId(characterId);
    setShowLevelUpPanel(false);
    setLevelUpDismissed(false);
    setLevelUpNotice(null);
    if (!campaignId) {
      return;
    }

    await persistCampaign(messages, {
      characterIds: characterId ? [characterId] : [],
    });
  }

  async function awardActionExperience(
    characterId: string,
    rollResult: ActionRollResult | null,
    bonusXp = 0,
  ) {
    const amount = xpAwardForAction(rollResult) + bonusXp;
    if (!activePlayer) {
      return;
    }

    try {
      const response = await fetch(`/api/characters/${characterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: activePlayer.id, addExperience: amount }),
      });
      const data = (await response.json()) as {
        character?: Character;
        error?: string;
      };

      if (!response.ok || !data.character) {
        return;
      }

      setCharacters((current) =>
        current.map((character) =>
          character.id === characterId ? data.character! : character,
        ),
      );

      if (isReadyToLevelUp(data.character)) {
        setLevelUpDismissed(false);
        setShowLevelUpPanel(true);
      }
    } catch {
      // XP is a nice-to-have; the adventure log already saved.
    }
  }

  async function syncCharacterState(character: Character) {
    if (!activePlayer) {
      return;
    }

    try {
      const response = await fetch(`/api/characters/${character.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: activePlayer.id,
          currentHp: character.currentHp,
          maxHp: character.maxHp,
          inventory: character.inventory,
          gold: character.gold,
          equipment: character.equipment,
          equipmentBag: character.equipmentBag,
          isDead: character.isDead,
        }),
      });
      const data = (await response.json()) as { character?: Character };
      if (response.ok && data.character) {
        setCharacters((current) =>
          current.map((entry) =>
            entry.id === character.id ? data.character! : entry,
          ),
        );
      }
    } catch {
      // State sync is best-effort.
    }
  }

  async function handleDeathRestore() {
    if (!campaignId || !activeCharacterId || !activeCheckpoint || !activePlayer) {
      return;
    }

    setIsRestoringCheckpoint(true);
    try {
      const campaignResponse = await fetch(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: activePlayer.id,
          restoreCheckpoint: true,
        }),
      });
      const campaignData = (await campaignResponse.json()) as {
        campaign?: Campaign;
      };

      const snapshot = activeCheckpoint.characterSnapshots[activeCharacterId];
      if (snapshot) {
        const characterResponse = await fetch(
          `/api/characters/${activeCharacterId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              playerId: activePlayer.id,
              restoreSnapshot: snapshot,
            }),
          },
        );
        const characterData = (await characterResponse.json()) as {
          character?: Character;
        };
        if (characterData.character) {
          setCharacters((current) =>
            current.map((entry) =>
              entry.id === activeCharacterId ? characterData.character! : entry,
            ),
          );
        }
      }

      if (campaignData.campaign) {
        setMessages(campaignData.campaign.messages);
      }

      await loadCampaigns();
      await loadCharacters(campaignId);
      setShowDeathModal(false);
      setTurnNotice("Restored to the last saved point.");
    } catch {
      setTurnNotice("Could not restore the last save.");
    } finally {
      setIsRestoringCheckpoint(false);
    }
  }

  async function handleNewAdventurerAfterDeath() {
    if (campaignId) {
      await persistCampaign(messages, { status: "failed" });
    }
    setShowDeathModal(false);
    setActiveCharacterId("");
    setScreen("characters");
  }

  function handleStartNewCampaign() {
    changeAdventure();
  }

  function handleReturnHome() {
    changeAdventure();
  }

  async function handleRefereeEndCampaign() {
    if (!campaignId || !activePlayer || campaignEnded) {
      return;
    }

    const summary =
      window.prompt(
        "Optional ending note for the players (leave blank for a default summary):",
        "",
      ) ?? "";

    await persistCampaign(messages, {
      status: "completed",
      completionSummary:
        summary.trim() || "The referee ended the campaign at the table.",
    });
  }

  async function patchCharacterAction(body: Record<string, unknown>) {
    if (!activeCharacterId || !activePlayer) {
      return null;
    }

    try {
      const response = await fetch(`/api/characters/${activeCharacterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: activePlayer.id,
          ...body,
        }),
      });
      const data = (await response.json()) as {
        character?: Character;
        error?: string;
        goldEarned?: number;
        cost?: number;
      };

      if (!response.ok || !data.character) {
        setEconomyNotice(data.error ?? "Could not update hero.");
        return null;
      }

      setCharacters((current) =>
        current.map((entry) =>
          entry.id === activeCharacterId ? data.character! : entry,
        ),
      );
      return data;
    } catch {
      setEconomyNotice("Could not update hero.");
      return null;
    }
  }

  async function handleEquip(itemId: string) {
    const item = activeCharacter?.equipmentBag.find((entry) => entry.id === itemId);
    const data = await patchCharacterAction({ equipItem: { itemId } });
    if (data?.character && item) {
      setEconomyNotice(`Equipped ${item.name}.`);
    }
  }

  async function handleUnequip(slot: EquipmentSlot) {
    await patchCharacterAction({ unequipItem: { slot } });
  }

  async function handleBuyShopItem(item: EquipmentItem) {
    const data = await patchCharacterAction({ buyShopItem: { item } });
    if (data?.character) {
      setEconomyNotice(`Purchased ${item.name}.`);
    }
  }

  async function handleSellBagItem(itemId: string) {
    const data = await patchCharacterAction({ sellBagItem: { itemId } });
    if (data?.character && typeof data.goldEarned === "number") {
      setEconomyNotice(`Sold gear for ${data.goldEarned} gold.`);
    }
  }

  async function handleEnhance(slot: EquipmentSlot) {
    const data = await patchCharacterAction({ enhanceEquipment: { slot } });
    if (data?.character && typeof data.cost === "number") {
      setEconomyNotice(`Enhanced gear for ${data.cost} gold.`);
    }
  }

  async function handleAdventureLevelUp(statKey: keyof StatBlock) {
    if (!activeCharacter || !activePlayer) {
      return;
    }

    setIsLevelingUp(true);
    setLevelUpNotice(null);
    try {
      const response = await fetch(`/api/characters/${activeCharacter.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: activePlayer.id,
          levelUp: { statKey },
        }),
      });
      const data = (await response.json()) as {
        character?: Character;
        error?: string;
      };

      if (!response.ok || !data.character) {
        setLevelUpNotice(data.error ?? "Could not level up this hero.");
        return;
      }

      setCharacters((current) =>
        current.map((character) =>
          character.id === data.character!.id ? data.character! : character,
        ),
      );
      setShowLevelUpPanel(false);
      setLevelUpNotice(
        `${data.character.characterName} reached level ${data.character.level} and recovered to full HP (${data.character.currentHp}/${data.character.maxHp}).`,
      );
    } catch {
      setLevelUpNotice("Could not level up this hero.");
    } finally {
      setIsLevelingUp(false);
    }
  }

  async function submitAction(
    trimmedAction: string,
    rollResult: ActionRollResult | null,
  ) {
    if (campaignEnded) {
      return;
    }

    if (heroIsDead) {
      setShowDeathModal(true);
      return;
    }

    const actingCharacter = characters.find(
      (character) => character.id === activeCharacterId,
    );
    const actionWithHero = actingCharacter
      ? `${actingCharacter.characterName} (${formatCharacterClass(actingCharacter.characterClass)}): ${trimmedAction}`
      : trimmedAction;

    const rollMessage: AdventureMessage | null = rollResult
      ? {
          speaker: "dm",
          text: `Table roll: ${rollResult.summary}. ${rollResult.outcomeMeaning}`,
        }
      : null;
    const actionForDm = rollResult
      ? `${actionWithHero}\n\n[Referee roll: ${rollResult.summary}]`
      : actionWithHero;

    await saveCheckpointBeforeAction();

    setIsSubmitting(true);
    setAction("");
    setPendingAction(null);
    setTurnNotice(null);
    setEconomyNotice(null);

    let workingCharacter = actingCharacter ?? null;
    let workingCampaign = activeCampaign ?? null;
    let encounterHint = "";

    if (workingCharacter && workingCampaign && shouldTriggerRandomEncounter(trimmedAction)) {
      const encounter = rollRandomEncounter(workingCharacter.level);
      encounterHint = formatEncounterHint(encounter);
      const bonus = applyEncounterBonus(workingCharacter, workingCampaign, encounter);
      workingCharacter = bonus.character;
      workingCampaign = bonus.campaign;
      if (bonus.notices.length > 0) {
        setTurnNotice(bonus.notices.join(" · "));
      }
      if (encounter.type === "merchant") {
        setTurnNotice((current) =>
          [current, "A merchant is nearby — open the shop when ready."]
            .filter(Boolean)
            .join(" · "),
        );
      }
      if (encounter.type === "blacksmith") {
        setTurnNotice((current) =>
          [current, "A blacksmith can enhance your gear."]
            .filter(Boolean)
            .join(" · "),
        );
      }
      await syncCharacterState(workingCharacter);
      if (bonus.campaign.activeMonsters !== workingCampaign.activeMonsters) {
        await persistCampaign(messages, {
          activeMonsters: bonus.campaign.activeMonsters,
        });
      }
      workingCampaign = bonus.campaign;
    }

    const playerTurnMessages: AdventureMessage[] = [
      ...messages,
      { speaker: "player", text: actionWithHero },
      ...(rollMessage ? [rollMessage] : []),
    ];
    setMessages(playerTurnMessages);

    try {
      const effectiveStats = workingCharacter
        ? getEffectiveStats(workingCharacter)
        : undefined;
      const equippedSummary = workingCharacter
        ? Object.values(workingCharacter.equipment)
            .filter(Boolean)
            .map((item) => formatEquipmentSummary(item!))
        : [];

      const recentMessages = messages
        .slice(-5)
        .map((message) =>
          message.text.length > 120 ? `${message.text.slice(0, 117)}...` : message.text,
        );

      const apiResponse = await fetch("/api/dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionForDm,
          context: workingCharacter
            ? {
                heroName: workingCharacter.characterName,
                heroClass: formatCharacterClass(workingCharacter.characterClass),
                level: workingCharacter.level,
                currentHp: workingCharacter.currentHp,
                maxHp: workingCharacter.maxHp,
                gold: workingCharacter.gold,
                inventory: workingCharacter.inventory.map(
                  (item) =>
                    `${item.name}${item.quantity > 1 ? ` x${item.quantity}` : ""}`,
                ),
                equipment: equippedSummary,
                effectiveStats: effectiveStats
                  ? `Might ${effectiveStats.might}, Agility ${effectiveStats.agility}, Grit ${effectiveStats.grit}, Wits ${effectiveStats.wits}, Insight ${effectiveStats.insight}, Spirit ${effectiveStats.spirit}`
                  : undefined,
                activeMonsters:
                  (workingCampaign?.activeMonsters ?? [])
                    .filter((monster) => !monster.defeated)
                    .map((monster) => monster.name),
                sceneSummary: workingCampaign?.sceneSummary,
                randomEncounter: encounterHint || undefined,
                scenarioName: workingCampaign?.scenarioName,
                storyTitle: workingCampaign?.storyTitle,
                setting: workingCampaign?.setting,
                objective: workingCampaign?.objective,
                milestones: workingCampaign?.milestones,
                generatedAt: workingCampaign?.generatedAt,
                minTurnsBeforeCompletion: workingCampaign?.minTurnsBeforeCompletion,
                suggestedLength: workingCampaign?.suggestedLength,
                turnCount: workingCampaign?.turnCount ?? 0,
                completedMilestones: workingCampaign?.completedMilestones ?? [],
                objectiveProgress: workingCampaign?.objectiveProgress ?? 0,
                recentMessages,
              }
            : undefined,
        }),
      });
      const data = (await apiResponse.json()) as {
        response?: string;
        gameEffects?: DmGamePayload;
        error?: string;
      };

      if (!apiResponse.ok || data.error) {
        const errorMessages: AdventureMessage[] = [
          ...playerTurnMessages,
          {
            speaker: "dm",
            text: data.error ?? "Something went wrong. Please try again.",
            tone: "error",
          },
        ];
        shouldScrollToLatestDmRef.current = true;
        setMessages(errorMessages);
        await persistCampaign(errorMessages, {
          characterIds: activeCharacterId ? [activeCharacterId] : [],
        });
        return;
      }

      const narration = data.response ?? "The adventure waits for another try!";
      const emptyEffects: DmGamePayload = {
        narration,
        damage: 0,
        healing: 0,
        defeatedEnemies: [],
        itemsGranted: [],
        itemsRemoved: [],
        newEnemies: [],
        goldGranted: 0,
        equipmentGranted: [],
        encounterType: null,
        merchantPresent: false,
        blacksmithPresent: false,
        campaignComplete: false,
        completionReason: null,
        milestoneReached: null,
        milestonesReached: [],
        objectiveProgress: null,
      };

      if (workingCharacter && workingCampaign) {
        const applied = applyTurnEffects(
          workingCharacter,
          workingCampaign,
          data.gameEffects ?? emptyEffects,
          {
            rollResult,
            action: trimmedAction,
            narrationFallback: narration,
          },
        );

        await syncCharacterState(applied.character);

        if (
          applied.summary.merchantPresent ||
          applied.summary.encounterType === "merchant" ||
          /\b(shop|merchant|trader|market)\b/i.test(trimmedAction)
        ) {
          setTurnNotice((current) =>
            [current, "A merchant is nearby — open the shop when ready."]
              .filter(Boolean)
              .join(" · "),
          );
        }
        if (
          applied.summary.blacksmithPresent ||
          /\b(blacksmith|forge|enhance|upgrade|smith)\b/i.test(trimmedAction)
        ) {
          setTurnNotice((current) =>
            [current, "A blacksmith can enhance your gear."]
              .filter(Boolean)
              .join(" · "),
          );
        }

        const nextMessages: AdventureMessage[] = [
          ...playerTurnMessages,
          { speaker: "dm", text: narration },
        ];
        shouldScrollToLatestDmRef.current = true;
        setMessages(nextMessages);

        await persistCampaign(nextMessages, {
          characterIds: activeCharacterId ? [activeCharacterId] : [],
          sceneSummary: trimmedAction,
          activeMonsters: applied.campaign.activeMonsters,
          status: applied.campaign.status,
          completionSummary: applied.campaign.completionSummary,
          completedMilestones: applied.campaign.completedMilestones,
          turnCount: applied.campaign.turnCount,
          objectiveProgress: applied.campaign.objectiveProgress,
        });

        const notices: string[] = [];
        if (applied.summary.completionBlocked && applied.summary.completionBlockedReason) {
          notices.push(applied.summary.completionBlockedReason);
        }
        if (applied.summary.newMilestones.length > 0) {
          notices.push("Story progress updated");
        }
        if (applied.summary.damageTaken > 0) {
          notices.push(`Took ${applied.summary.damageTaken} damage`);
        }
        if (applied.summary.healingReceived > 0) {
          notices.push(`+${applied.summary.healingReceived} HP restored`);
        }
        if (applied.summary.defeatedMonsters.length > 0) {
          notices.push(
            `Defeated ${applied.summary.defeatedMonsters.join(", ")} (+${applied.summary.xpFromMonsters} XP)`,
          );
        } else if (applied.summary.xpFromMonsters > 0) {
          notices.push(`Combat victory (+${applied.summary.xpFromMonsters} XP)`);
        }
        if (applied.summary.itemsAdded.length > 0) {
          notices.push(
            `Found ${applied.summary.itemsAdded.map((item) => item.name).join(", ")}`,
          );
        }
        if (applied.summary.goldEarned > 0) {
          notices.push(`+${applied.summary.goldEarned} gold`);
        }
        if (applied.summary.equipmentAdded.length > 0) {
          notices.push(
            `Gear: ${applied.summary.equipmentAdded.map((item) => item.name).join(", ")}`,
          );
        }
        if (notices.length > 0) {
          setTurnNotice(notices.join(" · "));
        }

        if (activeCharacterId) {
          await awardActionExperience(
            activeCharacterId,
            rollResult,
            applied.summary.xpFromMonsters,
          );
        }

        if (isCharacterDead(applied.character)) {
          setShowDeathModal(true);
        }
      } else {
        const nextMessages: AdventureMessage[] = [
          ...playerTurnMessages,
          { speaker: "dm", text: narration },
        ];
        shouldScrollToLatestDmRef.current = true;
        setMessages(nextMessages);
        await persistCampaign(nextMessages, {
          characterIds: activeCharacterId ? [activeCharacterId] : [],
          sceneSummary: trimmedAction,
        });

        if (activeCharacterId) {
          await awardActionExperience(activeCharacterId, rollResult);
        }
      }
    } catch {
      const errorMessages: AdventureMessage[] = [
        ...playerTurnMessages,
        {
          speaker: "dm",
          text: "I could not reach the Dungeon Master. Please try again in a moment.",
          tone: "error",
        },
      ];
      shouldScrollToLatestDmRef.current = true;
      setMessages(errorMessages);
      await persistCampaign(errorMessages, {
        characterIds: activeCharacterId ? [activeCharacterId] : [],
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedAction = action.trim();

    if (!trimmedAction) {
      const nextMessages: AdventureMessage[] = [
        ...messages,
        {
          speaker: "dm",
          text: "Type an action first, then the adventure can continue!",
          tone: "error",
        },
      ];
      setMessages(nextMessages);
      await persistCampaign(nextMessages);
      return;
    }

    const actingCharacter = characters.find(
      (character) => character.id === activeCharacterId,
    );

    if (
      needsActionRoll(trimmedAction) ||
      (actingCharacter &&
        needsRestHealRoll(
          trimmedAction,
          actingCharacter.currentHp,
          actingCharacter.maxHp,
        ))
    ) {
      setPendingAction(trimmedAction);
      return;
    }

    await submitAction(trimmedAction, null);
  }

  function handleCancelPendingRoll() {
    if (pendingAction) {
      setAction(pendingAction);
    }
    setPendingAction(null);
  }

  function handleRollComplete(rollResult: ActionRollResult) {
    if (!pendingAction) {
      return;
    }

    void submitAction(pendingAction, rollResult);
  }

  const saveLabel =
    saveState === "saving"
      ? "Saving..."
      : saveState === "saved"
        ? "Saved locally"
        : saveState === "error"
          ? "Save issue"
          : "Not saved yet";

  if (isLoadingPlayers) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#130f2e] text-white">
        <p className="text-lg font-semibold">Loading player profiles...</p>
      </main>
    );
  }

  if (!activePlayer) {
    return (
      <main className="min-h-screen bg-[#130f2e]">
        <PlayerPicker
          players={players}
          onCreate={createPlayerProfile}
          onSelect={handleSelectPlayer}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#130f2e] text-slate-900">
      <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top_left,#fbbf24,transparent_28%),radial-gradient(circle_at_top_right,#34d399,transparent_28%),linear-gradient(135deg,#4c1d95,#1d4ed8)] opacity-90" />
      <section className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="relative z-30 overflow-visible rounded-[2rem] border border-white/30 bg-white/90 p-5 shadow-2xl backdrop-blur sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.35em] text-amber-600">
                The Adventure Table
              </p>
              <h1 className="mt-2 text-4xl font-black tracking-tight text-indigo-950 sm:text-5xl">
                {screen === "characters"
                  ? "Hero workshop"
                  : adventureDisplay
                      ? adventureDisplay.title
                      : "Choose your adventure"}
              </h1>
            </div>
            <div className="relative z-30 flex flex-col items-stretch gap-3 overflow-visible sm:items-end">
              <PlayerSwitcher
                activePlayer={activePlayer}
                players={players}
                onCreate={createPlayerProfile}
                onSwitch={handleSelectPlayer}
              />
              <AppNav
                deviceLabel={deviceLabel ?? undefined}
                onChange={(nextScreen) => {
                  if (nextScreen !== "adventures") {
                    setActiveAdventureDisplay(null);
                  }
                  setScreen(nextScreen);
                }}
                screen={screen}
              />
            </div>
          </div>
        </header>

        {screen === "characters" ? (
          <CharacterWorkbench
            campaignId={campaignId}
            campaignName={campaignName || adventureDisplay?.title}
            playerId={activePlayer.id}
            onCharacterSaved={(character) => {
              setActiveCharacterId(character.id);
              void loadPlayerHeroes();
              void loadCharacters(campaignId);
              if (campaignId) {
                void persistCampaign(messages, {
                  characterIds: [character.id],
                });
              }
            }}
          />
        ) : !adventureDisplay ? (
          <>
            <header className="relative z-0 rounded-[2rem] border border-white/30 bg-white/90 p-6 shadow-2xl backdrop-blur sm:p-8">
              <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.35em] text-amber-600">
                    Pick a world, play a scene
                  </p>
                  <p className="mt-4 max-w-2xl text-xl leading-8 text-slate-700">
                    A local AI Dungeon Master for atmospheric, referee-friendly
                    adventures. Saved campaigns and heroes stay on this device.
                  </p>
                </div>

                <div className="relative overflow-hidden rounded-[2rem] border-4 border-white bg-indigo-950 shadow-2xl">
                  <Image
                    alt="Adventurers gathered around a luminous strategy table"
                    className="h-full w-full object-cover"
                    height={720}
                    priority
                    src="/adventure-table-hero-teen.png"
                    width={1024}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/95 to-transparent p-5 text-white">
                    <p className="text-lg font-black">
                      Adventure starts with one choice.
                    </p>
                    <p className="text-sm font-semibold text-amber-100">
                      Pick a genre, add an optional twist, then generate your story.
                    </p>
                  </div>
                </div>
              </div>
            </header>

            {campaigns.length > 0 ? (
              <section className="rounded-[2rem] border border-white/30 bg-white/95 p-5 shadow-xl sm:p-6">
                <h2 className="text-2xl font-black text-indigo-950">Continue a campaign</h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  Resume where your table left off.
                </p>
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {campaigns.map((campaign) => (
                    <li key={campaign.id}>
                      <button
                        className="w-full rounded-2xl border-2 border-indigo-100 bg-indigo-50 p-4 text-left transition hover:border-amber-300 hover:bg-amber-50"
                        onClick={() => resumeCampaign(campaign)}
                        type="button"
                      >
                        <p className="text-lg font-black text-indigo-950">{campaign.name}</p>
                        <p className="mt-1 text-sm font-semibold text-slate-600">
                          {campaign.storyTitle ?? campaign.scenarioName}
                        </p>
                        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                          {campaign.messages.length} log entries
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section aria-label="Choose an adventure" className="space-y-4">
              <div className="rounded-[2rem] border border-white/30 bg-white/90 p-5 shadow-xl">
                <h2 className="text-3xl font-black text-indigo-950">
                  Choose a genre
                </h2>
                <p className="mt-2 text-lg font-semibold text-slate-600">
                  Each genre seeds a unique AI-generated adventure with its own
                  objective, milestones, and opening scene.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {genreTiles.map((genre) => {
                  const isSelected = selectedGenre?.id === genre.id;

                  return (
                    <div
                      aria-label={`Choose ${genre.name}`}
                      aria-pressed={isSelected}
                      className={`group cursor-pointer overflow-hidden rounded-[1.75rem] bg-gradient-to-br text-left shadow-xl ring-4 transition hover:-translate-y-1 hover:shadow-2xl focus:outline-none focus:ring-8 ${
                        isSelected
                          ? `${genre.ringClassName} ring-8 ${genre.className}`
                          : `ring-white/40 ${genre.className}`
                      }`}
                      key={genre.id}
                      onClick={() => chooseGenre(genre)}
                      onKeyDown={(event) => handleGenreCardKeyDown(event, genre)}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <Image
                          alt={genre.imageAlt}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          height={720}
                          src={genre.image}
                          width={1024}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-indigo-950">
                          {isSelected ? "Selected" : "Pick genre"}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="text-xl font-black">{genre.name}</h3>
                        <p className="mt-2 text-sm font-semibold leading-6 opacity-80">
                          {genre.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-[2rem] border border-white/30 bg-white/95 p-5 shadow-xl sm:p-6">
                <label
                  className="grid gap-2 text-sm font-black text-indigo-950"
                  htmlFor="adventure-prompt"
                >
                  Optional twist
                  <textarea
                    className="min-h-24 rounded-2xl border-2 border-indigo-100 bg-white px-4 py-3 text-base font-semibold text-slate-700"
                    id="adventure-prompt"
                    onChange={(event) => setAdventurePrompt(event.target.value)}
                    placeholder="Include a haunted lighthouse, a rival explorer, a coded distress signal..."
                    value={adventurePrompt}
                  />
                </label>
                <p className="mt-2 text-sm font-semibold text-slate-500">
                  Leave blank for a surprise story shaped only by the genre you pick.
                </p>
                {storyError ? (
                  <p className="mt-3 text-sm font-semibold text-rose-700">{storyError}</p>
                ) : null}
                {!hasPlayerHeroes ? (
                  <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                    <p className="text-sm font-semibold text-amber-950">
                      Create a hero before starting a new adventure. Roll stats in
                      the Characters tab, save your hero, then come back here to
                      generate a story.
                    </p>
                    <button
                      className="mt-3 rounded-full bg-indigo-950 px-5 py-2 text-sm font-black uppercase tracking-[0.15em] text-white transition hover:bg-indigo-800"
                      onClick={() => setScreen("characters")}
                      type="button"
                    >
                      Go to Characters
                    </button>
                  </div>
                ) : null}
                <button
                  className="mt-4 rounded-full bg-indigo-950 px-6 py-3 text-sm font-black uppercase tracking-[0.2em] text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={!selectedGenre || isGeneratingStory || !hasPlayerHeroes}
                  onClick={() => void generateAdventure()}
                  type="button"
                >
                  {isGeneratingStory ? "Generating adventure..." : "Generate adventure"}
                </button>
              </div>
            </section>
          </>
        ) : (
          <div className="flex flex-col gap-6">
              <section
                className={`overflow-hidden rounded-[2rem] bg-gradient-to-br shadow-2xl ring-4 ${adventureDisplay.ringClassName} ${adventureDisplay.className}`}
              >
                <div className="grid gap-0 lg:grid-cols-[1fr_0.85fr]">
                  <div className="relative min-h-72">
                    <Image
                      alt={adventureDisplay.imageAlt}
                      className="h-full w-full object-cover"
                      height={720}
                      priority
                      src={adventureDisplay.image}
                      width={1024}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  </div>

                  <div className="flex flex-col justify-center p-6 sm:p-8">
                    <p className="text-sm font-black uppercase tracking-[0.3em] opacity-70">
                      Your adventure
                    </p>
                    <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
                      {adventureDisplay.title}
                    </h2>
                    <p className="mt-4 text-lg font-semibold leading-8 opacity-80">
                      {adventureDisplay.detail}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-indigo-950">
                        {saveLabel}
                      </span>
                      {campaignName ? (
                        <span className="text-sm font-semibold opacity-80">
                          {campaignName}
                        </span>
                      ) : null}
                    </div>
                    <button
                      className="mt-6 w-fit rounded-full bg-white/80 px-5 py-3 text-sm font-black text-indigo-950 shadow-md transition hover:bg-white"
                      onClick={changeAdventure}
                      type="button"
                    >
                      Change adventure
                    </button>
                    {activeCampaign && !campaignEnded ? (
                      <button
                        className="mt-3 w-fit rounded-full border border-white/70 bg-white/50 px-5 py-3 text-sm font-black text-indigo-950 transition hover:bg-white/80"
                        onClick={() => void handleRefereeEndCampaign()}
                        type="button"
                      >
                        Referee: end campaign
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>

              <section className="flex flex-1 flex-col overflow-hidden rounded-[2rem] border border-white/30 bg-white/95 shadow-2xl">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <h2 className="text-2xl font-black text-indigo-950">
                        Adventure log
                      </h2>
                      <p className="mt-1 text-sm font-semibold text-slate-500">
                        Your latest action and the DM response stay together here.
                      </p>
                    </div>
                    <label className="grid gap-1 text-sm font-black text-indigo-950">
                      Playing as
                      <select
                        className="rounded-2xl border-2 border-indigo-100 bg-white px-3 py-2 text-sm font-semibold"
                        value={activeCharacterId}
                        onChange={(event) =>
                          void handleCharacterChange(event.target.value)
                        }
                      >
                        <option value="">No linked hero</option>
                        {characters.map((character) => (
                          <option key={character.id} value={character.id}>
                            {character.characterName} ({character.playerName}) · Lv{" "}
                            {character.level}
                          </option>
                        ))}
                      </select>
                    </label>
                    {activeCharacter ? (
                      <div className="grid min-w-[14rem] gap-3">
                        <GoldDisplay compact gold={activeCharacter.gold} />
                        <div className="rounded-2xl border border-indigo-100 bg-white px-4 py-3">
                          <ExperienceBar
                            experience={activeCharacter.experience}
                            level={activeCharacter.level}
                          />
                        </div>
                        <div className="rounded-2xl border border-indigo-100 bg-white px-4 py-3">
                          <HpBar
                            compact
                            currentHp={activeCharacter.currentHp}
                            isDead={heroIsDead}
                            maxHp={activeCharacter.maxHp}
                          />
                        </div>
                        <EquipmentPanel
                          compact
                          character={activeCharacter}
                          onEquip={(itemId) => void handleEquip(itemId)}
                          onUnequip={(slot) => void handleUnequip(slot)}
                        />
                        <InventoryPanel compact items={activeCharacter.inventory} />
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-900 transition hover:bg-amber-100"
                            onClick={() => setShowShopModal(true)}
                            type="button"
                          >
                            Shop
                          </button>
                          <button
                            className="rounded-full border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-black text-orange-900 transition hover:bg-orange-100"
                            onClick={() => setShowBlacksmithModal(true)}
                            type="button"
                          >
                            Blacksmith
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {campaignId && !campaignHasLinkedHeroes ? (
                      <button
                        className="rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-black text-indigo-950 transition hover:border-amber-300 hover:bg-amber-50"
                        onClick={() => setScreen("characters")}
                        type="button"
                      >
                        Create hero for campaign
                      </button>
                    ) : null}
                  </div>
                  {levelUpNotice ? (
                    <p className="mt-3 text-sm font-semibold text-emerald-700">{levelUpNotice}</p>
                  ) : null}
                  {turnNotice ? (
                    <p className="mt-3 text-sm font-semibold text-violet-700">{turnNotice}</p>
                  ) : null}
                  {activeCampaign && activeStory && !campaignEnded ? (
                    <div className="mt-4">
                      <AdventureProgressPanel
                        campaign={activeCampaign}
                        compact
                        story={activeStory}
                      />
                    </div>
                  ) : null}
                  {economyNotice ? (
                    <p className="mt-3 text-sm font-semibold text-amber-700">{economyNotice}</p>
                  ) : null}
                  {(activeCampaign?.activeMonsters ?? []).some((monster) => !monster.defeated) ? (
                    <p className="mt-3 text-sm font-semibold text-slate-600">
                      Threats nearby:{" "}
                      {(activeCampaign?.activeMonsters ?? [])
                        .filter((monster) => !monster.defeated)
                        .map((monster) => monster.name)
                        .join(", ")}
                    </p>
                  ) : null}
                </div>

                {showLevelUpPanel && activeCharacter && activeHeroReadyToLevel ? (
                  <div className="border-b border-amber-200 bg-amber-50/80 px-5 py-4 sm:px-6">
                    <LevelUpPanel
                      character={activeCharacter}
                      isSubmitting={isLevelingUp}
                      onConfirm={handleAdventureLevelUp}
                      onDismiss={() => {
                        setShowLevelUpPanel(false);
                        setLevelUpDismissed(true);
                      }}
                      variant="inline"
                    />
                  </div>
                ) : null}

                <div
                  className="flex max-h-[52vh] flex-1 flex-col gap-4 overflow-y-auto bg-gradient-to-b from-white to-amber-50 p-4 sm:p-6"
                  onScroll={handleLogScroll}
                  ref={logScrollRef}
                >
                  {messages.map((message, index) => (
                    <article
                      className={`max-w-[90%] rounded-3xl border-2 p-4 shadow-sm ${
                        message.speaker === "player"
                          ? "ml-auto border-cyan-200 bg-cyan-50"
                          : message.tone === "error"
                            ? "border-rose-200 bg-rose-50"
                            : message.text.startsWith("Table roll:")
                              ? "border-violet-200 bg-violet-50"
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
                        {message.text.startsWith("Table roll:")
                          ? "Table roll"
                          : message.speaker === "player"
                            ? "You"
                            : "Dungeon Master"}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-lg leading-8 text-slate-800">
                        {message.text}
                      </p>
                    </article>
                  ))}
                </div>

                {pendingAction ? (
                  <div className="border-t border-slate-200 bg-white p-4 sm:p-5">
                    <ActionRollPanel
                      action={pendingAction}
                      stats={
                        activeCharacter
                          ? getEffectiveStats(activeCharacter)
                          : undefined
                      }
                      onCancel={handleCancelPendingRoll}
                      onComplete={handleRollComplete}
                    />
                  </div>
                ) : null}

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
                  {activeCharacter ? (
                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      {activeCharacter.characterName} is level {activeCharacter.level}. Combat
                      and skill actions ask for one d20 roll before the DM responds.
                    </p>
                  ) : null}
                  <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
                    <textarea
                      id="next-action"
                      className="min-h-24 rounded-3xl border-2 border-indigo-100 bg-indigo-50 p-4 text-lg outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white disabled:cursor-not-allowed disabled:bg-slate-100"
                      disabled={Boolean(pendingAction) || isSubmitting || heroIsDead || campaignEnded}
                      value={action}
                      onChange={(event) => setAction(event.target.value)}
                      placeholder="What does your hero do next?"
                    />
                    <button
                      className="rounded-3xl bg-amber-400 px-8 py-4 text-lg font-black text-indigo-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                      disabled={Boolean(pendingAction) || isSubmitting || heroIsDead || campaignEnded}
                      type="submit"
                    >
                      {isSubmitting ? "Asking..." : pendingAction ? "Roll first" : "Submit"}
                    </button>
                  </div>
                </form>
              </section>
          </div>
        )}
        {showDeathModal && activeCharacter ? (
          <DeathModal
            checkpoint={activeCheckpoint}
            heroName={activeCharacter.characterName}
            isRestoring={isRestoringCheckpoint}
            onNewAdventurer={() => void handleNewAdventurerAfterDeath()}
            onRestore={() => void handleDeathRestore()}
          />
        ) : null}
        {activeCampaign && campaignEnded ? (
          <EndGameModal
            campaignName={activeCampaign.name}
            onReturnHome={handleReturnHome}
            onStartNewCampaign={handleStartNewCampaign}
            scenarioName={activeCampaign.storyTitle ?? activeCampaign.scenarioName}
            status={activeCampaign.status === "completed" ? "completed" : "failed"}
            summary={activeCampaign.completionSummary}
          />
        ) : null}
        {showShopModal && activeCharacter ? (
          <ShopModal
            character={activeCharacter}
            scenarioName={activeCampaign?.scenarioName}
            status={economyNotice}
            onBuy={(item) => void handleBuyShopItem(item)}
            onClose={() => {
              setShowShopModal(false);
              setEconomyNotice(null);
            }}
            onSell={(itemId) => void handleSellBagItem(itemId)}
          />
        ) : null}
        {showBlacksmithModal && activeCharacter ? (
          <BlacksmithModal
            character={activeCharacter}
            status={economyNotice}
            onClose={() => {
              setShowBlacksmithModal(false);
              setEconomyNotice(null);
            }}
            onEnhance={(slot) => void handleEnhance(slot)}
          />
        ) : null}
      </section>
    </main>
  );
}
