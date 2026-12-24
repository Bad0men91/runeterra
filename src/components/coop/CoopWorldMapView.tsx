import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Character,
  CoopGuildDocument,
  CoopPartyDocument,
  CoopPlayerProfile,
  CoopTradeOffer,
  SoloRegionId,
} from '../../types';
import { SOLO_REGIONS, SOLO_REGION_LIST } from '../../data/soloStoryData';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import { CoopDirectChatModal } from './CoopDirectChatModal';
import { CoopPlayerTradeModal } from './CoopPlayerTradeModal';
import {
  Map as MapIcon,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Maximize2,
  Swords,
  MessageSquare,
  ArrowLeftRight,
  Users,
  Navigation,
  X,
  Sparkles,
} from 'lucide-react';

const WORLD_MAP_IMAGE = '/assets/aistudio/Gemini_Generated_Image_axdvawaxdvawaxdv_e5363bd9.png';

interface CoopWorldMapViewProps {
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character;
  allCharacters: Character[];
  allProfiles: CoopPlayerProfile[];
  allParties: CoopPartyDocument[];
  myParty: CoopPartyDocument | null;
  incomingTrades: CoopTradeOffer[];
  guilds?: CoopGuildDocument[];
  onInspectGuild?: (guildId: string) => void;
  onUpdateMyMapPosition: (regionId: SoloRegionId, x: number, y: number) => Promise<void>;
  onOfferFightToPlayer: (target: CoopPlayerProfile) => Promise<void>;
  onExploreRegion?: (regionId: SoloRegionId) => void;
  onSaveCharacter: (char: Character) => Promise<void>;
  onToast: (msg: string) => void;
}

interface MapTravelState {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlX: number;
  ctrlY: number;
  toRegionId: SoloRegionId;
  targetPlayer?: CoopPlayerProfile | null;
  progress: number;
  trail: Array<{ x: number; y: number }>;
}

