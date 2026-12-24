import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Gavel,
  Hammer,
  Plus,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { GENERATED_ART } from '../data/visualAssets';
import {
  BLACK_MARKET_LOT_PRESETS,
  NPC_RIVAL_BIDDERS,
} from '../data/campaignSystemsData';
import { AuctionBidEntry, BlackMarketAuctionState } from '../types';

export const BlackMarketAuctionTab: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    characters,
    saveCharacter,
    dmUnlocked,
    showToast,
    triggerBurst,
  } = useCampaign();

  const [bidderCharId, setBidderCharId] = useState<string>(characters[0]?.id || '');
  const [customBidAmount, setCustomBidAmount] = useState<string>('');
  const [nowTs, setNowTs] = useState<number>(Date.now());

  // Admin Launcher State
  const [selectedPresetId, setSelectedPresetId] = useState<string>(BLACK_MARKET_LOT_PRESETS[0].id);
  const [itemName, setItemName] = useState<string>(BLACK_MARKET_LOT_PRESETS[0].itemName);
  const [itemDesc, setItemDesc] = useState<string>(BLACK_MARKET_LOT_PRESETS[0].itemDescription);
  const [itemCategory, setItemCategory] = useState<string>(BLACK_MARKET_LOT_PRESETS[0].itemCategory);
  const [rarity, setRarity] = useState<BlackMarketAuctionState['rarity']>(BLACK_MARKET_LOT_PRESETS[0].rarity);
  const [icon, setIcon] = useState<string>(BLACK_MARKET_LOT_PRESETS[0].icon);
  const [currency, setCurrency] = useState<'goldGears' | 'silverSerpents'>(BLACK_MARKET_LOT_PRESETS[0].currency);
  const [startingBid, setStartingBid] = useState<number>(BLACK_MARKET_LOT_PRESETS[0].startingBid);
  const [minIncrement, setMinIncrement] = useState<number>(BLACK_MARKET_LOT_PRESETS[0].minIncrement);
  const [durationSec, setDurationSec] = useState<number>(120);
  const [npcRivalsEnabled, setNpcRivalsEnabled] = useState<boolean>(true);
  const [npcMaxCeiling, setNpcMaxCeiling] = useState<number>(BLACK_MARKET_LOT_PRESETS[0].npcMaxCeiling);

  const auction = campaign.blackMarketAuction || null;
  const isLive = Boolean(auction && auction.status === 'live');
  const activeBidder = useMemo(
    () => characters.find((c) => c.id === bidderCharId) || characters[0] || null,
    [characters, bidderCharId]
  );

  const npcLastBidRef = useRef<number>(0);
  const settlingRef = useRef<boolean>(false);

  // Ticking countdown clock
  useEffect(() => {
    if (!isLive) return;
    const iv = setInterval(() => setNowTs(Date.now()), 500);
    return () => clearInterval(iv);
  }, [isLive]);

  const secsLeft = auction && auction.status === 'live'
    ? Math.max(0, Math.ceil((auction.endsAtTimestamp - nowTs) / 1000))
    : 0;

  // Automatic Rival NPC Bidder loop while auction is live
  useEffect(() => {
    if (!auction || auction.status !== 'live' || !auction.npcRivalsEnabled) return;
    if (secsLeft <= 2) return;
    if (auction.highestBidderType === 'npc') return;
    if (auction.currentBid >= auction.npcMaxCeiling) return;

    const timer = setTimeout(async () => {
      const now = Date.now();
      if (now - npcLastBidRef.current < 7000) return;
      if (auction.currentBid + auction.minIncrement > auction.npcMaxCeiling) return;
      npcLastBidRef.current = now;

      const rival = NPC_RIVAL_BIDDERS[Math.floor(Math.random() * NPC_RIVAL_BIDDERS.length)];
      const nextAmt = Math.min(
        auction.npcMaxCeiling,
        auction.currentBid + auction.minIncrement * (Math.random() < 0.35 ? 2 : 1)
      );
      const entry: AuctionBidEntry = {
        id: `bid-npc-${now}`,
        bidderName: rival.name,
        bidderType: 'npc',
        amount: nextAmt,
        currency: auction.currency,
        timestamp: new Date().toISOString(),
        taunt: rival.taunt,
      };
      const extendedEnds =
        auction.endsAtTimestamp - now < 15000 ? now + 15000 : auction.endsAtTimestamp;

      await saveCampaign({
        blackMarketAuction: {
          ...auction,
          currentBid: nextAmt,
          highestBidderName: rival.name,
          highestBidderType: 'npc',
          highestBidderCharId: undefined,
          endsAtTimestamp: extendedEnds,
          bidHistory: [entry, ...(auction.bidHistory || [])].slice(0, 30),
        },
      });
    }, 6500);

    return () => clearTimeout(timer);
  }, [auction, secsLeft, saveCampaign]);

  const handleFinalizeSale = async (targetAuction: BlackMarketAuctionState) => {
    if (settlingRef.current || targetAuction.settled) return;
    settlingRef.current = true;
    try {
      const finalized: BlackMarketAuctionState = {
        ...targetAuction,
        status: 'sold',
        settled: true,
      };

      if (finalized.highestBidderType === 'player' && finalized.highestBidderCharId) {
        const winner = characters.find((c) => c.id === finalized.highestBidderCharId);
        if (winner) {
          const currKey = finalized.currency;
          const prevBal = Number(winner.wallet?.[currKey] || 0);
          const nextWallet = {
            ...winner.wallet,
            [currKey]: Math.max(0, prevBal - finalized.currentBid),
          };
          const itemTag = `${finalized.itemName} [Black Market ${finalized.rarity}]`;
          const ledgerEntry = {
            id: `auc-${Date.now()}`,
            currency: currKey,
            amount: finalized.currentBid,
            direction: 'spend' as const,
            note: `Won Bilgewater Black Market Auction: ${finalized.itemName}`,
            date: new Date().toISOString().slice(0, 10),
          };
          await saveCharacter({
            ...winner,
            wallet: nextWallet,
            inventory: [...(winner.inventory || []), itemTag],
            ledger: [ledgerEntry, ...(winner.ledger || [])].slice(0, 80),
          });
          showToast(
            `SOLD! ${winner.name} won ${finalized.itemName} for ${finalized.currentBid} ${currKey === 'goldGears' ? 'GG' : 'SS'}!`
          );
        }
      } else if (finalized.highestBidderType === 'npc') {
        showToast(
          `Hammer down! ${finalized.highestBidderName} outbid the party for ${finalized.itemName}.`
        );
      } else {
        showToast(`Auction closed with no bids on ${finalized.itemName}.`);
      }

      await saveCampaign({
        blackMarketAuction: finalized,
        auctionHistory: [finalized, ...(campaign.auctionHistory || []).filter((h) => h.id !== finalized.id)].slice(0, 20),
      });
    } finally {
      settlingRef.current = false;
    }
  };

  // Auto-settle when live timer hits 0
  useEffect(() => {
    if (auction && auction.status === 'live' && secsLeft === 0 && !auction.settled) {
      handleFinalizeSale(auction);
    }
  }, [auction, secsLeft]);

  const handleLoadPreset = (presetId: string) => {
    const p = BLACK_MARKET_LOT_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setSelectedPresetId(p.id);
    setItemName(p.itemName);
    setItemDesc(p.itemDescription);
    setItemCategory(p.itemCategory);
    setRarity(p.rarity);
    setIcon(p.icon);
    setCurrency(p.currency);
    setStartingBid(p.startingBid);
    setMinIncrement(p.minIncrement);
    setNpcMaxCeiling(p.npcMaxCeiling);
  };

  const handleStartAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const now = Date.now();
    const newAuction: BlackMarketAuctionState = {
      id: `auction-${now}`,
      status: 'live',
      itemName: itemName.trim(),
      itemDescription: itemDesc.trim() || 'Rare smuggled contraband from the Slaughter Docks.',
      itemCategory: itemCategory.trim() || 'Contraband',
      rarity,
      icon: icon || '📦',
      currency,
      startingBid: Math.max(10, Number(startingBid) || 100),
      minIncrement: Math.max(5, Number(minIncrement) || 10),
      currentBid: Math.max(10, Number(startingBid) || 100),
      highestBidderName: 'Opening Reserve',
      highestBidderType: 'none',
      endsAtTimestamp: now + durationSec * 1000,
      npcRivalsEnabled,
      npcMaxCeiling: Math.max(startingBid + minIncrement * 2, Number(npcMaxCeiling) || startingBid * 2),
      bidHistory: [],
      settled: false,
      createdAt: new Date().toISOString(),
    };

    npcLastBidRef.current = now;
    await saveCampaign({ blackMarketAuction: newAuction });
    showToast(`Bilgewater Black Market Auction LIVE: ${newAuction.itemName}!`);
  };

  const handlePlaceBid = async (amount: number, e?: React.MouseEvent) => {
    if (!auction || auction.status !== 'live') return;
    if (!activeBidder) {
      showToast('Create or select a champion before bidding.');
      return;
    }
    const minRequired =
      auction.highestBidderType === 'none'
        ? auction.startingBid
        : auction.currentBid + auction.minIncrement;
    if (amount < minRequired) {
      showToast(`Minimum valid bid is ${minRequired} ${auction.currency === 'goldGears' ? 'GG' : 'SS'}.`);
      return;
    }
    const balance = Number(activeBidder.wallet?.[auction.currency] || 0);
    if (balance < amount) {
      showToast(
        `${activeBidder.name} only has ${balance.toLocaleString()} ${auction.currency === 'goldGears' ? 'GG' : 'SS'}.`
      );
      return;
    }

    const now = Date.now();
    const entry: AuctionBidEntry = {
      id: `bid-p-${now}`,
      bidderName: activeBidder.name,
      bidderType: 'player',
      characterId: activeBidder.id,
      amount,
      currency: auction.currency,
      timestamp: new Date().toISOString(),
    };

    // Anti-snipe extension: bids placed with < 15s left add 10s
    const nextEnd = auction.endsAtTimestamp - now < 15000 ? now + 15000 : auction.endsAtTimestamp;

    await saveCampaign({
      blackMarketAuction: {
        ...auction,
        currentBid: amount,
        highestBidderName: activeBidder.name,
        highestBidderType: 'player',
        highestBidderCharId: activeBidder.id,
        endsAtTimestamp: nextEnd,
        bidHistory: [entry, ...(auction.bidHistory || [])].slice(0, 30),
      },
    });

    setCustomBidAmount('');
    if (e) triggerBurst(e.clientX, e.clientY, { count: 12, spread: 36, colors: ['#facc15', '#0ac8b9'] });
    showToast(`${activeBidder.name} bid ${amount.toLocaleString()} ${auction.currency === 'goldGears' ? 'GG' : 'SS'}!`);
  };

  const currShort = auction?.currency === 'silverSerpents' ? 'SS' : 'GG';
  const currLabel = auction?.currency === 'silverSerpents' ? 'Silver Serpents' : 'Gold Gears';
  const nextMinBid = auction
    ? auction.highestBidderType === 'none'
      ? auction.startingBid
      : auction.currentBid + auction.minIncrement
    : 0;
  const bidderBalance = activeBidder && auction ? Number(activeBidder.wallet?.[auction.currency] || 0) : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Illustrated Bilgewater Black Market Hero */}
      <div className="relative rounded-lg overflow-hidden border border-[#c89b3c]/70 shadow-xl">
        <div className="relative h-44 sm:h-52">
          <img
            src={GENERATED_ART.bilgewaterBlackMarket}
            alt="Bilgewater Black Market Underground Auction"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/72 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#0ac8b9]">
                Slaughter Docks Under-Cavern · Contraband &amp; One-of-a-Kind Relics
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#f0e6d2] mt-0.5">
                Bilgewater Black Market Auction
              </h1>
              <p className="text-xs sm:text-sm text-[#c9d4e4] max-w-2xl mt-1">
                Bid Gold Gears or Silver Serpents live against fellow party members and ruthless Runeterran NPC brokers before the auctioneer’s hammer drops.
              </p>
            </div>
            {isLive && (
              <div className="px-3.5 py-2 rounded bg-black/75 border border-[#facc15] text-right font-mono tabular-nums">
                <div className="text-[10px] text-[#facc15] uppercase">Live Timer</div>
                <div className={`text-2xl font-bold ${secsLeft <= 15 ? 'text-red-400' : 'text-[#f0e6d2]'}`}>
                  {Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, '0')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LIVE AUCTION FLOOR */}
      {auction ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 Cols: Lot Spotlight & Bidding Controls */}
          <div className="lg:col-span-7 hextech-panel p-5 border-[#c89b3c]/80 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1e3550]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-lg bg-[#010a13] border-2 border-[#c89b3c] flex items-center justify-center text-3xl shrink-0">
                  {auction.icon}
                </div>
                <div>
                  <div className="text-xs font-mono text-[#0ac8b9]">
                    {auction.rarity} · {auction.itemCategory} · {auction.status === 'live' ? 'Bidding Open' : 'Auction Closed'}
                  </div>
                  <h2 className="font-display font-bold text-xl text-[#f0e6d2] mt-0.5">
                    {auction.itemName}
                  </h2>
                </div>
              </div>

              {auction.status === 'live' ? (
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[11px] text-[#a0b0c8] flex items-center justify-end gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#facc15]" />
                    <span>Time Remaining</span>
                  </div>
                  <div className={`text-2xl font-bold ${secsLeft <= 15 ? 'text-red-400' : 'text-[#facc15]'}`}>
                    {Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, '0')}
                  </div>
                </div>
              ) : (
                <span className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> SOLD
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#c9d4e4] leading-relaxed">{auction.itemDescription}</p>

            {/* Current Highest Bid Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded bg-[#010a13] border border-[#c89b3c]/60">
                <div className="text-[11px] font-mono text-[#a0b0c8]">
                  {auction.highestBidderType === 'none' ? 'Opening Reserve' : 'Current High Bid'}
                </div>
                <div className="font-mono font-bold text-2xl text-[#facc15] tabular-nums mt-0.5">
                  {auction.currentBid.toLocaleString()} {currShort}
                </div>
                <div className="text-[11px] text-[#a0b0c8] mt-0.5">
                  Currency: {currLabel} · Min Step +{auction.minIncrement} {currShort}
                </div>
              </div>

              <div className="p-3.5 rounded bg-[#010a13] border border-[#1e3550]">
                <div className="text-[11px] font-mono text-[#a0b0c8]">Leading Bidder</div>
                <div className="font-display font-bold text-lg text-[#f0e6d2] mt-0.5 truncate">
                  {auction.highestBidderName}
                </div>
                <div className="text-[11px] font-mono text-[#0ac8b9] mt-0.5">
                  {auction.highestBidderType === 'player'
                    ? 'Party Champion'
                    : auction.highestBidderType === 'npc'
                      ? 'Rival NPC Broker'
                      : 'Awaiting First Paddle'}
                </div>
              </div>
            </div>

            {/* Player Bidding Controls */}
            {auction.status === 'live' && (
              <div className="p-4 rounded bg-[#071122] border border-[#1e3550] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label htmlFor="auction-bidder-select" className="text-xs text-[#a0b0c8]">
                      Bidding As:
                    </label>
                    <select
                      id="auction-bidder-select"
                      value={activeBidder?.id || ''}
                      onChange={(e) => setBidderCharId(e.target.value)}
                      className="bg-[#010a13] border border-[#785a28] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                    >
                      {characters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({Number(c.wallet?.[auction.currency] || 0).toLocaleString()} {currShort})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-xs font-mono text-[#facc15] tabular-nums">
                    Wallet: {bidderBalance.toLocaleString()} {currShort}
                  </div>
                </div>

                {/* Quick Bid Buttons */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: `Bid ${nextMinBid}`, amount: nextMinBid },
                    { label: `Bid ${nextMinBid + auction.minIncrement}`, amount: nextMinBid + auction.minIncrement },
                    { label: `Bid ${nextMinBid + auction.minIncrement * 3}`, amount: nextMinBid + auction.minIncrement * 3 },
                  ].map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={bidderBalance < opt.amount}
                      onClick={(e) => handlePlaceBid(opt.amount, e)}
                      className="py-2.5 px-3 rounded bg-[#18130a] hover:bg-[#2a200e] border border-[#c89b3c] text-[#facc15] font-mono font-bold text-xs tabular-nums disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      {opt.label} {currShort}
                    </button>
                  ))}
                </div>

                {/* Custom Bid Row */}
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={nextMinBid}
                    value={customBidAmount}
                    onChange={(e) => setCustomBidAmount(e.target.value)}
                    placeholder={`Custom bid (min ${nextMinBid} ${currShort})...`}
                    className="flex-1 bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono text-[#f0e6d2] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={(e) => handlePlaceBid(Number(customBidAmount) || nextMinBid, e)}
                    className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    <span>Raise Paddle</span>
                  </button>
                </div>

                {/* Admin Immediate Controls */}
                {dmUnlocked && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e3550]">
                    <span className="text-[11px] font-mono text-[#0ac8b9]">Admin Auctioneer Controls</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleFinalizeSale(auction)}
                        className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>Hammer Down &amp; Settle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveCampaign({ blackMarketAuction: null })}
                        className="px-3 py-1.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Lot</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {auction.status === 'sold' && dmUnlocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => saveCampaign({ blackMarketAuction: null })}
                  className="px-4 py-2 rounded bg-[#091428] hover:bg-[#112545] border border-[#785a28] text-xs text-[#f0e6d2] cursor-pointer"
                >
                  Clear Stage for Next Lot
                </button>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Live Bidding Feed */}
          <div className="lg:col-span-5 hextech-panel p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1e3550] pb-2">
              <h3 className="font-display font-bold text-sm text-[#f0e6d2] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#c89b3c]" />
                <span>Live Auction Floor Feed</span>
              </h3>
              <span className="text-[11px] font-mono text-[#a0b0c8] tabular-nums">
                {auction.bidHistory.length} Bids
              </span>
            </div>

            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {auction.bidHistory.length === 0 ? (
                <p className="text-xs text-[#8fa2bd] py-6 text-center">
                  The auctioneer taps the brass gavel. Place the opening bid!
                </p>
              ) : (
                auction.bidHistory.map((b, i) => (
                  <div
                    key={b.id}
                    className={`p-2.5 rounded border text-xs ${
                      i === 0
                        ? 'bg-[#1a1509] border-[#c89b3c]'
                        : 'bg-[#010a13] border-[#1e3550]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f0e6d2]">
                        {b.bidderName}{' '}
                        <span className="text-[10px] font-mono text-[#0ac8b9]">
                          ({b.bidderType === 'player' ? 'Champion' : 'NPC Rival'})
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[#facc15] tabular-nums">
                        {b.amount.toLocaleString()} {b.currency === 'silverSerpents' ? 'SS' : 'GG'}
                      </span>
                    </div>
                    {b.taunt && (
                      <p className="text-[11px] italic text-[#c9d4e4] mt-1">{b.taunt}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="hextech-panel p-8 text-center space-y-2">
          <Gavel className="w-10 h-10 text-[#c89b3c] mx-auto" />
          <h2 className="font-display font-bold text-lg text-[#f0e6d2]">
            The Auction Block Is Currently Quiet
          </h2>
          <p className="text-xs sm:text-sm text-[#a0b0c8] max-w-md mx-auto">
            {dmUnlocked
              ? 'Use the Admin Auctioneer Panel below to put a rare Bilgewater contraband item on the block!'
              : 'Wait for your Dungeon Master / Admin to ring the Bilgewater auction bell for a live contraband event.'}
          </p>
        </div>
      )}

      {/* ADMIN LIVE AUCTION LAUNCHER */}
      {dmUnlocked && (
        <form onSubmit={handleStartAuction} className="hextech-panel p-5 border-[#0ac8b9]/55 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
            <div>
              <div className="text-[11px] font-mono text-[#0ac8b9]">Admin Event Trigger</div>
              <h3 className="font-display font-bold text-base text-[#f0e6d2]">
                Launch Bilgewater Black Market Auction
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BLACK_MARKET_LOT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleLoadPreset(p.id)}
                  className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer ${
                    selectedPresetId === p.id
                      ? 'bg-[#c89b3c] text-[#010a13] border-[#f0e6d2] font-bold'
                      : 'bg-[#010a13] text-[#a0b0c8] border-[#1e3550] hover:text-white'
                  }`}
                >
                  {p.icon} {p.itemName.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Contraband Item Name *</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as any)}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
              >
                <option value="goldGears">Gold Gears (GG)</option>
                <option value="silverSerpents">Silver Serpents (SS)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Countdown Duration</label>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
              >
                <option value={60}>60 Seconds (Lightning)</option>
                <option value={120}>2 Minutes (Standard)</option>
                <option value={180}>3 Minutes</option>
                <option value={300}>5 Minutes</option>
              </select>
            </div>

            <div className="md:col-span-2 lg:col-span-4">
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Item Lore &amp; Mechanics</label>
              <input
                type="text"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Starting Bid</label>
              <input
                type="number"
                min={10}
                value={startingBid}
                onChange={(e) => setStartingBid(Number(e.target.value))}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono text-[#facc15]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Min Bid Increment</label>
              <input
                type="number"
                min={5}
                value={minIncrement}
                onChange={(e) => setMinIncrement(Number(e.target.value))}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono text-[#f0e6d2]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">NPC Rival Ceiling</label>
              <input
                type="number"
                min={startingBid}
                value={npcMaxCeiling}
                onChange={(e) => setNpcMaxCeiling(Number(e.target.value))}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono text-[#f0e6d2]"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-xs text-[#f0e6d2] cursor-pointer py-2">
                <input
                  type="checkbox"
                  checked={npcRivalsEnabled}
                  onChange={(e) => setNpcRivalsEnabled(e.target.checked)}
                  className="accent-[#0ac8b9]"
                />
                <span>Enable Rival NPC Bidders</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="hextech-btn-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <Gavel className="w-4 h-4" />
              <span>Start Live Black Market Auction</span>
            </button>
          </div>
        </form>
      )}

      {/* PAST AUCTION LOTS */}
      {(campaign.auctionHistory || []).length > 0 && (
        <section className="hextech-panel p-4 space-y-3">
          <h3 className="font-display font-bold text-sm text-[#f0e6d2]">Past Black Market Sales</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(campaign.auctionHistory || []).slice(0, 6).map((lot) => (
              <div key={lot.id} className="p-3 rounded bg-[#010a13] border border-[#1e3550] text-xs space-y-1">
                <div className="font-semibold text-[#f0e6d2] flex items-center justify-between gap-2">
                  <span className="truncate">{lot.icon} {lot.itemName}</span>
                  <span className="font-mono text-[#facc15] tabular-nums shrink-0">
                    {lot.currentBid} {lot.currency === 'silverSerpents' ? 'SS' : 'GG'}
                  </span>
                </div>
                <div className="text-[11px] text-[#a0b0c8]">
                  Winner: <strong className="text-[#7ef9ee]">{lot.highestBidderName}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
