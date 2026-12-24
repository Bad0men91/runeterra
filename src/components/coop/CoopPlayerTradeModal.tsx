import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  Character,
  CoopPlayerProfile,
  CoopTradeOffer,
  CoopTradeSideOffer,
  SoloRegionId,
} from '../../types';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import {
  ArrowLeftRight,
  CheckCircle2,
  Coins,
  Package,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';

interface CoopPlayerTradeModalProps {
  currentProfile: CoopPlayerProfile;
  targetProfile: CoopPlayerProfile;
  myCharacter: Character;
  allCharacters: Character[];
  regionId: SoloRegionId;
  existingTradeId?: string | null;
  onSaveCharacter: (char: Character) => Promise<void>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function buildTradeSessionId(uidA: string, uidB: string): string {
  return `trade_${[uidA, uidB].sort().join('_')}`;
}

export const CoopPlayerTradeModal: React.FC<CoopPlayerTradeModalProps> = ({
  currentProfile,
  targetProfile,
  myCharacter,
  allCharacters,
  regionId,
  existingTradeId,
  onSaveCharacter,
  onToast,
  onClose,
}) => {
  const tradeId = useMemo(
    () => existingTradeId || buildTradeSessionId(currentProfile.uid, targetProfile.uid),
    [existingTradeId, currentProfile.uid, targetProfile.uid]
  );

  const [tradeDoc, setTradeDoc] = useState<CoopTradeOffer | null>(null);
  const [goldInput, setGoldInput] = useState<number>(0);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const myInventory = Array.isArray(myCharacter.inventory) ? myCharacter.inventory.filter(Boolean) : [];
  const myGold = Number(myCharacter.wallet?.goldGears || 0);

  // Subscribe to shared trade document
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'coopTrades', tradeId),
      (snap) => {
        if (snap.exists()) {
          const data = { ...(snap.data() as CoopTradeOffer), id: snap.id };
          setTradeDoc(data);
          const mySide = data.offers?.[currentProfile.uid];
          if (mySide && data.status === 'open') {
            setSelectedItems(Array.isArray(mySide.items) ? mySide.items : []);
            setGoldInput(Number(mySide.goldGears || 0));
          }
        } else {
          setTradeDoc(null);
        }
      },
      (err) => console.warn('Trade listener warning:', err)
    );
    return () => unsub();
  }, [tradeId, currentProfile.uid]);

  // Ensure an open trade document exists when opening the window
  const handleStartOrResetTrade = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const mySide: CoopTradeSideOffer = {
        uid: currentProfile.uid,
        username: currentProfile.username,
        characterId: myCharacter.id,
        characterName: myCharacter.name,
        items: [],
        goldGears: 0,
        accepted: false,
        applied: false,
      };
      const targetSide: CoopTradeSideOffer = {
        uid: targetProfile.uid,
        username: targetProfile.username,
        characterId: targetProfile.characterId || '',
        characterName: targetProfile.characterName || targetProfile.username,
        items: [],
        goldGears: 0,
        accepted: false,
        applied: false,
      };
      const fresh: CoopTradeOffer = {
        id: tradeId,
        participantUids: [currentProfile.uid, targetProfile.uid].sort(),
        initiatorUid: currentProfile.uid,
        status: 'open',
        regionId,
        offers: {
          [currentProfile.uid]: mySide,
          [targetProfile.uid]: targetSide,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await setDoc(doc(db, 'coopTrades', tradeId), sanitizeForFirestore(fresh));
      setSelectedItems([]);
      setGoldInput(0);
      onToast(`Opened trade window with ${targetProfile.username}.`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!tradeDoc) {
      handleStartOrResetTrade();
    }
  }, [tradeDoc === null]);

  const mySide = tradeDoc?.offers?.[currentProfile.uid];
  const partnerSide = tradeDoc?.offers?.[targetProfile.uid];

  const syncMyOffer = async (nextItems: string[], nextGold: number) => {
    if (!tradeDoc || tradeDoc.status !== 'open') return;
    const clampedGold = Math.max(0, Math.min(myGold, Math.floor(nextGold || 0)));
    setSelectedItems(nextItems);
    setGoldInput(clampedGold);
    await updateDoc(
      doc(db, 'coopTrades', tradeId),
      sanitizeForFirestore({
        [`offers.${currentProfile.uid}.items`]: nextItems,
        [`offers.${currentProfile.uid}.goldGears`]: clampedGold,
        [`offers.${currentProfile.uid}.characterId`]: myCharacter.id,
        [`offers.${currentProfile.uid}.characterName`]: myCharacter.name,
        // Reset both accept flags whenever an offer changes for fair trading!
        [`offers.${currentProfile.uid}.accepted`]: false,
        [`offers.${targetProfile.uid}.accepted`]: false,
        updatedAt: Date.now(),
      })
    );
  };

  const toggleItem = (itemName: string) => {
    if (!tradeDoc || tradeDoc.status !== 'open') return;
    const existsIdx = selectedItems.indexOf(itemName);
    const next =
      existsIdx >= 0
        ? selectedItems.filter((_, i) => i !== existsIdx)
        : [...selectedItems, itemName];
    syncMyOffer(next, goldInput);
  };

  // Finalize exchange across both character sheets once both sides accept
  const finalizeExchange = async (liveTrade: CoopTradeOffer) => {
    const mine = liveTrade.offers[currentProfile.uid];
    const theirs = liveTrade.offers[targetProfile.uid];
    if (!mine || !theirs) return;

    const myCharLive = allCharacters.find((c) => c.id === mine.characterId) || myCharacter;
    const partnerCharLive = allCharacters.find((c) => c.id === theirs.characterId) || null;

    // 1. Update my character sheet (remove my offered items/gold, add partner's items/gold)
    const nextMyInv = [...(myCharLive.inventory || [])];
    mine.items.forEach((it) => {
      const idx = nextMyInv.indexOf(it);
      if (idx >= 0) nextMyInv.splice(idx, 1);
    });
    theirs.items.forEach((it) => nextMyInv.push(it));

    const nextMyGold = Math.max(
      0,
      Number(myCharLive.wallet?.goldGears || 0) - Number(mine.goldGears || 0) + Number(theirs.goldGears || 0)
    );

    await onSaveCharacter({
      ...myCharLive,
      inventory: nextMyInv,
      wallet: {
        ...(myCharLive.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
        goldGears: nextMyGold,
      },
    });

    // 2. Update partner character sheet if loaded in realm
    if (partnerCharLive) {
      const nextPartnerInv = [...(partnerCharLive.inventory || [])];
      theirs.items.forEach((it) => {
        const idx = nextPartnerInv.indexOf(it);
        if (idx >= 0) nextPartnerInv.splice(idx, 1);
      });
      mine.items.forEach((it) => nextPartnerInv.push(it));

      const nextPartnerGold = Math.max(
        0,
        Number(partnerCharLive.wallet?.goldGears || 0) - Number(theirs.goldGears || 0) + Number(mine.goldGears || 0)
      );

      await onSaveCharacter({
        ...partnerCharLive,
        inventory: nextPartnerInv,
        wallet: {
          ...(partnerCharLive.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
          goldGears: nextPartnerGold,
        },
      });
    }

    await updateDoc(
      doc(db, 'coopTrades', tradeId),
      sanitizeForFirestore({
        status: 'completed',
        [`offers.${currentProfile.uid}.applied`]: true,
        [`offers.${targetProfile.uid}.applied`]: true,
        updatedAt: Date.now(),
      })
    );

    onToast(`Trade completed with ${targetProfile.username}! Inventories and Gold Gears updated.`);
  };

  const handleToggleAccept = async () => {
    if (!tradeDoc || tradeDoc.status !== 'open' || busy) return;
    setBusy(true);
    try {
      const nextAccepted = !mySide?.accepted;
      const partnerAlreadyAccepted = Boolean(partnerSide?.accepted);

      await updateDoc(
        doc(db, 'coopTrades', tradeId),
        sanitizeForFirestore({
          [`offers.${currentProfile.uid}.accepted`]: nextAccepted,
          updatedAt: Date.now(),
        })
      );

      if (nextAccepted && partnerAlreadyAccepted) {
        const updatedSnapshot: CoopTradeOffer = {
          ...tradeDoc,
          offers: {
            ...tradeDoc.offers,
            [currentProfile.uid]: {
              ...(tradeDoc.offers[currentProfile.uid] || {
                uid: currentProfile.uid,
                username: currentProfile.username,
                characterId: myCharacter.id,
                characterName: myCharacter.name,
                items: selectedItems,
                goldGears: goldInput,
                accepted: true,
                applied: false,
              }),
              accepted: true,
            },
          },
        };
        await finalizeExchange(updatedSnapshot);
      } else if (nextAccepted) {
        onToast(`Offer locked! Waiting for ${targetProfile.username} to accept.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCancelTrade = async () => {
    if (tradeDoc && tradeDoc.status === 'open') {
      await updateDoc(
        doc(db, 'coopTrades', tradeId),
        sanitizeForFirestore({
          status: 'cancelled',
          updatedAt: Date.now(),
        })
      ).catch(() => {});
    }
    onClose();
  };

  const partnerVfx = getProfileVfxPreset(targetProfile.profileVfx);

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Trade Window with ${targetProfile.username}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl hextech-panel border-2 border-[#c89b3c] bg-[#040a15] overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#181207] via-[#091628] to-[#040c18] border-b border-[#c89b3c]/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#241a08] border border-[#facc15] flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-5 h-5 text-[#facc15]" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#facc15]">
                Player-to-Player Exchange
              </div>
              <h3 className="font-display text-lg font-bold text-[#f0e6d2] truncate">
                Trading with {targetProfile.username}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#091428] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close trade window"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Banners */}
        {tradeDoc?.status === 'completed' && (
          <div className="p-4 bg-emerald-950/60 border-b border-emerald-500/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-emerald-200 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Trade completed! Items and Gold Gears have been exchanged cleanly.</span>
            </div>
            <button
              type="button"
              onClick={handleStartOrResetTrade}
              className="px-3 py-1.5 rounded bg-emerald-800 hover:bg-emerald-700 text-xs font-bold text-white cursor-pointer"
            >
              Start New Trade
            </button>
          </div>
        )}

        {tradeDoc?.status === 'cancelled' && (
          <div className="p-4 bg-rose-950/50 border-b border-rose-600/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-rose-200">
              <XCircle className="w-4 h-4 text-rose-400" />
              <span>Previous trade session was cancelled.</span>
            </div>
            <button
              type="button"
              onClick={handleStartOrResetTrade}
              className="px-3 py-1.5 rounded bg-[#0e263d] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] cursor-pointer"
            >
              Open Fresh Trade
            </button>
          </div>
        )}

        {/* Dual Offer Columns */}
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto">
          {/* LEFT: MY OFFER */}
          <div className="rounded-xl bg-[#071224] border border-[#0ac8b9]/65 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e3550]">
              <div className="flex items-center gap-2 min-w-0">
                <ProfileAvatarVfx
                  src={currentProfile.avatarUrl}
                  name={currentProfile.username}
                  vfxId={currentProfile.profileVfx}
                  sizeClass="w-9 h-9 text-xs"
                />
                <div className="min-w-0">
                  <div className="text-xs font-display font-bold text-[#0ac8b9] truncate">
                    Your Offer ({myCharacter.name})
                  </div>
                  <div className="text-[10px] font-mono text-[#94a3b8]">
                    Available: {myGold} GG · {myInventory.length} items
                  </div>
                </div>
              </div>
              {mySide?.accepted && (
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400 text-[10px] font-mono font-bold text-emerald-300">
                  LOCKED
                </span>
              )}
            </div>

            {/* Gold Gears Input */}
            <div className="flex items-center gap-2 bg-[#020812] border border-[#1e3550] rounded-lg p-2.5">
              <Coins className="w-4 h-4 text-[#facc15] shrink-0" />
              <label htmlFor="trade-gold-input" className="text-xs font-mono text-[#cbd5e1] shrink-0">
                Offer GG:
              </label>
              <input
                id="trade-gold-input"
                type="number"
                min={0}
                max={myGold}
                disabled={tradeDoc?.status !== 'open'}
                value={goldInput}
                onChange={(e) => syncMyOffer(selectedItems, Number(e.target.value))}
                className="flex-1 bg-transparent text-right font-mono font-bold text-sm text-[#facc15] focus:outline-none"
              />
            </div>

            {/* Selectable Inventory Items */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-[#94a3b8] flex items-center gap-1">
                <Package className="w-3 h-3 text-[#0ac8b9]" />
                <span>Click items from your bag to offer ({selectedItems.length} selected)</span>
              </div>
              {myInventory.length === 0 ? (
                <p className="text-xs text-[#64748b] italic py-3">Your inventory bag is empty.</p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  {myInventory.map((item, idx) => {
                    const isOffered = selectedItems.includes(item);
                    return (
                      <button
                        key={`${item}-${idx}`}
                        type="button"
                        disabled={tradeDoc?.status !== 'open'}
                        onClick={() => toggleItem(item)}
                        className={`w-full text-left px-2.5 py-1.5 rounded border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isOffered
                            ? 'bg-[#0c2d3b] border-[#0ac8b9] text-white font-semibold'
                            : 'bg-[#030a16] border-[#1e3550] text-[#cbd5e1] hover:border-[#c89b3c]'
                        }`}
                      >
                        <span className="truncate">{item}</span>
                        <span className="text-[10px] font-mono shrink-0 text-[#0ac8b9]">
                          {isOffered ? 'Offered ✓' : '+ Add'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: PARTNER'S OFFER */}
          <div className={`rounded-xl bg-[#071224] border p-4 space-y-3 ${partnerVfx.cardAuraClass}`}>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e3550]">
              <div className="flex items-center gap-2 min-w-0">
                <ProfileAvatarVfx
                  src={targetProfile.avatarUrl}
                  name={targetProfile.username}
                  vfxId={targetProfile.profileVfx}
                  sizeClass="w-9 h-9 text-xs"
                />
                <div className="min-w-0">
                  <div className={`text-xs font-display font-bold truncate ${partnerVfx.nameGlowClass}`}>
                    {targetProfile.username}&apos;s Offer
                  </div>
                  <div className="text-[10px] font-mono text-[#94a3b8]">
                    {partnerSide?.characterName || targetProfile.characterName}
                  </div>
                </div>
              </div>
              {partnerSide?.accepted ? (
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400 text-[10px] font-mono font-bold text-emerald-300">
                  LOCKED
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#030a16] border border-[#1e3550] text-[10px] font-mono text-[#94a3b8]">
                  Editing...
                </span>
              )}
            </div>

            <div className="flex items-center justify-between bg-[#020812] border border-[#1e3550] rounded-lg p-2.5 text-xs font-mono">
              <span className="text-[#94a3b8] flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#facc15]" /> Offered Gold Gears:
              </span>
              <span className="font-bold text-sm text-[#facc15]">{partnerSide?.goldGears || 0} GG</span>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-[#94a3b8]">
                Offered Items ({partnerSide?.items?.length || 0})
              </div>
              {!partnerSide?.items?.length ? (
                <div className="p-4 rounded-lg bg-[#030a16] border border-[#1e3550]/70 text-center text-xs text-[#64748b] italic">
                  Waiting for {targetProfile.username} to place items on the table...
                </div>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {partnerSide.items.map((item, idx) => (
                    <div
                      key={`${item}-${idx}`}
                      className="px-2.5 py-1.5 rounded bg-[#141a0a] border border-[#c89b3c]/70 text-xs text-[#fde047] font-semibold"
                    >
                      ✦ {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="p-4 bg-[#060f1e] border-t border-[#1e3550] flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono text-[#94a3b8] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0ac8b9] shrink-0" />
            <span>Both players must click Lock &amp; Accept. Any edit unlocks both sides.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancelTrade}
              className="px-3.5 py-2 rounded-lg bg-[#091428] hover:bg-red-950/60 border border-[#1e3550] hover:border-red-600/70 text-xs text-[#cbd5e1] hover:text-red-200 cursor-pointer"
            >
              Cancel Trade
            </button>
            {tradeDoc?.status === 'open' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleToggleAccept}
                className={`px-5 py-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  mySide?.accepted
                    ? 'bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-white'
                    : 'hextech-btn-gold'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {mySide?.accepted
                    ? 'Accepted (Click to Unlock)'
                    : partnerSide?.accepted
                      ? 'Confirm & Complete Trade'
                      : 'Lock & Accept Trade'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
