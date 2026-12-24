import React, { useEffect, useMemo, useState } from 'react';
import {
  SoloAssetRecord,
  SoloAuthorableChoice,
  SoloAuthorableScene,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
  StatScores,
} from '../../types';
import {
  SOLO_ENEMIES,
  SOLO_REGION_LIST,
  SOLO_REGIONS,
  SOLO_SKILL_OPTIONS,
  createDefaultIronReturnCampaign,
} from '../../data/soloStoryData';
import { GENERATED_ART } from '../../data/visualAssets';
import { SOLO_ALLY_ROSTER } from '../../data/soloOpenWorldData';
import { compressImageFileToDataUrl } from '../../utils/imageUpload';
import {
  X,
  Crown,
  BookOpen,
  GitBranch,
  Users,
  Image as ImageIcon,
  Plus,
  Trash2,
  Save,
  Copy,
  RotateCcw,
  Upload,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Swords,
  Shield,
  Sparkles,
  MapPin,
} from 'lucide-react';

export type AdminStudioTab = 'campaigns' | 'nodes' | 'npcs' | 'art';

interface AdminStoryStudioProps {
  isOpen: boolean;
  initialTab?: AdminStudioTab;
  campaigns: SoloCampaignDocument[];
  activeCampaignId: string;
  mergedNpcs: Record<string, SoloNpcDocument>;
  soloAssets: Record<string, SoloAssetRecord>;
  onSaveCampaign: (campaign: SoloCampaignDocument) => Promise<void>;
  onDeleteCampaign: (campaignId: string) => Promise<void>;
  onSaveNpc: (npc: SoloNpcDocument) => Promise<void>;
  onDeleteNpc: (npcId: string) => Promise<void>;
  onSaveAsset: (key: string, record: Omit<SoloAssetRecord, 'key' | 'updatedAt'>) => Promise<void>;
  onDeleteAsset: (key: string) => Promise<void>;
  onSelectActiveCampaign: (campaignId: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const ABILITY_OPTIONS: Array<{ key: keyof StatScores; label: string }> = [
  { key: 'str', label: 'STR' },
  { key: 'dex', label: 'DEX' },
  { key: 'con', label: 'CON' },
  { key: 'int', label: 'INT' },
  { key: 'wis', label: 'WIS' },
  { key: 'cha', label: 'CHA' },
];

const TONE_OPTIONS: Array<{ value: NonNullable<SoloAuthorableChoice['tone']>; label: string }> = [
  { value: 'teal', label: 'Hextech Teal' },
  { value: 'gold', label: 'Runic Gold' },
  { value: 'crimson', label: 'Combat Crimson' },
  { value: 'violet', label: 'Arcane Violet' },
  { value: 'emerald', label: 'Verdant Emerald' },
];

const MOOD_OPTIONS: Array<{ value: NonNullable<SoloAuthorableScene['mood']>; label: string }> = [
  { value: 'mystery', label: 'Mystery' },
  { value: 'alliance', label: 'Alliance' },
  { value: 'danger', label: 'Danger' },
  { value: 'triumph', label: 'Triumph' },
  { value: 'iron', label: 'Iron / Dark' },
];

const BG_SLOTS: Array<{ key: string; label: string; subtitle: string; defaultUrl: string }> = [
  { key: 'bg:lobby', label: 'Solo Play Lobby Backdrop', subtitle: 'Full-screen Solo Play background', defaultUrl: GENERATED_ART.soloIronReturnLobby },
  { key: 'bg:tavern', label: 'Tavern & Bar Interior', subtitle: 'Solo Tavern / Bilgewater Lounge', defaultUrl: GENERATED_ART.soloTavernHearth },
  ...SOLO_REGION_LIST.map((r) => ({
    key: `bg:${r.id}`,
    label: `${r.name} Story Backdrop`,
    subtitle: r.subtitle,
    defaultUrl: r.defaultBg,
  })),
];

function createEmptyChoice(index: number): SoloAuthorableChoice {
  return {
    id: `choice_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 5)}`,
    label: `Choice ${index + 1}`,
    sublabel: '',
    tone: 'teal',
  };
}

export const AdminStoryStudio: React.FC<AdminStoryStudioProps> = ({
  isOpen,
  initialTab = 'campaigns',
  campaigns,
  activeCampaignId,
  mergedNpcs,
  soloAssets,
  onSaveCampaign,
  onDeleteCampaign,
  onSaveNpc,
  onDeleteNpc,
  onSaveAsset,
  onDeleteAsset,
  onSelectActiveCampaign,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminStudioTab>(initialTab);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(activeCampaignId || 'iron_return');
  const [draftCampaign, setDraftCampaign] = useState<SoloCampaignDocument | null>(null);
  const [isCampaignDirty, setIsCampaignDirty] = useState(false);

  const [regionFilter, setRegionFilter] = useState<SoloRegionId | 'all'>('all');
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');
  const [expandedChoiceIdx, setExpandedChoiceIdx] = useState<number | null>(0);

  const [selectedNpcId, setSelectedNpcId] = useState<string>('');
  const [draftNpc, setDraftNpc] = useState<SoloNpcDocument | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      if (activeCampaignId) setSelectedCampaignId(activeCampaignId);
    }
  }, [isOpen, initialTab, activeCampaignId]);

