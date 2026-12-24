import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Character,
  LiveDiceRollEvent,
  SoloAmbushAdvantage,
  SoloAssetRecord,
  SoloAuthorableChoice,
  SoloAuthorableScene,
  SoloBattleLogRecord,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
  SoloStoryProgress,
} from '../../types';
import { LiveVisualDiceStage } from '../LiveVisualDiceStage';
import {
  IRON_RUNESTONES,
  SOLO_ENEMIES,
  SOLO_REGION_LIST,
  SOLO_REGIONS,
  SOLO_ROAD_AMBUSH_ENEMIES,
  SOLO_STORY_BP_XP_SCALE,
  SOLO_STORY_XP_SCALE,
  SoloEnemyTemplate,
  applySoloRewardsToCharacter,
  getCharacterSkillModifier,
} from '../../data/soloStoryData';
import {
  SOLO_ALLY_ROSTER,
  SOLO_REGION_HUBS,
  SOLO_TEN_CHAPTERS,
  SOLO_WORLD_EVENTS,
  SoloWorldEventChoice,
  SoloWorldEventDef,
  computeWarReadiness,
  getNpcBondTier,
  getRecruitedAllies,
} from '../../data/soloOpenWorldData';
import {
  ALLY_RECRUIT_MIN_TRUST,
  SoloBanterReplyChoice,
  SoloBondQuestionOption,
  SoloCompanionBanter,
  SoloNpcBondQuestion,
  getBondQuestionsForNpc,
  pickTravelCompanionBanter,
} from '../../data/soloCompanionData';
import { AdminStudioTab } from './AdminStoryStudio';
import {
  Map as MapIcon,
  Compass,
  BookOpen,
  ShieldCheck,
  Swords,
  Sparkles,
  CheckCircle2,
  Eye,
  UserCheck,
  Dices,
  ScrollText,
  Crown,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  AlertTriangle,
  Lock,
  Footprints,
  GitBranch,
  Radar,
  Users,
  Flag,
  MessageCircle,
  Search,
  ShoppingBag,
  Beer,
  Star,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  Heart,
  HelpCircle,
} from 'lucide-react';

interface SoloStoryViewProps {
  character: Character;
  progress: SoloStoryProgress;
  allProgressMap: Record<string, SoloStoryProgress>;
  allCharacters: Character[];
  soloAssets: Record<string, SoloAssetRecord>;
  campaigns: SoloCampaignDocument[];
  activeCampaign: SoloCampaignDocument;
  mergedNpcs: Record<string, SoloNpcDocument>;
  dmUnlocked: boolean;
  onSelectCampaign: (campaignId: string) => Promise<void>;
  onUpdateProgress: (next: SoloStoryProgress) => Promise<void>;
  onRecordBattleLog: (entry: SoloBattleLogRecord) => Promise<void>;
  onSaveCharacter: (char: Character) => Promise<void>;
  onAwardBpXp: (amount: number, source: string) => Promise<void>;
  onLaunchStoryBattle: (
    enemy: SoloEnemyTemplate,
    ambushAdvantage?: SoloAmbushAdvantage,
    resumeDestinationRegionId?: SoloRegionId
  ) => void;
  onOpenStoryStudio: (tab: AdminStudioTab) => void;
  onOpenTavern: () => void;
  onOpenShop: () => void;
  onToast: (msg: string) => void;
}

const WORLD_MAP_IMAGE = '/assets/aistudio/Gemini_Generated_Image_axdvawaxdvawaxdv_e5363bd9.png';

interface ActiveTravelAnimation {
  from: SoloRegionId;
  to: SoloRegionId;
  startPos: { x: number; y: number };
  ctrlPos: { x: number; y: number };
  endPos: { x: number; y: number };
  trail: Array<{ x: number; y: number }>;
  progressPct: number;
  willAmbush: boolean;
  willCompanionBanter: boolean;
  willWorldEvent: boolean;
  ambushTriggerT: number;
}

interface PendingAmbushModalState {
  destinationRegionId: SoloRegionId;
  enemy: SoloEnemyTemplate;
  ambushPos: { x: number; y: number };
  selectedSkill: 'sharpSenses' | 'scouting' | 'evasion';
  rollResult: {
    d20: number;
    mod: number;
    total: number;
    passed: boolean;
    skillLabel: string;
  } | null;
}

interface PendingWorldEventModalState {
  destinationRegionId: SoloRegionId;
  event: SoloWorldEventDef;
  resolved: {
    choiceLabel: string;
    outcomeText: string;
    passed: boolean;
    rollSummary?: string;
    rewardSummary: string[];
  } | null;
}

interface PendingTravelBanterModalState {
  destinationRegionId: SoloRegionId;
  speakerNpcId: string;
  isRecruitedCompanion: boolean;
  banter: SoloCompanionBanter;
  resolved: {
    replyLabel: string;
    npcResponse: string;
    trustDelta: number;
    newTrust: number;
    newlyRecruited: boolean;
    rewardSummary: string[];
  } | null;
}

interface ActiveBondQuizModalState {
  npcId: string;
  question: SoloNpcBondQuestion;
  shuffledOptions: SoloBondQuestionOption[];
  answered: {
    chosenOptionId: string;
    isCorrect: boolean;
    replyText: string;
    trustDelta: number;
    newTrust: number;
    newlyRecruited: boolean;
  } | null;
}

function evalQuadBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function computeCurveControlPoint(
  start: { x: number; y: number },
  end: { x: number; y: number }
): { x: number; y: number } {
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const arcOffset = Math.min(14, Math.max(5, len * 0.22));
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: Math.max(6, Math.min(94, midX + nx * arcOffset)),
    y: Math.max(8, Math.min(92, midY + ny * arcOffset)),
  };
}