export const CoopWorldMapView: React.FC<CoopWorldMapViewProps> = ({
  currentProfile,
  linkedCharacter,
  allCharacters,
  allProfiles,
  incomingTrades,
  guilds = [],
  onInspectGuild,
  onUpdateMyMapPosition,
  onOfferFightToPlayer,
  onExploreRegion,
  onSaveCharacter,
  onToast,
}) => {
  const initialRegionId: SoloRegionId =
    currentProfile.mapRegionId && SOLO_REGIONS[currentProfile.mapRegionId]
      ? currentProfile.mapRegionId
      : 'piltover';
  const initialRegion = SOLO_REGIONS[initialRegionId] || SOLO_REGIONS.piltover;

  const [myPos, setMyPos] = useState<{ regionId: SoloRegionId; x: number; y: number }>({
    regionId: initialRegionId,
    x: typeof currentProfile.mapX === 'number' ? currentProfile.mapX : initialRegion.x,
    y: typeof currentProfile.mapY === 'number' ? currentProfile.mapY : initialRegion.y,
  });

  const [travelAnim, setTravelAnim] = useState<MapTravelState | null>(null);
  const [encounterPlayer, setEncounterPlayer] = useState<CoopPlayerProfile | null>(null);
  const [chatTarget, setChatTarget] = useState<CoopPlayerProfile | null>(null);
  const [tradeTarget, setTradeTarget] = useState<{ profile: CoopPlayerProfile; tradeId?: string } | null>(null);
  const [showOfflinePlayers, setShowOfflinePlayers] = useState(false);

  // Zoom & Pan state matching Solo Play World Map
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const dragMovedRef = useRef(false);
  const viewportRef = useRef<HTMLDivElement>(null);

  const now = Date.now();
  const visiblePlayers = useMemo(() => {
    return allProfiles
      .filter((p) => p.uid !== currentProfile.uid)
      .filter((p) => {
        if (showOfflinePlayers) return true;
        return p.online && now - (p.lastSeenAt || 0) < 15 * 60 * 1000;
      })
      .sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));
  }, [allProfiles, currentProfile.uid, showOfflinePlayers, now]);

  const clampPan = (x: number, y: number, zoom: number) => {
    if (zoom <= 1) return { x: 0, y: 0 };
    const rect = viewportRef.current?.getBoundingClientRect();
    const maxX = rect ? (rect.width * (zoom - 1)) / 2 : 300;
    const maxY = rect ? (rect.height * (zoom - 1)) / 2 : 180;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  // Smooth animated quadratic travel across Runeterra
  const beginTravel = (
    destRegionId: SoloRegionId,
    destX: number,
    destY: number,
    targetPlayer?: CoopPlayerProfile | null
  ) => {
    if (travelAnim) return;
    const dist = Math.hypot(destX - myPos.x, destY - myPos.y);
    if (dist < 2.2) {
      setMyPos({ regionId: destRegionId, x: destX, y: destY });
      onUpdateMyMapPosition(destRegionId, destX, destY).catch(() => {});
      if (targetPlayer) {
        setEncounterPlayer(targetPlayer);
      }
      return;
    }

    setEncounterPlayer(null);
    const midX = (myPos.x + destX) / 2;
    const midY = (myPos.y + destY) / 2 - Math.min(10, dist * 0.25);

    setTravelAnim({
      fromX: myPos.x,
      fromY: myPos.y,
      toX: destX,
      toY: destY,
      ctrlX: midX,
      ctrlY: Math.max(5, midY),
      toRegionId: destRegionId,
      targetPlayer: targetPlayer || null,
      progress: 0,
      trail: [{ x: myPos.x, y: myPos.y }],
    });
  };

  useEffect(() => {
    if (!travelAnim) return;
    let rafId = 0;
    const durationMs = 1150;
    const startTime = performance.now();

    const step = (nowPerf: number) => {
      const t = Math.min(1, (nowPerf - startTime) / durationMs);
      const inv = 1 - t;
      const curX = inv * inv * travelAnim.fromX + 2 * inv * t * travelAnim.ctrlX + t * t * travelAnim.toX;
      const curY = inv * inv * travelAnim.fromY + 2 * inv * t * travelAnim.ctrlY + t * t * travelAnim.toY;

      setMyPos({ regionId: travelAnim.toRegionId, x: curX, y: curY });
      setTravelAnim((prev) =>
        prev
          ? {
              ...prev,
              progress: Math.round(t * 100),
              trail: [...prev.trail.slice(-28), { x: curX, y: curY }],
            }
          : null
      );

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        const finalRegion = travelAnim.toRegionId;
        const finalX = travelAnim.toX;
        const finalY = travelAnim.toY;
        const arrivedTarget = travelAnim.targetPlayer;
        setTravelAnim(null);
        setMyPos({ regionId: finalRegion, x: finalX, y: finalY });
        onUpdateMyMapPosition(finalRegion, finalX, finalY).catch(() => {});
        if (arrivedTarget) {
          setEncounterPlayer(arrivedTarget);
          onToast(`Arrived at ${arrivedTarget.username}'s location in ${SOLO_REGIONS[finalRegion]?.name || finalRegion}!`);
        } else {
          onToast(`Arrived in ${SOLO_REGIONS[finalRegion]?.name || finalRegion}.`);
        }
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [Boolean(travelAnim)]);

  const getPlayerCoords = (p: CoopPlayerProfile, idx: number): { regionId: SoloRegionId; x: number; y: number } => {
    const regId: SoloRegionId =
      p.mapRegionId && SOLO_REGIONS[p.mapRegionId] ? p.mapRegionId : 'piltover';
    const reg = SOLO_REGIONS[regId] || SOLO_REGIONS.piltover;
    // Slight radial offset so multiple players in the same region remain clickable
    const angle = (idx * 137.5 * Math.PI) / 180;
    const offsetX = typeof p.mapX === 'number' ? p.mapX : reg.x + Math.cos(angle) * 2.8;
    const offsetY = typeof p.mapY === 'number' ? p.mapY : reg.y + Math.sin(angle) * 2.4;
    return {
      regionId: regId,
      x: Math.max(4, Math.min(96, offsetX)),
      y: Math.max(6, Math.min(94, offsetY)),
    };
  };

  const handleTravelToPlayer = (target: CoopPlayerProfile, idx: number) => {
    const coords = getPlayerCoords(target, idx);
    beginTravel(coords.regionId, coords.x, coords.y, target);
  };

  const handleZoom = (delta: number) => {
    setMapZoom((prev) => {
      const next = Math.max(1, Math.min(3, Number((prev + delta).toFixed(2))));
      setMapPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleCenterOnMe = () => {
    const targetZoom = Math.max(mapZoom, 1.85);
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) {
      setMapZoom(targetZoom);
      return;
    }
    const desiredX = ((50 - myPos.x) / 100) * rect.width * targetZoom;
    const desiredY = ((50 - myPos.y) / 100) * rect.height * targetZoom;
    setMapZoom(targetZoom);
    setMapPan(clampPan(desiredX, desiredY, targetZoom));
  };

  const counterScale = 1 / Math.pow(mapZoom, 0.58);
  const myVfx = getProfileVfxPreset(currentProfile.profileVfx);

  return (
    <div className="space-y-4">
      {/* Incoming Live Trade Alerts */}
      {incomingTrades.length > 0 && (
        <div className="rounded-xl border-2 border-[#facc15]/80 bg-[#1a1306]/95 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_24px_rgba(250,204,21,0.2)]">
          <div className="flex items-center gap-2.5 text-xs text-[#fde047]">
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span>
              <strong>Active Trade Request</strong> waiting in your Co-op trade window!
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {incomingTrades.map((tr) => {
              const otherUid = tr.participantUids.find((id) => id !== currentProfile.uid);
              const otherProfile = allProfiles.find((p) => p.uid === otherUid);
              if (!otherProfile) return null;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setTradeTarget({ profile: otherProfile, tradeId: tr.id })}
                  className="px-3 py-1.5 rounded-lg bg-[#c89b3c] hover:bg-[#e0b252] text-[#010a13] text-xs font-bold cursor-pointer"
                >
                  Open Trade with {otherProfile.username}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
        {/* LEFT: LIVE MULTIPLAYER RUNETERRA WORLD MAP */}
        <section className="hextech-panel border-[#0ac8b9]/75 overflow-hidden">
          <div className="p-3.5 bg-gradient-to-r from-[#07162b] to-[#040c18] border-b border-[#1e3550] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-[#0ac8b9]" />
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#f0e6d2]">
                  Live Runeterra Multiplayer World Map
                </h2>
                <p className="text-[11px] font-mono text-[#94a3b8]">
                  Click any region to roam, or click an online player&apos;s token to travel to them &amp; Fight, Chat, or Trade.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-[11px] font-mono text-[#facc15] bg-[#020812] border border-[#1e3550] px-2.5 py-1 rounded">
                {travelAnim
                  ? `Traveling to ${travelAnim.targetPlayer ? travelAnim.targetPlayer.username : SOLO_REGIONS[travelAnim.toRegionId]?.name}... ${travelAnim.progress}%`
                  : `Current Location: ${SOLO_REGIONS[myPos.regionId]?.name || myPos.regionId}`}
              </div>
              {onExploreRegion && !travelAnim && (
                <button
                  type="button"
                  onClick={() => onExploreRegion(myPos.regionId)}
                  className="px-3 py-1.5 rounded-lg bg-[#241908] hover:bg-[#36250c] border border-[#c89b3c] text-xs font-bold text-[#facc15] flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Enter {SOLO_REGIONS[myPos.regionId]?.name || 'Region'} Hub</span>
                </button>
              )}
            </div>
          </div>

          <div
            ref={viewportRef}
            onWheel={(e) => {
              if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
                e.preventDefault();
                handleZoom(e.deltaY < 0 ? 0.25 : -0.25);
              }
            }}
            onPointerDown={(e) => {
              if (mapZoom <= 1) return;
              if ((e.target as HTMLElement).closest('[data-map-hud="true"]')) return;
              dragMovedRef.current = false;
              setIsPanning(true);
              dragStartRef.current = { x: e.clientX, y: e.clientY, panX: mapPan.x, panY: mapPan.y };
            }}
            onPointerMove={(e) => {
              if (!isPanning || !dragStartRef.current) return;
              const dx = e.clientX - dragStartRef.current.x;
              const dy = e.clientY - dragStartRef.current.y;
              if (Math.hypot(dx, dy) > 4) dragMovedRef.current = true;
              setMapPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, mapZoom));
            }}
            onPointerUp={() => {
              setIsPanning(false);
              dragStartRef.current = null;
            }}
            onPointerLeave={() => {
              setIsPanning(false);
              dragStartRef.current = null;
            }}
            className={`relative w-full aspect-[16/9] min-h-[340px] max-h-[560px] bg-[#020812] overflow-hidden select-none touch-none ${
              mapZoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Floating Zoom Controls matching Solo Play */}
            <div
              data-map-hud="true"
              className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-[#030a15]/92 backdrop-blur-md border border-[#c89b3c]/65 rounded-lg p-1 shadow-xl"
            >
              <button
                type="button"
                onClick={() => handleZoom(-0.35)}
                disabled={mapZoom <= 1}
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] text-[#0ac8b9] flex items-center justify-center cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-[11px] font-mono font-bold text-[#facc15] tabular-nums min-w-[44px] text-center">
                {Math.round(mapZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoom(0.35)}
                disabled={mapZoom >= 3}
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] text-[#0ac8b9] flex items-center justify-center cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-[#1e3550] mx-0.5" />
              <button
                type="button"
                onClick={handleCenterOnMe}
                title="Center on Your Champion"
                className="w-8 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] border border-[#1e3550] text-[#facc15] flex items-center justify-center cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapZoom(1);
                  setMapPan({ x: 0, y: 0 });
                }}
                disabled={mapZoom <= 1 && mapPan.x === 0 && mapPan.y === 0}
                className="px-2 h-8 rounded-md bg-[#09172a] hover:bg-[#122b4a] disabled:opacity-40 border border-[#1e3550] text-[10px] font-mono font-bold text-[#f0e6d2] flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#c89b3c]" />
                <span>Fit</span>
              </button>
            </div>

            {/* Map Transform Layer */}
            <div
              style={{
                transform: `translate3d(${mapPan.x}px, ${mapPan.y}px, 0) scale(${mapZoom})`,
                transformOrigin: 'center center',
              }}
              className={`relative w-full h-full ${isPanning ? '' : 'transition-transform duration-200 ease-out'}`}
            >
              <img
                src={WORLD_MAP_IMAGE}
                alt="Runeterra Live Multiplayer World Map"
                className="w-full h-full object-cover object-center brightness-[0.86] contrast-[1.08]"
                draggable={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020812]/75 via-transparent to-[#020812]/30 pointer-events-none" />

              {/* Travel Trail SVG */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                {travelAnim && (
                  <>
                    <path
                      d={`M ${travelAnim.fromX} ${travelAnim.fromY} Q ${travelAnim.ctrlX} ${travelAnim.ctrlY} ${travelAnim.toX} ${travelAnim.toY}`}
                      fill="none"
                      stroke="#facc15"
                      strokeOpacity="0.45"
                      strokeWidth="0.45"
                      strokeDasharray="1.2 1.2"
                    />
                    {travelAnim.trail.length > 1 && (
                      <polyline
                        points={travelAnim.trail.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke="#0ac8b9"
                        strokeOpacity="0.9"
                        strokeWidth="0.7"
                        strokeLinecap="round"
                      />
                    )}
                  </>
                )}
              </svg>

              {/* 14 Clickable Runeterra Regions */}
              {SOLO_REGION_LIST.map((reg) => {
                const isHere = myPos.regionId === reg.id && !travelAnim;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    disabled={Boolean(travelAnim)}
                    onClick={() => {
                      if (dragMovedRef.current) return;
                      beginTravel(reg.id, reg.x, reg.y, null);
                    }}
                    style={{
                      left: `${reg.x}%`,
                      top: `${reg.y}%`,
                      transform: `translate(-50%, -50%) scale(${counterScale})`,
                    }}
                    className="group absolute z-10 flex flex-col items-center cursor-pointer focus:outline-none"
                    title={`Travel to ${reg.name}`}
                  >
                    <div
                      className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center text-[10px] shadow-md transition-transform group-hover:scale-115 ${
                        isHere
                          ? 'bg-[#0d2d3b] border-[#0ac8b9] text-[#0ac8b9]'
                          : 'bg-[#07111e]/90 border-[#c89b3c]/85 text-[#f0e6d2]'
                      }`}
                    >
                      🧭
                    </div>
                    <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#020812]/88 border border-[#1e3550] text-[9px] font-display font-bold text-[#e2e8f0] whitespace-nowrap">
                      {reg.name}
                    </span>
                  </button>
                );
              })}

              {/* PERMANENT GUILD HQ PINS */}
              {guilds
                .filter((g) => g.hqPlaced)
                .map((guild) => (
                  <button
                    key={guild.id}
                    type="button"
                    onClick={() => {
                      if (dragMovedRef.current) return;
                      onInspectGuild?.(guild.id);
                    }}
                    style={{
                      left: `${guild.hqX}%`,
                      top: `${guild.hqY}%`,
                      transform: `translate(-50%, -50%) scale(${counterScale})`,
                    }}
                    className="group absolute z-[15] flex flex-col items-center cursor-pointer focus:outline-none"
                    title={`[${guild.tag}] ${guild.name} Guild HQ (${(guild.memberUids || []).length}/${guild.maxMembers || 50} members)`}
                  >
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border-2 border-[#facc15] bg-[#161006] shadow-[0_0_16px_rgba(250,204,21,0.55)] overflow-hidden flex items-center justify-center transition-transform group-hover:scale-115">
                      {guild.emblemUrl ? (
                        <img src={guild.emblemUrl} alt={guild.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] font-mono font-bold text-[#facc15]">{guild.tag.slice(0, 3)}</span>
                      )}
                    </div>
                    <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#140e04]/92 border border-[#c89b3c] text-[9px] font-mono font-bold text-[#facc15] whitespace-nowrap">
                      🏰 [{guild.tag}] HQ
                    </span>
                  </button>
                ))}

              {/* OTHER ACTIVE ONLINE PLAYER TOKENS */}
              {visiblePlayers.map((player, idx) => {
                const coords = getPlayerCoords(player, idx);
                const vfx = getProfileVfxPreset(player.profileVfx);
                const isOnline = player.online && now - (player.lastSeenAt || 0) < 15 * 60 * 1000;
                return (
                  <button
                    key={player.uid}
                    type="button"
                    disabled={Boolean(travelAnim)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragMovedRef.current) return;
                      handleTravelToPlayer(player, idx);
                    }}
                    style={{
                      left: `${coords.x}%`,
                      top: `${coords.y}%`,
                      transform: `translate(-50%, -50%) scale(${counterScale})`,
                    }}
                    className="group absolute z-20 flex flex-col items-center cursor-pointer focus:outline-none hover:z-30"
                    title={`Click to travel to ${player.username} (${player.characterName} Lv.${player.characterLevel})`}
                  >
                    <div className="transition-transform duration-150 group-hover:scale-115">
                      <ProfileAvatarVfx
                        src={player.avatarUrl || player.characterPortrait}
                        name={player.username}
                        vfxId={player.profileVfx}
                        sizeClass="w-9 h-9 sm:w-10 sm:h-10 text-xs"
                        showOnlineDot
                        isOnline={isOnline}
                      />
                    </div>
                    <div
                      className={`mt-0.5 px-2 py-0.5 rounded-full bg-[#020812]/92 border text-[9px] font-display font-bold whitespace-nowrap shadow-lg ${vfx.cardAuraClass} ${vfx.nameGlowClass}`}
                    >
                      {player.username} · Lv.{player.characterLevel || 1}
                    </div>
                  </button>
                );
              })}

              {/* MY LIVE CHARACTER TOKEN */}
              <div
                style={{
                  left: `${myPos.x}%`,
                  top: `${myPos.y}%`,
                  transform: `translate(-50%, -50%) scale(${counterScale})`,
                }}
                className="absolute z-25 flex flex-col items-center pointer-events-none"
              >
                <div className="relative">
                  <span className="absolute -inset-1.5 rounded-full bg-[#0ac8b9]/25 animate-ping" />
                  <ProfileAvatarVfx
                    src={currentProfile.avatarUrl || linkedCharacter.portrait}
                    name={currentProfile.username}
                    vfxId={currentProfile.profileVfx}
                    sizeClass="w-10 h-10 sm:w-11 sm:h-11 text-xs"
                    showOnlineDot
                    isOnline
                  />
                </div>
                <span className={`mt-0.5 px-2 py-0.5 rounded-full bg-[#041b26]/95 border border-[#0ac8b9] text-[9px] font-mono font-bold whitespace-nowrap shadow-lg ${myVfx.nameGlowClass}`}>
                  YOU ({linkedCharacter.name})
                </span>
              </div>
            </div>

            {/* PLAYER ENCOUNTER QUICK-INTERACTION OVERLAY ON ARRIVAL */}
            {encounterPlayer && (
              <div
                data-map-hud="true"
                className="absolute inset-x-3 bottom-3 sm:inset-x-auto sm:left-4 sm:bottom-4 sm:w-[370px] z-40 animate-fade-in"
              >
                <div
                  className={`hextech-panel border-2 bg-[#040c18]/96 backdrop-blur-md p-4 shadow-[0_18px_48px_rgba(0,0,0,0.9)] space-y-3 ${
                    getProfileVfxPreset(encounterPlayer.profileVfx).cardAuraClass
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProfileAvatarVfx
                        src={encounterPlayer.avatarUrl || encounterPlayer.characterPortrait}
                        name={encounterPlayer.username}
                        vfxId={encounterPlayer.profileVfx}
                        sizeClass="w-12 h-12 text-base"
                        showOnlineDot
                        isOnline={encounterPlayer.online}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#0ac8b9] flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Player Encounter · {SOLO_REGIONS[myPos.regionId]?.name}</span>
                        </div>
                        <h3
                          className={`font-display text-base font-bold truncate ${
                            getProfileVfxPreset(encounterPlayer.profileVfx).nameGlowClass
                          }`}
                        >
                          {encounterPlayer.username}
                        </h3>
                        <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                          {encounterPlayer.characterName} · Lv.{encounterPlayer.characterLevel || 1}{' '}
                          {encounterPlayer.characterClass}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEncounterPlayer(null)}
                      className="p-1 rounded bg-[#091428] border border-[#1e3550] text-[#94a3b8] hover:text-white cursor-pointer"
                      aria-label="Close encounter menu"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {encounterPlayer.bio && (
                    <p className="text-[11px] text-[#cbd5e1] italic bg-[#020812]/80 border border-[#1e3550] rounded px-2.5 py-1.5">
                      &ldquo;{encounterPlayer.bio}&rdquo;
                    </p>
                  )}

                  {/* Three Quick Encounter Actions: Offer a Fight | Chat | Trade */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const target = encounterPlayer;
                        setEncounterPlayer(null);
                        await onOfferFightToPlayer(target);
                      }}
                      className="py-2.5 px-2 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-500/80 text-red-100 text-xs font-display font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Swords className="w-4 h-4 text-red-300" />
                      <span>Offer a Fight</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setChatTarget(encounterPlayer);
                        setEncounterPlayer(null);
                      }}
                      className="py-2.5 px-2 rounded-lg bg-[#092434] hover:bg-[#0e364d] border border-[#0ac8b9]/80 text-[#7ef9ee] text-xs font-display font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 text-[#0ac8b9]" />
                      <span>Chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTradeTarget({ profile: encounterPlayer });
                        setEncounterPlayer(null);
                      }}
                      className="py-2.5 px-2 rounded-lg bg-[#261b08] hover:bg-[#38270b] border border-[#c89b3c] text-[#fde047] text-xs font-display font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <ArrowLeftRight className="w-4 h-4 text-[#facc15]" />
                      <span>Trade</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: LIVE ONLINE PLAYERS ON THE MAP */}
        <aside className="hextech-panel border-[#1e3550] overflow-hidden flex flex-col">
          <div className="p-3.5 bg-[#071326] border-b border-[#1e3550] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0ac8b9]" />
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#f0e6d2]">
                Realm Adventurers
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowOfflinePlayers((v) => !v)}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#020812] border border-[#1e3550] text-[#0ac8b9] hover:border-[#0ac8b9] cursor-pointer"
            >
              {showOfflinePlayers ? 'All Players' : 'Online Only'}
            </button>
          </div>

          <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto bg-[#030914]">
            {visiblePlayers.length === 0 ? (
              <div className="p-5 text-center space-y-2">
                <p className="text-xs text-[#94a3b8]">
                  No other adventurers are currently active in this view.
                </p>
                {!showOfflinePlayers && allProfiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowOfflinePlayers(true)}
                    className="px-3 py-1.5 rounded bg-[#0a1d33] border border-[#0ac8b9]/60 text-[11px] font-mono text-[#0ac8b9] cursor-pointer"
                  >
                    Show All {allProfiles.length - 1} Registered Players
                  </button>
                )}
              </div>
            ) : (
              visiblePlayers.map((p, idx) => {
                const coords = getPlayerCoords(p, idx);
                const vfx = getProfileVfxPreset(p.profileVfx);
                const isOnline = p.online && now - (p.lastSeenAt || 0) < 15 * 60 * 1000;
                return (
                  <div
                    key={p.uid}
                    className={`p-3 rounded-lg bg-[#081324] border space-y-2 ${vfx.cardAuraClass}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <ProfileAvatarVfx
                        src={p.avatarUrl || p.characterPortrait}
                        name={p.username}
                        vfxId={p.profileVfx}
                        sizeClass="w-10 h-10 text-xs"
                        showOnlineDot
                        isOnline={isOnline}
                      />
                      <div className="min-w-0 flex-1">
                        <div className={`font-display font-bold text-xs truncate ${vfx.nameGlowClass}`}>
                          {p.username}
                        </div>
                        <div className="text-[10px] font-mono text-[#0ac8b9] truncate">
                          {p.characterName} · Lv.{p.characterLevel || 1}
                        </div>
                        <div className="text-[10px] font-mono text-[#94a3b8] truncate">
                          📍 {SOLO_REGIONS[coords.regionId]?.name || coords.regionId}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(travelAnim)}
                      onClick={() => handleTravelToPlayer(p, idx)}
                      className="w-full py-1.5 px-2.5 rounded bg-[#0c2538] hover:bg-[#123854] border border-[#0ac8b9]/75 text-[11px] font-bold text-[#7ef9ee] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Travel &amp; Meet</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {/* Direct Chat Modal */}
      {chatTarget && (
        <CoopDirectChatModal
          currentProfile={currentProfile}
          targetProfile={chatTarget}
          onClose={() => setChatTarget(null)}
        />
      )}

      {/* Player-to-Player Trade Modal */}
      {tradeTarget && (
        <CoopPlayerTradeModal
          currentProfile={currentProfile}
          targetProfile={tradeTarget.profile}
          myCharacter={linkedCharacter}
          allCharacters={allCharacters}
          regionId={myPos.regionId}
          existingTradeId={tradeTarget.tradeId}
          onSaveCharacter={onSaveCharacter}
          onToast={onToast}
          onClose={() => setTradeTarget(null)}
        />
      )}
    </div>
  );
};
