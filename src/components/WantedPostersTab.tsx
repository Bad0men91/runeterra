import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Edit3,
  Eye,
  Plus,
  Shield,
  Skull,
  Star,
  Swords,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { GENERATED_ART } from '../data/visualAssets';
import {
  INITIAL_NPC_WANTED_POSTERS,
  INITIAL_REGIONAL_HEAT,
  getHeatTier,
  getWantedTierLabel,
  rollBountyHunterAmbush,
} from '../data/campaignSystemsData';
import { RegionalHeatState, WantedPoster } from '../types';
import { compressImageFileToDataUrl } from '../utils/imageUpload';

const WANTED_POSTER_TEMPLATE_URL =
  '/assets/aistudio/Gemini_Generated_Image_a6ajjoa6ajjoa6aj_a75d83a7.png';

const REGION_OPTIONS = [
  'Piltover',
  'Demacia',
  'Bilgewater',
  'Zaun',
  'Noxus',
  'Ionia',
  'Freljord',
  'Shurima',
];

const AUTHORITY_BY_REGION: Record<string, string> = {
  Piltover: 'Piltover Enforcers',
  Demacia: 'Order of Mageseekers',
  Bilgewater: 'Bilgewater Bounty Syndicate',
  Zaun: 'Chem-Baron Syndicate',
  Noxus: 'Trifarian Legion',
  Ionia: 'Order of Shadow',
  Freljord: 'Frostguard Watch',
  Shurima: 'Sun-Disc Wardens',
};

const DEFAULT_FALLBACK_PORTRAIT_BY_REGION: Record<string, string> = {
  Piltover: GENERATED_ART.zaunSump,
  Zaun: GENERATED_ART.zaunSump,
  Bilgewater: GENERATED_ART.bilgewaterBlackMarket,
  Demacia: GENERATED_ART.runeterraTrophyHall,
  Noxus: GENERATED_ART.ornnMasterworkForge,
  Freljord: GENERATED_ART.freljordFrostlands,
  Ionia: GENERATED_ART.sunlitPlains,
  Shurima: GENERATED_ART.sunlitPlains,
};

