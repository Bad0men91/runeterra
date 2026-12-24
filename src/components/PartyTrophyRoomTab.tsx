import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Eye,
  Plus,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { GENERATED_ART } from '../data/visualAssets';
import {
  createBossTrophy,
  transferCharacterTrophiesToShop,
} from '../data/campaignSystemsData';
import { PartyTrophy } from '../types';

export const PartyTrophyRoomTab: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    characters,
    saveCharacter,
    dmUnlocked,
    showToast,
    triggerBurst,
  } = useCampaign();

  const [viewMode, setViewMode] = useState<'hall' | 'shop'>('hall');
  const [showAddForm, setShowAddForm] = useState(false);
  const [buyerByTrophy, setBuyerByTrophy] = useState<Record<string, string>>({});

  // Manual Boss Kill / Campaign Milestone Form
  const [bossName, setBossName] = useState('');
  const [customTrophyName, setCustomTrophyName] = useState('');
  const [slayerCharId, setSlayerCharId] = useState<string>(characters[0]?.id || '');
  const [milestoneType, setMilestoneType] = useState<'boss_kill' | 'campaign_milestone'>('boss_kill');
  const [buffStat, setBuffStat] = useState('+2 Attack & +10 Opening Shield');
  const [loreNote, setLoreNote] = useState('');

  const allTrophies: PartyTrophy[] = campaign.partyTrophies || [];
  const claimedTrophies = useMemo(
    () => allTrophies.filter((t) => t.status === 'claimed'),
    [allTrophies]
  );
  const shopTrophies = useMemo(
    () => allTrophies.filter((t) => t.status === 'for_sale_in_shop'),
    [allTrophies]
  );
  const activeBuffTrophies = useMemo(
    () => claimedTrophies.filter((t) => t.buffActive),
    [claimedTrophies]
  );

  const handleLogTrophy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bossName.trim()) return;
    const slayer = characters.find((c) => c.id === slayerCharId) || characters[0];
    const base = createBossTrophy(bossName.trim(), {
      id: slayer?.id,
      name: slayer?.name || 'The Adventuring Party',
    });

    const trophy: PartyTrophy = {
      ...base,
      name: customTrophyName.trim() || base.name,
      milestoneType,
      buffStatSummary: buffStat.trim() || base.buffStatSummary,
      loreNote: loreNote.trim() || base.loreNote,
    };

    await saveCampaign({
      partyTrophies: [trophy, ...allTrophies],
    });
    setBossName('');
    setCustomTrophyName('');
    setLoreNote('');
    setShowAddForm(false);
    showToast(`Logged trophy "${trophy.name}" for ${trophy.slainByCharacterName}!`);
  };

  const handleToggleBuff = async (trophy: PartyTrophy) => {
    if (!trophy.buffActive && activeBuffTrophies.length >= 3) {
      showToast('You can have up to 3 active Trophy Buffs at once. Toggle one off first.');
      return;
    }
    const next = allTrophies.map((t) =>
      t.id === trophy.id ? { ...t, buffActive: !t.buffActive } : t
    );
    await saveCampaign({ partyTrophies: next });
    showToast(
      !trophy.buffActive
        ? `Activated party buff: ${trophy.buffName} (${trophy.buffStatSummary})`
        : `Deactivated party buff: ${trophy.buffName}`
    );
  };

  const handleToggleSheetDisplay = async (trophy: PartyTrophy) => {
    const next = allTrophies.map((t) =>
      t.id === trophy.id ? { ...t, displayedOnSheet: !t.displayedOnSheet } : t
    );
    await saveCampaign({ partyTrophies: next });
    showToast(
      !trophy.displayedOnSheet
        ? `"${trophy.name}" is now showcased on the champion's Character Sheet.`
        : `"${trophy.name}" hidden from Character Sheet showcase.`
    );
  };

  const handleSendFallenHeroTrophiesToShop = async (charId: string) => {
    const char = characters.find((c) => c.id === charId);
    if (!char) return;
    const { nextTrophies, movedCount } = transferCharacterTrophiesToShop(allTrophies, char);
    if (movedCount === 0) {
      showToast(`${char.name} has no claimed trophies to send to the shop.`);
      return;
    }
    await saveCampaign({ partyTrophies: nextTrophies });
    await saveCharacter({ ...char, isFallen: true, hp: 0 });
    showToast(
      `${movedCount} trophy relic(s) from fallen hero ${char.name} sent to the Shop — original slayer names preserved!`
    );
  };

  const handleBuyShopTrophy = async (trophy: PartyTrophy, e: React.MouseEvent) => {
    const buyerId = buyerByTrophy[trophy.id] || characters[0]?.id;
    const buyer = characters.find((c) => c.id === buyerId);
    if (!buyer) {
      showToast('Select a champion to purchase this trophy relic.');
      return;
    }
    const price = trophy.shopPriceGold || 500;
    const currentGold = buyer.wallet?.goldGears || 0;
    if (currentGold < price) {
      showToast(`${buyer.name} needs ${price.toLocaleString()} GG (has ${currentGold.toLocaleString()} GG).`);
      return;
    }

    const updatedWallet = {
      ...buyer.wallet,
      goldGears: currentGold - price,
    };
    const ledgerEntry = {
      id: `trophy-buy-${Date.now()}`,
      currency: 'goldGears',
      amount: price,
      direction: 'spend' as const,
      note: `Purchased Boss Trophy: ${trophy.name} (Slain by ${trophy.slainByCharacterName})`,
      date: new Date().toISOString().slice(0, 10),
    };

    await saveCharacter({
      ...buyer,
      wallet: updatedWallet,
      ledger: [ledgerEntry, ...(buyer.ledger || [])].slice(0, 80),
    });

    // Preserve slainByCharacterName permanently while transferring ownership to buyer!
    const nextTrophies = allTrophies.map((t) =>
      t.id === trophy.id
        ? {
            ...t,
            status: 'claimed' as const,
            ownerCharacterId: buyer.id,
            displayedOnSheet: true,
          }
        : t
    );
    await saveCampaign({ partyTrophies: nextTrophies });
    triggerBurst(e.clientX, e.clientY, { count: 16, spread: 45, colors: ['#c89b3c', '#0ac8b9'] });
    showToast(
      `${buyer.name} purchased "${trophy.name}" (originally slain by ${trophy.slainByCharacterName})!`
    );
  };

  const handleDeleteTrophy = async (id: string) => {
    await saveCampaign({ partyTrophies: allTrophies.filter((t) => t.id !== id) });
    showToast('Trophy removed from Hall of Fame.');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Illustrated Trophy Hall Hero */}
      <div className="relative rounded-lg overflow-hidden border border-[#c89b3c]/70 shadow-xl">
        <div className="relative h-44 sm:h-52">
          <img
            src={GENERATED_ART.runeterraTrophyHall}
            alt="Runeterra Party Trophy Room & Hall of Fame"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/70 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#0ac8b9]">
                Hall of Fame · Boss Kills &amp; Campaign Milestones
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#f0e6d2] mt-0.5">
                Party Trophy Room
              </h1>
              <p className="text-xs sm:text-sm text-[#c9d4e4] max-w-2xl mt-1">
                Every defeated boss grants an engraved relic displayed on the slayer’s character sheet. Toggle up to 3 active trophy buffs for the party. If a hero falls, their relics move to the Shop with the original slayer’s name forever engraved.
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-[11px] text-[#a0b0c8]">Active Party Buffs</div>
              <div className="text-xl font-bold text-[#facc15]">{activeBuffTrophies.length} / 3</div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Party Buff Strip */}
      {activeBuffTrophies.length > 0 && (
        <div className="p-3.5 rounded-lg bg-[#0d1f35] border border-[#0ac8b9]/65 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-display font-bold text-[#7ef9ee] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Active Hall Buffs:</span>
            </span>
            {activeBuffTrophies.map((t) => (
              <span key={t.id} className="text-[#f0e6d2]">
                {t.icon} <strong>{t.buffName}</strong> ({t.buffStatSummary})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded bg-[#091428] border border-[#1e3550]">
          <button
            type="button"
            onClick={() => setViewMode('hall')}
            className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              viewMode === 'hall' ? 'bg-[#c89b3c] text-[#010a13]' : 'text-[#a0b0c8] hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Hall of Fame ({claimedTrophies.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('shop')}
            className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              viewMode === 'shop' ? 'bg-[#c89b3c] text-[#010a13]' : 'text-[#a0b0c8] hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Fallen Heroes’ Trophy Shop ({shopTrophies.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Log Boss Trophy / Milestone</span>
        </button>
      </div>

      {/* Add Manual Trophy Form */}
      {showAddForm && (
        <form
          onSubmit={handleLogTrophy}
          className="hextech-panel p-4 sm:p-5 border-[#c89b3c] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Boss Defeated / Milestone *</label>
            <input
              type="text"
              required
              value={bossName}
              onChange={(e) => setBossName(e.target.value)}
              placeholder="e.g. Baron Nashor, Aatrox, Elder Drake"
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Trophy Relic Name (Optional)</label>
            <input
              type="text"
              value={customTrophyName}
              onChange={(e) => setCustomTrophyName(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Final Blow / Champion Slayer</label>
            <select
              value={slayerCharId}
              onChange={(e) => setSlayerCharId(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Lv {c.level})
                </option>
              ))}
              {characters.length === 0 && <option value="">The Adventuring Party</option>}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Record Type</label>
            <select
              value={milestoneType}
              onChange={(e) => setMilestoneType(e.target.value as any)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            >
              <option value="boss_kill">Major Boss Kill</option>
              <option value="campaign_milestone">Campaign Milestone</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Toggleable Party Buff</label>
            <input
              type="text"
              value={buffStat}
              onChange={(e) => setBuffStat(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#0ac8b9]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Chronicle Note</label>
            <input
              type="text"
              value={loreNote}
              onChange={(e) => setLoreNote(e.target.value)}
              placeholder="How the final blow was struck..."
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 rounded bg-[#091428] border border-[#1e3550] text-xs text-[#a0b0c8] cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="hextech-btn-gold px-4 py-2 text-xs font-bold cursor-pointer">
              Enshrine Trophy
            </button>
          </div>
        </form>
      )}

      {/* VIEW 1: HALL OF FAME */}
      {viewMode === 'hall' && (
        <>
          {claimedTrophies.length === 0 ? (
            <div className="hextech-panel p-10 text-center space-y-2.5">
              <Crown className="w-10 h-10 text-[#c89b3c] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#f0e6d2]">
                The Trophy Pedestals Await Your First Legend
              </h3>
              <p className="text-xs sm:text-sm text-[#a0b0c8] max-w-md mx-auto">
                Defeat a major Boss in the Battle Arena—or click &ldquo;Log Boss Trophy / Milestone&rdquo; above—to enshrine your victory and unlock a toggleable party buff.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {claimedTrophies.map((trophy) => {
                const owner = characters.find((c) => c.id === trophy.ownerCharacterId);
                return (
                  <div
                    key={trophy.id}
                    className={`hextech-panel p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                      trophy.buffActive ? 'border-[#0ac8b9]' : 'border-[#785a28]/75'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#010a13] border border-[#c89b3c]/70 flex items-center justify-center text-2xl shrink-0">
                            {trophy.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono text-[#c89b3c]">
                              {trophy.rarity} · {trophy.dateDefeated}
                            </div>
                            <h3 className="font-display font-bold text-base text-[#f0e6d2] leading-snug">
                              {trophy.name}
                            </h3>
                          </div>
                        </div>
                        {dmUnlocked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTrophy(trophy.id)}
                            className="p-1 text-[#64748b] hover:text-rose-400 cursor-pointer"
                            aria-label="Delete trophy"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="p-2.5 rounded bg-[#010a13]/90 border border-[#1e3550] text-xs space-y-1">
                        <div className="text-[#c9d4e4]">
                          <span className="text-[#8fa2bd]">Beast / Milestone:</span>{' '}
                          <strong className="text-[#f0e6d2]">{trophy.bossName}</strong>
                        </div>
                        <div className="text-[#c9d4e4]">
                          <span className="text-[#8fa2bd]">Final Blow Slain By:</span>{' '}
                          <strong className="text-[#facc15]">{trophy.slainByCharacterName}</strong>
                        </div>
                        <div className="text-[#c9d4e4]">
                          <span className="text-[#8fa2bd]">Displayed By:</span>{' '}
                          <span className="text-[#7ef9ee]">{owner ? owner.name : 'Party Hall'}</span>
                        </div>
                      </div>

                      <div className="text-xs text-[#a0b0c8] space-y-0.5">
                        <div className="font-semibold text-[#f0e6d2]">
                          Buff: {trophy.buffName} — <span className="text-[#0ac8b9]">{trophy.buffStatSummary}</span>
                        </div>
                        <p>{trophy.buffDescription}</p>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#1e3550]">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleBuff(trophy)}
                          className={`flex-1 py-2 px-3 rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            trophy.buffActive
                              ? 'bg-[#0f223d] border border-[#0ac8b9] text-[#7ef9ee]'
                              : 'bg-[#010a13] hover:bg-[#0e1f36] border border-[#785a28]/70 text-[#f0e6d2]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{trophy.buffActive ? 'Party Buff Active' : 'Activate Party Buff'}</span>
                        </button>

                        {owner && (
                          <button
                            type="button"
                            onClick={() => handleToggleSheetDisplay(trophy)}
                            className={`py-2 px-2.5 rounded text-xs border cursor-pointer ${
                              trophy.displayedOnSheet
                                ? 'bg-[#1a1509] border-[#c89b3c] text-[#facc15]'
                                : 'bg-[#010a13] border-[#1e3550] text-[#8fa2bd]'
                            }`}
                            title="Toggle showcase on Character Sheet"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {owner && (
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Declare ${owner.name} fallen in battle? All of ${owner.name}’s claimed trophies will move to the Shop for anyone to buy—keeping "${trophy.slainByCharacterName}" permanently engraved on them.`
                              )
                            ) {
                              handleSendFallenHeroTrophiesToShop(owner.id);
                            }
                          }}
                          className="w-full py-1.5 px-2.5 rounded bg-rose-950/35 hover:bg-rose-950/70 border border-rose-900/60 text-[11px] text-rose-300 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Skull className="w-3 h-3" />
                          <span>Bearer Fallen? Send Relics to Shop</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW 2: FALLEN HEROES' TROPHY SHOP */}
      {viewMode === 'shop' && (
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-[#091428] border border-[#c89b3c]/50 text-xs text-[#c9d4e4]">
            When an adventurer falls in combat (3 Death Save failures in the Battle Arena or declared fallen), their boss trophies are recovered and placed on sale here and in <strong>Equipment &amp; Shops</strong>. Each trophy permanently bears the name of the champion who slew the beast.
          </div>

          {shopTrophies.length === 0 ? (
            <div className="hextech-panel p-10 text-center space-y-2">
              <Shield className="w-9 h-9 text-emerald-400 mx-auto" />
              <div className="font-display font-bold text-base text-[#f0e6d2]">
                No Fallen Relics Currently For Sale
              </div>
              <p className="text-xs text-[#a0b0c8]">
                Every trophy holder still walks Runeterra. Fallen heroes’ boss trophies appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {shopTrophies.map((trophy) => (
                <div
                  key={trophy.id}
                  className="hextech-panel p-4 border-[#c89b3c] flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-[#010a13] border border-[#c89b3c] flex items-center justify-center text-2xl shrink-0">
                          {trophy.icon}
                        </div>
                        <div>
                          <div className="text-[11px] font-mono text-amber-300">
                            Fallen Relic · {trophy.rarity}
                          </div>
                          <h3 className="font-display font-bold text-base text-[#f0e6d2]">
                            {trophy.name}
                          </h3>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sm text-[#facc15] tabular-nums shrink-0">
                        {trophy.shopPriceGold.toLocaleString()} GG
                      </span>
                    </div>

                    {/* Permanent Provenance Plaque */}
                    <div className="p-3 rounded bg-[#181209] border border-[#c89b3c]/60 text-xs space-y-1">
                      <div className="font-semibold text-[#facc15] flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" />
                        <span>Engraved Provenance: Slain by {trophy.slainByCharacterName}</span>
                      </div>
                      <div className="text-[#c9d4e4]">
                        Beast Slain: <strong>{trophy.bossName}</strong> · {trophy.dateDefeated}
                      </div>
                      {trophy.fallenOwnerName && (
                        <div className="text-rose-300/90 text-[11px]">
                          Recovered from fallen champion {trophy.fallenOwnerName}
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-[#a0b0c8]">
                      Party Buff: <strong className="text-[#0ac8b9]">{trophy.buffName}</strong> ({trophy.buffStatSummary})
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#1e3550]">
                    <select
                      value={buyerByTrophy[trophy.id] || characters[0]?.id || ''}
                      onChange={(e) =>
                        setBuyerByTrophy((prev) => ({ ...prev, [trophy.id]: e.target.value }))
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-2 text-xs text-[#f0e6d2]"
                    >
                      {characters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({(c.wallet?.goldGears || 0).toLocaleString()} GG)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={(e) => handleBuyShopTrophy(trophy, e)}
                      className="w-full hextech-btn-gold py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Purchase Relic ({trophy.shopPriceGold.toLocaleString()} GG)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