  const selectedSourceCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || createDefaultIronReturnCampaign(),
    [campaigns, selectedCampaignId]
  );

  // Sync draft campaign when selected campaign changes
  useEffect(() => {
    if (!isOpen) return;
    const clone: SoloCampaignDocument = JSON.parse(JSON.stringify(selectedSourceCampaign));
    setDraftCampaign(clone);
    setIsCampaignDirty(false);
    const sceneKeys = Object.keys(clone.scenes || {});
    if (sceneKeys.length > 0 && !clone.scenes[selectedSceneId]) {
      setSelectedSceneId(clone.startSceneId && clone.scenes[clone.startSceneId] ? clone.startSceneId : sceneKeys[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCampaignId, isOpen]);

  const npcList = useMemo(
    () => Object.values(mergedNpcs).sort((a, b) => a.name.localeCompare(b.name)),
    [mergedNpcs]
  );

  useEffect(() => {
    if (!isOpen) return;
    const firstId = selectedNpcId && mergedNpcs[selectedNpcId] ? selectedNpcId : npcList[0]?.id || '';
    if (firstId && mergedNpcs[firstId]) {
      setSelectedNpcId(firstId);
      setDraftNpc(JSON.parse(JSON.stringify(mergedNpcs[firstId])));
    }
  }, [isOpen, selectedNpcId, mergedNpcs, npcList]);

  if (!isOpen) return null;

  const updateDraftCampaign = (updater: (prev: SoloCampaignDocument) => SoloCampaignDocument) => {
    setDraftCampaign((prev) => {
      if (!prev) return prev;
      setIsCampaignDirty(true);
      return updater(prev);
    });
  };

  const handleSaveDraftCampaign = async () => {
    if (!draftCampaign) return;
    setBusyKey('save_campaign');
    try {
      await onSaveCampaign({
        ...draftCampaign,
        updatedAt: new Date().toISOString(),
      });
      setIsCampaignDirty(false);
      onToast(`Saved campaign "${draftCampaign.title}" to Firestore!`);
    } catch (err: any) {
      onToast(err?.message || 'Could not save campaign.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateNewCampaign = async () => {
    const id = `camp_${Date.now()}`;
    const firstNodeId = `${id}_intro`;
    const firstNpcId = npcList[0]?.id || 'archivist_seren';
    const newCamp: SoloCampaignDocument = {
      id,
      title: 'Untitled Runeterra Saga',
      subtitle: 'Custom Admin Campaign',
      description: 'An original branching solo adventure authored in the Admin Story Studio.',
      published: false,
      isDefault: false,
      startRegionId: 'piltover',
      startSceneId: firstNodeId,
      regionEntryScenes: { piltover: firstNodeId },
      regionRevisitScenes: {},
      scenes: {
        [firstNodeId]: {
          id: firstNodeId,
          regionId: 'piltover',
          chapter: 1,
          title: 'Chapter I · Opening Encounter',
          locationLabel: 'Piltover · Brass Promenade',
          npcId: firstNpcId,
          mood: 'mystery',
          text: 'Write your opening scene narrative and NPC dialogue here. Add up to 6 branching player choices below.',
          choices: [
            {
              id: `${firstNodeId}_c1`,
              label: 'Accept the commission and investigate',
              sublabel: 'Begin the trail',
              tone: 'gold',
              reward: { xp: 25, goldGears: 15 },
              setFlags: { accepted_opening: true },
            },
            {
              id: `${firstNodeId}_c2`,
              label: 'Ask for more information first',
              sublabel: 'Press for details',
              tone: 'teal',
              skillCheck: { skillKey: 'charm', skillLabel: 'Charm', ability: 'cha', dc: 12 },
            },
          ],
        },
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setBusyKey('new_campaign');
    try {
      await onSaveCampaign(newCamp);
      setSelectedCampaignId(newCamp.id);
      setDraftCampaign(newCamp);
      setSelectedSceneId(firstNodeId);
      setIsCampaignDirty(false);
      onToast(`Created "${newCamp.title}"! Edit its nodes and publish when ready.`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to create campaign.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDuplicateCampaign = async () => {
    if (!draftCampaign) return;
    const id = `camp_${Date.now()}`;
    const copy: SoloCampaignDocument = {
      ...JSON.parse(JSON.stringify(draftCampaign)),
      id,
      title: `${draftCampaign.title} (Copy)`,
      isDefault: false,
      published: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setBusyKey('dup_campaign');
    try {
      await onSaveCampaign(copy);
      setSelectedCampaignId(copy.id);
      setDraftCampaign(copy);
      setIsCampaignDirty(false);
      onToast(`Duplicated campaign as "${copy.title}".`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to duplicate campaign.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteOrResetCampaign = async () => {
    if (!draftCampaign) return;
    setBusyKey('del_campaign');
    try {
      if (draftCampaign.id === 'iron_return') {
        await onDeleteCampaign('iron_return');
        const restored = createDefaultIronReturnCampaign();
        setDraftCampaign(restored);
        setIsCampaignDirty(false);
        onToast('Restored "The Iron Return: The 5 Runestones" to original default script.');
      } else {
        const delId = draftCampaign.id;
        await onDeleteCampaign(delId);
        setSelectedCampaignId('iron_return');
        onToast('Custom campaign deleted from Firestore.');
      }
    } catch (err: any) {
      onToast(err?.message || 'Failed to delete campaign.');
    } finally {
      setBusyKey(null);
    }
  };

  // --- NODE / SCENE HELPERS ---
  const allScenes = draftCampaign ? Object.values(draftCampaign.scenes || {}) : [];
  const filteredScenes = allScenes
    .filter((s) => regionFilter === 'all' || s.regionId === regionFilter)
    .sort((a, b) => a.chapter - b.chapter || a.title.localeCompare(b.title));

  const activeScene: SoloAuthorableScene | null =
    (draftCampaign && draftCampaign.scenes?.[selectedSceneId]) || filteredScenes[0] || allScenes[0] || null;

  const handleAddNode = () => {
    if (!draftCampaign) return;
    const targetRegion: SoloRegionId = regionFilter === 'all' ? 'piltover' : regionFilter;
    const regMeta = SOLO_REGIONS[targetRegion];
    const newId = `${targetRegion}_node_${Date.now().toString(36)}`;
    const newNode: SoloAuthorableScene = {
      id: newId,
      regionId: targetRegion,
      chapter: activeScene?.chapter || 1,
      title: `New ${regMeta.name} Encounter`,
      locationLabel: `${regMeta.name} · Custom Location`,
      npcId: activeScene?.npcId || npcList[0]?.id || 'archivist_seren',
      mood: 'mystery',
      text: 'Enter the dialogue script and narrative scene description here.',
      choices: [createEmptyChoice(0)],
    };
    updateDraftCampaign((prev) => ({
      ...prev,
      regionEntryScenes: prev.regionEntryScenes?.[targetRegion]
        ? prev.regionEntryScenes
        : { ...prev.regionEntryScenes, [targetRegion]: newId },
      scenes: { ...prev.scenes, [newId]: newNode },
    }));
    setSelectedSceneId(newId);
    setExpandedChoiceIdx(0);
  };

  const handleUpdateActiveScene = (patch: Partial<SoloAuthorableScene>) => {
    if (!activeScene) return;
    updateDraftCampaign((prev) => ({
      ...prev,
      scenes: {
        ...prev.scenes,
        [activeScene.id]: {
          ...prev.scenes[activeScene.id],
          ...patch,
        },
      },
    }));
  };

  const handleDeleteActiveScene = () => {
    if (!draftCampaign || !activeScene) return;
    const keys = Object.keys(draftCampaign.scenes);
    if (keys.length <= 1) {
      onToast('A campaign must keep at least 1 narrative node.');
      return;
    }
    const nextScenes = { ...draftCampaign.scenes };
    delete nextScenes[activeScene.id];
    const fallbackId = Object.keys(nextScenes)[0];
    updateDraftCampaign((prev) => ({
      ...prev,
      startSceneId: prev.startSceneId === activeScene.id ? fallbackId : prev.startSceneId,
      scenes: nextScenes,
    }));
    setSelectedSceneId(fallbackId);
  };

  const handleUpdateChoice = (idx: number, updater: (c: SoloAuthorableChoice) => SoloAuthorableChoice) => {
    if (!activeScene) return;
    const nextChoices = activeScene.choices.map((c, i) => (i === idx ? updater(c) : c));
    handleUpdateActiveScene({ choices: nextChoices });
  };

  const handleAddChoice = () => {
    if (!activeScene) return;
    if (activeScene.choices.length >= 6) {
      onToast('Maximum of 6 player choices per dialogue node reached.');
      return;
    }
    const nextIdx = activeScene.choices.length;
    handleUpdateActiveScene({
      choices: [...activeScene.choices, createEmptyChoice(nextIdx)],
    });
    setExpandedChoiceIdx(nextIdx);
  };

  const handleRemoveChoice = (idx: number) => {
    if (!activeScene) return;
    handleUpdateActiveScene({
      choices: activeScene.choices.filter((_, i) => i !== idx),
    });
    setExpandedChoiceIdx(null);
  };

  // --- NPC HELPERS ---
  const handleCreateNewNpc = () => {
    const id = `npc_custom_${Date.now().toString(36)}`;
    const newNpc: SoloNpcDocument = {
      id,
      name: 'New Runeterra NPC',
      title: 'Informant & Guide',
      role: 'Quest Giver',
      faction: 'Independent',
      regionId: 'piltover',
      sigil: '🎭',
      accentHex: '#0ac8b9',
      bio: 'Describe this character’s background, personality, and faction ties.',
      isCustom: true,
    };
    setSelectedNpcId(id);
    setDraftNpc(newNpc);
  };

  const handleUploadNpcPortrait = async (file: File) => {
    if (!draftNpc) return;
    setBusyKey('npc_upload');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 440, 0.8);
      setDraftNpc({ ...draftNpc, portraitUrl: dataUrl });
      onToast('Portrait ready! Click "Save NPC to Cloud" to publish.');
    } catch (err: any) {
      onToast(err?.message || 'Could not process portrait image.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveDraftNpc = async () => {
    if (!draftNpc || !draftNpc.name.trim()) {
      onToast('NPC name cannot be empty.');
      return;
    }
    setBusyKey('save_npc');
    try {
      await onSaveNpc(draftNpc);
      onToast(`Saved NPC "${draftNpc.name}" to Firestore!`);
    } catch (err: any) {
      onToast(err?.message || 'Could not save NPC.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteDraftNpc = async () => {
    if (!draftNpc) return;
    setBusyKey('del_npc');
    try {
      await onDeleteNpc(draftNpc.id);
      onToast(draftNpc.isCustom ? `Deleted custom NPC "${draftNpc.name}".` : `Reset "${draftNpc.name}" to default.`);
      setSelectedNpcId('');
    } catch (err: any) {
      onToast(err?.message || 'Could not delete NPC.');
    } finally {
      setBusyKey(null);
    }
  };

  // --- ARTWORK HELPERS ---
  const handleUploadBg = async (key: string, file: File) => {
    setBusyKey(key);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1024, 0.8);
      await onSaveAsset(key, { kind: 'background', dataUrl });
      onToast('Custom region artwork saved to Firestore!');
    } catch (err: any) {
      onToast(err?.message || 'Could not upload background.');
    } finally {
      setBusyKey(null);
    }
  };

  const enemyOptions = Object.values(SOLO_ENEMIES).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-[1380px] h-[94vh] bg-[#060f1c] border-2 border-[#c89b3c] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden">
        {/* TOP STUDIO HEADER */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#0a182b] via-[#131d2e] to-[#0a182b] border-b border-[#785a28]/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1f1608] border border-[#c89b3c] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-[#facc15]" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#0ac8b9]">
                100% Admin-Authored RPG Engine · Firestore Cloud Sync
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f0e6d2] truncate">
                Admin Story Creator &amp; Campaign Studio
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCampaignDirty && draftCampaign && (
              <button
                type="button"
                disabled={busyKey === 'save_campaign'}
                onClick={handleSaveDraftCampaign}
                className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.45)]"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{busyKey === 'save_campaign' ? 'Saving...' : 'Save Campaign Changes'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0d1d33] hover:bg-[#173052] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
              aria-label="Close Admin Story Studio"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-TAB STUDIO NAVIGATION */}
        <div className="px-4 sm:px-6 pt-2.5 pb-2.5 bg-[#040b15] border-b border-[#1e3550] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'campaigns', label: 'Campaign Manager', icon: BookOpen },
                { id: 'nodes', label: 'Chapters & Nodes (6-Choice Editor)', icon: GitBranch },
                { id: 'npcs', label: 'NPC Creator & Cast', icon: Users },
                { id: 'art', label: 'Region & Lobby Art', icon: ImageIcon },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#102845] border-[#0ac8b9] text-white shadow-[0_0_14px_rgba(10,200,185,0.22)]'
                      : 'bg-[#07111e] border-[#1e3550] text-[#a0b0c8] hover:text-white hover:border-[#c89b3c]/70'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#0ac8b9]' : 'text-[#c89b3c]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {draftCampaign && (tab === 'campaigns' || tab === 'nodes') && (
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-[#7e91ab]">Editing:</span>
              <select
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                className="bg-[#09182b] border border-[#c89b3c]/70 rounded-lg px-2.5 py-1.5 text-xs text-[#facc15] font-semibold focus:outline-none cursor-pointer max-w-[240px]"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#07111e] text-[#f0e6d2]">
                    {c.title} {c.published ? '(Live)' : '(Draft)'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* MAIN STUDIO WORKSPACE */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* =============================================================== */}
          {/* TAB 1: CAMPAIGN MANAGER                                         */}
          {/* =============================================================== */}
          {tab === 'campaigns' && draftCampaign && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Campaign List */}
              <div className="lg:col-span-4 space-y-3">
                <button
                  type="button"
                  disabled={busyKey === 'new_campaign'}
                  onClick={handleCreateNewCampaign}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#c89b3c] to-[#a87e28] hover:from-[#ddb252] hover:to-[#c89b3c] text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Campaign</span>
                </button>

                <div className="space-y-2">
                  {campaigns.map((camp) => {
                    const isSelected = camp.id === selectedCampaignId;
                    const nodeCount = Object.keys(camp.scenes || {}).length;
                    return (
                      <button
                        key={camp.id}
                        type="button"
                        onClick={() => setSelectedCampaignId(camp.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-[#102642] border-[#facc15] shadow-[0_0_18px_rgba(250,204,21,0.16)]'
                            : 'bg-[#07111e] border-[#1e3550] hover:border-[#c89b3c]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-display text-sm font-bold text-[#f0e6d2] leading-snug">
                            {camp.title}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                              camp.published
                                ? 'bg-emerald-950/90 border border-emerald-400/60 text-emerald-200'
                                : 'bg-amber-950/80 border border-amber-500/50 text-amber-200'
                            }`}
                          >
                            {camp.published ? 'PUBLISHED' : 'DRAFT'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#0ac8b9] flex items-center justify-between">
                          <span>{camp.subtitle}</span>
                          <span className="tabular-nums">{nodeCount} Nodes</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Campaign Details Editor */}
              <div className="lg:col-span-8 bg-[#07111e] border border-[#1e3550] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-[#c89b3c]">
                      Campaign Configuration · ID: {draftCampaign.id}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#f0e6d2]">{draftCampaign.title}</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveCampaign(draftCampaign.id);
                        onToast(`Switched active preview to "${draftCampaign.title}".`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0d243d] hover:bg-[#143459] border border-[#0ac8b9]/70 text-xs font-semibold text-[#0ac8b9] cursor-pointer"
                    >
                      Play / Preview Now
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateCampaign}
                      className="px-3 py-1.5 rounded-lg bg-[#0c1829] hover:bg-[#152842] border border-[#1e3550] text-xs font-semibold text-[#f0e6d2] flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteOrResetCampaign}
                      className="px-3 py-1.5 rounded-lg bg-rose-950/75 hover:bg-rose-900 border border-rose-500/60 text-xs font-semibold text-rose-200 flex items-center gap-1 cursor-pointer"
                    >
                      {draftCampaign.id === 'iron_return' ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Default</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Campaign Title</label>
                    <input
                      type="text"
                      value={draftCampaign.title}
                      onChange={(e) => updateDraftCampaign((p) => ({ ...p, title: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-[#f0e6d2] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Subtitle / Saga Tag</label>
                    <input
                      type="text"
                      value={draftCampaign.subtitle}
                      onChange={(e) => updateDraftCampaign((p) => ({ ...p, subtitle: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-[#f0e6d2] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Campaign Synopsis</label>
                  <textarea
                    rows={3}
                    value={draftCampaign.description}
                    onChange={(e) => updateDraftCampaign((p) => ({ ...p, description: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-[#f0e6d2] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Starting Region</label>
                    <select
                      value={draftCampaign.startRegionId}
                      onChange={(e) =>
                        updateDraftCampaign((p) => ({ ...p, startRegionId: e.target.value as SoloRegionId }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2] focus:outline-none"
                    >
                      {SOLO_REGION_LIST.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Opening Node</label>
                    <select
                      value={draftCampaign.startSceneId}
                      onChange={(e) => updateDraftCampaign((p) => ({ ...p, startSceneId: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2] focus:outline-none"
                    >
                      {allScenes.map((s) => (
                        <option key={s.id} value={s.id}>
                          [Ch.{s.chapter}] {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#a0b0c8] mb-1">Player Visibility</label>
                    <button
                      type="button"
                      onClick={() => updateDraftCampaign((p) => ({ ...p, published: !p.published }))}
                      className={`w-full px-3 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                        draftCampaign.published
                          ? 'bg-emerald-950/75 border-emerald-400 text-emerald-200'
                          : 'bg-amber-950/60 border-amber-500/70 text-amber-200'
                      }`}
                    >
                      {draftCampaign.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      <span>{draftCampaign.published ? 'Published to Players' : 'Draft (Admin Only)'}</span>
                    </button>
                  </div>
                </div>

                {/* Regional Entry Node Map Overview */}
                <div className="pt-2 border-t border-[#1e3550]">
                  <div className="text-[11px] font-mono uppercase text-[#c89b3c] mb-2">
                    World Map Region Entry Nodes (Where players land when traveling to a region)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SOLO_REGION_LIST.map((reg) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between gap-2 bg-[#040b14] border border-[#1e3550] rounded-lg px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-[#f0e6d2] truncate">{reg.name}</span>
                        <select
                          value={draftCampaign.regionEntryScenes?.[reg.id] || ''}
                          onChange={(e) =>
                            updateDraftCampaign((p) => ({
                              ...p,
                              regionEntryScenes: {
                                ...(p.regionEntryScenes || {}),
                                [reg.id]: e.target.value || undefined,
                              },
                            }))
                          }
                          className="bg-[#091526] border border-[#1e3550] rounded px-2 py-1 text-[11px] text-[#0ac8b9] max-w-[190px] focus:outline-none"
                        >
                          <option value="">(Use Start Node)</option>
                          {allScenes.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1e3550]">
                  <button
                    type="button"
                    onClick={() => setTab('nodes')}
                    className="px-4 py-2 rounded-lg bg-[#0d243d] hover:bg-[#143459] border border-[#0ac8b9] text-xs font-display font-bold uppercase tracking-wider text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <GitBranch className="w-4 h-4 text-[#0ac8b9]" />
                    <span>Open Chapter &amp; Node Editor ({allScenes.length} Nodes)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === 'save_campaign'}
                    onClick={handleSaveDraftCampaign}
                    className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a87e28] text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{busyKey === 'save_campaign' ? 'Saving...' : 'Save Campaign to Cloud'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: CHAPTERS, NODES & 6-CHOICE CONSEQUENCE MATRIX EDITOR     */}
          {/* =============================================================== */}
          {tab === 'nodes' && draftCampaign && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Sidebar: Node Tree & Region Filter */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex gap-2">
                  <select
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value as SoloRegionId | 'all')}
                    className="flex-1 bg-[#07111e] border border-[#1e3550] rounded-lg px-2.5 py-2 text-xs text-[#f0e6d2] focus:outline-none"
                  >
                    <option value="all">All {SOLO_REGION_LIST.length} Map Regions ({allScenes.length})</option>
                    {SOLO_REGION_LIST.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({allScenes.filter((s) => s.regionId === r.id).length})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddNode}
                    className="px-3 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#ddb252] text-[#010a13] text-xs font-display font-bold uppercase flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Node</span>
                  </button>
                </div>

                <div className="space-y-1.5 max-h-[68vh] overflow-y-auto pr-1">
                  {filteredScenes.map((scene) => {
                    const isSelected = activeScene?.id === scene.id;
                    const reg = SOLO_REGIONS[scene.regionId];
                    const isEntry = draftCampaign.regionEntryScenes?.[scene.regionId] === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => {
                          setSelectedSceneId(scene.id);
                          setExpandedChoiceIdx(0);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#102642] border-[#0ac8b9]'
                            : 'bg-[#07111e] border-[#1e3550] hover:border-[#c89b3c]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="text-[#0ac8b9]">
                            Ch.{scene.chapter} · {reg?.name || scene.regionId}
                          </span>
                          <span className="text-[#a0b0c8] tabular-nums">{scene.choices.length}/6 Choices</span>
                        </div>
                        <div className="text-xs font-bold text-[#f0e6d2] mt-0.5 truncate">{scene.title}</div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="text-[10px] font-mono text-[#7e91ab] truncate">
                            NPC: {mergedNpcs[scene.npcId]?.name || scene.npcId}
                          </span>
                          {isEntry && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/50 text-[9px] font-mono text-amber-200">
                              Entry
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Pane: Active Node Script & 6-Choice Consequence Matrix */}
              {activeScene && (
                <div className="lg:col-span-8 space-y-4">
                  <div className="bg-[#07111e] border border-[#1e3550] rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-3">
                      <div>
                        <div className="text-[10px] font-mono text-[#7e91ab]">Node ID: {activeScene.id}</div>
                        <h3 className="font-display text-base sm:text-lg font-bold text-[#facc15]">
                          {activeScene.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftCampaign((p) => ({
                              ...p,
                              regionEntryScenes: {
                                ...(p.regionEntryScenes || {}),
                                [activeScene.regionId]: activeScene.id,
                              },
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold flex items-center gap-1 cursor-pointer ${
                            draftCampaign.regionEntryScenes?.[activeScene.regionId] === activeScene.id
                              ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                              : 'bg-[#040b14] border-[#1e3550] text-[#a0b0c8] hover:border-[#c89b3c]'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          <span>
                            {draftCampaign.regionEntryScenes?.[activeScene.regionId] === activeScene.id
                              ? 'Region Entry Node'
                              : 'Set as Region Entry'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteActiveScene}
                          className="p-1.5 rounded-lg bg-rose-950/75 hover:bg-rose-900 border border-rose-500/60 text-rose-200 cursor-pointer"
                          title="Delete this narrative node"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Scene Title</label>
                        <input
                          type="text"
                          value={activeScene.title}
                          onChange={(e) => handleUpdateActiveScene({ title: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2] focus:outline-none focus:border-[#0ac8b9]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Chapter #</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={activeScene.chapter}
                          onChange={(e) =>
                            handleUpdateActiveScene({ chapter: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2] tabular-nums focus:outline-none focus:border-[#0ac8b9]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">World Map Region</label>
                        <select
                          value={activeScene.regionId}
                          onChange={(e) =>
                            handleUpdateActiveScene({ regionId: e.target.value as SoloRegionId })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2] focus:outline-none"
                        >
                          {SOLO_REGION_LIST.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Speaking NPC</label>
                        <select
                          value={activeScene.npcId}
                          onChange={(e) => handleUpdateActiveScene({ npcId: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2] focus:outline-none"
                        >
                          {npcList.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.name} ({n.faction})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Scene Mood</label>
                        <select
                          value={activeScene.mood || 'mystery'}
                          onChange={(e) =>
                            handleUpdateActiveScene({
                              mood: e.target.value as SoloAuthorableScene['mood'],
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2] focus:outline-none"
                        >
                          {MOOD_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                        Location Plate Label
                      </label>
                      <input
                        type="text"
                        value={activeScene.locationLabel}
                        onChange={(e) => handleUpdateActiveScene({ locationLabel: e.target.value })}
                        placeholder="e.g., Piltover Academy · Restricted Archive"
                        className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2] focus:outline-none focus:border-[#0ac8b9]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                        Admin-Authored Dialogue Script &amp; Narrative Text
                      </label>
                      <textarea
                        rows={5}
                        value={activeScene.text}
                        onChange={(e) => handleUpdateActiveScene({ text: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#030812] border border-[#c89b3c]/55 focus:border-[#facc15] text-sm text-[#e8eef7] leading-relaxed focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* UP TO 6 PLAYER DIALOGUE CHOICES & CONSEQUENCE MATRIX */}
                  <div className="bg-[#07111e] border border-[#c89b3c]/55 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm sm:text-base font-bold text-[#f0e6d2] flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#0ac8b9]" />
                          <span>Player Dialogue Choices &amp; Consequence Matrix</span>
                          <span className="text-xs font-mono text-[#facc15] tabular-nums">
                            ({activeScene.choices.length} / 6)
                          </span>
                        </h4>
                        <p className="text-[11px] text-[#7e91ab]">
                          Attach skill checks, minimum attributes, gold/item requirements, rewards, HP/Mana changes, trust, battles, and branching node routes.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={activeScene.choices.length >= 6}
                        onClick={handleAddChoice}
                        className="px-3 py-2 rounded-lg bg-[#102845] hover:bg-[#173963] disabled:opacity-40 border border-[#0ac8b9] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Choice ({activeScene.choices.length}/6)</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {activeScene.choices.map((choice, idx) => {
                        const isOpenChoice = expandedChoiceIdx === idx;
                        return (
                          <div
                            key={choice.id}
                            className="bg-[#040b14] border border-[#1e3550] rounded-xl overflow-hidden"
                          >
                            {/* Choice Header Bar */}
                            <div className="px-3.5 py-2.5 bg-[#091526] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setExpandedChoiceIdx(isOpenChoice ? null : idx)}
                                className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                              >
                                <span className="w-6 h-6 rounded-md bg-[#102642] border border-[#c89b3c]/70 text-[11px] font-mono font-bold text-[#facc15] flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="text-xs font-bold text-[#f0e6d2] truncate">
                                  {choice.label || '(Untitled Choice)'}
                                </span>
                                {choice.skillCheck && (
                                  <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/40 text-[10px] font-mono text-cyan-200 shrink-0">
                                    {choice.skillCheck.skillLabel} DC {choice.skillCheck.dc}
                                  </span>
                                )}
                                {choice.triggerBattleId && (
                                  <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/50 text-[10px] font-mono text-rose-200 shrink-0">
                                    Battle
                                  </span>
                                )}
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setExpandedChoiceIdx(isOpenChoice ? null : idx)}
                                  className="p-1 text-[#a0b0c8] hover:text-white cursor-pointer"
                                >
                                  {isOpenChoice ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveChoice(idx)}
                                  className="p-1 text-rose-300 hover:text-rose-100 cursor-pointer"
                                  title="Delete choice"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Expanded Choice Editor */}
                            {isOpenChoice && (
                              <div className="p-3.5 space-y-4 text-xs">
                                {/* Basic Text & Tone */}
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                  <div className="sm:col-span-6">
                                    <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                                      Choice Button Text
                                    </label>
                                    <input
                                      type="text"
                                      value={choice.label}
                                      onChange={(e) =>
                                        handleUpdateChoice(idx, (c) => ({ ...c, label: e.target.value }))
                                      }
                                      className="w-full px-2.5 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                    />
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                                      Sublabel / Hint
                                    </label>
                                    <input
                                      type="text"
                                      value={choice.sublabel || ''}
                                      onChange={(e) =>
                                        handleUpdateChoice(idx, (c) => ({ ...c, sublabel: e.target.value }))
                                      }
                                      placeholder="Optional hint below label"
                                      className="w-full px-2.5 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                                      Button Style
                                    </label>
                                    <select
                                      value={choice.tone || 'teal'}
                                      onChange={(e) =>
                                        handleUpdateChoice(idx, (c) => ({
                                          ...c,
                                          tone: e.target.value as SoloAuthorableChoice['tone'],
                                        }))
                                      }
                                      className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                    >
                                      {TONE_OPTIONS.map((t) => (
                                        <option key={t.value} value={t.value}>
                                          {t.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>

                                {/* REQUIREMENTS SECTION */}
                                <div className="bg-[#07111e] border border-[#1e3550] rounded-lg p-3 space-y-2.5">
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
                                    <Shield className="w-3.5 h-3.5" />
                                    <span>Requirements (Optional)</span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Skill Check (d20)
                                      </label>
                                      <select
                                        value={choice.skillCheck?.skillKey || ''}
                                        onChange={(e) => {
                                          const key = e.target.value;
                                          if (!key) {
                                            handleUpdateChoice(idx, (c) => ({ ...c, skillCheck: undefined }));
                                            return;
                                          }
                                          const sk = SOLO_SKILL_OPTIONS.find((s) => s.key === key);
                                          if (sk) {
                                            handleUpdateChoice(idx, (c) => ({
                                              ...c,
                                              skillCheck: {
                                                skillKey: sk.key,
                                                skillLabel: sk.label,
                                                ability: sk.ability,
                                                dc: c.skillCheck?.dc || 12,
                                              },
                                            }));
                                          }
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      >
                                        <option value="">None (Auto-Pass)</option>
                                        {SOLO_SKILL_OPTIONS.map((sk) => (
                                          <option key={sk.key} value={sk.key}>
                                            {sk.label} ({sk.ability.toUpperCase()})
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">Check DC</label>
                                      <input
                                        type="number"
                                        min={5}
                                        max={25}
                                        disabled={!choice.skillCheck}
                                        value={choice.skillCheck?.dc || 12}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) =>
                                            c.skillCheck
                                              ? {
                                                  ...c,
                                                  skillCheck: {
                                                    ...c.skillCheck,
                                                    dc: Math.max(1, Number(e.target.value) || 12),
                                                  },
                                                }
                                              : c
                                          )
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] disabled:opacity-40 border border-[#1e3550] text-[#f0e6d2] tabular-nums"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Min Attribute
                                      </label>
                                      <div className="flex gap-1">
                                        <select
                                          value={choice.requireMinAttribute?.ability || ''}
                                          onChange={(e) => {
                                            const ab = e.target.value as keyof StatScores | '';
                                            handleUpdateChoice(idx, (c) => ({
                                              ...c,
                                              requireMinAttribute: ab
                                                ? { ability: ab, min: c.requireMinAttribute?.min || 13 }
                                                : undefined,
                                            }));
                                          }}
                                          className="flex-1 px-1.5 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                        >
                                          <option value="">None</option>
                                          {ABILITY_OPTIONS.map((a) => (
                                            <option key={a.key} value={a.key}>
                                              {a.label}
                                            </option>
                                          ))}
                                        </select>
                                        <input
                                          type="number"
                                          min={8}
                                          max={24}
                                          disabled={!choice.requireMinAttribute}
                                          value={choice.requireMinAttribute?.min || 13}
                                          onChange={(e) =>
                                            handleUpdateChoice(idx, (c) =>
                                              c.requireMinAttribute
                                                ? {
                                                    ...c,
                                                    requireMinAttribute: {
                                                      ...c.requireMinAttribute,
                                                      min: Number(e.target.value) || 13,
                                                    },
                                                  }
                                                : c
                                            )
                                          }
                                          className="w-14 px-1.5 py-1.5 rounded bg-[#02070f] disabled:opacity-40 border border-[#1e3550] text-[#f0e6d2] tabular-nums"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Require Gold (GG)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={choice.requireGold || 0}
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            requireGold: v > 0 ? v : undefined,
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2] tabular-nums"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Require Inventory Item
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.requireItem || ''}
                                        placeholder="Exact item name"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            requireItem: e.target.value.trim() ? e.target.value : undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Require Story Flag
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.requireFlag || ''}
                                        placeholder="e.g., bribed_guard"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            requireFlag: e.target.value.trim() ? e.target.value.trim() : undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Hide If Flag Active
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.forbidFlag || ''}
                                        placeholder="e.g., quest_done"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            forbidFlag: e.target.value.trim() ? e.target.value.trim() : undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* CONSEQUENCE MATRIX SECTION */}
                                <div className="bg-[#07111e] border border-[#c89b3c]/40 rounded-lg p-3 space-y-2.5">
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                                    <Swords className="w-3.5 h-3.5" />
                                    <span>Outcomes &amp; Consequence Matrix</span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Next Node (Success)
                                      </label>
                                      <select
                                        value={choice.nextSceneId || ''}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            nextSceneId: e.target.value || undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      >
                                        <option value="">(Stay on Current Node)</option>
                                        {allScenes.map((s) => (
                                          <option key={s.id} value={s.id}>
                                            [Ch.{s.chapter}] {s.title}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Fail Node (If Check Fails)
                                      </label>
                                      <select
                                        value={choice.failSceneId || ''}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            failSceneId: e.target.value || undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      >
                                        <option value="">(Use Next Node / Stay)</option>
                                        {allScenes.map((s) => (
                                          <option key={s.id} value={s.id}>
                                            [Ch.{s.chapter}] {s.title}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Travel to Region
                                      </label>
                                      <select
                                        value={choice.travelToRegion || ''}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            travelToRegion: (e.target.value as SoloRegionId) || undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      >
                                        <option value="">No Region Travel</option>
                                        {SOLO_REGION_LIST.map((r) => (
                                          <option key={r.id} value={r.id}>
                                            {r.name}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Trigger Battle Arena
                                      </label>
                                      <select
                                        value={choice.triggerBattleId || ''}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            triggerBattleId: e.target.value || undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-rose-200"
                                      >
                                        <option value="">No Combat Trigger</option>
                                        {enemyOptions.map((en) => (
                                          <option key={en.id} value={en.id}>
                                            {en.name} (HP {en.hp})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">Gold (+/-)</label>
                                      <input
                                        type="number"
                                        value={choice.reward?.goldGears || 0}
                                        onChange={(e) => {
                                          const v = Number(e.target.value) || 0;
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: { ...(c.reward || {}), goldGears: v !== 0 ? v : undefined },
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#facc15] tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">Char XP</label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={choice.reward?.xp || 0}
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: { ...(c.reward || {}), xp: v > 0 ? v : undefined },
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-amber-200 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">BP XP</label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={choice.reward?.bpXp || 0}
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: { ...(c.reward || {}), bpXp: v > 0 ? v : undefined },
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-cyan-200 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">Heal HP</label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={choice.reward?.healHp || 0}
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: { ...(c.reward || {}), healHp: v > 0 ? v : undefined },
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-emerald-300 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">Damage HP</label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={choice.reward?.damageHp || 0}
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: { ...(c.reward || {}), damageHp: v > 0 ? v : undefined },
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-rose-300 tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        NPC Trust (+/-)
                                      </label>
                                      <input
                                        type="number"
                                        min={-3}
                                        max={5}
                                        value={choice.trustDelta?.[activeScene.npcId] || 0}
                                        onChange={(e) => {
                                          const v = Number(e.target.value) || 0;
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            trustDelta:
                                              v !== 0 ? { ...(c.trustDelta || {}), [activeScene.npcId]: v } : undefined,
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-purple-200 tabular-nums"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Grant Item to Inventory
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.reward?.itemName || ''}
                                        placeholder="e.g., Vault Passkey"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: {
                                              ...(c.reward || {}),
                                              itemName: e.target.value.trim() ? e.target.value : undefined,
                                            },
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Remove Item from Inventory
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.reward?.removeItemName || ''}
                                        placeholder="Item consumed"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            reward: {
                                              ...(c.reward || {}),
                                              removeItemName: e.target.value.trim() ? e.target.value : undefined,
                                            },
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#7e91ab] mb-1">
                                        Set Story Flag (on Success)
                                      </label>
                                      <input
                                        type="text"
                                        value={Object.keys(choice.setFlags || {})[0] || ''}
                                        placeholder="e.g., allied_with_nyx"
                                        onChange={(e) => {
                                          const flag = e.target.value.trim();
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            setFlags: flag ? { [flag]: true } : undefined,
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                  </div>

                                  {/* Open-World War Effort & Ally Recruitment Consequence Row */}
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-[#1e3550]/60">
                                    <div>
                                      <label className="block text-[10px] font-mono text-emerald-300 mb-1">
                                        Recruit Finale War Ally
                                      </label>
                                      <select
                                        value={choice.recruitAllyId || ''}
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            recruitAllyId: e.target.value || undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-emerald-200"
                                      >
                                        <option value="">None</option>
                                        {SOLO_ALLY_ROSTER.map((ally) => (
                                          <option key={ally.npcId} value={ally.npcId}>
                                            {ally.name} ({ally.factionName})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-[#facc15] mb-1">
                                        War Readiness Delta (+/-)
                                      </label>
                                      <input
                                        type="number"
                                        min={-25}
                                        max={50}
                                        value={choice.warReadinessDelta || 0}
                                        onChange={(e) => {
                                          const v = Number(e.target.value) || 0;
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            warReadinessDelta: v !== 0 ? v : undefined,
                                          }));
                                        }}
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#facc15] tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-mono text-cyan-300 mb-1">
                                        Complete Side Quest ID
                                      </label>
                                      <input
                                        type="text"
                                        value={choice.completeSideQuestId || ''}
                                        placeholder="e.g., sq_zaun_smugglers"
                                        onChange={(e) =>
                                          handleUpdateChoice(idx, (c) => ({
                                            ...c,
                                            completeSideQuestId: e.target.value.trim() ? e.target.value.trim() : undefined,
                                          }))
                                        }
                                        className="w-full px-2 py-1.5 rounded bg-[#02070f] border border-[#1e3550] text-[#f0e6d2]"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        disabled={busyKey === 'save_campaign'}
                        onClick={handleSaveDraftCampaign}
                        className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-display text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{busyKey === 'save_campaign' ? 'Saving...' : 'Save Node & Campaign to Firestore'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: NPC CREATOR & CAST DIRECTORY                             */}
          {/* =============================================================== */}
          {tab === 'npcs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Cast Directory Sidebar */}
              <div className="lg:col-span-4 space-y-3">
                <button
                  type="button"
                  onClick={handleCreateNewNpc}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#c89b3c] to-[#a87e28] hover:from-[#ddb252] hover:to-[#c89b3c] text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Custom NPC</span>
                </button>

                <div className="space-y-1.5 max-h-[66vh] overflow-y-auto pr-1">
                  {npcList.map((npc) => {
                    const isSelected = draftNpc?.id === npc.id;
                    return (
                      <button
                        key={npc.id}
                        type="button"
                        onClick={() => {
                          setSelectedNpcId(npc.id);
                          setDraftNpc(JSON.parse(JSON.stringify(npc)));
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#102642] border-[#facc15]'
                            : 'bg-[#07111e] border-[#1e3550] hover:border-[#c89b3c]/70'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-lg overflow-hidden border-2 bg-[#040b14] shrink-0 flex items-center justify-center"
                          style={{ borderColor: npc.accentHex || '#c89b3c' }}
                        >
                          {npc.portraitUrl ? (
                            <img src={npc.portraitUrl} alt={npc.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xl">{npc.sigil}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#f0e6d2] truncate">{npc.name}</div>
                          <div className="text-[10px] font-mono text-[#0ac8b9] truncate">{npc.title}</div>
                          <div className="text-[10px] text-[#7e91ab] truncate">
                            {npc.faction} · {SOLO_REGIONS[npc.regionId]?.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* NPC Profile & Portrait Uploader */}
              {draftNpc && (
                <div className="lg:col-span-8 bg-[#07111e] border border-[#1e3550] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start gap-4 border-b border-[#1e3550] pb-4">
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <div
                        className="w-28 h-28 rounded-xl overflow-hidden border-2 bg-[#040b14] flex items-center justify-center solo-portrait-glow"
                        style={{ borderColor: draftNpc.accentHex || '#c89b3c' }}
                      >
                        {draftNpc.portraitUrl ? (
                          <img src={draftNpc.portraitUrl} alt={draftNpc.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-5xl">{draftNpc.sigil}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="px-2.5 py-1.5 rounded-lg bg-[#0d243d] hover:bg-[#143459] border border-[#0ac8b9] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3 h-3 text-[#0ac8b9]" />
                          <span>{busyKey === 'npc_upload' ? 'Loading...' : 'Upload Portrait'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadNpcPortrait(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {draftNpc.portraitUrl && (
                          <button
                            type="button"
                            onClick={() => setDraftNpc({ ...draftNpc, portraitUrl: '' })}
                            className="p-1.5 rounded-lg bg-rose-950/70 border border-rose-500/50 text-rose-200 cursor-pointer"
                            title="Clear portrait"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">NPC Name</label>
                          <input
                            type="text"
                            value={draftNpc.name}
                            onChange={(e) => setDraftNpc({ ...draftNpc, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Title</label>
                          <input
                            type="text"
                            value={draftNpc.title}
                            onChange={(e) => setDraftNpc({ ...draftNpc, title: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Role</label>
                          <input
                            type="text"
                            value={draftNpc.role}
                            onChange={(e) => setDraftNpc({ ...draftNpc, role: e.target.value })}
                            placeholder="e.g., Merchant, Rival, Ally"
                            className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Faction</label>
                          <input
                            type="text"
                            value={draftNpc.faction}
                            onChange={(e) => setDraftNpc({ ...draftNpc, faction: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Home Region</label>
                          <select
                            value={draftNpc.regionId}
                            onChange={(e) =>
                              setDraftNpc({ ...draftNpc, regionId: e.target.value as SoloRegionId })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                          >
                            {SOLO_REGION_LIST.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Fallback Sigil</label>
                      <input
                        type="text"
                        value={draftNpc.sigil}
                        onChange={(e) => setDraftNpc({ ...draftNpc, sigil: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">Frame Accent</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draftNpc.accentHex || '#c89b3c'}
                          onChange={(e) => setDraftNpc({ ...draftNpc, accentHex: e.target.value })}
                          className="w-10 h-9 rounded bg-transparent border border-[#1e3550] cursor-pointer"
                        />
                        <span className="text-xs font-mono text-[#a0b0c8]">{draftNpc.accentHex}</span>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                        Bio &amp; Character Notes
                      </label>
                      <textarea
                        rows={2}
                        value={draftNpc.bio}
                        onChange={(e) => setDraftNpc({ ...draftNpc, bio: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#030812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1e3550]">
                    <button
                      type="button"
                      disabled={busyKey === 'del_npc'}
                      onClick={handleDeleteDraftNpc}
                      className="px-3.5 py-2 rounded-lg bg-rose-950/75 hover:bg-rose-900 border border-rose-500/60 text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{draftNpc.isCustom ? 'Delete Custom NPC' : 'Reset to Default'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyKey === 'save_npc'}
                      onClick={handleSaveDraftNpc}
                      className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a87e28] text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{busyKey === 'save_npc' ? 'Saving...' : 'Save NPC to Cloud'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: REGION & LOBBY ARTWORK UPLOADER                          */}
          {/* =============================================================== */}
          {tab === 'art' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BG_SLOTS.map((slot) => {
                const custom = soloAssets[slot.key];
                const previewUrl = custom?.dataUrl || slot.defaultUrl;
                const isBusy = busyKey === slot.key;
                return (
                  <div
                    key={slot.key}
                    className="bg-[#07111e] border border-[#1e3550] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative h-36 bg-[#020812]">
                      <img src={previewUrl} alt={slot.label} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#040b14] via-transparent to-transparent" />
                      {custom?.dataUrl && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/70 text-[10px] font-mono text-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Cloud Custom
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="font-display text-sm font-bold text-[#f0e6d2]">{slot.label}</div>
                        <div className="text-[11px] text-[#7e91ab]">{slot.subtitle}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex-1 py-2 px-3 rounded-lg bg-[#102642] hover:bg-[#17365e] border border-[#0ac8b9]/70 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#0ac8b9]" />
                          <span>{isBusy ? 'Saving...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={isBusy}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadBg(slot.key, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {custom?.dataUrl && (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteAsset(slot.key);
                              onToast(`Restored default artwork for ${slot.label}.`);
                            }}
                            className="p-2 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-rose-200 cursor-pointer"
                            title="Reset to default artwork"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