export const WantedPostersTab: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    characters,
    itemImages,
    saveItemImage,
    deleteItemImage,
    dmUnlocked,
    setActiveSection,
    showToast,
    triggerBurst,
  } = useCampaign();

  const [filterScope, setFilterScope] = useState<'all' | 'party' | 'npc'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [incidentDraftMap, setIncidentDraftMap] = useState<Record<string, string>>({});

  // Full Warrant Inspection Modal
  const [inspectPoster, setInspectPoster] = useState<WantedPoster | null>(null);

  // Admin Full Create / Edit Poster Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPosterId, setEditingPosterId] = useState<string | null>(null);
  const [editTargetType, setEditTargetType] = useState<'npc' | 'character'>('npc');
  const [editCharacterId, setEditCharacterId] = useState<string | undefined>(undefined);
  const [editName, setEditName] = useState('');
  const [editAlias, setEditAlias] = useState('');
  const [editRegion, setEditRegion] = useState('Piltover');
  const [editAuthority, setEditAuthority] = useState('Piltover Enforcers');
  const [editBounty, setEditBounty] = useState<number>(1000);
  const [editStars, setEditStars] = useState<number>(3);
  const [editStatus, setEditStatus] = useState<'active' | 'captured' | 'cleared'>('active');
  const [editCrimesText, setEditCrimesText] = useState('');
  const [editAssociates, setEditAssociates] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPortraitUrl, setEditPortraitUrl] = useState<string | undefined>(undefined);
  const [pendingPortraitDataUrl, setPendingPortraitDataUrl] = useState<string | null>(null);
  const [removeCustomPortraitFlag, setRemoveCustomPortraitFlag] = useState(false);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  const regionalHeat: Record<string, RegionalHeatState> = useMemo(() => {
    return {
      ...INITIAL_REGIONAL_HEAT,
      ...(campaign.regionalHeat || {}),
    };
  }, [campaign.regionalHeat]);

  const storedPosters: WantedPoster[] = useMemo(() => {
    if (Array.isArray(campaign.wantedPosters) && campaign.wantedPosters.length > 0) {
      return campaign.wantedPosters;
    }
    return INITIAL_NPC_WANTED_POSTERS;
  }, [campaign.wantedPosters]);

  const partyPosters: WantedPoster[] = useMemo(() => {
    return characters.map((char) => {
      const existing = storedPosters.find(
        (p) => p.targetType === 'character' && p.characterId === char.id
      );
      if (existing) {
        return {
          ...existing,
          name: existing.name || char.name,
          portrait: char.portrait || existing.portrait,
        };
      }
      return {
        id: `wanted-char-${char.id}`,
        targetType: 'character',
        characterId: char.id,
        name: char.name,
        alias: char.equippedTitle || char.className || 'Adventurer',
        region: 'Piltover',
        issuingAuthority: 'Piltover Enforcers',
        bountyGold: 0,
        wantedStars: 0,
        crimes: [],
        status: 'cleared',
        portrait: char.portrait,
        associates: 'Adventuring Vanguard',
        notes: 'No active warrant posted yet.',
        updatedAt: new Date().toISOString(),
      };
    });
  }, [characters, storedPosters]);

  const npcPosters = useMemo(
    () => storedPosters.filter((p) => p.targetType === 'npc'),
    [storedPosters]
  );

  // Resolve portrait prioritizing cloud-saved itemImages['wanted:<id>'] so Admin uploads persist forever
  const resolvePosterPortrait = (poster: WantedPoster): string | undefined => {
    const cloudImg = itemImages?.[`wanted:${poster.id}`];
    if (cloudImg) return cloudImg;
    if (poster.portrait) return poster.portrait;
    if (poster.targetType === 'character' && poster.characterId) {
      const ch = characters.find((c) => c.id === poster.characterId);
      if (ch?.portrait) return ch.portrait;
    }
    return undefined;
  };

  const upsertPoster = async (updatedPoster: WantedPoster) => {
    const base = [...storedPosters];
    const idx = base.findIndex(
      (p) =>
        p.id === updatedPoster.id ||
        (updatedPoster.targetType === 'character' && p.characterId === updatedPoster.characterId)
    );
    if (idx >= 0) {
      base[idx] = { ...updatedPoster, updatedAt: new Date().toISOString() };
    } else {
      base.unshift({ ...updatedPoster, updatedAt: new Date().toISOString() });
    }
    await saveCampaign({ wantedPosters: base });
  };

  const handleAdminQuickPatch = async (poster: WantedPoster, patch: Partial<WantedPoster>) => {
    const nextBounty = Math.max(0, Number(patch.bountyGold ?? poster.bountyGold) || 0);
    let nextStars = patch.wantedStars ?? poster.wantedStars;
    if (patch.bountyGold !== undefined && patch.wantedStars === undefined) {
      if (nextBounty >= 10000) nextStars = 5;
      else if (nextBounty >= 3000) nextStars = 4;
      else if (nextBounty >= 1000) nextStars = 3;
      else if (nextBounty >= 300) nextStars = 2;
      else if (nextBounty > 0) nextStars = 1;
      else nextStars = 0;
    }
    const nextRegion = patch.region ?? poster.region;
    const nextStatus =
      patch.status ?? (nextBounty > 0 || nextStars > 0 ? 'active' : 'cleared');

    await upsertPoster({
      ...poster,
      ...patch,
      region: nextRegion,
      issuingAuthority:
        patch.issuingAuthority || AUTHORITY_BY_REGION[nextRegion] || poster.issuingAuthority,
      bountyGold: nextBounty,
      wantedStars: Math.max(0, Math.min(5, nextStars)),
      status: nextStatus,
    });
  };

  const openCreatePosterModal = () => {
    setEditingPosterId(null);
    setEditTargetType('npc');
    setEditCharacterId(undefined);
    setEditName('');
    setEditAlias('');
    setEditRegion('Bilgewater');
    setEditAuthority(AUTHORITY_BY_REGION['Bilgewater']);
    setEditBounty(2500);
    setEditStars(3);
    setEditStatus('active');
    setEditCrimesText('Smuggling Hextech Contraband\nResisting Enforcer Arrest');
    setEditAssociates('');
    setEditNotes('Dead or alive. Deliver proof to the regional bounty broker.');
    setEditPortraitUrl(undefined);
    setPendingPortraitDataUrl(null);
    setRemoveCustomPortraitFlag(false);
    setEditorOpen(true);
  };

  const openEditPosterModal = (poster: WantedPoster) => {
    setEditingPosterId(poster.id);
    setEditTargetType(poster.targetType);
    setEditCharacterId(poster.characterId);
    setEditName(poster.name);
    setEditAlias(poster.alias || '');
    setEditRegion(poster.region || 'Piltover');
    setEditAuthority(poster.issuingAuthority || AUTHORITY_BY_REGION[poster.region] || 'Regional Watch');
    setEditBounty(poster.bountyGold || 0);
    setEditStars(poster.wantedStars || 0);
    setEditStatus(poster.status || 'active');
    setEditCrimesText((poster.crimes || []).join('\n'));
    setEditAssociates(poster.associates || '');
    setEditNotes(poster.notes || '');
    setEditPortraitUrl(resolvePosterPortrait(poster));
    setPendingPortraitDataUrl(null);
    setRemoveCustomPortraitFlag(false);
    setEditorOpen(true);
  };

  const handlePortraitFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPortrait(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 520, 0.82);
      setPendingPortraitDataUrl(dataUrl);
      setRemoveCustomPortraitFlag(false);
      showToast('Portrait ready — click Save Wanted Poster to persist to cloud.');
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Failed to process portrait image.'}`);
    } finally {
      setUploadingPortrait(false);
      if (portraitInputRef.current) portraitInputRef.current.value = '';
    }
  };

  const handleSaveEditorModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast('⚠️ Please enter a target name.');
      return;
    }

    const posterId = editingPosterId || `wanted-npc-${Date.now()}`;
    const parsedCrimes = editCrimesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    // Save or delete portrait in dedicated cloud itemImages collection (never inline base64 in campaign doc)
    if (pendingPortraitDataUrl) {
      try {
        await saveItemImage(`wanted:${posterId}`, editName.trim(), pendingPortraitDataUrl);
      } catch (err: any) {
        showToast(`⚠️ ${err?.message || 'Could not save portrait to cloud.'}`);
        return;
      }
    } else if (removeCustomPortraitFlag) {
      await deleteItemImage(`wanted:${posterId}`);
    }

    const savedPoster: WantedPoster = {
      id: posterId,
      targetType: editTargetType,
      ...(editCharacterId ? { characterId: editCharacterId } : {}),
      name: editName.trim(),
      alias: editAlias.trim() || undefined,
      region: editRegion,
      issuingAuthority: editAuthority.trim() || AUTHORITY_BY_REGION[editRegion] || `${editRegion} Watch`,
      bountyGold: Math.max(0, Number(editBounty) || 0),
      wantedStars: Math.max(0, Math.min(5, Number(editStars) || 0)),
      crimes: parsedCrimes,
      status: editStatus,
      ...(removeCustomPortraitFlag
        ? { portrait: undefined }
        : editTargetType === 'character' && editPortraitUrl && !editPortraitUrl.startsWith('data:')
          ? { portrait: editPortraitUrl }
          : {}),
      associates: editAssociates.trim() || undefined,
      notes: editNotes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    await upsertPoster(savedPoster);
    setEditorOpen(false);
    showToast(
      editingPosterId
        ? `Updated Wanted Poster for ${savedPoster.name}!`
        : `Published Wanted Poster for ${savedPoster.name}!`
    );
  };

  const handleDeleteNpcPoster = async (id: string, name: string) => {
    await saveCampaign({ wantedPosters: storedPosters.filter((p) => p.id !== id) });
    if (itemImages?.[`wanted:${id}`]) {
      await deleteItemImage(`wanted:${id}`);
    }
    showToast(`Removed Wanted Poster for ${name}.`);
  };

  const handleAdjustRegionHeat = async (
    regionId: string,
    delta: number,
    incidentNote?: string,
    e?: React.MouseEvent
  ) => {
    const curr = regionalHeat[regionId];
    if (!curr) return;
    const nextHeat = Math.max(0, Math.min(100, curr.heat + delta));
    const nextIncidents = incidentNote
      ? [incidentNote, ...(curr.incidents || [])].slice(0, 8)
      : curr.incidents;

    let ambush = campaign.pendingAmbush || null;
    const tier = getHeatTier(nextHeat);
    const shouldCheckAmbush = delta > 0 && nextHeat >= 75;
    if (shouldCheckAmbush && (nextHeat >= 90 || Math.random() * 100 < tier.ambushChance)) {
      ambush = rollBountyHunterAmbush(regionId);
      if (e) triggerBurst(e.clientX, e.clientY, { count: 16, spread: 45, colors: ['#ef4444', '#f59e0b'] });
      showToast(`AMBUSH TRIGGERED in ${curr.regionName}! Bounty hunters are closing in!`);
    } else {
      showToast(`${curr.regionName} Heat updated to ${nextHeat}% (${tier.label}).`);
    }

    await saveCampaign({
      regionalHeat: {
        ...regionalHeat,
        [regionId]: {
          ...curr,
          heat: nextHeat,
          incidents: nextIncidents,
          lastAmbushAt: ambush && ambush.regionId === regionId ? ambush.triggeredAt : curr.lastAmbushAt,
        },
      },
      pendingAmbush: ambush,
    });
  };

  const handleManualAmbush = async (regionId: string, e?: React.MouseEvent) => {
    const ambush = rollBountyHunterAmbush(regionId);
    if (e) triggerBurst(e.clientX, e.clientY, { count: 18, spread: 50, colors: ['#ef4444', '#f59e0b'] });
    await saveCampaign({ pendingAmbush: ambush });
    showToast(`Bounty Hunter Ambush launched in ${ambush.regionName}!`);
  };

  const visiblePosters = useMemo(() => {
    const activeParty = dmUnlocked
      ? partyPosters
      : partyPosters.filter((p) => p.bountyGold > 0 || p.wantedStars > 0 || p.crimes.length > 0);
    const list =
      filterScope === 'party'
        ? partyPosters
        : filterScope === 'npc'
          ? npcPosters
          : [...activeParty, ...npcPosters];
    return list.filter(
      (p) => regionFilter === 'All' || p.region.toLowerCase() === regionFilter.toLowerCase()
    );
  }, [partyPosters, npcPosters, filterScope, regionFilter, dmUnlocked]);

  const totalPartyBounty = partyPosters.reduce((sum, p) => sum + (p.bountyGold || 0), 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Illustrated Wanted Board Hero Banner */}
      <div className="relative rounded-xl overflow-hidden border-2 border-[#785a28] shadow-2xl">
        <div className="relative h-44 sm:h-52">
          <img
            src={GENERATED_ART.wantedBountyBoard}
            alt="Runeterra Wanted Posters & Bounty Board"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/72 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#c89b3c] flex items-center gap-2">
                <span>Piltover · Demacia · Bilgewater · Zaun · Noxus</span>
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#f0e6d2] mt-0.5">
                Runeterra Wanted Board &amp; Heat Meter
              </h1>
              <p className="text-xs sm:text-sm text-[#c9d4e4] max-w-2xl mt-1">
                Track active regional notoriety, posted party bounties, and notorious fugitives. Spiking regional Heat past 75% triggers live Bounty Hunter Ambushes.
              </p>
            </div>
            <div className="text-right font-mono tabular-nums bg-[#050c18]/80 backdrop-blur-sm border border-[#c89b3c]/50 px-3.5 py-2 rounded-lg">
              <div className="text-[11px] text-[#a0b0c8]">Total Party Bounty</div>
              <div className="text-xl font-bold text-[#facc15]">{totalPartyBounty.toLocaleString()} GG</div>
            </div>
          </div>
        </div>
      </div>

      {/* LIVE BOUNTY HUNTER AMBUSH ALERT BANNER */}
      {campaign.pendingAmbush && (
        <div className="p-4 sm:p-5 rounded-lg bg-gradient-to-r from-[#2c0910] via-[#1c080d] to-[#091428] border border-red-500/80 shadow-[0_0_32px_rgba(220,38,38,0.25)] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-mono text-red-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>BOUNTY HUNTER AMBUSH ACTIVE · {campaign.pendingAmbush.regionName.toUpperCase()}</span>
              </div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#f0e6d2]">
                {campaign.pendingAmbush.title}
              </h2>
              <p className="text-xs sm:text-sm text-rose-100/90 max-w-2xl">
                {campaign.pendingAmbush.flavor}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('battle')}
                className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Swords className="w-4 h-4" />
                <span>Fight Ambush in Battle Arena</span>
              </button>
              <button
                type="button"
                onClick={() => saveCampaign({ pendingAmbush: null })}
                className="px-3 py-2 rounded bg-[#010a13] hover:bg-[#142033] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1 text-xs font-mono text-rose-200">
            {campaign.pendingAmbush.enemies.map((en, i) => (
              <span key={i} className="px-2.5 py-1 rounded bg-black/50 border border-red-900/70 tabular-nums">
                {en.isBoss ? '★ ' : ''}{en.name} (HP {en.hp} · AC {en.ac})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* REGIONAL HEAT METERS */}
      <section className="hextech-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1e3550]">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-[#f0e6d2]">
              Regional Heat Meters
            </h2>
            <p className="text-xs text-[#a0b0c8]">
              Chaos, heists, or arcane crimes raise local Heat. Above 75% Heat, bounty hunter squads strike!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Object.values(regionalHeat).map((reg) => {
            const tier = getHeatTier(reg.heat);
            return (
              <div
                key={reg.regionId}
                className="p-3.5 rounded bg-[#010a13]/90 border border-[#1e3550] space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sm text-[#f0e6d2]">{reg.regionName}</div>
                      <div className="text-[11px] text-[#8fa2bd]">{reg.authority}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className={`text-sm font-bold ${tier.color}`}>{reg.heat}%</div>
                      <div className="text-[10px] text-[#a0b0c8]">{tier.label}</div>
                    </div>
                  </div>

                  <div className="h-2.5 rounded bg-[#0a1526] overflow-hidden border border-[#1e3550]">
                    <div
                      className={`h-full transition-all duration-300 ${tier.barClass}`}
                      style={{ width: `${reg.heat}%` }}
                    />
                  </div>

                  {reg.incidents && reg.incidents.length > 0 && (
                    <div className="text-[11px] text-[#a0b0c8] space-y-0.5 pt-0.5">
                      {reg.incidents.slice(0, 2).map((inc, idx) => (
                        <div key={idx} className="truncate">· {inc}</div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#1e3550]/70">
                  {dmUnlocked && (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={incidentDraftMap[reg.regionId] || ''}
                        onChange={(e) =>
                          setIncidentDraftMap((prev) => ({ ...prev, [reg.regionId]: e.target.value }))
                        }
                        placeholder="Log regional incident..."
                        className="flex-1 min-w-0 bg-[#091428] border border-[#1e3550] rounded px-2 py-1 text-[11px] text-[#f0e6d2] focus:outline-none focus:border-[#c89b3c]"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const txt = (incidentDraftMap[reg.regionId] || '').trim();
                          handleAdjustRegionHeat(reg.regionId, 15, txt || undefined, e);
                          setIncidentDraftMap((prev) => ({ ...prev, [reg.regionId]: '' }));
                        }}
                        className="px-2 py-1 rounded bg-orange-950 hover:bg-orange-900 border border-orange-500/60 text-orange-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        +15 Heat
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleAdjustRegionHeat(reg.regionId, -10, undefined, e)}
                        className="px-2 py-1 rounded bg-[#091428] hover:bg-[#122645] border border-[#1e3550] text-[11px] text-[#a0b0c8] hover:text-white cursor-pointer"
                      >
                        Cool −10
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleAdjustRegionHeat(reg.regionId, 15, undefined, e)}
                        className="px-2 py-1 rounded bg-[#1b100b] hover:bg-[#2c150c] border border-amber-600/60 text-[11px] text-amber-200 cursor-pointer"
                      >
                        Spike +15
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleManualAmbush(reg.regionId, e)}
                      className="px-2.5 py-1 rounded bg-red-950/80 hover:bg-red-900 border border-red-500/60 text-[11px] font-semibold text-red-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Crosshair className="w-3 h-3" />
                      <span>Ambush</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FILTER BAR & ADMIN CREATE POSTER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded bg-[#091428] border border-[#1e3550]">
            {[
              { id: 'all', label: 'All Warrants' },
              { id: 'party', label: `Party Bounties (${partyPosters.length})` },
              { id: 'npc', label: `Notorious Targets (${npcPosters.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterScope(tab.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterScope === tab.id
                    ? 'bg-[#c89b3c] text-[#010a13]'
                    : 'text-[#a0b0c8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="bg-[#091428] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            aria-label="Filter wanted posters by region"
          >
            <option value="All">All Regions</option>
            {REGION_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {dmUnlocked && (
          <button
            type="button"
            onClick={openCreatePosterModal}
            className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Wanted Poster (Admin)</span>
          </button>
        )}
      </div>

      {/* ILLUSTRATED PARCHMENT WANTED POSTERS GRID */}
      {visiblePosters.length === 0 ? (
        <div className="hextech-panel p-8 text-center space-y-2">
          <Shield className="w-8 h-8 text-[#c89b3c] mx-auto" />
          <div className="font-display font-bold text-base text-[#f0e6d2]">No Active Warrants in This Filter</div>
          <p className="text-xs text-[#a0b0c8]">
            Switch to &ldquo;Party Bounties&rdquo; or unlock DM Mode to assign bounties to player characters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visiblePosters.map((poster) => {
            const portraitUrl = resolvePosterPortrait(poster);
            const fallbackBg =
              DEFAULT_FALLBACK_PORTRAIT_BY_REGION[poster.region] || GENERATED_ART.wantedBountyBoard;
            const isWanted = poster.status === 'active' && (poster.bountyGold > 0 || poster.wantedStars > 0);
            const tierLabel = getWantedTierLabel(poster.bountyGold, poster.wantedStars);

            return (
              <article
                key={poster.id}
                className="flex flex-col rounded-xl overflow-hidden bg-[#120d08] border border-[#785a28]/80 shadow-[0_18px_40px_rgba(0,0,0,0.8)] transition-transform duration-200 hover:-translate-y-1"
              >
                {/* AUTHENTIC BLANK WANTED POSTER TEMPLATE CANVAS */}
                <div
                  onClick={() => setInspectPoster(poster)}
                  className="relative w-full aspect-[3/4] select-none cursor-pointer group overflow-hidden"
                  title="Click to inspect full warrant dossier"
                >
                  {/* Blank Parchment Wanted Poster Artwork */}
                  <img
                    src={WANTED_POSTER_TEMPLATE_URL}
                    alt={`Wanted Poster: ${poster.name}`}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />

                  {/* Top Issuing Authority Stamp (above WANTED header) */}
                  <div className="absolute top-[2.4%] inset-x-[15%] text-center pointer-events-none">
                    <div className="text-[9px] sm:text-[10px] font-mono font-extrabold uppercase tracking-[0.18em] text-[#3b2110]/90 truncate">
                      {poster.issuingAuthority} · {poster.region}
                    </div>
                  </div>

                  {/* Central Riveted Wooden/Rope Portrait Frame */}
                  <div className="absolute top-[29.4%] left-[12.6%] right-[12.6%] h-[32.5%] overflow-hidden bg-[#1b120b] shadow-inner">
                    {portraitUrl ? (
                      <img
                        src={portraitUrl}
                        alt={poster.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top sepia-[0.2] contrast-[1.08] group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="relative w-full h-full flex flex-col items-center justify-center">
                        <img
                          src={fallbackBg}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover opacity-40 sepia-[0.6]"
                        />
                        <div className="relative z-10 flex flex-col items-center gap-1">
                          {poster.targetType === 'character' ? (
                            <Shield className="w-10 h-10 text-[#f0d9a7] drop-shadow" />
                          ) : (
                            <Skull className="w-10 h-10 text-[#f0d9a7] drop-shadow" />
                          )}
                          <span className="text-[10px] font-mono uppercase tracking-widest text-[#f0d9a7]/90">
                            {dmUnlocked ? 'Upload Portrait in Edit' : 'Sketch Pending'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Subtle aged-ink edge vignette inside portrait */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        boxShadow: 'inset 0 0 24px rgba(24, 13, 5, 0.72)',
                      }}
                    />

                    {/* Target Name, Moniker & Notoriety Stars Plate anchored at bottom of portrait */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1a0e06]/95 via-[#1a0e06]/80 to-transparent px-2.5 pt-5 pb-1.5 text-center">
                      <div className="font-display font-black text-sm sm:text-base uppercase tracking-wider text-[#f8e7c2] leading-tight drop-shadow truncate">
                        {poster.name}
                      </div>
                      {poster.alias && (
                        <div className="text-[10px] sm:text-[11px] italic font-serif text-[#e2b969] leading-tight truncate">
                          {poster.alias}
                        </div>
                      )}
                      <div className="flex items-center justify-center gap-0.5 mt-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-2.5 h-2.5 ${
                              s <= poster.wantedStars
                                ? 'text-[#facc15] fill-[#facc15]'
                                : 'text-[#5b432b]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Status Stamp Overlay if Cleared or Captured */}
                    {!isWanted && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="px-3 py-1 border-2 border-[#7f1d1d] bg-[#f4e4c1]/85 text-[#7f1d1d] font-display font-black text-xs sm:text-sm uppercase tracking-[0.2em] -rotate-12 shadow">
                          {poster.status === 'captured' ? 'CAPTURED' : 'CLEAN RECORD'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* REWARD AMOUNT (Directly below printed REWARD plaque, above double rule) */}
                  <div className="absolute top-[68.4%] inset-x-[12%] h-[6.2%] flex flex-col items-center justify-center text-center pointer-events-none">
                    <div className="font-display font-black text-lg sm:text-2xl tracking-wide text-[#2d1608] leading-none tabular-nums drop-shadow-[0_1px_0_rgba(255,245,220,0.6)]">
                      {poster.bountyGold > 0 ? `${poster.bountyGold.toLocaleString()} GG` : 'NO BOUNTY'}
                    </div>
                  </div>

                  {/* CRIMES COMMITTED (Directly below printed CRIMES divider) */}
                  <div className="absolute top-[79.9%] inset-x-[10%] h-[7.2%] overflow-hidden text-center flex flex-col justify-center pointer-events-none">
                    {poster.crimes && poster.crimes.length > 0 ? (
                      <div className="text-[9.5px] sm:text-[10.5px] font-serif font-bold text-[#2f1a0c] leading-tight line-clamp-2">
                        {poster.crimes.slice(0, 2).join(' • ')}
                        {poster.crimes.length > 2 ? ` (+${poster.crimes.length - 2} more)` : ''}
                      </div>
                    ) : (
                      <div className="text-[10px] font-serif italic text-[#5c3e26]">
                        No recorded offenses on file.
                      </div>
                    )}
                  </div>

                  {/* KNOWN ASSOCIATES / DETAILS (Directly below printed KNOWN ASSOCIATES / DETAILS divider) */}
                  <div className="absolute top-[90.3%] inset-x-[10%] h-[5.8%] overflow-hidden text-center flex flex-col justify-center pointer-events-none">
                    <div className="text-[9px] sm:text-[10px] font-serif text-[#3a2210] leading-tight line-clamp-2">
                      {poster.associates
                        ? `${poster.associates}${poster.notes ? ` — ${poster.notes}` : ''}`
                        : poster.notes || `${tierLabel} · Report sightings to ${poster.issuingAuthority}.`}
                    </div>
                  </div>

                  {/* Hover Inspect Chip */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="px-2 py-1 rounded bg-[#091428]/90 border border-[#c89b3c] text-[10px] font-mono text-[#facc15] flex items-center gap-1 shadow-lg">
                      <Eye className="w-3 h-3" /> Inspect
                    </span>
                  </div>
                </div>

                {/* ADMIN EDIT & QUICK BOUNTY BAR BELOW EACH POSTER */}
                {dmUnlocked && (
                  <div className="p-3 bg-[#080d17] border-t border-[#785a28]/75 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEditPosterModal(poster)}
                        className="flex-1 px-3 py-1.5 rounded bg-amber-600/20 hover:bg-amber-600/35 border border-[#c89b3c] text-[#facc15] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Poster &amp; Portrait</span>
                      </button>

                      {poster.targetType === 'npc' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteNpcPoster(poster.id, poster.name)}
                          className="px-2.5 py-1.5 rounded bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-rose-300 text-xs cursor-pointer"
                          title="Delete Wanted Poster"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        {[250, 1000, 5000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() =>
                              handleAdminQuickPatch(poster, {
                                bountyGold: poster.bountyGold + amt,
                                status: 'active',
                              })
                            }
                            className="px-2 py-0.5 rounded bg-[#181209] hover:bg-[#2a1f0c] border border-[#c89b3c]/55 text-[10px] font-mono text-[#facc15] cursor-pointer"
                          >
                            +{amt}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleAdminQuickPatch(poster, {
                            bountyGold: 0,
                            wantedStars: 0,
                            status: 'cleared',
                          })
                        }
                        className="px-2 py-0.5 rounded bg-[#091428] hover:bg-[#132642] border border-[#1e3550] text-[10px] font-mono text-[#a0b0c8] cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* FULL WARRANT INSPECTION MODAL */}
      {inspectPoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fade-in overflow-y-auto"
          onClick={() => setInspectPoster(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-[#091428] border-2 border-[#c89b3c] shadow-2xl p-5 sm:p-6 space-y-4 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1e3550] pb-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#c89b3c]">
                  {inspectPoster.issuingAuthority} · {inspectPoster.region}
                </div>
                <h3 className="font-display font-bold text-2xl text-[#f0e6d2]">
                  {inspectPoster.name}
                </h3>
                {inspectPoster.alias && (
                  <p className="text-xs italic text-amber-300">{inspectPoster.alias}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setInspectPoster(null)}
                className="p-1.5 rounded bg-[#010a13] text-[#a0b0c8] hover:text-white border border-[#1e3550] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="aspect-[3/4] rounded-lg overflow-hidden border-2 border-[#c89b3c]/80 bg-[#010a13] flex items-center justify-center">
                {resolvePosterPortrait(inspectPoster) ? (
                  <img
                    src={resolvePosterPortrait(inspectPoster)}
                    alt={inspectPoster.name}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Skull className="w-12 h-12 text-[#c89b3c]" />
                )}
              </div>

              <div className="sm:col-span-2 space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-[#040c18] border border-[#c89b3c]/50 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[#a0b0c8]">Active Reward</div>
                    <div className="font-mono font-bold text-2xl text-[#facc15] tabular-nums">
                      {inspectPoster.bountyGold.toLocaleString()} GG
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-mono uppercase text-[#a0b0c8]">Status</div>
                    <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-amber-200 font-mono uppercase text-[11px] font-bold">
                      {inspectPoster.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase text-[#c89b3c] font-bold">
                    Crimes Committed
                  </div>
                  {inspectPoster.crimes.length > 0 ? (
                    <ul className="space-y-1 text-[#e2e8f0] list-disc list-inside">
                      {inspectPoster.crimes.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="italic text-[#8fa2bd]">No recorded offenses.</p>
                  )}
                </div>

                {inspectPoster.associates && (
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase text-[#c89b3c] font-bold">
                      Known Associates
                    </div>
                    <p className="text-[#e2e8f0]">{inspectPoster.associates}</p>
                  </div>
                )}

                {inspectPoster.notes && (
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase text-[#c89b3c] font-bold">
                      Tactical Details &amp; Capture Orders
                    </div>
                    <p className="text-[#cbd5e1] italic">{inspectPoster.notes}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1e3550]">
              {dmUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectPoster;
                    setInspectPoster(null);
                    openEditPosterModal(target);
                  }}
                  className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Poster (Admin)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectPoster(null)}
                className="px-4 py-2 rounded bg-[#010a13] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN WANTED POSTER CREATOR & FULL EDITOR MODAL */}
      {dmUnlocked && editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-[#091428] border-2 border-[#c89b3c] shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1e3550] pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#facc15]" />
                <h3 className="font-display font-bold text-lg text-[#f0e6d2]">
                  {editingPosterId ? 'Admin: Edit Wanted Poster' : 'Admin: Issue New Wanted Poster'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditorModal} className="space-y-3.5 text-xs max-h-[72vh] overflow-y-auto pr-1">
              {/* Target Portrait Upload (Saved Permanently in Cloud itemImages) */}
              <div className="p-3 rounded-lg bg-[#040c18] border border-[#1e3550] flex flex-col sm:flex-row items-center gap-4">
                <div className="w-20 h-24 rounded-lg overflow-hidden border-2 border-[#c89b3c] bg-[#091428] shrink-0 flex items-center justify-center">
                  {pendingPortraitDataUrl || (!removeCustomPortraitFlag && editPortraitUrl) ? (
                    <img
                      src={pendingPortraitDataUrl || editPortraitUrl}
                      alt="Wanted target preview"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Skull className="w-8 h-8 text-[#c89b3c]" />
                  )}
                </div>

                <div className="flex-1 space-y-1.5 text-center sm:text-left">
                  <div className="font-display font-bold text-sm text-[#f0e6d2]">
                    Target Portrait Artwork (Cloud Saved)
                  </div>
                  <p className="text-[11px] text-[#94a3b8]">
                    Upload any champion, villain, or fugitive portrait to frame directly inside the Wanted Poster template. Saved permanently in Firestore.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      ref={portraitInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePortraitFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPortrait}
                      onClick={() => portraitInputRef.current?.click()}
                      className="px-3 py-1.5 rounded bg-[#0ac8b9] hover:bg-[#14e0cf] text-[#010a13] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingPortrait ? 'Compressing...' : 'Upload Portrait'}</span>
                    </button>
                    {(pendingPortraitDataUrl || (!removeCustomPortraitFlag && editPortraitUrl)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPortraitDataUrl(null);
                          setRemoveCustomPortraitFlag(true);
                        }}
                        className="px-2.5 py-1.5 rounded bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-xs cursor-pointer"
                      >
                        Remove Portrait
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Target Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. Jinx, Twisted Fate & Graves"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Moniker / Alias
                  </label>
                  <input
                    type="text"
                    value={editAlias}
                    onChange={(e) => setEditAlias(e.target.value)}
                    placeholder="e.g. The Loose Cannon"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Region
                  </label>
                  <select
                    value={editRegion}
                    onChange={(e) => {
                      const nextReg = e.target.value;
                      setEditRegion(nextReg);
                      if (AUTHORITY_BY_REGION[nextReg]) {
                        setEditAuthority(AUTHORITY_BY_REGION[nextReg]);
                      }
                    }}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  >
                    {REGION_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Issuing Authority
                  </label>
                  <input
                    type="text"
                    value={editAuthority}
                    onChange={(e) => setEditAuthority(e.target.value)}
                    placeholder="e.g. Piltover Enforcers"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Reward Amount (GG)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={editBounty}
                    onChange={(e) => setEditBounty(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 font-mono text-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Wanted Stars (0–5)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={editStars}
                    onChange={(e) => setEditStars(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 font-mono text-[#f0e6d2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Warrant Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  >
                    <option value="active">Active (Wanted)</option>
                    <option value="captured">Captured</option>
                    <option value="cleared">Cleared (Clean Record)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                  Crimes Committed (One per line)
                </label>
                <textarea
                  rows={3}
                  value={editCrimesText}
                  onChange={(e) => setEditCrimesText(e.target.value)}
                  placeholder="Destruction of the Progress Day Treasury&#10;Hijacking of Hextech Sky-Barge #4"
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Known Associates
                  </label>
                  <input
                    type="text"
                    value={editAssociates}
                    onChange={(e) => setEditAssociates(e.target.value)}
                    placeholder="e.g. Zaun Sump Runners, Malcolm Graves"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Details / Capture Notes
                  </label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Approach with extreme caution..."
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-[#f0e6d2]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1e3550]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded bg-[#010a13] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hextech-btn-gold px-5 py-2 font-bold cursor-pointer"
                >
                  Save Wanted Poster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