export const SoloStoryView: React.FC<SoloStoryViewProps> = ({
  character,
  progress,
  allProgressMap,
  allCharacters,
  soloAssets,
  campaigns,
  activeCampaign,
  mergedNpcs,
  dmUnlocked,
  onSelectCampaign,
  onUpdateProgress,
  onRecordBattleLog,
  onSaveCharacter,
  onAwardBpXp,
  onLaunchStoryBattle,
  onOpenStoryStudio,
  onOpenTavern,
  onOpenShop,
  onToast,
}) => {
  const [showAdminMonitor, setShowAdminMonitor] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showWarCouncil, setShowWarCouncil] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(true);
  const [forceNextAmbush, setForceNextAmbush] = useState(false);
  const [forceNextBanter, setForceNextBanter] = useState(false);
  const [forceNextWorldEvent, setForceNextWorldEvent] = useState(false);

  const currentRegion = SOLO_REGIONS[progress.currentRegionId] || SOLO_REGIONS.piltover;

  // Live animated token state (Final Fantasy 4-8s overworld walk)
  const [liveTokenPos, setLiveTokenPos] = useState<{ x: number; y: number }>({
    x: currentRegion.x,
    y: currentRegion.y,
  });
  const [travelAnim, setTravelAnim] = useState<ActiveTravelAnimation | null>(null);
  const [ambushModal, setAmbushModal] = useState<PendingAmbushModalState | null>(null);
  const [banterModal, setBanterModal] = useState<PendingTravelBanterModalState | null>(null);
  const [worldEventModal, setWorldEventModal] = useState<PendingWorldEventModalState | null>(null);
  const [bondQuizModal, setBondQuizModal] = useState<ActiveBondQuizModalState | null>(null);
  const [ambushFlash, setAmbushFlash] = useState(false);
  const rafRef = useRef<number | null>(null);

  const [lastRollBanner, setLastRollBanner] = useState<{
    skillLabel: string;
    d20: number;
    mod: number;
    total: number;
    dc: number;
    passed: boolean;
  } | null>(null);
  const [storyDiceFeed, setStoryDiceFeed] = useState<LiveDiceRollEvent[]>([]);

  const pushStoryDiceRoll = (roll: LiveDiceRollEvent) => {
    setStoryDiceFeed((prev) => [roll, ...prev].slice(0, 12));
  };
  const [monitorSelectedCharId, setMonitorSelectedCharId] = useState<string | null>(null);

  // Interactive Overworld Map Zoom (1.0x - 3.0x) & Clamped Pan State
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanningMap, setIsPanningMap] = useState<boolean>(false);
  const mapViewportRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<{ pointerX: number; pointerY: number; panX: number; panY: number }>({
    pointerX: 0,
    pointerY: 0,
    panX: 0,
    panY: 0,
  });
  const mapDragMovedRef = useRef<boolean>(false);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const clampMapPan = (x: number, y: number, zoomVal: number): { x: number; y: number } => {
    if (zoomVal <= 1) return { x: 0, y: 0 };
    const viewport = mapViewportRef.current;
    const width = viewport?.clientWidth || 900;
    const height = viewport?.clientHeight || 420;
    const maxOffsetX = (width * (zoomVal - 1)) / 2;
    const maxOffsetY = (height * (zoomVal - 1)) / 2;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, y)),
    };
  };

  const applyMapZoom = (nextZoomRaw: number) => {
    const clampedZoom = Math.max(1, Math.min(3, Math.round(nextZoomRaw * 100) / 100));
    setMapZoom(clampedZoom);
    setMapPan((prev) => clampMapPan(prev.x, prev.y, clampedZoom));
  };

  const handleZoomInMap = () => applyMapZoom(mapZoom + 0.35);
  const handleZoomOutMap = () => applyMapZoom(mapZoom - 0.35);
  const handleResetMapView = () => {
    setMapZoom(1);
    setMapPan({ x: 0, y: 0 });
  };

  const handleCenterOnHero = () => {
    const targetZoom = Math.max(mapZoom, 1.85);
    const viewport = mapViewportRef.current;
    const width = viewport?.clientWidth || 900;
    const height = viewport?.clientHeight || 420;
    const offsetX = ((50 - liveTokenPos.x) / 100) * width * targetZoom;
    const offsetY = ((50 - liveTokenPos.y) / 100) * height * targetZoom;
    setMapZoom(targetZoom);
    setMapPan(clampMapPan(offsetX, offsetY, targetZoom));
  };

  // Non-passive wheel listener on map container so wheel zooms cleanly without page scroll bleed
  useEffect(() => {
    const el = mapViewportRef.current;
    if (!el || !mapExpanded) return;

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.22 : -0.22;
      setMapZoom((prevZoom) => {
        const nextZoom = Math.max(1, Math.min(3, Math.round((prevZoom + delta) * 100) / 100));
        setMapPan((prevPan) => clampMapPan(prevPan.x, prevPan.y, nextZoom));
        return nextZoom;
      });
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [mapExpanded]);

  const handleMapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ignore drags starting directly on zoom HUD buttons
    if ((e.target as HTMLElement)?.closest('[data-map-hud="true"]')) return;
    mapDragMovedRef.current = false;
    if (mapZoom <= 1) return;
    setIsPanningMap(true);
    panStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      panX: mapPan.x,
      panY: mapPan.y,
    };
  };

  const handleMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanningMap) return;
    const dx = e.clientX - panStartRef.current.pointerX;
    const dy = e.clientY - panStartRef.current.pointerY;
    if (Math.hypot(dx, dy) > 6) {
      mapDragMovedRef.current = true;
    }
    setMapPan(clampMapPan(panStartRef.current.panX + dx, panStartRef.current.panY + dy, mapZoom));
  };

  const handleMapPointerUpOrLeave = () => {
    if (isPanningMap) {
      setIsPanningMap(false);
    }
  };

  const handleMapTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = mapZoom;
    }
  };

  const handleMapTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(20, pinchStartDistRef.current);
      applyMapZoom(pinchStartZoomRef.current * ratio);
    }
  };

  const handleMapTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  useEffect(() => {
    if (!travelAnim && !ambushModal && !worldEventModal && !banterModal) {
      setLiveTokenPos({ x: currentRegion.x, y: currentRegion.y });
    }
  }, [currentRegion.x, currentRegion.y, travelAnim, ambushModal, worldEventModal, banterModal]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Resolve current scene from the active campaign (100% Admin-editable!)
  const fallbackSceneId = useMemo(() => {
    const entryForReg = activeCampaign.regionEntryScenes?.[progress.currentRegionId];
    if (entryForReg && activeCampaign.scenes[entryForReg]) return entryForReg;
    if (activeCampaign.scenes[activeCampaign.startSceneId]) return activeCampaign.startSceneId;
    return Object.keys(activeCampaign.scenes)[0] || '';
  }, [activeCampaign, progress.currentRegionId]);

  const currentScene: SoloAuthorableScene =
    activeCampaign.scenes[progress.currentSceneId] ||
    activeCampaign.scenes[fallbackSceneId] || {
      id: 'empty_fallback',
      regionId: progress.currentRegionId,
      chapter: 1,
      title: 'Uncharted Crossroads',
      locationLabel: currentRegion.name,
      npcId: 'archivist_seren',
      mood: 'mystery',
      text: 'This region has no narrative node configured yet. Admins can add a node in the Admin Story Studio.',
      choices: [],
    };

  const speakingNpc: SoloNpcDocument = mergedNpcs[currentScene.npcId] ||
    Object.values(mergedNpcs)[0] || {
      id: 'narrator',
      name: 'Runeterra Chronicler',
      title: 'Guide',
      role: 'Narrator',
      faction: 'Runeterra',
      regionId: 'piltover',
      sigil: '🧭',
      accentHex: '#c89b3c',
      bio: '',
    };

  const npcTrust = progress.npcTrust?.[speakingNpc.id] ?? 0;
  const speakingBondTier = getNpcBondTier(npcTrust);
  const regionBg = soloAssets[`bg:${currentRegion.id}`]?.dataUrl || currentRegion.defaultBg;
  const recruitedAllies = useMemo(() => getRecruitedAllies(progress), [progress]);
  const warReadinessPct = useMemo(() => computeWarReadiness(progress), [progress]);
  const activeChapterInfo =
    SOLO_TEN_CHAPTERS.find((c) => c.chapter === (currentScene.chapter || progress.chapter || 1)) ||
    SOLO_TEN_CHAPTERS[0];
  const currentRegionHub = activeCampaign.id === 'iron_return' ? SOLO_REGION_HUBS[currentRegion.id] : null;

  const selectableCampaigns = useMemo(
    () => campaigns.filter((c) => c.published || dmUnlocked),
    [campaigns, dmUnlocked]
  );

  // Instant switch to a Region Location Hub activity node (Talk / Explore / Side Quest / Main Lead)
  const handleJumpToRegionActivity = async (sceneId: string) => {
    if (travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal) return;
    if (!activeCampaign.scenes[sceneId]) {
      onToast('That regional scene has been removed or renamed in Admin Story Studio.');
      return;
    }
    const targetScene = activeCampaign.scenes[sceneId];
    setLastRollBanner(null);
    await onUpdateProgress({
      ...progress,
      currentSceneId: sceneId,
      chapter: Math.min(10, Math.max(progress.chapter || 1, targetScene.chapter || 1)),
      updatedAt: new Date().toISOString(),
    });
  };

  const resolveDestinationScene = (regionId: SoloRegionId, prog: SoloStoryProgress): string => {
    const reg = SOLO_REGIONS[regionId];
    if (activeCampaign.id === 'iron_return') {
      if (regionId === 'piltover') {
        const target = prog.flags?.started_iron_return ? 'piltover_hub' : 'piltover_intro';
        if (activeCampaign.scenes[target]) return target;
      }
      if (regionId === 'noxus') {
        const target = prog.campaignCompleted ? 'noxus_victory_hub' : 'noxus_arrival';
        if (activeCampaign.scenes[target]) return target;
      }
      if (reg.runestoneId && prog.runestonesCollected.includes(reg.runestoneId)) {
        const rev = activeCampaign.regionRevisitScenes?.[regionId] || reg.revisitSceneId;
        if (rev && activeCampaign.scenes[rev]) return rev;
      }
      if (regionId === 'demacia' && prog.flags?.petricite_blessing && activeCampaign.scenes.demacia_aftermath) {
        return 'demacia_aftermath';
      }
    }
    const entry = activeCampaign.regionEntryScenes?.[regionId];
    if (entry && activeCampaign.scenes[entry]) return entry;
    const anyInRegion = Object.values(activeCampaign.scenes).find((s) => s.regionId === regionId);
    if (anyInRegion) return anyInRegion.id;
    return activeCampaign.startSceneId;
  };

  const completeArrivalAtRegion = async (
    fromRegionId: SoloRegionId,
    targetRegionId: SoloRegionId,
    noteSuffix?: string
  ) => {
    const destRegion = SOLO_REGIONS[targetRegionId];
    const nextSceneId = resolveDestinationScene(targetRegionId, progress);
    const visitedSet = Array.from(new Set([...(progress.visitedRegions || []), targetRegionId]));
    const nextLog = [
      {
        id: `log-travel-${Date.now()}`,
        timestamp: new Date().toISOString(),
        regionId: targetRegionId,
        category: 'travel' as const,
        text: `${character.name} traveled across Runeterra from ${SOLO_REGIONS[fromRegionId].name} to ${destRegion.name}${
          noteSuffix ? ` (${noteSuffix})` : ''
        }.`,
      },
      ...(progress.storyLog || []),
    ].slice(0, 80);

    const updatedProgress: SoloStoryProgress = {
      ...progress,
      characterName: character.name,
      playerName: character.player || '',
      portrait: character.portrait || '',
      campaignId: activeCampaign.id,
      campaignTitle: activeCampaign.title,
      currentRegionId: targetRegionId,
      currentSceneId: nextSceneId,
      visitedRegions: visitedSet,
      storyLog: nextLog,
      liveMapPos: { x: destRegion.x, y: destRegion.y },
      travelDestinationId: null,
      isTraveling: false,
      ambushPending: false,
      updatedAt: new Date().toISOString(),
    };

    setTravelAnim(null);
    setAmbushModal(null);
    setBanterModal(null);
    setWorldEventModal(null);
    setLiveTokenPos({ x: destRegion.x, y: destRegion.y });
    await onUpdateProgress(updatedProgress);
  };

  // FINAL FANTASY 4-8 SECOND OVERWORLD TRAVEL:
  // Exact mutually exclusive encounter rates: 15% Enemy Road Ambush · 20% Companion Travel Banter · 65% Safe Travel
  const startOverworldTravel = async (targetRegionId: SoloRegionId, forcedAmbushOverride = false) => {
    if (travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal) return;
    if (targetRegionId === progress.currentRegionId) return;

    const fromRegion = progress.currentRegionId;
    const startReg = SOLO_REGIONS[fromRegion];
    const destReg = SOLO_REGIONS[targetRegionId];
    const startPos = { x: startReg.x, y: startReg.y };
    const endPos = { x: destReg.x, y: destReg.y };
    const ctrlPos = computeCurveControlPoint(startPos, endPos);

    // Distance-scaled slow deliberate travel: 4.2s to 7.8s
    const dist = Math.hypot(endPos.x - startPos.x, endPos.y - startPos.y);
    const durationMs = Math.round(Math.min(7800, Math.max(4200, 3400 + dist * 68)));

    const travelRoll = Math.random();
    const willAmbush =
      forcedAmbushOverride ||
      forceNextAmbush ||
      (!forceNextBanter && !forceNextWorldEvent && travelRoll < 0.15); // 15% enemy encounter!
    const willCompanionBanter =
      !willAmbush &&
      (forceNextBanter || (!forceNextWorldEvent && travelRoll >= 0.15 && travelRoll < 0.35)); // 20% companion banter!
    const willWorldEvent = !willAmbush && !willCompanionBanter && forceNextWorldEvent;

    if (forceNextAmbush) setForceNextAmbush(false);
    if (forceNextBanter) setForceNextBanter(false);
    if (forceNextWorldEvent) setForceNextWorldEvent(false);
    const ambushTriggerT = 0.44 + Math.random() * 0.16;

    setLastRollBanner(null);
    setMapExpanded(true);

    // Broadcast travel start to Firestore so Admin Live Monitor tracks live coordinates
    onUpdateProgress({
      ...progress,
      campaignId: activeCampaign.id,
      campaignTitle: activeCampaign.title,
      liveMapPos: startPos,
      travelDestinationId: targetRegionId,
      isTraveling: true,
      ambushPending: false,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    const startTime = performance.now();
    let midSynced = false;

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      // Gentle ease-in-out
      const easedT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const pos = evalQuadBezier(startPos, ctrlPos, endPos, easedT);

      // Build glowing breadcrumb trail up to current position
      const stepsCount = Math.max(2, Math.floor(easedT * 28));
      const trail: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= stepsCount; i++) {
        trail.push(evalQuadBezier(startPos, ctrlPos, endPos, (easedT * i) / stepsCount));
      }

      setLiveTokenPos(pos);
      setTravelAnim({
        from: fromRegion,
        to: targetRegionId,
        startPos,
        ctrlPos,
        endPos,
        trail,
        progressPct: Math.round(rawT * 100),
        willAmbush,
        willCompanionBanter,
        willWorldEvent,
        ambushTriggerT,
      });

      // Midpoint coordinate sync for Admin Spectator
      if (!midSynced && rawT >= 0.35 && ((!willAmbush && !willCompanionBanter && !willWorldEvent) || rawT < ambushTriggerT)) {
        midSynced = true;
        onUpdateProgress({
          ...progress,
          liveMapPos: { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 },
          travelDestinationId: targetRegionId,
          isTraveling: true,
          ambushPending: false,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }

      // Check Road Ambush halt! (15% chance)
      if (willAmbush && rawT >= ambushTriggerT) {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;

        const ambushEnemy = SOLO_ROAD_AMBUSH_ENEMIES[targetRegionId] || SOLO_ROAD_AMBUSH_ENEMIES.piltover;
        setAmbushFlash(true);
        setTimeout(() => setAmbushFlash(false), 750);

        setAmbushModal({
          destinationRegionId: targetRegionId,
          enemy: ambushEnemy,
          ambushPos: { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 },
          selectedSkill: 'sharpSenses',
          rollResult: null,
        });

        onUpdateProgress({
          ...progress,
          liveMapPos: { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 },
          travelDestinationId: targetRegionId,
          isTraveling: true,
          ambushPending: true,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
        return;
      }

      // Check Companion Travel Banter halt! (20% chance)
      if (willCompanionBanter && rawT >= ambushTriggerT) {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;

        const picked = pickTravelCompanionBanter(
          progress,
          recruitedAllies.map((a) => a.npcId)
        );
        setBanterModal({
          destinationRegionId: targetRegionId,
          speakerNpcId: picked.speakerNpcId,
          isRecruitedCompanion: picked.isRecruitedCompanion,
          banter: picked.banter,
          resolved: null,
        });
        return;
      }

      // Check Random Non-Combat World Event halt!
      if (willWorldEvent && rawT >= ambushTriggerT) {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;

        const pickedEvent = SOLO_WORLD_EVENTS[Math.floor(Math.random() * SOLO_WORLD_EVENTS.length)];
        setWorldEventModal({
          destinationRegionId: targetRegionId,
          event: pickedEvent,
          resolved: null,
        });
        return;
      }

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        completeArrivalAtRegion(fromRegion, targetRegionId);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleRollAmbushDetection = () => {
    if (!ambushModal || ambushModal.rollResult) return;
    const skillMeta: Record<
      PendingAmbushModalState['selectedSkill'],
      { label: string; ability: 'wis' | 'dex' }
    > = {
      sharpSenses: { label: 'Sharp Senses', ability: 'wis' },
      scouting: { label: 'Scouting', ability: 'wis' },
      evasion: { label: 'Evasion Reflex', ability: 'dex' },
    };
    const chosen = skillMeta[ambushModal.selectedSkill];
    const { totalMod } = getCharacterSkillModifier(character, ambushModal.selectedSkill, chosen.ability);
    const d20 = 1 + Math.floor(Math.random() * 20);
    const total = d20 + totalMod;
    const passed = d20 === 20 || (d20 !== 1 && total >= 10);

    setAmbushModal({
      ...ambushModal,
      rollResult: {
        d20,
        mod: totalMod,
        total,
        passed,
        skillLabel: chosen.label,
      },
    });
    pushStoryDiceRoll({
      id: `story-ambush-${Date.now()}`,
      rollerSide: 'player',
      rollerName: character.name,
      rollerAvatar: character.portrait,
      actionLabel: `Ambush ${chosen.label}`,
      sides: 20,
      dieValue: d20,
      modifier: totalMod,
      total,
      targetDcOrAc: 10,
      targetLabel: 'DC',
      outcome: d20 === 20 ? 'CRIT' : d20 === 1 ? 'FUMBLE' : passed ? 'PASS' : 'FAIL',
      damageOrEffect: passed ? 'Ambush Spotted — Advantage / Escape Ready' : 'Surprised by Road Ambush',
      timestamp: Date.now(),
    });
  };

  const handleAmbushTacticalEscape = async () => {
    if (!ambushModal) return;
    const destId = ambushModal.destinationRegionId;
    const enemy = ambushModal.enemy;
    await onRecordBattleLog({
      id: `bl-esc-${Date.now()}`,
      timestamp: new Date().toISOString(),
      enemyName: enemy.name,
      regionId: destId,
      outcome: 'escaped',
      summary: `Spotted ${enemy.name} on the road and executed a clean Tactical Escape!`,
    });
    onToast(`Tactical Escape succeeded! Continuing safely to ${SOLO_REGIONS[destId].name}.`);
    await completeArrivalAtRegion(progress.currentRegionId, destId, 'Evaded Road Ambush');
  };

  const handleAmbushEnterCombat = (advantage: SoloAmbushAdvantage) => {
    if (!ambushModal) return;
    const { enemy, destinationRegionId } = ambushModal;
    setTravelAnim(null);
    setAmbushModal(null);
    onLaunchStoryBattle(enemy, advantage, destinationRegionId);
  };

  // Resolve Random Non-Combat World Event choice (d20 check / trade / war effort)
  const handleSelectWorldEventChoice = async (choice: SoloWorldEventChoice) => {
    if (!worldEventModal || worldEventModal.resolved) return;

    if (choice.costGold && choice.costGold > 0) {
      const haveGold = character.wallet?.goldGears || 0;
      if (haveGold < choice.costGold) {
        onToast(`Requires ${choice.costGold} GG (you have ${haveGold} GG).`);
        return;
      }
    }

    let passed = true;
    let rollSummary: string | undefined;
    if (choice.skillCheck) {
      const { totalMod } = getCharacterSkillModifier(
        character,
        choice.skillCheck.skillKey,
        choice.skillCheck.ability
      );
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + totalMod;
      passed = d20 === 20 || (d20 !== 1 && total >= choice.skillCheck.dc);
      rollSummary = `${choice.skillCheck.skillLabel}: d20(${d20}) ${
        totalMod >= 0 ? `+${totalMod}` : totalMod
      } = ${total} vs DC ${choice.skillCheck.dc} (${passed ? 'SUCCESS' : 'FAILED'})`;
    }

    const rewardSummary: string[] = [];
    const scaledEventXp = passed
      ? choice.reward.xp
        ? Math.max(5, Math.round(choice.reward.xp * SOLO_STORY_XP_SCALE))
        : undefined
      : 5;
    const scaledEventBpXp =
      passed && choice.reward.bpXp && choice.reward.bpXp > 0
        ? Math.max(4, Math.round(choice.reward.bpXp * SOLO_STORY_BP_XP_SCALE))
        : 0;
    const grant = passed
      ? {
          xp: scaledEventXp,
          goldGears: (choice.reward.goldGears || 0) - (choice.costGold || 0),
          hexCrystals: choice.reward.hexCrystals,
          healHp: choice.reward.healHp,
          restoreMana: choice.reward.restoreMana,
          itemName: choice.reward.itemName,
        }
      : {
          xp: scaledEventXp,
          healHp: 8,
        };

    const { updated, leveledUp, summaryParts } = applySoloRewardsToCharacter(
      character,
      grant,
      `World Event: ${worldEventModal.event.title}`
    );
    await onSaveCharacter(updated);
    rewardSummary.push(...summaryParts);
    if (leveledUp) rewardSummary.push(`LEVEL UP (Lv ${updated.level})!`);

    if (scaledEventBpXp > 0) {
      await onAwardBpXp(scaledEventBpXp, `World Event: ${worldEventModal.event.title}`);
      rewardSummary.push(`+${scaledEventBpXp} BP XP`);
    }

    if (passed && (choice.reward.warReadiness || choice.reward.flag)) {
      const nextFlags = {
        ...(progress.flags || {}),
        ...(choice.reward.flag ? { [choice.reward.flag]: true } : {}),
      };
      const nextWar = (progress.warReadiness || 0) + (choice.reward.warReadiness || 0);
      if (choice.reward.warReadiness) rewardSummary.push(`+${choice.reward.warReadiness}% War Readiness`);
      await onUpdateProgress({
        ...progress,
        flags: nextFlags,
        warReadiness: nextWar,
        updatedAt: new Date().toISOString(),
      });
    }

    setWorldEventModal({
      ...worldEventModal,
      resolved: {
        choiceLabel: choice.label,
        outcomeText: passed ? choice.successText : choice.failText || choice.successText,
        passed,
        rollSummary,
        rewardSummary,
      },
    });
  };

  // --- COMPANION TRAVEL BANTER REPLY HANDLER (20% OVERWORLD TRAVEL CHANCE) ---
  const handleSelectBanterReply = async (reply: SoloBanterReplyChoice) => {
    if (!banterModal || banterModal.resolved) return;

    const speakerId = banterModal.speakerNpcId;
    const speakerName = mergedNpcs[speakerId]?.name || 'Companion';
    const prevTrust = progress.npcTrust?.[speakerId] ?? 0;
    const newTrust = Math.max(-4, Math.min(8, prevTrust + reply.trustDelta));
    const newlyRecruited = prevTrust < ALLY_RECRUIT_MIN_TRUST && newTrust >= ALLY_RECRUIT_MIN_TRUST;

    const rewardSummary: string[] = [];
    if (reply.trustDelta !== 0) {
      rewardSummary.push(
        `${reply.trustDelta > 0 ? `+${reply.trustDelta}` : reply.trustDelta} Bond with ${speakerName.split(' ')[0]} (${newTrust}/${ALLY_RECRUIT_MIN_TRUST})`
      );
    }

    if (reply.healHp || reply.restoreMana || reply.xpBonus) {
      const scaledBanterXp = reply.xpBonus
        ? Math.max(4, Math.round(reply.xpBonus * SOLO_STORY_XP_SCALE))
        : undefined;
      const { updated, summaryParts } = applySoloRewardsToCharacter(
        character,
        {
          healHp: reply.healHp,
          restoreMana: reply.restoreMana,
          xp: scaledBanterXp,
        },
        `Road Banter: ${banterModal.banter.title}`
      );
      await onSaveCharacter(updated);
      rewardSummary.push(...summaryParts);
    }

    const nextTrust = { ...(progress.npcTrust || {}), [speakerId]: newTrust };
    const nextRecruited = Array.from(
      new Set(
        (progress.recruitedAllies || []).filter((id) => (nextTrust[id] ?? 0) >= ALLY_RECRUIT_MIN_TRUST)
      )
    );
    if (newTrust >= ALLY_RECRUIT_MIN_TRUST && !nextRecruited.includes(speakerId)) {
      nextRecruited.push(speakerId);
    }
    const nextFlags = { ...(progress.flags || {}) };
    const allyMeta = SOLO_ALLY_ROSTER.find((a) => a.npcId === speakerId);
    if (allyMeta && newTrust >= ALLY_RECRUIT_MIN_TRUST) {
      nextFlags[allyMeta.recruitFlag] = true;
    }

    const nextSeenBanter = [banterModal.banter.id, ...(progress.seenBanterIds || []).filter((id) => id !== banterModal.banter.id)].slice(0, 12);
    const nextLog = [
      {
        id: `sl-banter-${Date.now()}`,
        timestamp: new Date().toISOString(),
        regionId: banterModal.destinationRegionId,
        category: 'dialogue' as const,
        text: `Road Banter (${banterModal.banter.topic}) with ${speakerName}: "${banterModal.banter.title}" (${reply.trustDelta >= 0 ? `+${reply.trustDelta}` : reply.trustDelta} Bond).`,
      },
      ...(progress.storyLog || []),
    ].slice(0, 80);

    await onUpdateProgress({
      ...progress,
      npcTrust: nextTrust,
      recruitedAllies: nextRecruited,
      flags: nextFlags,
      seenBanterIds: nextSeenBanter,
      storyLog: nextLog,
      updatedAt: new Date().toISOString(),
    });

    if (newlyRecruited) {
      onToast(`★ ALLY EARNED! ${speakerName} now trusts you enough (Bond ${newTrust}) to fight beside you!`);
    }

    setBanterModal({
      ...banterModal,
      resolved: {
        replyLabel: reply.label,
        npcResponse: reply.npcResponse,
        trustDelta: reply.trustDelta,
        newTrust,
        newlyRecruited,
        rewardSummary,
      },
    });
  };

  // --- SMART NPC MEMORY / BOND QUESTION SYSTEM ---
  const handleOpenBondQuiz = (npcId: string) => {
    if (travelAnim || ambushModal || worldEventModal || banterModal) return;
    const npcDoc = mergedNpcs[npcId];
    const allQs = getBondQuestionsForNpc(npcId, npcDoc);
    if (allQs.length === 0) {
      onToast('No personal bond questions available for this character.');
      return;
    }
    const answeredSet = new Set(progress.answeredBondQuestions || []);
    const remaining = allQs.filter((q) => !answeredSet.has(q.id));
    if (remaining.length === 0) {
      onToast(`You already know ${npcDoc?.name || 'this ally'} inside and out! All memory questions completed.`);
      return;
    }
    const pickedQ = remaining[0];
    // Deterministic-feel random shuffle so the correct answer isn't always Option 1!
    const shuffled = [...pickedQ.options].sort(() => Math.random() - 0.5);
    setBondQuizModal({
      npcId,
      question: pickedQ,
      shuffledOptions: shuffled,
      answered: null,
    });
  };

  const handleAnswerBondQuestion = async (option: SoloBondQuestionOption) => {
    if (!bondQuizModal || bondQuizModal.answered) return;
    const { npcId, question } = bondQuizModal;
    const npcName = mergedNpcs[npcId]?.name || 'Ally';
    const prevTrust = progress.npcTrust?.[npcId] ?? 0;
    const trustDelta = option.isCorrect ? question.trustReward : -question.trustPenalty;
    const newTrust = Math.max(-4, Math.min(8, prevTrust + trustDelta));
    const newlyRecruited = prevTrust < ALLY_RECRUIT_MIN_TRUST && newTrust >= ALLY_RECRUIT_MIN_TRUST;
    const lostRecruitment = prevTrust >= ALLY_RECRUIT_MIN_TRUST && newTrust < ALLY_RECRUIT_MIN_TRUST;

    const nextTrust = { ...(progress.npcTrust || {}), [npcId]: newTrust };
    const nextAnswered = option.isCorrect
      ? Array.from(new Set([...(progress.answeredBondQuestions || []), question.id]))
      : [...(progress.answeredBondQuestions || [])];

    const nextRecruited = Array.from(
      new Set(
        (progress.recruitedAllies || []).filter((id) => (nextTrust[id] ?? 0) >= ALLY_RECRUIT_MIN_TRUST)
      )
    );
    if (newTrust >= ALLY_RECRUIT_MIN_TRUST && !nextRecruited.includes(npcId)) {
      nextRecruited.push(npcId);
    }

    const nextFlags = { ...(progress.flags || {}) };
    const allyMeta = SOLO_ALLY_ROSTER.find((a) => a.npcId === npcId);
    if (allyMeta) {
      if (newTrust >= ALLY_RECRUIT_MIN_TRUST) {
        nextFlags[allyMeta.recruitFlag] = true;
      } else {
        delete nextFlags[allyMeta.recruitFlag];
      }
    }

    const nextLog = [
      {
        id: `sl-bq-${Date.now()}`,
        timestamp: new Date().toISOString(),
        regionId: progress.currentRegionId,
        category: 'dialogue' as const,
        text: option.isCorrect
          ? `Remembered ${npcName}'s story (${question.topicTag})! +${question.trustReward} Bond (now ${newTrust}).`
          : `Forgot ${npcName}'s story (${question.topicTag}) — ${npcName} dislikes you more (-${question.trustPenalty} Bond, now ${newTrust}).`,
      },
      ...(progress.storyLog || []),
    ].slice(0, 80);

    await onUpdateProgress({
      ...progress,
      npcTrust: nextTrust,
      answeredBondQuestions: nextAnswered,
      recruitedAllies: nextRecruited,
      flags: nextFlags,
      storyLog: nextLog,
      updatedAt: new Date().toISOString(),
    });

    if (newlyRecruited) {
      onToast(`★ ALLY RECRUITED! ${npcName} reached Bond ${newTrust}/${ALLY_RECRUIT_MIN_TRUST} and joined your Battle Party!`);
    } else if (lostRecruitment) {
      onToast(`💔 ${npcName} lost trust in you (Bond ${newTrust}/${ALLY_RECRUIT_MIN_TRUST}) and stepped back from your party!`);
    } else if (option.isCorrect) {
      onToast(`✦ ${npcName} appreciated that you remembered! (+${question.trustReward} Bond · ${newTrust}/${ALLY_RECRUIT_MIN_TRUST})`);
    } else {
      onToast(`⚠ ${npcName} is disappointed you didn't remember (-${question.trustPenalty} Bond · ${newTrust}/${ALLY_RECRUIT_MIN_TRUST})`);
    }

    setBondQuizModal({
      ...bondQuizModal,
      answered: {
        chosenOptionId: option.id,
        isCorrect: option.isCorrect,
        replyText: option.isCorrect ? question.correctReply : question.wrongReply,
        trustDelta,
        newTrust,
        newlyRecruited,
      },
    });
  };

  // Evaluate whether a choice's hard requirements are satisfied
  const evaluateChoiceRequirements = (choice: SoloAuthorableChoice): {
    met: boolean;
    reasons: string[];
  } => {
    const reasons: string[] = [];
    if (choice.requireGold && choice.requireGold > 0) {
      const haveGold = character.wallet?.goldGears || 0;
      if (haveGold < choice.requireGold) {
        reasons.push(`Needs ${choice.requireGold} GG (have ${haveGold})`);
      }
    }
    if (choice.requireMinAttribute) {
      const { ability, min } = choice.requireMinAttribute;
      const score = Number(character.stats?.[ability] ?? 10);
      if (score < min) {
        reasons.push(`Requires ${ability.toUpperCase()} ${min}+ (have ${score})`);
      }
    }
    if (choice.requireItem) {
      const hasItem = (character.inventory || []).some(
        (i) => i.toLowerCase() === choice.requireItem!.toLowerCase()
      );
      if (!hasItem) {
        reasons.push(`Requires Item: ${choice.requireItem}`);
      }
    }
    return { met: reasons.length === 0, reasons };
  };

  const handleSelectChoice = async (choice: SoloAuthorableChoice) => {
    if (travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal) return;
    const reqCheck = evaluateChoiceRequirements(choice);
    if (!reqCheck.met) {
      onToast(`Requirement not met: ${reqCheck.reasons[0]}`);
      return;
    }

    setLastRollBanner(null);

    let passed = true;
    let outcomeSummary = '';

    if (choice.skillCheck) {
      const { totalMod } = getCharacterSkillModifier(
        character,
        choice.skillCheck.skillKey,
        choice.skillCheck.ability
      );
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + totalMod;
      passed = d20 === 20 || (d20 !== 1 && total >= choice.skillCheck.dc);
      setLastRollBanner({
        skillLabel: choice.skillCheck.skillLabel,
        d20,
        mod: totalMod,
        total,
        dc: choice.skillCheck.dc,
        passed,
      });
      pushStoryDiceRoll({
        id: `story-check-${Date.now()}`,
        rollerSide: 'player',
        rollerName: character.name,
        rollerAvatar: character.portrait,
        actionLabel: choice.skillCheck.skillLabel,
        sides: 20,
        dieValue: d20,
        modifier: totalMod,
        total,
        targetDcOrAc: choice.skillCheck.dc,
        targetLabel: 'DC',
        outcome: d20 === 20 ? 'CRIT' : d20 === 1 ? 'FUMBLE' : passed ? 'PASS' : 'FAIL',
        damageOrEffect: passed ? 'Story Check Passed' : 'Story Check Failed',
        timestamp: Date.now(),
      });
      outcomeSummary = `${choice.skillCheck.skillLabel} Check: d20(${d20}) ${
        totalMod >= 0 ? `+${totalMod}` : totalMod
      } = ${total} vs DC ${choice.skillCheck.dc} (${passed ? 'SUCCESS' : 'FAILED'})`;
    }

    const nextFlags = {
      ...(progress.flags || {}),
      ...(passed ? choice.setFlags || {} : choice.failSetFlags || {}),
    };

    const nextTrust = { ...(progress.npcTrust || {}) };
    const deltas = passed ? choice.trustDelta : choice.failTrustDelta;
    if (deltas) {
      Object.entries(deltas).forEach(([id, delta]) => {
        nextTrust[id] = Math.max(-4, Math.min(8, (nextTrust[id] ?? 0) + delta));
      });
    }

    const nextClues = [...(progress.clues || [])];
    if (passed && choice.addClue && !nextClues.includes(choice.addClue)) {
      nextClues.unshift(choice.addClue);
    }

    const nextRunestones = [...(progress.runestonesCollected || [])];
    if (passed && choice.grantRunestoneId && !nextRunestones.includes(choice.grantRunestoneId)) {
      nextRunestones.push(choice.grantRunestoneId);
    }

    // Handle War Coalition Ally Recruitment: players MUST earn Trust >= 5 (no instant 1-click recruit!)
    let nextRecruitedAllies = (progress.recruitedAllies || []).filter(
      (id) => (nextTrust[id] ?? 0) >= ALLY_RECRUIT_MIN_TRUST
    );
    if (passed && choice.recruitAllyId) {
      const targetId = choice.recruitAllyId;
      // Grant +1 bond step if no explicit trustDelta was already on this choice
      if (!deltas || deltas[targetId] === undefined) {
        nextTrust[targetId] = Math.max(-4, Math.min(8, (nextTrust[targetId] ?? 0) + 1));
      }
      const curBond = nextTrust[targetId] ?? 0;
      const allyMeta = SOLO_ALLY_ROSTER.find((a) => a.npcId === targetId);
      if (curBond >= ALLY_RECRUIT_MIN_TRUST) {
        if (!nextRecruitedAllies.includes(targetId)) {
          nextRecruitedAllies.push(targetId);
        }
        if (allyMeta) {
          nextFlags[allyMeta.recruitFlag] = true;
          onToast(`★ WAR ALLY RECRUITED: ${allyMeta.name} (Bond ${curBond}) joined your Battle Party & Final Coalition!`);
        }
      } else {
        // Not trusted enough yet — clear premature recruit flag so player must genuinely get to know them!
        if (allyMeta) {
          delete nextFlags[allyMeta.recruitFlag];
          onToast(
            `${allyMeta.name} warms to you (Bond ${curBond}/${ALLY_RECRUIT_MIN_TRUST})! Complete their Loyalty Quest & answer their personal Bond Questions to recruit them!`
          );
        }
      }
    }
    // Automatically recruit any NPC who crosses Bond >= 5 through dialogue/quests
    Object.entries(nextTrust).forEach(([npcId, score]) => {
      if (score >= ALLY_RECRUIT_MIN_TRUST && !nextRecruitedAllies.includes(npcId)) {
        const prevScore = progress.npcTrust?.[npcId] ?? 0;
        nextRecruitedAllies.push(npcId);
        const allyMeta = SOLO_ALLY_ROSTER.find((a) => a.npcId === npcId);
        if (allyMeta) {
          nextFlags[allyMeta.recruitFlag] = true;
          if (prevScore < ALLY_RECRUIT_MIN_TRUST) {
            onToast(`★ BOND EARNED: ${allyMeta.name} reached Bond ${score}/${ALLY_RECRUIT_MIN_TRUST} and joined your party!`);
          }
        }
      }
    });

    const nextCompletedSideQuests = [...(progress.completedSideQuests || [])];
    if (passed && choice.completeSideQuestId && !nextCompletedSideQuests.includes(choice.completeSideQuestId)) {
      nextCompletedSideQuests.push(choice.completeSideQuestId);
    }

    const nextWarReadiness = Math.max(
      0,
      (progress.warReadiness || 0) + (passed && choice.warReadinessDelta ? choice.warReadinessDelta : 0)
    );

    // Apply required Gold spend + one-time rewards / HP / Mana / items (prevents repeat choice XP/Gold farming!)
    let updatedChar = character;
    let charChanged = false;
    const choiceRewardKey = `${currentScene.id}::${choice.id}`;
    const alreadyClaimedChoiceReward = (progress.claimedChoiceRewards || []).includes(choiceRewardKey);
    const nextClaimedChoiceRewards = [...(progress.claimedChoiceRewards || [])];

    const rawReward = passed && choice.reward ? choice.reward : {};
    const combinedGrant: typeof rawReward = {};
    let awardedBpXp = 0;

    if (!alreadyClaimedChoiceReward) {
      if (rawReward.xp && rawReward.xp > 0) {
        combinedGrant.xp = Math.max(5, Math.round(rawReward.xp * SOLO_STORY_XP_SCALE));
      }
      if (rawReward.goldGears) combinedGrant.goldGears = rawReward.goldGears;
      if (rawReward.silverSerpents) combinedGrant.silverSerpents = rawReward.silverSerpents;
      if (rawReward.hexCrystals) combinedGrant.hexCrystals = rawReward.hexCrystals;
      if (rawReward.itemName) combinedGrant.itemName = rawReward.itemName;
      if (rawReward.weapon) combinedGrant.weapon = rawReward.weapon;
      if (rawReward.bpXp && rawReward.bpXp > 0) {
        awardedBpXp = Math.max(4, Math.round(rawReward.bpXp * SOLO_STORY_BP_XP_SCALE));
      }
    }
    // Always honor explicit costs, removals, heals, or hazards
    if (rawReward.removeItemName) combinedGrant.removeItemName = rawReward.removeItemName;
    if (rawReward.healHp) combinedGrant.healHp = rawReward.healHp;
    if (rawReward.damageHp) combinedGrant.damageHp = rawReward.damageHp;
    if (rawReward.restoreMana) combinedGrant.restoreMana = rawReward.restoreMana;
    if (rawReward.drainMana) combinedGrant.drainMana = rawReward.drainMana;

    if (choice.requireGold && choice.requireGold > 0) {
      combinedGrant.goldGears = (combinedGrant.goldGears || 0) - choice.requireGold;
    }

    const hadClaimableReward =
      Boolean(rawReward.xp) ||
      Boolean(rawReward.bpXp) ||
      Boolean(rawReward.goldGears) ||
      Boolean(rawReward.silverSerpents) ||
      Boolean(rawReward.hexCrystals) ||
      Boolean(rawReward.itemName) ||
      Boolean(rawReward.weapon);

    if (passed && hadClaimableReward && !alreadyClaimedChoiceReward) {
      nextClaimedChoiceRewards.push(choiceRewardKey);
    }

    const hasAnyGrant =
      Boolean(combinedGrant.xp) ||
      Boolean(combinedGrant.goldGears) ||
      Boolean(combinedGrant.silverSerpents) ||
      Boolean(combinedGrant.hexCrystals) ||
      Boolean(combinedGrant.itemName) ||
      Boolean(combinedGrant.removeItemName) ||
      Boolean(combinedGrant.weapon) ||
      Boolean(combinedGrant.healHp) ||
      Boolean(combinedGrant.damageHp) ||
      Boolean(combinedGrant.restoreMana) ||
      Boolean(combinedGrant.drainMana);

    if (hasAnyGrant || awardedBpXp > 0) {
      const { updated, leveledUp, summaryParts } = hasAnyGrant
        ? applySoloRewardsToCharacter(
            character,
            combinedGrant,
            `${currentRegion.name}: ${choice.label.slice(0, 44)}`
          )
        : { updated: character, leveledUp: false, summaryParts: [] as string[] };
      updatedChar = updated;
      charChanged = hasAnyGrant;
      if (awardedBpXp > 0) {
        await onAwardBpXp(awardedBpXp, `Solo Story: ${currentScene.title}`);
      }
      if (summaryParts.length > 0 || leveledUp || awardedBpXp > 0) {
        onToast(
          `${leveledUp ? `LEVEL UP (Lv ${updated.level})! ` : ''}${summaryParts.join(' · ')}${
            awardedBpXp > 0 ? `${summaryParts.length > 0 ? ' · ' : ''}+${awardedBpXp} BP XP` : ''
          }`
        );
      }
    } else if (passed && hadClaimableReward && alreadyClaimedChoiceReward) {
      onToast('Scene reward already claimed — no repeat XP or gold.');
    } else if (!passed && choice.failDamageHp && choice.failDamageHp > 0) {
      updatedChar = {
        ...character,
        hp: Math.max(1, (character.hp || 10) - choice.failDamageHp),
        updatedAt: new Date().toISOString(),
      };
      charChanged = true;
    }

    if (charChanged) {
      await onSaveCharacter(updatedChar);
    }

    const choiceLogEntry = {
      id: `ch-${Date.now()}`,
      timestamp: new Date().toISOString(),
      regionId: progress.currentRegionId,
      sceneId: currentScene.id,
      npcName: speakingNpc.name,
      choiceLabel: choice.label,
      outcomeSummary:
        outcomeSummary || (choice.markCampaignEnding ? `Ending: ${choice.markCampaignEnding}` : undefined),
    };

    const storyLogEntry = {
      id: `sl-${Date.now()}`,
      timestamp: new Date().toISOString(),
      regionId: choice.travelToRegion || progress.currentRegionId,
      category: (choice.markCampaignEnding
        ? 'finale'
        : choice.skillCheck
          ? 'skill'
          : choice.triggerBattleId
            ? 'combat'
            : 'dialogue') as SoloStoryProgress['storyLog'][number]['category'],
      text: `${character.name} chose "${choice.label}" with ${speakingNpc.name}${
        outcomeSummary ? ` — ${outcomeSummary}` : ''
      }.`,
    };

    const nextChapter = Math.min(
      10,
      Math.max(progress.chapter || 1, choice.advanceChapterTo || currentScene.chapter || 1)
    );

    // If this choice triggers regional travel to a DIFFERENT region, use the slow overworld walk!
    if (choice.travelToRegion && choice.travelToRegion !== progress.currentRegionId) {
      await onUpdateProgress({
        ...progress,
        characterName: updatedChar.name,
        playerName: updatedChar.player || '',
        portrait: updatedChar.portrait || '',
        campaignId: activeCampaign.id,
        campaignTitle: activeCampaign.title,
        chapter: nextChapter,
        runestonesCollected: nextRunestones,
        recruitedAllies: nextRecruitedAllies,
        completedSideQuests: nextCompletedSideQuests,
        claimedChoiceRewards: nextClaimedChoiceRewards.slice(-200),
        warReadiness: nextWarReadiness,
        completedScenes: Array.from(new Set([...(progress.completedScenes || []), currentScene.id])),
        flags: nextFlags,
        npcTrust: nextTrust,
        clues: nextClues,
        choicesMade: [choiceLogEntry, ...(progress.choicesMade || [])].slice(0, 60),
        storyLog: [storyLogEntry, ...(progress.storyLog || [])].slice(0, 80),
        updatedAt: new Date().toISOString(),
      });
      await startOverworldTravel(choice.travelToRegion);
      return;
    }

    const computedSceneId =
      (passed ? choice.nextSceneId : choice.failSceneId || choice.nextSceneId) || currentScene.id;
    const nextSceneObj = activeCampaign.scenes[computedSceneId];
    const targetRegion = nextSceneObj?.regionId || progress.currentRegionId;
    const targetCoords = SOLO_REGIONS[targetRegion] || currentRegion;

    const nextProgress: SoloStoryProgress = {
      ...progress,
      characterName: updatedChar.name,
      playerName: updatedChar.player || '',
      portrait: updatedChar.portrait || '',
      campaignId: activeCampaign.id,
      campaignTitle: activeCampaign.title,
      currentRegionId: targetRegion,
      currentSceneId: computedSceneId,
      chapter: Math.min(10, Math.max(nextChapter, nextSceneObj?.chapter || 1)),
      runestonesCollected: nextRunestones,
      recruitedAllies: nextRecruitedAllies,
      completedSideQuests: nextCompletedSideQuests,
      claimedChoiceRewards: nextClaimedChoiceRewards.slice(-200),
      warReadiness: nextWarReadiness,
      visitedRegions: Array.from(new Set([...(progress.visitedRegions || []), targetRegion])),
      completedScenes: Array.from(new Set([...(progress.completedScenes || []), currentScene.id])),
      flags: nextFlags,
      npcTrust: nextTrust,
      clues: nextClues,
      choicesMade: [choiceLogEntry, ...(progress.choicesMade || [])].slice(0, 60),
      storyLog: [storyLogEntry, ...(progress.storyLog || [])].slice(0, 80),
      liveMapPos: { x: targetCoords.x, y: targetCoords.y },
      campaignCompleted: progress.campaignCompleted || Boolean(choice.markCampaignEnding),
      endingAchieved: choice.markCampaignEnding || progress.endingAchieved,
      updatedAt: new Date().toISOString(),
    };

    await onUpdateProgress(nextProgress);

    if (choice.triggerBattleId) {
      const enemy = SOLO_ENEMIES[choice.triggerBattleId];
      if (enemy) {
        onLaunchStoryBattle(enemy, 'normal');
      }
    }
  };

  // Up to 6 visible choices simultaneously (filtered by story flags/runestones/trust; gold/stat/item shown with requirement badges)
  const visibleChoices = (currentScene.choices || [])
    .filter((c) => {
      if (c.requireFlag && !progress.flags?.[c.requireFlag]) return false;
      if (c.forbidFlag && progress.flags?.[c.forbidFlag]) return false;
      if (c.requireMinRunestones && (progress.runestonesCollected?.length || 0) < c.requireMinRunestones) {
        return false;
      }
      if (c.requireNpcTrust && (progress.npcTrust?.[c.requireNpcTrust.npcId] ?? 0) < c.requireNpcTrust.min) {
        return false;
      }
      return true;
    })
    .slice(0, 6);

  // Admin Live Monitor roster
  const monitoredEntries = Object.values(allProgressMap).sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
  const inspectedMonitor =
    monitoredEntries.find((m) => m.characterId === monitorSelectedCharId) || monitoredEntries[0] || null;
  const inspectedCampaign =
    campaigns.find((c) => c.id === inspectedMonitor?.campaignId) || activeCampaign;

  return (
    <div className="space-y-4">
      {/* CAMPAIGN SELECTOR & TOP STATUS BAR */}
      <div className="bg-[#07111e]/95 border border-[#c89b3c]/55 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300">
              {activeCampaign.id === 'iron_return'
                ? `Chapter ${currentScene.chapter || progress.chapter} of 10 · ${activeChapterInfo.title}`
                : `${activeCampaign.subtitle || 'Solo Campaign'} · Chapter ${currentScene.chapter || progress.chapter}`}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <select
                aria-label="Select Solo Campaign"
                value={activeCampaign.id}
                disabled={Boolean(travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal)}
                onChange={(e) => onSelectCampaign(e.target.value)}
                className="bg-[#030a14] border border-[#c89b3c]/70 rounded-lg px-2.5 py-1 font-display text-sm sm:text-base font-bold text-[#f0e6d2] focus:outline-none cursor-pointer max-w-[270px] sm:max-w-[360px]"
              >
                {selectableCampaigns.map((camp) => (
                  <option key={camp.id} value={camp.id} className="bg-[#07111e] text-[#f0e6d2]">
                    {camp.title} {!camp.published ? '[Draft]' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Runestones Progress Bar (Iron Return) OR Region Progress (Custom Campaigns) */}
          {activeCampaign.id === 'iron_return' ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#030812] border border-[#1e3550] rounded-lg px-2.5 py-1.5">
                <span className="text-[10px] font-mono uppercase text-[#a0b0c8] mr-1">Runestones:</span>
                {IRON_RUNESTONES.map((rs) => {
                  const collected = progress.runestonesCollected.includes(rs.id);
                  return (
                    <span
                      key={rs.id}
                      title={`${rs.name} (${SOLO_REGIONS[rs.regionId].name}) — ${collected ? 'Shattered' : 'Corrupted'}`}
                      className={`w-6 h-6 rounded flex items-center justify-center text-xs border transition-all ${
                        collected
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                          : 'bg-[#081221] border-[#1e3550] opacity-55 grayscale'
                      }`}
                    >
                      {rs.icon}
                    </span>
                  );
                })}
                <span className="text-xs font-mono font-bold text-[#facc15] ml-1 tabular-nums">
                  {progress.runestonesCollected.length}/5
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowWarCouncil((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                  showWarCouncil
                    ? 'bg-[#1a2234] border-[#facc15] text-[#facc15]'
                    : 'bg-[#030812] border-[#c89b3c]/65 hover:border-[#facc15] text-[#f0e6d2]'
                }`}
              >
                <Flag className="w-3.5 h-3.5 text-[#facc15]" />
                <span>War: {warReadinessPct}%</span>
                <span className="text-[#0ac8b9]">· Allies {recruitedAllies.length}/8</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-[#030812] border border-[#1e3550] rounded-lg px-3 py-1.5 text-xs font-mono text-[#0ac8b9] tabular-nums">
              <Compass className="w-3.5 h-3.5 text-[#c89b3c]" />
              <span>Visited {progress.visitedRegions?.length || 1}/{SOLO_REGION_LIST.length} Regions</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJournal((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              showJournal
                ? 'bg-[#102642] border-[#0ac8b9] text-white'
                : 'bg-[#040b14] border-[#1e3550] hover:border-[#c89b3c] text-[#f0e6d2]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#c89b3c]" />
            <span>Clues &amp; Log ({progress.clues?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setMapExpanded((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-[#040b14] hover:bg-[#0d1d33] border border-[#1e3550] text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#0ac8b9]" />
            <span>{mapExpanded ? 'Hide Map' : 'World Map'}</span>
            {mapExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {dmUnlocked && (
            <>
              <button
                type="button"
                onClick={() => setShowAdminMonitor((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  showAdminMonitor
                    ? 'bg-[#2b1f09] border-[#facc15] text-[#facc15] shadow-[0_0_14px_rgba(250,204,21,0.3)]'
                    : 'bg-[#1a1409] hover:bg-[#2b1f09] border-[#c89b3c] text-[#facc15]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Monitor ({monitoredEntries.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStoryStudio('nodes')}
                className="px-3 py-1.5 rounded-lg bg-[#0b233b] hover:bg-[#113457] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Story Studio</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStoryStudio('npcs')}
                className="px-2.5 py-1.5 rounded-lg bg-[#091526] hover:bg-[#102642] border border-[#c89b3c]/70 text-xs font-semibold text-[#facc15] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>NPCs</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* UPGRADED LIVE ADMIN SPECTATOR & MONITOR */}
      {dmUnlocked && showAdminMonitor && (
        <div className="bg-[#08121f]/98 border-2 border-[#c89b3c] rounded-xl p-4 sm:p-5 space-y-4 shadow-[0_18px_48px_rgba(0,0,0,0.85)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#785a28]/55 pb-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#facc15] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                Real-Time Firestore Spectator · Coordinates, Dialogue &amp; Battle Feed
              </div>
              <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                Admin Live Solo Story Monitor
              </h3>
            </div>
            <span className="text-xs font-mono text-emerald-300">
              Tracking {monitoredEntries.length} Active Solo Player{monitoredEntries.length === 1 ? '' : 's'}
            </span>
          </div>

          {monitoredEntries.length === 0 ? (
            <p className="text-xs text-[#a0b0c8] py-4 text-center">
              No players have started Solo Play yet. Live coordinates, dialogue picks, and battle logs appear here in real time.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Roster of Active Solo Players */}
              <div className="lg:col-span-5 space-y-2 max-h-96 overflow-y-auto pr-1">
                {monitoredEntries.map((entry) => {
                  const charObj = allCharacters.find((c) => c.id === entry.characterId);
                  const portrait = charObj?.portrait || entry.portrait;
                  const reg = SOLO_REGIONS[entry.currentRegionId] || SOLO_REGIONS.piltover;
                  const coords = entry.liveMapPos || { x: reg.x, y: reg.y };
                  const isSelected = inspectedMonitor?.characterId === entry.characterId;
                  return (
                    <button
                      key={entry.characterId}
                      type="button"
                      onClick={() => setMonitorSelectedCharId(entry.characterId)}
                      className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#102642] border-[#facc15]'
                          : 'bg-[#040b14] border-[#1e3550] hover:border-[#c89b3c]/70'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#c89b3c] bg-[#010a13] shrink-0 flex items-center justify-center">
                        {portrait ? (
                          <img src={portrait} alt={entry.characterName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-display text-sm text-[#c89b3c]">
                            {(entry.characterName || '?').slice(0, 1)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#f0e6d2] truncate">
                            {entry.characterName}
                          </span>
                          <span className="text-[10px] font-mono text-[#0ac8b9] shrink-0 tabular-nums">
                            ({Math.round(coords.x)}%, {Math.round(coords.y)}%)
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-amber-300 truncate">
                          {entry.campaignTitle || 'The Iron Return'} · Ch.{entry.chapter}
                        </div>
                        <div className="text-[10px] font-mono truncate flex items-center gap-1.5 mt-0.5">
                          {entry.ambushPending ? (
                            <span className="text-rose-400 font-bold">⚠ ROAD AMBUSH IN PROGRESS!</span>
                          ) : entry.isTraveling && entry.travelDestinationId ? (
                            <span className="text-cyan-300">
                              → En route to {SOLO_REGIONS[entry.travelDestinationId]?.name}
                            </span>
                          ) : (
                            <span className="text-[#7e91ab]">At {reg.name}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Inspected Player Live Telemetry, Choices & Battle Logs */}
              {inspectedMonitor && (
                <div className="lg:col-span-7 bg-[#030812] border border-[#1e3550] rounded-xl p-4 space-y-3.5 max-h-96 overflow-y-auto">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1e3550] pb-3">
                    <div>
                      <h4 className="font-display text-base font-bold text-[#facc15]">
                        {inspectedMonitor.characterName}
                        {inspectedMonitor.playerName ? ` (${inspectedMonitor.playerName})` : ''}
                      </h4>
                      <div className="text-xs font-mono text-[#0ac8b9]">
                        Campaign: {inspectedMonitor.campaignTitle || inspectedCampaign.title}
                      </div>
                      <div className="text-xs font-mono text-[#a0b0c8]">
                        Node: {inspectedCampaign.scenes?.[inspectedMonitor.currentSceneId]?.title || inspectedMonitor.currentSceneId}
                      </div>
                    </div>

                    {/* Live Mini-Map Coordinate Radar */}
                    <div className="bg-[#07111e] border border-[#0ac8b9]/50 rounded-lg px-3 py-2 text-right">
                      <div className="text-[10px] font-mono uppercase text-[#0ac8b9] flex items-center justify-end gap-1">
                        <Radar className="w-3 h-3" /> Live Coords
                      </div>
                      <div className="text-xs font-mono font-bold text-white tabular-nums">
                        X {(inspectedMonitor.liveMapPos?.x ?? SOLO_REGIONS[inspectedMonitor.currentRegionId]?.x ?? 50).toFixed(1)}% · Y{' '}
                        {(inspectedMonitor.liveMapPos?.y ?? SOLO_REGIONS[inspectedMonitor.currentRegionId]?.y ?? 50).toFixed(1)}%
                      </div>
                      <div className="text-[10px] font-mono text-amber-300">
                        {inspectedMonitor.ambushPending
                          ? 'AMBUSHED!'
                          : inspectedMonitor.isTraveling && inspectedMonitor.travelDestinationId
                            ? `Walking → ${SOLO_REGIONS[inspectedMonitor.travelDestinationId]?.name}`
                            : SOLO_REGIONS[inspectedMonitor.currentRegionId]?.name}
                      </div>
                    </div>
                  </div>

                  {/* Active Story Flags */}
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                      Unlocked Story Flags &amp; Blessings
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(inspectedMonitor.flags || {}).filter(([, v]) => v).length === 0 ? (
                        <span className="text-[11px] text-[#7e91ab]">None yet</span>
                      ) : (
                        Object.entries(inspectedMonitor.flags || {})
                          .filter(([, v]) => v)
                          .map(([flagKey]) => (
                            <span
                              key={flagKey}
                              className="px-2 py-0.5 rounded bg-[#0c1c30] border border-[#0ac8b9]/45 text-[10px] font-mono text-[#f0e6d2]"
                            >
                              {flagKey.replace(/_/g, ' ')}
                            </span>
                          ))
                      )}
                    </div>
                  </div>

                  {/* Recent Dialogue Choices */}
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[#c89b3c] mb-1.5">
                      Chosen Dialogue Responses ({inspectedMonitor.choicesMade?.length || 0})
                    </div>
                    <div className="space-y-1.5">
                      {(inspectedMonitor.choicesMade || []).slice(0, 6).map((ch) => (
                        <div key={ch.id} className="p-2 rounded bg-[#07111e] border border-[#1e3550] text-xs">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#7e91ab]">
                            <span>
                              {SOLO_REGIONS[ch.regionId]?.name} · {ch.npcName}
                            </span>
                            <span>
                              {new Date(ch.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className="text-[#f0e6d2] font-medium mt-0.5">“{ch.choiceLabel}”</div>
                          {ch.outcomeSummary && (
                            <div className="text-[11px] font-mono text-emerald-300 mt-0.5">{ch.outcomeSummary}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Battle Logs */}
                  <div>
                    <div className="text-[10px] font-mono uppercase text-rose-300 mb-1.5">
                      Recent Battle Logs ({inspectedMonitor.recentBattleLogs?.length || 0})
                    </div>
                    {(inspectedMonitor.recentBattleLogs || []).length === 0 ? (
                      <div className="text-[11px] text-[#7e91ab]">No solo battles logged yet.</div>
                    ) : (
                      <div className="space-y-1.5">
                        {(inspectedMonitor.recentBattleLogs || []).slice(0, 5).map((bl) => (
                          <div
                            key={bl.id}
                            className="p-2 rounded bg-[#07111e] border border-[#1e3550] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#f0e6d2] truncate">{bl.enemyName}</div>
                              <div className="text-[11px] text-[#a0b0c8] truncate">{bl.summary}</div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase shrink-0 ${
                                bl.outcome === 'victory'
                                  ? 'bg-emerald-950 border border-emerald-400 text-emerald-200'
                                  : bl.outcome === 'escaped'
                                    ? 'bg-cyan-950 border border-cyan-400 text-cyan-200'
                                    : 'bg-rose-950 border border-rose-400 text-rose-200'
                              }`}
                            >
                              {bl.outcome}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* WAR COUNCIL, 10-CHAPTER ARC & COMPANION BONDS DRAWER */}
      {showWarCouncil && activeCampaign.id === 'iron_return' && (
        <div className="bg-[#07111e]/98 border-2 border-[#c89b3c]/75 rounded-xl p-4 sm:p-5 space-y-4 shadow-[0_18px_46px_rgba(0,0,0,0.85)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e3550] pb-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9]">
                10-Chapter Open-World War Effort · Build Your Coalition for Chapter 10
              </div>
              <h3 className="font-display text-lg font-bold text-[#facc15] flex items-center gap-2">
                <Users className="w-5 h-5" />
                War Council, Regional Allies &amp; NPC Bonds
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-40">
                <div className="flex justify-between text-[11px] font-mono mb-1 tabular-nums">
                  <span className="text-[#a0b0c8]">War Readiness</span>
                  <span className="text-[#facc15] font-bold">{warReadinessPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#020812] border border-[#1e3550] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0ac8b9] via-emerald-400 to-[#facc15] transition-all duration-300"
                    style={{ width: `${warReadinessPct}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWarCouncil(false)}
                className="px-2.5 py-1 rounded bg-[#0c1c30] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          {/* 10-Chapter Progress Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
            {SOLO_TEN_CHAPTERS.map((ch) => {
              const currentCh = progress.chapter || 1;
              const isPast = ch.chapter < currentCh;
              const isNow = ch.chapter === currentCh;
              return (
                <button
                  key={ch.chapter}
                  type="button"
                  onClick={() => {
                    if (ch.regionId !== progress.currentRegionId) {
                      setShowWarCouncil(false);
                      startOverworldTravel(ch.regionId);
                    }
                  }}
                  title={`${ch.title}: ${ch.summary}`}
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    isNow
                      ? 'bg-[#102845] border-[#facc15] text-white'
                      : isPast
                        ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-200'
                        : 'bg-[#030812] border-[#1e3550] text-[#7e91ab] hover:border-[#c89b3c]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold">Ch.{ch.chapter}</div>
                  <div className="text-[10px] truncate mt-0.5">{ch.title.replace(/^Prologue · /, '')}</div>
                </button>
              );
            })}
          </div>

          {/* 8 Recruitable Regional Allies & Live Bond Meters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {SOLO_ALLY_ROSTER.map((ally) => {
              const isRecruited = recruitedAllies.some((a) => a.npcId === ally.npcId);
              const trust = progress.npcTrust?.[ally.npcId] ?? 0;
              const tier = getNpcBondTier(trust);
              const npcDoc = mergedNpcs[ally.npcId];
              const questDone = (progress.completedSideQuests || []).includes(ally.loyaltyQuestId);
              return (
                <div
                  key={ally.npcId}
                  className={`p-3 rounded-xl border space-y-2 ${
                    isRecruited
                      ? 'bg-[#081d29] border-emerald-400/65'
                      : 'bg-[#040b14] border-[#1e3550]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-lg overflow-hidden border bg-[#07111e] shrink-0 flex items-center justify-center"
                      style={{ borderColor: npcDoc?.accentHex || '#c89b3c' }}
                    >
                      {npcDoc?.portraitUrl ? (
                        <img src={npcDoc.portraitUrl} alt={ally.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-lg">{npcDoc?.sigil || '⭐'}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#f0e6d2] truncate">{ally.name}</div>
                      <div className="text-[10px] font-mono text-[#0ac8b9] truncate">{ally.factionName}</div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={tier.colorClass}>
                        {tier.label} ({trust >= 0 ? `+${trust}` : trust}/{ALLY_RECRUIT_MIN_TRUST})
                      </span>
                      <span className={isRecruited ? 'text-emerald-300 font-bold' : 'text-amber-300/90'}>
                        {isRecruited ? '✓ Battle Ally' : `Need Bond ${ALLY_RECRUIT_MIN_TRUST}+`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#020812] overflow-hidden border border-[#1e3550]">
                      <div
                        className={`h-full ${
                          trust < 0
                            ? 'bg-rose-500'
                            : 'bg-gradient-to-r from-[#0ac8b9] to-[#facc15]'
                        }`}
                        style={{ width: `${tier.barPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-[10px] text-[#a0b0c8] leading-snug">
                    <span className="text-[#facc15] font-semibold">Finale Assist:</span> {ally.finaleAssistName}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#1e3550]/70">
                    <span className="text-[10px] font-mono text-[#7e91ab] truncate">
                      {questDone ? '✓ Loyalty Quest Done' : ally.loyaltyQuestTitle}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {(() => {
                        const qs = getBondQuestionsForNpc(ally.npcId, npcDoc);
                        const answeredSet = new Set(progress.answeredBondQuestions || []);
                        const left = qs.filter((q) => !answeredSet.has(q.id)).length;
                        if (left <= 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setShowWarCouncil(false);
                              handleOpenBondQuiz(ally.npcId);
                            }}
                            title="Answer personal questions about this ally to build Bond (+2 right / -2 wrong)"
                            className="px-2 py-1 rounded bg-purple-950/75 hover:bg-purple-900 border border-purple-400/60 text-[10px] font-mono text-purple-200 cursor-pointer"
                          >
                            Bond ({qs.length - left}/{qs.length})
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => {
                          setShowWarCouncil(false);
                          if (ally.regionId === progress.currentRegionId) {
                            handleJumpToRegionActivity(ally.loyaltySceneId);
                          } else {
                            startOverworldTravel(ally.regionId);
                          }
                        }}
                        className="px-2 py-1 rounded bg-[#0c1c30] hover:bg-[#143052] border border-[#0ac8b9]/60 text-[10px] font-mono text-[#0ac8b9] cursor-pointer"
                      >
                        {ally.regionId === progress.currentRegionId ? 'Quest' : 'Travel'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CLUES & STORY JOURNAL DRAWER */}
      {showJournal && (
        <div className="bg-[#07111e]/95 border border-[#0ac8b9]/50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#facc15] flex items-center gap-2 mb-2">
              <ScrollText className="w-4 h-4" />
              Discovered Clues &amp; Leads
            </h3>
            <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {(progress.clues || []).map((clue, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[#d6e0ee] bg-[#040b14] border border-[#1e3550] rounded-lg p-2.5"
                >
                  ✦ {clue}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#0ac8b9] flex items-center gap-2 mb-2">
              <Compass className="w-4 h-4" />
              Recent Adventure Log
            </h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {(progress.storyLog || []).slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className="text-xs text-[#a0b0c8] font-mono bg-[#040b14] border border-[#1e3550]/70 rounded px-2.5 py-1.5"
                >
                  <span className="text-[#c89b3c]">[{SOLO_REGIONS[entry.regionId]?.name}]</span> {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FINAL FANTASY OVERWORLD WORLD MAP & ROAD AMBUSH SYSTEM */}
      {mapExpanded && (
        <div
          className={`bg-[#050d18]/95 border border-[#c89b3c]/60 rounded-xl overflow-hidden shadow-[0_16px_44px_rgba(0,0,0,0.8)] ${
            ambushFlash ? 'solo-ambush-flash' : ''
          }`}
        >
          <div className="px-4 py-2.5 bg-[#091526] border-b border-[#785a28]/50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Footprints className="w-4 h-4 text-[#0ac8b9]" />
              <span className="font-display font-bold text-[#f0e6d2] uppercase tracking-wider">
                Runeterra Overworld Travel Map
              </span>
              <span className="text-[#a0b0c8] hidden md:inline">
                — Click any region to journey overland (15% Ambush · 20% Companion Banter)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {dmUnlocked && !travelAnim && !ambushModal && !worldEventModal && !banterModal && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setForceNextBanter(false);
                      setForceNextWorldEvent(false);
                      setForceNextAmbush((v) => !v);
                      onToast(
                        !forceNextAmbush
                          ? 'Admin Test Mode: Next overland journey will trigger a Road Ambush!'
                          : 'Road Ambush returned to normal 15% encounter chance.'
                      );
                    }}
                    className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold uppercase cursor-pointer ${
                      forceNextAmbush
                        ? 'bg-rose-950 border-rose-400 text-rose-200'
                        : 'bg-[#040b14] border-[#1e3550] text-[#a0b0c8] hover:border-rose-400'
                    }`}
                  >
                    {forceNextAmbush ? '⚠ Ambush Armed' : 'Test Ambush (15%)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForceNextAmbush(false);
                      setForceNextWorldEvent(false);
                      setForceNextBanter((v) => !v);
                      onToast(
                        !forceNextBanter
                          ? 'Admin Test Mode: Next overland journey will trigger Companion Travel Banter!'
                          : 'Companion Travel Banter returned to normal 20% chance.'
                      );
                    }}
                    className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold uppercase cursor-pointer ${
                      forceNextBanter
                        ? 'bg-cyan-950 border-[#0ac8b9] text-[#0ac8b9]'
                        : 'bg-[#040b14] border-[#1e3550] text-[#a0b0c8] hover:border-[#0ac8b9]'
                    }`}
                  >
                    {forceNextBanter ? '💬 Banter Armed' : 'Test Banter (20%)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForceNextAmbush(false);
                      setForceNextBanter(false);
                      setForceNextWorldEvent((v) => !v);
                      onToast(
                        !forceNextWorldEvent
                          ? 'Admin Test Mode: Next overland journey will trigger a World Event!'
                          : 'World Event test toggle cleared.'
                      );
                    }}
                    className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold uppercase cursor-pointer ${
                      forceNextWorldEvent
                        ? 'bg-amber-950 border-[#facc15] text-[#facc15]'
                        : 'bg-[#040b14] border-[#1e3550] text-[#a0b0c8] hover:border-[#facc15]'
                    }`}
                  >
                    {forceNextWorldEvent ? '✦ Event Armed' : 'Test Event'}
                  </button>
                </>
              )}

              <div className="text-[11px] font-mono text-amber-300 tabular-nums">
                {ambushModal
                  ? `⚠ AMBUSHED EN ROUTE TO ${SOLO_REGIONS[ambushModal.destinationRegionId].name.toUpperCase()}!`
                  : banterModal
                    ? `💬 ROAD BANTER EN ROUTE TO ${SOLO_REGIONS[banterModal.destinationRegionId].name.toUpperCase()}`
                    : worldEventModal
                      ? `✦ WORLD EVENT ON ROAD TO ${SOLO_REGIONS[worldEventModal.destinationRegionId].name.toUpperCase()}`
                      : travelAnim
                        ? `Journeying to ${SOLO_REGIONS[travelAnim.to].name}... ${travelAnim.progressPct}%`
                        : `At ${currentRegion.name} (${Math.round(liveTokenPos.x)}%, ${Math.round(liveTokenPos.y)}%)`}
              </div>
            </div>
          </div>

          <div
            ref={mapViewportRef}
            onPointerDown={handleMapPointerDown}
            onPointerMove={handleMapPointerMove}
            onPointerUp={handleMapPointerUpOrLeave}
            onPointerLeave={handleMapPointerUpOrLeave}
            onTouchStart={handleMapTouchStart}
            onTouchMove={handleMapTouchMove}
            onTouchEnd={handleMapTouchEnd}
            className={`relative w-full aspect-[16/8.6] min-h-[300px] max-h-[500px] bg-[#020812] overflow-hidden select-none touch-none ${
              mapZoom > 1 ? (isPanningMap ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Floating Zoom In / Zoom Out / Center / Reset HUD Controls */}
            <div
              data-map-hud="true"
              className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-[#030a15]/92 backdrop-blur-md border border-[#c89b3c]/65 rounded-lg p-1 shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
            >
              <button
                type="button"
                onClick={handleZoomOutMap}
                disabled={mapZoom <= 1}
                title="Zoom Out (Scroll Down)"
                aria-label="Zoom out map"
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] hover:border-[#0ac8b9] text-[#f0e6d2] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <ZoomOut className="w-4 h-4 text-[#0ac8b9]" />
              </button>
              <span className="px-2 text-[11px] font-mono font-bold text-[#facc15] tabular-nums min-w-[46px] text-center">
                {Math.round(mapZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomInMap}
                disabled={mapZoom >= 3}
                title="Zoom In (Scroll Up)"
                aria-label="Zoom in map"
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] hover:border-[#0ac8b9] text-[#f0e6d2] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <ZoomIn className="w-4 h-4 text-[#0ac8b9]" />
              </button>
              <div className="w-px h-5 bg-[#1e3550] mx-0.5" />
              <button
                type="button"
                onClick={handleCenterOnHero}
                title="Zoom & Center on Champion"
                aria-label="Center map on champion"
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] border border-[#1e3550] hover:border-[#facc15] text-[#facc15] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetMapView}
                disabled={mapZoom <= 1 && mapPan.x === 0 && mapPan.y === 0}
                title="Reset Full World View"
                aria-label="Reset map zoom"
                className="px-2 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] hover:border-[#c89b3c] text-[10px] font-mono font-bold text-[#f0e6d2] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#c89b3c]" />
                <span className="hidden sm:inline">Fit</span>
              </button>
            </div>

            {/* Quiet Interaction Hint */}
            <div
              data-map-hud="true"
              className="absolute bottom-2.5 left-3 z-30 pointer-events-none bg-[#030a15]/85 backdrop-blur-sm border border-[#1e3550] rounded-md px-2.5 py-1 text-[10px] font-mono text-[#a0b0c8]"
            >
              {mapZoom > 1
                ? 'Drag to pan · Scroll or +/- to zoom · Click any of 14 regions to travel'
                : `${SOLO_REGION_LIST.length} Story Locations · Scroll or click + to zoom in`}
            </div>

            {/* GPU-Composited Zoomable & Pannable World Map Layer */}
            <div
              style={{
                transform: `translate3d(${mapPan.x}px, ${mapPan.y}px, 0) scale(${mapZoom})`,
                transformOrigin: 'center center',
              }}
              className={`relative w-full h-full ${
                isPanningMap ? '' : 'transition-transform duration-200 ease-out'
              }`}
            >
              <img
                src={WORLD_MAP_IMAGE}
                alt="World Map of Runeterra"
                className="w-full h-full object-cover object-center brightness-[0.86] contrast-[1.08]"
                draggable={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020812]/80 via-transparent to-[#020812]/35 pointer-events-none" />

              {/* SVG Leylines, Full Planned Curve & Illuminated Glowing Breadcrumb Trail */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <filter id="soloTrailGlow">
                    <feGaussianBlur stdDeviation="0.65" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {activeCampaign.id === 'iron_return' &&
                  IRON_RUNESTONES.map((rs) => {
                    const reg = SOLO_REGIONS[rs.regionId];
                    const nox = SOLO_REGIONS.noxus;
                    const shattered = progress.runestonesCollected.includes(rs.id);
                    return (
                      <line
                        key={rs.id}
                        x1={reg.x}
                        y1={reg.y}
                        x2={nox.x}
                        y2={nox.y}
                        stroke={shattered ? '#facc15' : '#10b981'}
                        strokeOpacity={shattered ? 0.22 : 0.42}
                        strokeWidth={shattered ? 0.24 : 0.38}
                        strokeDasharray={shattered ? '1 1.5' : '1.5 1'}
                      />
                    );
                  })}

                {/* Planned Destination Route Arc (faint dotted preview) */}
                {travelAnim && (
                  <path
                    d={`M ${travelAnim.startPos.x} ${travelAnim.startPos.y} Q ${travelAnim.ctrlPos.x} ${travelAnim.ctrlPos.y} ${travelAnim.endPos.x} ${travelAnim.endPos.y}`}
                    fill="none"
                    stroke="#facc15"
                    strokeOpacity="0.35"
                    strokeWidth="0.45"
                    strokeDasharray="1.2 1.2"
                  />
                )}

                {/* Illuminated Glowing Path Trail Behind Traveling Character Token */}
                {travelAnim && travelAnim.trail.length > 1 && (
                  <>
                    <polyline
                      points={travelAnim.trail.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke={ambushModal ? '#f43f5e' : '#0ac8b9'}
                      strokeOpacity="0.45"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#soloTrailGlow)"
                    />
                    <polyline
                      points={travelAnim.trail.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke={ambushModal ? '#fda4af' : '#fef08a'}
                      strokeOpacity="0.95"
                      strokeWidth="0.55"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}
              </svg>

              {/* 14 Clickable Runeterra Story Location Markers (counter-scaled cleanly on zoom) */}
              {SOLO_REGION_LIST.map((reg) => {
                const isCurrent = progress.currentRegionId === reg.id && !travelAnim;
                const isDest = travelAnim?.to === reg.id;
                const rsDef =
                  activeCampaign.id === 'iron_return' && reg.runestoneId
                    ? IRON_RUNESTONES.find((r) => r.id === reg.runestoneId)
                    : null;
                const rsShattered = Boolean(
                  activeCampaign.id === 'iron_return' &&
                    reg.runestoneId &&
                    progress.runestonesCollected.includes(reg.runestoneId)
                );
                const markerCounterScale = 1 / Math.pow(mapZoom, 0.58);
                const regionGlyph =
                  reg.id === 'noxus'
                    ? '⚔️'
                    : reg.id === 'demacia'
                      ? '🛡️'
                      : reg.id === 'shurima'
                        ? '☀️'
                        : reg.id === 'targon'
                          ? '✨'
                          : reg.id === 'ixtal'
                            ? '🌿'
                            : reg.id === 'bandle_city'
                              ? '🍄'
                              : reg.id === 'icathia'
                                ? '👁️'
                                : reg.id === 'howling_abyss'
                                  ? '🧊'
                                  : '🧭';

                return (
                  <button
                    key={reg.id}
                    type="button"
                    disabled={Boolean(travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal)}
                    onClick={() => {
                      if (mapDragMovedRef.current) return;
                      startOverworldTravel(reg.id);
                    }}
                    style={{
                      left: `${reg.x}%`,
                      top: `${reg.y}%`,
                      transform: `translate(-50%, -50%) scale(${markerCounterScale})`,
                    }}
                    className="group absolute z-10 flex flex-col items-center cursor-pointer disabled:cursor-default focus:outline-none"
                    title={`Journey to ${reg.name} — ${reg.subtitle}`}
                  >
                    <div
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center text-[11px] shadow-[0_0_14px_rgba(0,0,0,0.9)] transition-transform duration-150 group-hover:scale-115 ${
                        isDest
                          ? 'bg-amber-950 border-[#facc15] scale-115 animate-pulse'
                          : isCurrent
                            ? 'bg-[#0c263d] border-[#0ac8b9] scale-105'
                            : rsShattered
                              ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                              : reg.id === 'noxus'
                                ? 'bg-rose-950/95 border-rose-400 text-rose-200'
                                : 'bg-[#07111e]/95 border-[#c89b3c] text-[#f0e6d2]'
                      }`}
                    >
                      {rsShattered ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      ) : rsDef ? (
                        <span>{rsDef.icon}</span>
                      ) : (
                        <span>{regionGlyph}</span>
                      )}
                    </div>
                    <div
                      className={`mt-0.5 px-1.5 py-0.5 rounded bg-[#020812]/90 border text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-md transition-colors ${
                        isDest
                          ? 'border-[#facc15] text-[#facc15]'
                          : isCurrent
                            ? 'border-[#0ac8b9] text-[#0ac8b9]'
                            : 'border-[#785a28]/70 text-[#f0e6d2] group-hover:border-[#facc15] group-hover:text-[#facc15]'
                      }`}
                    >
                      {reg.name}
                    </div>
                  </button>
                );
              })}

              {/* LIVE ANIMATED CHARACTER PORTRAIT TOKEN (SLOW FF WALK + BOBBING) */}
              <div
                style={{
                  left: `${liveTokenPos.x}%`,
                  top: `${liveTokenPos.y}%`,
                  transform: `translate(-50%, -82%) scale(${1 / Math.pow(mapZoom, 0.55)})`,
                }}
                className="absolute z-20 pointer-events-none"
              >
                <div className={`relative flex flex-col items-center ${travelAnim && !ambushModal ? 'solo-travel-bob' : ''}`}>
                  <div
                    className={`absolute -inset-2.5 rounded-full blur-md animate-pulse ${
                      ambushModal ? 'bg-rose-500/70' : 'bg-[#0ac8b9]/45'
                    }`}
                  />
                  <div
                    className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border-[3px] bg-[#010a13] ${
                      ambushModal
                        ? 'border-rose-400 shadow-[0_0_26px_rgba(244,63,94,0.95)]'
                        : 'border-[#facc15] shadow-[0_0_22px_rgba(10,200,185,0.9)]'
                    }`}
                  >
                    {character.portrait ? (
                      <img src={character.portrait} alt={character.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-display text-base font-bold text-[#facc15]">
                        {character.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div
                    className={`mt-0.5 px-2 py-0.5 rounded-full bg-[#010a13]/95 border text-[9px] font-mono font-bold whitespace-nowrap shadow ${
                      ambushModal ? 'border-rose-400 text-rose-300' : 'border-[#facc15] text-[#facc15]'
                    }`}
                  >
                    {ambushModal ? '⚠ AMBUSH!' : character.name}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAMATIC ROAD AMBUSH ENCOUNTER MODAL */}
      {ambushModal && (
        <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#14070c] border-2 border-rose-500 rounded-2xl shadow-[0_0_60px_rgba(244,63,94,0.45)] overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#2e0a14] via-[#450d1c] to-[#2e0a14] border-b border-rose-500/60 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-950 border border-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-300 animate-pulse" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-rose-300">
                  Overworld Interception · Route to {SOLO_REGIONS[ambushModal.destinationRegionId].name}
                </div>
                <h3 className="font-display text-xl font-black text-white tracking-wide">
                  AMBUSH EN ROUTE!
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3.5 bg-[#090306] border border-rose-500/40 rounded-xl p-3.5">
                <div
                  className="w-14 h-14 rounded-xl border-2 flex items-center justify-center text-3xl bg-[#16070d] shrink-0"
                  style={{ borderColor: ambushModal.enemy.portraitTint }}
                >
                  {ambushModal.enemy.sigil}
                </div>
                <div>
                  <div className="font-display text-base font-bold text-rose-100">{ambushModal.enemy.name}</div>
                  <div className="text-[11px] font-mono text-rose-300">{ambushModal.enemy.title}</div>
                  <p className="text-xs text-[#d6e0ee] italic mt-1">{ambushModal.enemy.taunt}</p>
                </div>
              </div>

              {!ambushModal.rollResult ? (
                <div className="space-y-3">
                  <div className="text-xs text-[#e8eef7]">
                    Roll <span className="font-mono font-bold text-[#facc15]">d20</span> (DC 10) to spot the ambush before they strike! Choose your reflex skill:
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'sharpSenses', label: 'Sharp Senses', ability: 'wis' as const },
                        { key: 'scouting', label: 'Scouting', ability: 'wis' as const },
                        { key: 'evasion', label: 'Evasion Reflex', ability: 'dex' as const },
                      ] as const
                    ).map((sk) => {
                      const mod = getCharacterSkillModifier(character, sk.key, sk.ability).totalMod;
                      const active = ambushModal.selectedSkill === sk.key;
                      return (
                        <button
                          key={sk.key}
                          type="button"
                          onClick={() => setAmbushModal({ ...ambushModal, selectedSkill: sk.key })}
                          className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#2a131c] border-[#facc15] text-[#facc15]'
                              : 'bg-[#0a0407] border-[#3d1c27] text-[#c7b3ba] hover:border-rose-400'
                          }`}
                        >
                          <div className="text-xs font-bold">{sk.label}</div>
                          <div className="text-[11px] font-mono tabular-nums mt-0.5">
                            {mod >= 0 ? `+${mod}` : mod}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleRollAmbushDetection}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#c89b3c] to-[#a87e28] hover:from-[#ddb252] hover:to-[#c89b3c] text-[#010a13] font-display text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Dices className="w-5 h-5" />
                    <span>Roll d20 Ambush Check (DC 10)</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div
                    className={`p-4 rounded-xl border-2 text-center ${
                      ambushModal.rollResult.passed
                        ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                        : 'bg-rose-950/80 border-rose-500 text-rose-100'
                    }`}
                  >
                    <div className="text-xs font-mono uppercase tracking-wider">
                      {ambushModal.rollResult.skillLabel} Check
                    </div>
                    <div className="font-display text-2xl font-black mt-1 tabular-nums">
                      d20 ({ambushModal.rollResult.d20}){' '}
                      {ambushModal.rollResult.mod >= 0
                        ? `+ ${ambushModal.rollResult.mod}`
                        : `- ${Math.abs(ambushModal.rollResult.mod)}`}{' '}
                      = {ambushModal.rollResult.total}
                    </div>
                    <div className="text-xs font-semibold mt-1">
                      {ambushModal.rollResult.passed
                        ? 'AMBUSH SPOTTED EARLY! You seize Initiative Advantage (+2 Atk) or can slip past safely.'
                        : 'CAUGHT OFF-GUARD! You suffer -2 AC for 2 rounds and the ambusher strikes first!'}
                    </div>
                  </div>

                  {ambushModal.rollResult.passed ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleAmbushEnterCombat('advantage')}
                        className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#2c1f09] to-[#1a1306] hover:from-[#3d2b0d] hover:to-[#281d0a] border border-[#facc15] text-[#facc15] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Swords className="w-4 h-4" />
                        <span>Engage w/ Advantage</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAmbushTacticalEscape}
                        className="py-3 px-4 rounded-xl bg-[#0a2338] hover:bg-[#103454] border border-[#0ac8b9] text-white font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Footprints className="w-4 h-4 text-[#0ac8b9]" />
                        <span>Tactical Escape</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAmbushEnterCombat('disadvantage')}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 to-rose-900 hover:from-rose-600 hover:to-rose-800 border border-rose-300 text-white font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Swords className="w-4 h-4" />
                      <span>Enter Combat (Ambush Disadvantage)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RANDOM NON-COMBAT OVERWORLD WORLD EVENT MODAL */}
      {worldEventModal && (
        <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#07111e] border-2 border-[#c89b3c] rounded-2xl shadow-[0_0_60px_rgba(200,155,60,0.35)] overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#1c1609] via-[#261c0b] to-[#1c1609] border-b border-[#c89b3c]/60 flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl bg-[#040b14] border-2 flex items-center justify-center text-2xl shrink-0"
                style={{ borderColor: worldEventModal.event.accentHex }}
              >
                {worldEventModal.event.icon}
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9]">
                  {worldEventModal.event.subtitle} · En route to {SOLO_REGIONS[worldEventModal.destinationRegionId].name}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#facc15]">
                  {worldEventModal.event.title}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-[#e2eaf5] leading-relaxed">{worldEventModal.event.description}</p>

              {!worldEventModal.resolved ? (
                <div className="space-y-2.5">
                  {worldEventModal.event.choices.map((ch) => {
                    const skMod = ch.skillCheck
                      ? getCharacterSkillModifier(character, ch.skillCheck.skillKey, ch.skillCheck.ability).totalMod
                      : null;
                    const cantAfford = Boolean(ch.costGold && (character.wallet?.goldGears || 0) < ch.costGold);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={cantAfford}
                        onClick={() => handleSelectWorldEventChoice(ch)}
                        className="w-full p-3.5 rounded-xl border border-[#1e3550] hover:border-[#facc15] bg-[#040b14] hover:bg-[#0d1f36] disabled:opacity-45 text-left cursor-pointer transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-[#f0e6d2]">{ch.label}</span>
                          {ch.skillCheck && skMod !== null && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-500/50 text-cyan-200 shrink-0 tabular-nums">
                              {ch.skillCheck.skillLabel} DC {ch.skillCheck.dc} ({skMod >= 0 ? `+${skMod}` : skMod})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#a0b0c8]">{ch.sublabel}</div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div
                    className={`p-4 rounded-xl border ${
                      worldEventModal.resolved.passed
                        ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-100'
                        : 'bg-amber-950/60 border-amber-400/70 text-amber-100'
                    }`}
                  >
                    {worldEventModal.resolved.rollSummary && (
                      <div className="text-[11px] font-mono font-bold text-[#facc15] mb-1">
                        {worldEventModal.resolved.rollSummary}
                      </div>
                    )}
                    <p className="text-sm leading-relaxed">{worldEventModal.resolved.outcomeText}</p>
                    {worldEventModal.resolved.rewardSummary.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {worldEventModal.resolved.rewardSummary.map((r, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded bg-black/50 border border-[#c89b3c]/60 text-[11px] font-mono text-[#facc15]"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      completeArrivalAtRegion(
                        progress.currentRegionId,
                        worldEventModal.destinationRegionId,
                        worldEventModal.event.title
                      )
                    }
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#c89b3c] to-[#a87e28] text-[#010a13] font-display text-xs font-black uppercase tracking-wider cursor-pointer"
                  >
                    Continue Journey to {SOLO_REGIONS[worldEventModal.destinationRegionId].name} →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMPANION TRAVEL BANTER MODAL (20% OVERWORLD TRAVEL CHANCE!) */}
      {banterModal && (() => {
        const speakerNpc = mergedNpcs[banterModal.speakerNpcId];
        const speakerName = speakerNpc?.name || 'Traveling Companion';
        const speakerAccent = speakerNpc?.accentHex || '#0ac8b9';
        return (
          <div className="fixed inset-0 z-[88] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl border-2 border-[#0ac8b9] bg-[#040e1c] shadow-[0_0_55px_rgba(10,200,185,0.28)] overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#072636] via-[#07182b] to-[#122036] border-b border-[#0ac8b9]/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl overflow-hidden border-2 bg-[#07111e] flex items-center justify-center shrink-0"
                    style={{ borderColor: speakerAccent }}
                  >
                    {speakerNpc?.portraitUrl ? (
                      <img src={speakerNpc.portraitUrl} alt={speakerName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl">{speakerNpc?.sigil || '💬'}</span>
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>
                        {banterModal.isRecruitedCompanion ? 'Companion Travel Banter' : 'Roadside Conversation'} ·{' '}
                        {banterModal.banter.topic}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#f0e6d2]">
                      {speakerName} — {banterModal.banter.title}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-sm text-[#e8eef7] leading-relaxed bg-[#071425] border border-[#1e3550] rounded-xl p-3.5">
                  {banterModal.banter.openingLine}
                </p>

                {!banterModal.resolved ? (
                  <div className="space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#7e91ab]">
                      Choose how to respond along the road:
                    </div>
                    {banterModal.banter.replies.map((rep) => (
                      <button
                        key={rep.id}
                        type="button"
                        onClick={() => handleSelectBanterReply(rep)}
                        className="w-full p-3 rounded-xl border border-[#1e3550] hover:border-[#0ac8b9] bg-[#071526] hover:bg-[#0d243d] text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-semibold text-[#f0e6d2]">{rep.label}</span>
                          <span
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                              rep.tone === 'warm'
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                                : rep.tone === 'witty'
                                  ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                                  : 'bg-slate-900 text-slate-300 border border-slate-600/50'
                            }`}
                          >
                            {rep.tone}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl border border-[#0ac8b9]/60 bg-cyan-950/35 text-[#e8eef7] space-y-2">
                      <div className="text-[11px] font-mono text-[#0ac8b9] font-bold">
                        {speakerName} responds:
                      </div>
                      <p className="text-sm leading-relaxed">{banterModal.resolved.npcResponse}</p>
                      {banterModal.resolved.newlyRecruited && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#2b1f09] border border-[#facc15] text-xs font-display font-bold text-[#facc15]">
                          ★ ALLY EARNED! {speakerName} now joins your Battle Party!
                        </div>
                      )}
                      {banterModal.resolved.rewardSummary.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {banterModal.resolved.rewardSummary.map((r, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded bg-black/45 border border-[#0ac8b9]/50 text-[11px] font-mono text-[#facc15]"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        completeArrivalAtRegion(
                          progress.currentRegionId,
                          banterModal.destinationRegionId,
                          `Banter with ${speakerName}`
                        )
                      }
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0ac8b9] to-[#0891b2] text-[#010a13] font-display text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Continue Journey to {SOLO_REGIONS[banterModal.destinationRegionId].name} →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* SMART NPC MEMORY / BOND QUESTION MODAL (PROVE YOU ACTUALLY KNOW YOUR ALLY!) */}
      {bondQuizModal && (() => {
        const npcDoc = mergedNpcs[bondQuizModal.npcId];
        const npcName = npcDoc?.name || 'Ally';
        const curTrust = bondQuizModal.answered
          ? bondQuizModal.answered.newTrust
          : progress.npcTrust?.[bondQuizModal.npcId] ?? 0;
        const curTier = getNpcBondTier(curTrust);

        return (
          <div className="fixed inset-0 z-[90] bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl border-2 border-purple-400/80 bg-[#050b18] shadow-[0_0_55px_rgba(168,85,247,0.3)] overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#211036] via-[#0c162b] to-[#1a1330] border-b border-purple-400/45 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl overflow-hidden border-2 bg-[#07111e] flex items-center justify-center shrink-0"
                    style={{ borderColor: npcDoc?.accentHex || '#c084fc' }}
                  >
                    {npcDoc?.portraitUrl ? (
                      <img src={npcDoc.portraitUrl} alt={npcName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl">{npcDoc?.sigil || '⭐'}</span>
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-purple-300 flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Personal Bond Check · {bondQuizModal.question.topicTag}</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#f0e6d2]">{npcName}</h3>
                    <div className="text-[10px] font-mono text-[#a0b0c8]">
                      Bond:{' '}
                      <span className={curTier.colorClass}>
                        {curTier.label} ({curTrust >= 0 ? `+${curTrust}` : curTrust}/{ALLY_RECRUIT_MIN_TRUST} to Recruit)
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBondQuizModal(null)}
                  className="px-2.5 py-1 rounded-lg bg-[#091224] hover:bg-[#14233d] border border-[#1e3550] text-xs font-mono text-[#a0b0c8] cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="text-sm text-[#e8eef7] leading-relaxed bg-[#081326] border border-[#1e3550] rounded-xl p-4">
                  {bondQuizModal.question.prompt}
                </div>

                {!bondQuizModal.answered ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-emerald-300">✓ Right Answer: +{bondQuizModal.question.trustReward} Bond</span>
                      <span className="text-rose-300">✗ Wrong Answer: -{bondQuizModal.question.trustPenalty} Bond (Dislikes you more!)</span>
                    </div>
                    {bondQuizModal.shuffledOptions.map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAnswerBondQuestion(opt)}
                        className="w-full p-3 rounded-xl border border-[#1e3550] hover:border-purple-400 bg-[#071426] hover:bg-[#171230] text-left transition-colors flex items-center gap-2.5 cursor-pointer"
                      >
                        <span className="w-6 h-6 rounded-md bg-black/50 border border-purple-400/40 text-xs font-mono font-bold text-purple-200 flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-[#f0e6d2]">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div
                      className={`p-4 rounded-xl border-2 space-y-2 ${
                        bondQuizModal.answered.isCorrect
                          ? 'bg-emerald-950/60 border-emerald-400 text-emerald-50'
                          : 'bg-rose-950/65 border-rose-400 text-rose-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-black uppercase tracking-wider">
                          {bondQuizModal.answered.isCorrect
                            ? `✓ CORRECT! (+${bondQuizModal.question.trustReward} BOND)`
                            : `✗ WRONG! (-${bondQuizModal.question.trustPenalty} BOND · DISLIKES YOU MORE)`}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-black/45">
                          Bond {bondQuizModal.answered.newTrust}/{ALLY_RECRUIT_MIN_TRUST}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed">{bondQuizModal.answered.replyText}</p>
                      {bondQuizModal.answered.newlyRecruited && (
                        <div className="px-3 py-2 rounded-lg bg-[#2b1f09] border border-[#facc15] text-xs font-display font-bold text-[#facc15]">
                          ★ ALLY RECRUITED! {npcName} now trusts you enough to fight alongside you in Battle &amp; Chapter 10!
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setBondQuizModal(null)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c89b3c] to-[#a87e28] text-[#010a13] font-display text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Return to Conversation
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* REGION SCENE STAGE + LOCATION HUB BAR + EXTENDED 6-CHOICE RPG DIALOGUE HUD */}
      <div className="relative rounded-2xl overflow-hidden border border-[#c89b3c]/65 shadow-[0_20px_54px_rgba(0,0,0,0.85)] min-h-[440px] flex flex-col justify-between">
        <img
          src={regionBg}
          alt={currentRegion.name}
          className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#020812]/65 via-[#030b17]/55 to-[#020710]/96" />

        {/* Top Scene Region Plate */}
        <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
          <div className="bg-[#020812]/80 backdrop-blur-sm border border-[#785a28]/75 rounded-xl px-3.5 py-2.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9]">
              {currentScene.locationLabel}
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#f0e6d2]">{currentScene.title}</h3>
            <p className="text-[11px] text-[#a0b0c8] mt-0.5">{currentRegion.ambientDesc}</p>
          </div>

          {lastRollBanner && (
            <div
              className={`px-4 py-2.5 rounded-xl border-2 backdrop-blur-md shadow-lg animate-fade-in ${
                lastRollBanner.passed
                  ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                  : 'bg-rose-950/90 border-rose-400 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <Dices className="w-4 h-4" />
                <span>
                  {lastRollBanner.skillLabel}: d20 ({lastRollBanner.d20}){' '}
                  {lastRollBanner.mod >= 0 ? `+ ${lastRollBanner.mod}` : `- ${Math.abs(lastRollBanner.mod)}`}{' '}
                  = {lastRollBanner.total} vs DC {lastRollBanner.dc}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-black/40">
                  {lastRollBanner.passed ? 'SUCCESS' : 'FAILED'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Live Visual Dice Table for Story Checks & Quick Rolls */}
        <div className="relative z-10 px-4 sm:px-5 pb-3">
          <LiveVisualDiceStage
            rolls={storyDiceFeed}
            title="Story Live Visual Dice"
            compact
            onQuickRoll={(sides) => {
              const dieValue = 1 + Math.floor(Math.random() * sides);
              pushStoryDiceRoll({
                id: `story-quick-${Date.now()}`,
                rollerSide: 'player',
                rollerName: character.name,
                rollerAvatar: character.portrait,
                actionLabel: `Manual d${sides} Roll`,
                sides,
                dieValue,
                modifier: 0,
                total: dieValue,
                outcome: sides === 20 && dieValue === 20 ? 'CRIT' : sides === 20 && dieValue === 1 ? 'FUMBLE' : 'PASS',
                timestamp: Date.now(),
              });
            }}
          />
        </div>

        {/* ALIVE REGION LOCATION HUB BAR (EXPLORE / TALK / SIDE QUEST / TAVERN & SHOP / MAIN LEAD) */}
        {currentRegionHub && (
          <div className="relative z-10 px-4 sm:px-5 pb-2">
            <div className="bg-[#040c18]/88 backdrop-blur-md border border-[#c89b3c]/55 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-mono text-[#c7d3e3] hidden xl:block truncate max-w-[300px]">
                <span className="text-[#facc15] font-bold">{currentRegionHub.hubTitle}:</span>{' '}
                {currentRegionHub.districtFlavor}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleJumpToRegionActivity(currentRegionHub.talkSceneId)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    currentScene.id === currentRegionHub.talkSceneId
                      ? 'bg-[#102845] border-[#facc15] text-[#facc15]'
                      : 'bg-[#071426] border-[#1e3550] hover:border-[#0ac8b9] text-[#f0e6d2]'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#0ac8b9]" />
                  <span>Talk to {mergedNpcs[currentRegionHub.talkNpcId]?.name.split(' ')[0] || 'Ally'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToRegionActivity(currentRegionHub.exploreSceneId)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    currentScene.id === currentRegionHub.exploreSceneId
                      ? 'bg-[#102845] border-[#facc15] text-[#facc15]'
                      : 'bg-[#071426] border-[#1e3550] hover:border-[#0ac8b9] text-[#f0e6d2]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 text-amber-300" />
                  <span>Explore District</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToRegionActivity(currentRegionHub.sideQuestSceneId)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    currentScene.id === currentRegionHub.sideQuestSceneId
                      ? 'bg-[#102845] border-[#facc15] text-[#facc15]'
                      : (progress.completedSideQuests || []).includes(currentRegionHub.sideQuestId)
                        ? 'bg-emerald-950/60 border-emerald-400/55 text-emerald-200'
                        : 'bg-[#071426] border-amber-500/55 hover:border-[#facc15] text-amber-200'
                  }`}
                >
                  {(progress.completedSideQuests || []).includes(currentRegionHub.sideQuestId) ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Star className="w-3.5 h-3.5 text-[#facc15]" />
                  )}
                  <span>Side Quest</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTavern}
                  className="px-2.5 py-1.5 rounded-lg border border-[#1e3550] hover:border-amber-400 bg-[#071426] text-[11px] font-semibold text-[#f0e6d2] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Beer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tavern</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="px-2.5 py-1.5 rounded-lg border border-[#1e3550] hover:border-[#0ac8b9] bg-[#071426] text-[11px] font-semibold text-[#f0e6d2] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#0ac8b9]" />
                  <span>Market</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToRegionActivity(currentRegionHub.mainLeadSceneId)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    currentScene.id === currentRegionHub.mainLeadSceneId
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                      : 'bg-gradient-to-r from-[#1a2234] to-[#0f1f36] border-[#c89b3c] hover:border-[#facc15] text-[#facc15]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{currentRegionHub.mainLeadLabel}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BOTTOM RPG DIALOGUE PANEL WITH ANIMATED GOLD-TRIMMED NPC PORTRAIT & 2x3 6-CHOICE GRID */}
        <div className="relative z-10 p-3 sm:p-5 pt-2">
          <div className="bg-[#040c18]/95 backdrop-blur-md border-2 border-[#c89b3c]/85 rounded-2xl p-4 sm:p-5 shadow-[0_-10px_40px_rgba(0,0,0,0.85)] space-y-4">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {/* ANIMATED GOLD-TRIMMED CUSTOM NPC PORTRAIT FRAME */}
              <div className="flex sm:flex-col items-center gap-3 sm:gap-2 shrink-0">
                <div
                  className="relative w-22 h-22 sm:w-28 sm:h-28 rounded-xl overflow-hidden border-[2.5px] bg-[#071324] flex items-center justify-center solo-portrait-glow"
                  style={{ borderColor: speakingNpc.accentHex || '#c89b3c' }}
                >
                  {speakingNpc.portraitUrl ? (
                    <img
                      src={speakingNpc.portraitUrl}
                      alt={speakingNpc.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-2">
                      <span className="text-4xl">{speakingNpc.sigil}</span>
                    </div>
                  )}
                  <div
                    className="absolute bottom-0 inset-x-0 h-1"
                    style={{ backgroundColor: speakingNpc.accentHex || '#c89b3c' }}
                  />
                </div>
                <div className="text-left sm:text-center w-28 space-y-1">
                  <div className={`text-[10px] font-mono font-bold ${speakingBondTier.colorClass}`}>
                    {speakingBondTier.label} ({npcTrust >= 0 ? `+${npcTrust}` : npcTrust})
                  </div>
                  <div className="h-1.5 rounded-full bg-[#020812] border border-[#1e3550] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0ac8b9] to-[#facc15] transition-all duration-300"
                      style={{ width: `${speakingBondTier.barPct}%` }}
                    />
                  </div>
                  <div className="text-[10px] font-mono text-[#7e91ab] truncate">
                    {speakingNpc.faction}
                  </div>
                </div>
              </div>

              {/* NPC NAME, TITLE & DIALOGUE PROSE */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-lg font-bold text-[#facc15]">{speakingNpc.name}</h4>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0b1b30] border border-[#1e3550] text-[#0ac8b9]">
                      {speakingNpc.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const qs = getBondQuestionsForNpc(speakingNpc.id, speakingNpc);
                      if (qs.length === 0) return null;
                      const answeredSet = new Set(progress.answeredBondQuestions || []);
                      const doneCount = qs.filter((q) => answeredSet.has(q.id)).length;
                      const remaining = qs.length - doneCount;
                      const isAllyReady = npcTrust >= ALLY_RECRUIT_MIN_TRUST;
                      return (
                        <button
                          type="button"
                          onClick={() => handleOpenBondQuiz(speakingNpc.id)}
                          disabled={remaining === 0 || Boolean(travelAnim || ambushModal || worldEventModal || banterModal)}
                          title="Prove you remember this NPC's story to build Bond (+2 right / -2 wrong)"
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1.5 transition-colors ${
                            remaining === 0
                              ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-200 cursor-default'
                              : 'bg-purple-950/80 hover:bg-purple-900 border-purple-400/75 text-purple-100 cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5 text-purple-300" />
                          <span>
                            {remaining === 0
                              ? `Known (${doneCount}/${qs.length}) · ${isAllyReady ? 'Ally Ready' : `Bond ${npcTrust}/${ALLY_RECRUIT_MIN_TRUST}`}`
                              : `Get to Know (${doneCount}/${qs.length}) · Bond ${npcTrust}/${ALLY_RECRUIT_MIN_TRUST}`}
                          </span>
                        </button>
                      );
                    })()}
                    {progress.campaignCompleted && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400/70 text-emerald-200 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        Campaign Complete
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm sm:text-[15px] text-[#e8eef7] leading-relaxed whitespace-pre-line">
                  {currentScene.text}
                </p>
              </div>
            </div>

            {/* 2x3 EXTENDED 6-CHOICE INTERACTION PANEL */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 pt-2.5 border-t border-[#1e3550]">
              {visibleChoices.map((choice, idx) => {
                const reqEval = evaluateChoiceRequirements(choice);
                const skillInfo = choice.skillCheck
                  ? getCharacterSkillModifier(character, choice.skillCheck.skillKey, choice.skillCheck.ability)
                  : null;

                const toneClasses = !reqEval.met
                  ? 'bg-[#090d16]/80 border-rose-900/70 text-[#7e91ab] opacity-65 cursor-not-allowed'
                  : choice.tone === 'crimson'
                    ? 'bg-gradient-to-r from-[#2c1218] to-[#1a0a0f] hover:from-[#401821] hover:to-[#290f16] border-rose-500/75 text-rose-50 cursor-pointer'
                    : choice.tone === 'gold'
                      ? 'bg-gradient-to-r from-[#2b1f09] to-[#191206] hover:from-[#3d2d0d] hover:to-[#261b09] border-[#c89b3c] text-[#f0e6d2] cursor-pointer'
                      : choice.tone === 'violet'
                        ? 'bg-gradient-to-r from-[#241236] to-[#130a20] hover:from-[#34194d] hover:to-[#1d0f30] border-purple-400/75 text-purple-50 cursor-pointer'
                        : choice.tone === 'emerald'
                          ? 'bg-gradient-to-r from-[#0c2920] to-[#071813] hover:from-[#123d30] hover:to-[#0c261e] border-emerald-400/75 text-emerald-50 cursor-pointer'
                          : 'bg-gradient-to-r from-[#0b2238] to-[#071524] hover:from-[#113352] hover:to-[#0c2138] border-[#0ac8b9]/70 text-[#f0e6d2] cursor-pointer';

                return (
                    <button
                    key={choice.id}
                    type="button"
                    disabled={!reqEval.met || Boolean(travelAnim || ambushModal || worldEventModal || banterModal || bondQuizModal)}
                    onClick={() => handleSelectChoice(choice)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${toneClasses}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded bg-black/45 border border-white/15 text-[10px] font-mono font-bold text-[#facc15] flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-[13px] font-semibold leading-snug">
                          {choice.triggerBattleId && (
                            <Swords className="w-3.5 h-3.5 inline mr-1.5 text-rose-300" />
                          )}
                          {!reqEval.met && <Lock className="w-3 h-3 inline mr-1.5 text-rose-400" />}
                          {choice.label}
                        </span>
                      </div>
                      {choice.sublabel && (
                        <div className="text-[11px] text-white/65 pl-7">{choice.sublabel}</div>
                      )}
                    </div>

                    {/* Clear Requirement & Consequence Tag Row */}
                    <div className="flex flex-wrap gap-1.5 pl-7">
                      {choice.skillCheck && skillInfo && (
                        <span className="px-2 py-0.5 rounded bg-black/50 border border-cyan-500/40 text-[10px] font-mono text-[#0ac8b9] whitespace-nowrap tabular-nums">
                          [{choice.skillCheck.skillLabel} check · DC {choice.skillCheck.dc} (
                          {skillInfo.totalMod >= 0 ? `+${skillInfo.totalMod}` : skillInfo.totalMod})]
                        </span>
                      )}
                      {choice.requireGold && choice.requireGold > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded bg-black/50 border text-[10px] font-mono whitespace-nowrap tabular-nums ${
                            (character.wallet?.goldGears || 0) >= choice.requireGold
                              ? 'border-amber-400/50 text-[#facc15]'
                              : 'border-rose-500/70 text-rose-300'
                          }`}
                        >
                          [Requires {choice.requireGold} GG]
                        </span>
                      )}
                      {choice.requireMinAttribute && (
                        <span
                          className={`px-2 py-0.5 rounded bg-black/50 border text-[10px] font-mono whitespace-nowrap tabular-nums ${
                            Number(character.stats?.[choice.requireMinAttribute.ability] ?? 10) >=
                            choice.requireMinAttribute.min
                              ? 'border-emerald-400/50 text-emerald-200'
                              : 'border-rose-500/70 text-rose-300'
                          }`}
                        >
                          [Requires {choice.requireMinAttribute.ability.toUpperCase()}{' '}
                          {choice.requireMinAttribute.min}+]
                        </span>
                      )}
                      {choice.requireItem && (
                        <span className="px-2 py-0.5 rounded bg-black/50 border border-purple-400/50 text-[10px] font-mono text-purple-200 whitespace-nowrap">
                          [Item: {choice.requireItem}]
                        </span>
                      )}
                      {choice.requireFlag && !choice.skillCheck && (
                        <span className="px-2 py-0.5 rounded bg-purple-950/90 border border-purple-400/60 text-[10px] font-mono text-purple-200 whitespace-nowrap flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" /> Unlocked
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {visibleChoices.length === 0 && (
                <button
                  type="button"
                  onClick={() => startOverworldTravel(activeCampaign.startRegionId || 'piltover')}
                  className="p-3 rounded-xl border border-[#c89b3c] bg-[#1a1306] text-[#facc15] text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Return to {SOLO_REGIONS[activeCampaign.startRegionId || 'piltover'].name}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
