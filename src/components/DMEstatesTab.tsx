import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Character, EstateProperty, EstateType } from '../types';
import { PRESET_ESTATES } from '../data/estatesData';
import { 
  Building2, Landmark, Plus, Trash2, Coins, ShieldCheck, Users, 
  MapPin, Check, Sparkles, TrendingUp, TrendingDown, DollarSign, 
  FileText, ArrowRight, X, Edit, Search, AlertCircle, ShieldAlert,
  ArrowRightLeft, Crown, CheckCircle2
} from 'lucide-react';

interface UnifiedEstateItem {
  estate: EstateProperty;
  ownerId: string; // character id or 'shared_party'
  ownerName: string;
}

export const DMEstatesTab: React.FC = () => {
  const { 
    characters, saveCharacters, campaign, saveCampaign, 
    showToast, triggerBurst 
  } = useCampaign();

  // Filter States
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals State
  const [showGrantModal, setShowGrantModal] = useState<boolean>(false);
  const [grantRecipientId, setGrantRecipientId] = useState<string>(characters[0]?.id || 'shared_party');
  const [grantSourceTab, setGrantSourceTab] = useState<'preset' | 'custom'>('preset');
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [grantMode, setGrantMode] = useState<'free_grant' | 'conquered' | 'deduct_gold' | 'contested'>('free_grant');

  // Custom Form inside Grant Modal
  const [grantForm, setGrantForm] = useState<{
    name: string;
    type: EstateType;
    location: string;
    purchaseCost: string;
    upkeepMonthly: number;
    incomeMonthly: number;
    staffOrGuards: string;
    deedStatus: 'Owned (Clear Title)' | 'Mortgaged / Indebted' | 'Contested Claim' | 'Royal Grant' | 'Rented / Leased';
    notes: string;
  }>({
    name: 'Noxus Prime War-Keep & Garrison',
    type: 'Keep & Stronghold',
    location: 'Noxus Prime Frontier, Noxus',
    purchaseCost: '18,000 Gold Gears',
    upkeepMonthly: 120,
    incomeMonthly: 280,
    staffOrGuards: '1 Trifarian Castellan, 8 Heavy Warmasons, 2 Scribes',
    deedStatus: 'Royal Grant',
    notes: 'Granted by council decree for valor in the Runeterra campaign.',
  });

  // Edit Modal State
  const [editingEstateItem, setEditingEstateItem] = useState<UnifiedEstateItem | null>(null);
  const [editForm, setEditForm] = useState<EstateProperty | null>(null);

  // Revoke / Seize Modal State
  const [revokingItem, setRevokingItem] = useState<UnifiedEstateItem | null>(null);
  const [revokeReason, setRevokeReason] = useState<string>('Royal Attainder / Crown Decree');
  const [refundGoldOnRevoke, setRefundGoldOnRevoke] = useState<boolean>(false);

  // Transfer Modal State
  const [transferringItem, setTransferringItem] = useState<UnifiedEstateItem | null>(null);
  const [transferTargetId, setTransferTargetId] = useState<string>(characters[0]?.id || 'shared_party');

  // Collect All Unified Estates across Characters & Shared Campaign Estates
  const allUnifiedEstates: UnifiedEstateItem[] = useMemo(() => {
    const list: UnifiedEstateItem[] = [];

    // From individual characters
    characters.forEach((char) => {
      (char.estates || []).forEach((estate) => {
        list.push({
          estate,
          ownerId: char.id,
          ownerName: char.name,
        });
      });
    });

    // From shared campaign estates
    (campaign.campaignEstates || []).forEach((estate) => {
      list.push({
        estate,
        ownerId: 'shared_party',
        ownerName: 'Shared Party Holdings',
      });
    });

    return list;
  }, [characters, campaign.campaignEstates]);

  // Financial aggregates
  const totalGrossIncome = allUnifiedEstates.reduce((acc, u) => acc + (u.estate.incomeMonthly || 0), 0);
  const totalGrossUpkeep = allUnifiedEstates.reduce((acc, u) => acc + (u.estate.upkeepMonthly || 0), 0);
  const netRealmCashflow = totalGrossIncome - totalGrossUpkeep;
  const uniqueLandlords = useMemo(() => {
    const set = new Set(allUnifiedEstates.map((u) => u.ownerId));
    return set.size;
  }, [allUnifiedEstates]);

  // Filtered list
  const filteredEstates = useMemo(() => {
    return allUnifiedEstates.filter((u) => {
      if (ownerFilter !== 'all') {
        if (ownerFilter === 'shared_party' && u.ownerId !== 'shared_party') return false;
        if (ownerFilter !== 'shared_party' && u.ownerId !== ownerFilter) return false;
      }
      if (typeFilter !== 'all' && u.estate.type !== typeFilter) return false;
      if (statusFilter !== 'all' && u.estate.deedStatus !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = u.estate.name.toLowerCase().includes(q);
        const matchLoc = u.estate.location.toLowerCase().includes(q);
        const matchOwner = u.ownerName.toLowerCase().includes(q);
        const matchNotes = (u.estate.notes || '').toLowerCase().includes(q);
        const matchStaff = (u.estate.staffOrGuards || '').toLowerCase().includes(q);
        if (!matchName && !matchLoc && !matchOwner && !matchNotes && !matchStaff) return false;
      }
      return true;
    });
  }, [allUnifiedEstates, ownerFilter, typeFilter, statusFilter, searchQuery]);

  // Status Styling Badge Helper
  const getStatusBadge = (status: EstateProperty['deedStatus']) => {
    switch (status) {
      case 'Royal Grant':
        return 'bg-emerald-950/80 border-emerald-400/80 text-emerald-200';
      case 'Owned (Clear Title)':
        return 'bg-slate-800 border-slate-300 text-white';
      case 'Contested Claim':
        return 'bg-rose-950/80 border-rose-500/80 text-rose-300';
      case 'Mortgaged / Indebted':
        return 'bg-amber-950/80 border-amber-500/80 text-amber-200';
      case 'Rented / Leased':
        return 'bg-sky-950/80 border-sky-400/80 text-sky-200';
      default:
        return 'bg-slate-900 border-slate-700 text-slate-300';
    }
  };

  // EXECUTE GRANT ESTATE
  const handleExecuteGrant = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 20, spread: 45 });

    let baseEstate: Omit<EstateProperty, 'id' | 'purchasedDate'>;
    if (grantSourceTab === 'preset') {
      const preset = PRESET_ESTATES[selectedPresetIndex] || PRESET_ESTATES[0];
      baseEstate = {
        name: preset.name,
        type: preset.type,
        location: preset.location,
        purchaseCost: preset.purchaseCost,
        upkeepMonthly: preset.upkeepMonthly,
        incomeMonthly: preset.incomeMonthly,
        staffOrGuards: preset.staffOrGuards,
        deedStatus: grantMode === 'free_grant' ? 'Royal Grant' : grantMode === 'contested' ? 'Contested Claim' : preset.deedStatus,
        notes: preset.notes,
      };
    } else {
      baseEstate = {
        ...grantForm,
        deedStatus: grantMode === 'free_grant' ? 'Royal Grant' : grantMode === 'contested' ? 'Contested Claim' : grantForm.deedStatus,
      };
    }

    const newEstate: EstateProperty = {
      ...baseEstate,
      id: `estate-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      purchasedDate: new Date().toISOString().slice(0, 10),
    };

    if (grantRecipientId === 'shared_party') {
      // Add to campaign.campaignEstates
      const prevEstates = campaign.campaignEstates || [];
      saveCampaign({ campaignEstates: [...prevEstates, newEstate] });
      showToast(`🏰 Bestowed ${newEstate.name} to Shared Party Holdings!`);
    } else {
      // Add to selected character
      const targetChar = characters.find((c) => c.id === grantRecipientId);
      if (!targetChar) return;

      const numericCost = parseInt(newEstate.purchaseCost.replace(/[^0-9]/g, ''), 10);
      const shouldDeduct = grantMode === 'deduct_gold' && !isNaN(numericCost);

      const updatedChars = characters.map((c) => {
        if (c.id === grantRecipientId) {
          const charEstates = c.estates || [];
          let updatedWallet = c.wallet;

          if (shouldDeduct) {
            updatedWallet = {
              ...c.wallet,
              goldGears: Math.max(0, (c.wallet?.goldGears || 0) - numericCost),
            };
          }

          return {
            ...c,
            estates: [...charEstates, newEstate],
            wallet: updatedWallet,
          };
        }
        return c;
      });

      saveCharacters(updatedChars);
      showToast(
        shouldDeduct
          ? `🏰 Granted ${newEstate.name} to ${targetChar.name} (deducted ${numericCost} GP).`
          : `👑 Royal Grant! Bestowed ${newEstate.name} upon ${targetChar.name} (0 GP cost).`
      );
    }

    setShowGrantModal(false);
  };

  // EXECUTE REVOCATION / SEIZURE
  const handleExecuteRevoke = () => {
    if (!revokingItem) return;
    const { estate, ownerId, ownerName } = revokingItem;

    const numericCost = parseInt(estate.purchaseCost.replace(/[^0-9]/g, ''), 10);
    const refundAmount = refundGoldOnRevoke && !isNaN(numericCost) ? numericCost : 0;

    if (ownerId === 'shared_party') {
      const prev = campaign.campaignEstates || [];
      const updated = prev.filter((e) => e.id !== estate.id);
      saveCampaign({ campaignEstates: updated });
      showToast(`⚔️ Seized deed for ${estate.name} from Shared Party Vault (${revokeReason}).`);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === ownerId) {
          const prevEstates = c.estates || [];
          const updatedEstates = prevEstates.filter((e) => e.id !== estate.id);
          let newWallet = c.wallet;

          if (refundAmount > 0) {
            newWallet = {
              ...c.wallet,
              goldGears: (c.wallet?.goldGears || 0) + refundAmount,
            };
          }

          return {
            ...c,
            estates: updatedEstates,
            wallet: newWallet,
          };
        }
        return c;
      });

      saveCharacters(updatedChars);
      showToast(
        refundAmount > 0
          ? `⚔️ Revoked ${estate.name} from ${ownerName} (${revokeReason}). Refunded ${refundAmount} GP.`
          : `⚔️ Seized / Confiscated ${estate.name} from ${ownerName} (${revokeReason}).`
      );
    }

    setRevokingItem(null);
  };

  // EXECUTE EDIT ESTATE
  const handleExecuteEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEstateItem || !editForm) return;

    const { estate, ownerId } = editingEstateItem;

    if (ownerId === 'shared_party') {
      const prev = campaign.campaignEstates || [];
      const updated = prev.map((e) => (e.id === estate.id ? editForm : e));
      saveCampaign({ campaignEstates: updated });
      showToast(`Saved updates to ${editForm.name}.`);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === ownerId) {
          const charEstates = c.estates || [];
          return {
            ...c,
            estates: charEstates.map((e) => (e.id === estate.id ? editForm : e)),
          };
        }
        return c;
      });

      saveCharacters(updatedChars);
      showToast(`Updated deed specifications for ${editForm.name}.`);
    }

    setEditingEstateItem(null);
    setEditForm(null);
  };

  // EXECUTE TRANSFER DEED
  const handleExecuteTransfer = () => {
    if (!transferringItem) return;
    const { estate, ownerId } = transferringItem;

    if (ownerId === transferTargetId) {
      showToast('Recipient is already the current owner of this estate.');
      return;
    }

    // Step 1: Remove from old owner
    let transferEstate = { ...estate };

    if (ownerId === 'shared_party') {
      const prev = campaign.campaignEstates || [];
      saveCampaign({ campaignEstates: prev.filter((e) => e.id !== estate.id) });
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === ownerId) {
          return {
            ...c,
            estates: (c.estates || []).filter((e) => e.id !== estate.id),
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
    }

    // Step 2: Add to new owner
    if (transferTargetId === 'shared_party') {
      const prev = campaign.campaignEstates || [];
      saveCampaign({ campaignEstates: [...prev, transferEstate] });
      showToast(`🔄 Transferred deed for ${estate.name} to Shared Party Vault!`);
    } else {
      const newOwner = characters.find((c) => c.id === transferTargetId);
      const updatedChars = characters.map((c) => {
        if (c.id === transferTargetId) {
          return {
            ...c,
            estates: [...(c.estates || []), transferEstate],
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
      showToast(`🔄 Transferred deed for ${estate.name} to ${newOwner?.name || 'Adventurer'}!`);
    }

    setTransferringItem(null);
  };

  // PAYOUT SINGLE ESTATE DIVIDEND
  const handlePayoutSingleDividend = (item: UnifiedEstateItem, e: React.MouseEvent) => {
    const net = (item.estate.incomeMonthly || 0) - (item.estate.upkeepMonthly || 0);
    triggerBurst(e.clientX, e.clientY, { count: 14, spread: 35 });

    if (item.ownerId === 'shared_party') {
      const currentTreasury = campaign.treasury || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
      const newGold = Math.max(0, (currentTreasury.goldGears || 0) + net);
      saveCampaign({
        treasury: {
          ...currentTreasury,
          goldGears: newGold,
        },
      });
      showToast(`⚙️ Paid out ${net >= 0 ? `+${net}` : net} GG from ${item.estate.name} to Party Treasury!`);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === item.ownerId) {
          const currentWallet = c.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
          return {
            ...c,
            wallet: {
              ...currentWallet,
              goldGears: Math.max(0, (currentWallet.goldGears || 0) + net),
            },
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
      showToast(`⚙️ Disbursed monthly net dividend of ${net >= 0 ? `+${net}` : net} GG to ${item.ownerName}!`);
    }
  };

  // PAYOUT ALL REALM DIVIDENDS
  const handlePayoutAllDividends = (e: React.MouseEvent) => {
    if (allUnifiedEstates.length === 0) {
      showToast('No estates currently registered in the realm.');
      return;
    }

    triggerBurst(e.clientX, e.clientY, { count: 25, spread: 55 });

    // Calculate per-character totals
    const charTotals: Record<string, number> = {};
    let partyNet = 0;

    allUnifiedEstates.forEach((u) => {
      const net = (u.estate.incomeMonthly || 0) - (u.estate.upkeepMonthly || 0);
      if (u.ownerId === 'shared_party') {
        partyNet += net;
      } else {
        charTotals[u.ownerId] = (charTotals[u.ownerId] || 0) + net;
      }
    });

    // Update characters
    const updatedChars = characters.map((c) => {
      const net = charTotals[c.id] || 0;
      if (net === 0) return c;
      const cur = c.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
      return {
        ...c,
        wallet: {
          ...cur,
          goldGears: Math.max(0, (cur.goldGears || 0) + net),
        },
      };
    });
    saveCharacters(updatedChars);

    // Update party treasury if party holdings exist
    if (partyNet !== 0) {
      const curTreasury = campaign.treasury || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
      saveCampaign({
        treasury: {
          ...curTreasury,
          goldGears: Math.max(0, (curTreasury.goldGears || 0) + partyNet),
        },
      });
    }

    showToast(`⚙️ Disbursed realm-wide monthly dividends! Total Net: ${netRealmCashflow >= 0 ? `+${netRealmCashflow}` : netRealmCashflow} GG.`);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-100">
      {/* Overview & KPI Header */}
      <div className="bg-slate-900/90 border border-slate-300/40 rounded-xl p-4 sm:p-5 shadow-[0_0_20px_rgba(255,255,255,0.06)] backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-800 border border-slate-300/60 rounded-xl shadow-md text-white">
              <Landmark className="w-6 h-6 text-slate-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-300">
                  Dungeon Master Realm Registry
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Sovereign Land Authority
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-wide">
                Estates, Fiefdoms & Strongholds
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Grant castles to victorious heroes, confiscate contested lands, and audit monthly tax revenues.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePayoutAllDividends}
              className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:bg-white rounded-lg transition-all shadow-[0_0_12px_rgba(255,255,255,0.25)] flex items-center gap-1.5 shrink-0"
              title="Disburse net monthly gold to all estate holders"
            >
              <Coins className="w-4 h-4 text-slate-950" />
              <span>Disburse Monthly Yields ({netRealmCashflow >= 0 ? `+${netRealmCashflow}` : netRealmCashflow} GP)</span>
            </button>

            <button
              onClick={() => {
                setShowGrantModal(true);
                setGrantRecipientId(characters[0]?.id || 'shared_party');
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-300 rounded-lg transition-all shadow-[0_0_12px_rgba(255,255,255,0.15)] flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4 text-slate-200" />
              <span>+ Grant New Estate</span>
            </button>
          </div>
        </div>

        {/* Financial KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3 border-t border-slate-800 text-center font-mono">
          <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Total Realm Titles</span>
            <span className="text-base font-bold text-white">{allUnifiedEstates.length} Registered</span>
          </div>

          <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Gross Realm Revenue</span>
            <span className="text-base font-bold text-emerald-400 flex items-center justify-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +{totalGrossIncome} GP
            </span>
          </div>

          <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Garrison & Maintenance</span>
            <span className="text-base font-bold text-rose-400 flex items-center justify-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" /> -{totalGrossUpkeep} GP
            </span>
          </div>

          <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Net Realm Flow</span>
            <span className={`text-base font-bold ${netRealmCashflow >= 0 ? 'text-white' : 'text-rose-400'}`}>
              {netRealmCashflow >= 0 ? `+${netRealmCashflow}` : netRealmCashflow} GP / mo
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search estates by name, location, owner, or staff garrison..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 text-white text-xs rounded-lg pl-9 pr-3 py-2 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-300 placeholder:text-slate-500"
            />
          </div>

          {/* Owner Filter Dropdown */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 whitespace-nowrap">Filter Owner:</span>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="bg-slate-950 text-white border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-slate-300"
            >
              <option value="all">All Owners ({allUnifiedEstates.length})</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.estates?.length || 0})
                </option>
              ))}
              <option value="shared_party">
                Shared Party Holdings ({campaign.campaignEstates?.length || 0})
              </option>
            </select>
          </div>

          {/* Type Filter Dropdown */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 whitespace-nowrap">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-950 text-white border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-slate-300"
            >
              <option value="all">All Types</option>
              <option value="Manor & Villa">Manor & Villa</option>
              <option value="Tavern & Inn">Tavern & Inn</option>
              <option value="Guildhouse & Hall">Guildhouse & Hall</option>
              <option value="Keep & Stronghold">Keep & Stronghold</option>
              <option value="Farmland & Vineyard">Farmland & Vineyard</option>
              <option value="Mine & Quarry">Mine & Quarry</option>
              <option value="Warship & Galley">Warship & Galley</option>
              <option value="Shop & Workshop">Shop & Workshop</option>
              <option value="Vault & Safehouse">Vault & Safehouse</option>
            </select>
          </div>

          {/* Deed Status Dropdown */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 whitespace-nowrap">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 text-white border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-slate-300"
            >
              <option value="all">All Statuses</option>
              <option value="Royal Grant">Royal Grant</option>
              <option value="Owned (Clear Title)">Owned (Clear Title)</option>
              <option value="Contested Claim">Contested Claim</option>
              <option value="Mortgaged / Indebted">Mortgaged / Indebted</option>
              <option value="Rented / Leased">Rented / Leased</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estates Cards Grid */}
      {filteredEstates.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-8 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No Estates Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {searchQuery || ownerFilter !== 'all' || typeFilter !== 'all' || statusFilter !== 'all'
              ? 'No registered properties match the current filters. Clear the search or select All Owners.'
              : 'No estates are currently recorded in the campaign. As DM Admin, you can bestow castles, taverns, and strongholds upon the party.'}
          </p>
          <button
            onClick={() => {
              setShowGrantModal(true);
              setGrantRecipientId(characters[0]?.id || 'shared_party');
            }}
            className="px-4 py-2 text-xs font-bold text-slate-950 bg-white hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Grant First Estate</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEstates.map((item) => {
            const { estate, ownerName, ownerId } = item;
            const net = (estate.incomeMonthly || 0) - (estate.upkeepMonthly || 0);

            return (
              <div
                key={estate.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-300/80 rounded-xl p-4 flex flex-col justify-between transition-all duration-200 hover:shadow-[0_0_18px_rgba(255,255,255,0.1)] group space-y-3"
              >
                <div>
                  {/* Header: Owner and Deed Status */}
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
                    <span className="font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200 flex items-center gap-1 font-semibold truncate max-w-[160px]">
                      <Crown className="w-3 h-3 text-slate-300" />
                      <span>{ownerName}</span>
                    </span>

                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded border uppercase shrink-0 font-bold ${getStatusBadge(estate.deedStatus)}`}>
                      {estate.deedStatus}
                    </span>
                  </div>

                  {/* Title & Type */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-white group-hover:text-slate-100 transition-colors">
                      {estate.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{estate.type}</span>
                    <span>·</span>
                    <span className="truncate">{estate.location}</span>
                  </div>

                  {/* Financial Metrics Strip */}
                  <div className="grid grid-cols-3 gap-1.5 mt-3 p-2 bg-slate-950/80 border border-slate-800 rounded-lg text-center font-mono text-xs">
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Upkeep</span>
                      <span className="text-rose-400 font-bold">-{estate.upkeepMonthly || 0}g</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Gross</span>
                      <span className="text-emerald-400 font-bold">+{estate.incomeMonthly || 0}g</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Net Mo.</span>
                      <span className={`font-bold ${net >= 0 ? 'text-white' : 'text-rose-400'}`}>
                        {net >= 0 ? `+${net}` : net}g
                      </span>
                    </div>
                  </div>

                  {/* Staff & Garrison */}
                  {estate.staffOrGuards && (
                    <div className="mt-2 text-xs text-slate-300 flex items-center gap-1.5 bg-slate-950/40 p-1.5 rounded border border-slate-800/60">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{estate.staffOrGuards}</span>
                    </div>
                  )}

                  {/* Notes / Description */}
                  {estate.notes && (
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed italic line-clamp-2">
                      "{estate.notes}"
                    </p>
                  )}
                </div>

                {/* Card Action Footer for DM */}
                <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => handlePayoutSingleDividend(item, e)}
                      title="Disburse single month net dividend"
                      className="p-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded transition-colors flex items-center gap-1"
                    >
                      <Coins className="w-3.5 h-3.5 text-slate-300" />
                      <span className="text-[10px] font-mono">Disburse</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTransferringItem(item);
                        setTransferTargetId(characters.find((c) => c.id !== ownerId)?.id || 'shared_party');
                      }}
                      title="Transfer deed to another character"
                      className="p-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded transition-colors flex items-center gap-1"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-slate-300" />
                      <span className="text-[10px] font-mono">Transfer</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEstateItem(item);
                        setEditForm({ ...estate });
                      }}
                      title="Edit estate specifications"
                      className="p-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded transition-colors flex items-center gap-1"
                    >
                      <Edit className="w-3.5 h-3.5 text-slate-300" />
                      <span className="text-[10px] font-mono">Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRevokingItem(item);
                        setRefundGoldOnRevoke(false);
                      }}
                      title="Confiscate or revoke this estate"
                      className="p-1.5 text-xs text-rose-300 hover:text-rose-100 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/80 rounded transition-colors flex items-center gap-1 font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-mono">Revoke</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: GRANT / ADD ESTATE (DM ACTION) */}
      {/* ========================================================================= */}
      {showGrantModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGrantModal(false);
          }}
        >
          <div className="bg-slate-900 border-2 border-slate-300 text-slate-100 p-5 sm:p-6 rounded-xl max-w-2xl w-full space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowGrantModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <Landmark className="w-6 h-6 text-slate-100" />
              <div>
                <h3 className="font-display font-bold text-lg text-white">
                  Bestow Land Title or Estate (DM Action)
                </h3>
                <p className="text-xs text-slate-400">
                  Award strongholds, trade guildhalls, or conquered estates to players.
                </p>
              </div>
            </div>

            {/* Recipient Selection */}
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1.5">
              <label className="text-xs font-mono uppercase text-slate-300 block">
                Assign Estate Deed To:
              </label>
              <select
                value={grantRecipientId}
                onChange={(e) => setGrantRecipientId(e.target.value)}
                className="w-full bg-slate-900 text-white border border-slate-700 rounded-lg p-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-slate-300"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Lvl {c.level} {c.className}) — Wallet: {c.wallet?.goldGears || 0} GG
                  </option>
                ))}
                <option value="shared_party">Shared Party Holdings (All Adventurers)</option>
              </select>
            </div>

            {/* Grant Method / Cost Policy */}
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
              <label className="text-xs font-mono uppercase text-slate-300 block">
                DM Grant Mode:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setGrantMode('free_grant')}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    grantMode === 'free_grant'
                      ? 'bg-slate-800 border-white text-white font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold">👑 Royal Grant</div>
                  <div className="text-[10px] text-slate-400">Free 0 GP (Reward)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGrantMode('conquered')}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    grantMode === 'conquered'
                      ? 'bg-slate-800 border-white text-white font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold">⚔️ Conquered</div>
                  <div className="text-[10px] text-slate-400">Free 0 GP (Cleared)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGrantMode('deduct_gold')}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    grantMode === 'deduct_gold'
                      ? 'bg-slate-800 border-white text-white font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold">💰 Purchase</div>
                  <div className="text-[10px] text-slate-400">Deduct Gold from Wallet</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGrantMode('contested')}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    grantMode === 'contested'
                      ? 'bg-slate-800 border-white text-white font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold">⚖️ Contested</div>
                  <div className="text-[10px] text-slate-400">Plot Hook / Debt</div>
                </button>
              </div>
            </div>

            {/* Source Tab: Preset vs Custom */}
            <div className="flex border-b border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setGrantSourceTab('preset')}
                className={`py-2 px-4 font-bold border-b-2 transition-all ${
                  grantSourceTab === 'preset'
                    ? 'border-white text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Choose from Realm Presets ({PRESET_ESTATES.length})
              </button>
              <button
                type="button"
                onClick={() => setGrantSourceTab('custom')}
                className={`py-2 px-4 font-bold border-b-2 transition-all ${
                  grantSourceTab === 'custom'
                    ? 'border-white text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Custom Estate Builder
              </button>
            </div>

            {/* PRESET PICKER */}
            {grantSourceTab === 'preset' && (
              <div className="space-y-3">
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {PRESET_ESTATES.map((preset, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedPresetIndex(idx)}
                      className={`p-3 rounded-lg border text-xs cursor-pointer transition-all flex items-start justify-between gap-3 ${
                        selectedPresetIndex === idx
                          ? 'bg-slate-800 border-white text-white shadow-md'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{preset.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            {preset.type}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {preset.location} · Cost: {preset.purchaseCost}
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Income: <strong className="text-emerald-400">+{preset.incomeMonthly}g</strong> · Upkeep: <strong className="text-rose-400">-{preset.upkeepMonthly}g</strong> · Staff: {preset.staffOrGuards}
                        </div>
                        <p className="text-[11px] text-slate-400 italic line-clamp-1">"{preset.notes}"</p>
                      </div>

                      <div className="shrink-0 mt-1">
                        <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          selectedPresetIndex === idx ? 'border-white bg-white text-slate-950' : 'border-slate-600'
                        }`}>
                          {selectedPresetIndex === idx && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CUSTOM BUILDER */}
            {grantSourceTab === 'custom' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Estate Name</label>
                    <input
                      type="text"
                      value={grantForm.name}
                      onChange={(e) => setGrantForm({ ...grantForm, name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                      placeholder="e.g. Ironwatch Stronghold"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Estate Category</label>
                    <select
                      value={grantForm.type}
                      onChange={(e) => setGrantForm({ ...grantForm, type: e.target.value as EstateType })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                    >
                      <option value="Manor & Villa">Manor & Villa</option>
                      <option value="Tavern & Inn">Tavern & Inn</option>
                      <option value="Guildhouse & Hall">Guildhouse & Hall</option>
                      <option value="Keep & Stronghold">Keep & Stronghold</option>
                      <option value="Farmland & Vineyard">Farmland & Vineyard</option>
                      <option value="Mine & Quarry">Mine & Quarry</option>
                      <option value="Warship & Galley">Warship & Galley</option>
                      <option value="Shop & Workshop">Shop & Workshop</option>
                      <option value="Vault & Safehouse">Vault & Safehouse</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Location in Realm</label>
                    <input
                      type="text"
                      value={grantForm.location}
                      onChange={(e) => setGrantForm({ ...grantForm, location: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                      placeholder="e.g. Sun Gates District, Piltover"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Valuation / Purchase Cost</label>
                    <input
                      type="text"
                      value={grantForm.purchaseCost}
                      onChange={(e) => setGrantForm({ ...grantForm, purchaseCost: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                      placeholder="e.g. 5,000 Gold Gears"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Monthly Upkeep (GP)</label>
                    <input
                      type="number"
                      value={grantForm.upkeepMonthly}
                      onChange={(e) => setGrantForm({ ...grantForm, upkeepMonthly: Number(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Monthly Revenue (GP)</label>
                    <input
                      type="number"
                      value={grantForm.incomeMonthly}
                      onChange={(e) => setGrantForm({ ...grantForm, incomeMonthly: Number(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase text-slate-400 mb-1">Deed Legal Status</label>
                    <select
                      value={grantForm.deedStatus}
                      onChange={(e) => setGrantForm({ ...grantForm, deedStatus: e.target.value as any })}
                      className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                    >
                      <option value="Royal Grant">Royal Grant</option>
                      <option value="Owned (Clear Title)">Owned (Clear Title)</option>
                      <option value="Contested Claim">Contested Claim</option>
                      <option value="Mortgaged / Indebted">Mortgaged / Indebted</option>
                      <option value="Rented / Leased">Rented / Leased</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Staff, Guards & Garrison</label>
                  <input
                    type="text"
                    value={grantForm.staffOrGuards}
                    onChange={(e) => setGrantForm({ ...grantForm, staffOrGuards: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                    placeholder="e.g. 1 Castellan, 6 Crossbow Guards, 2 Cooks"
                  />
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">DM Lore Notes & Secrets</label>
                  <textarea
                    value={grantForm.notes}
                    onChange={(e) => setGrantForm({ ...grantForm, notes: e.target.value })}
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                    placeholder="Hidden tunnels, dungeon vaults, local guild treaties..."
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowGrantModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteGrant}
                className="px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:bg-white rounded-lg transition-all shadow-[0_0_15px_rgba(255,255,255,0.3)] flex items-center gap-1.5"
              >
                <Landmark className="w-4 h-4" />
                <span>Grant Deed to {grantRecipientId === 'shared_party' ? 'Shared Party' : characters.find(c => c.id === grantRecipientId)?.name}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT ESTATE (DM ACTION) */}
      {/* ========================================================================= */}
      {editingEstateItem && editForm && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingEstateItem(null);
              setEditForm(null);
            }
          }}
        >
          <div className="bg-slate-900 border-2 border-slate-300 text-slate-100 p-5 sm:p-6 rounded-xl max-w-xl w-full space-y-4 shadow-2xl relative my-auto">
            <button
              onClick={() => {
                setEditingEstateItem(null);
                setEditForm(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-slate-200" />
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Edit Estate Deed: {editForm.name}
                </h3>
                <p className="text-xs text-slate-400">
                  Current Owner: <strong className="text-white">{editingEstateItem.ownerName}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleExecuteEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Estate Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                    required
                  />
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Type</label>
                  <select
                    value={editForm.type}
                    onChange={(e) => setEditForm({ ...editForm, type: e.target.value as EstateType })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                  >
                    <option value="Manor & Villa">Manor & Villa</option>
                    <option value="Tavern & Inn">Tavern & Inn</option>
                    <option value="Guildhouse & Hall">Guildhouse & Hall</option>
                    <option value="Keep & Stronghold">Keep & Stronghold</option>
                    <option value="Farmland & Vineyard">Farmland & Vineyard</option>
                    <option value="Mine & Quarry">Mine & Quarry</option>
                    <option value="Warship & Galley">Warship & Galley</option>
                    <option value="Shop & Workshop">Shop & Workshop</option>
                    <option value="Vault & Safehouse">Vault & Safehouse</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Location</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Deed Status</label>
                  <select
                    value={editForm.deedStatus}
                    onChange={(e) => setEditForm({ ...editForm, deedStatus: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white focus:outline-none focus:ring-1 focus:ring-slate-300 font-bold"
                  >
                    <option value="Royal Grant">Royal Grant</option>
                    <option value="Owned (Clear Title)">Owned (Clear Title)</option>
                    <option value="Contested Claim">Contested Claim</option>
                    <option value="Mortgaged / Indebted">Mortgaged / Indebted</option>
                    <option value="Rented / Leased">Rented / Leased</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Monthly Upkeep (GP)</label>
                  <input
                    type="number"
                    value={editForm.upkeepMonthly}
                    onChange={(e) => setEditForm({ ...editForm, upkeepMonthly: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Monthly Revenue (GP)</label>
                  <input
                    type="number"
                    value={editForm.incomeMonthly}
                    onChange={(e) => setEditForm({ ...editForm, incomeMonthly: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-mono uppercase text-slate-400 mb-1">Valuation</label>
                  <input
                    type="text"
                    value={editForm.purchaseCost}
                    onChange={(e) => setEditForm({ ...editForm, purchaseCost: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono uppercase text-slate-400 mb-1">Staff & Garrison</label>
                <input
                  type="text"
                  value={editForm.staffOrGuards || ''}
                  onChange={(e) => setEditForm({ ...editForm, staffOrGuards: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white"
                />
              </div>

              <div>
                <label className="block font-mono uppercase text-slate-400 mb-1">Notes</label>
                <textarea
                  value={editForm.notes || ''}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEstateItem(null);
                    setEditForm(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-white hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REVOKE / SEIZE CONFIRMATION (DM ACTION) */}
      {/* ========================================================================= */}
      {revokingItem && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRevokingItem(null);
          }}
        >
          <div className="bg-slate-900 border-2 border-rose-500 text-slate-100 p-5 sm:p-6 rounded-xl max-w-md w-full space-y-4 shadow-2xl relative my-auto">
            <button
              onClick={() => setRevokingItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-950/80 border border-rose-600 rounded-xl text-rose-300 shrink-0">
                <ShieldAlert className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Revoke / Seize Estate Deed
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Are you sure you want to remove <strong className="text-white">{revokingItem.estate.name}</strong> from <strong className="text-white">{revokingItem.ownerName}</strong>?
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2 text-xs">
              <label className="block font-mono uppercase text-slate-400">Reason for Confiscation / Revocation:</label>
              <select
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full bg-slate-900 text-white border border-slate-700 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-400"
              >
                <option value="Royal Attainder / Crown Decree">Royal Attainder / Crown Decree</option>
                <option value="Unpaid Taxes / Debt Default">Unpaid Taxes / Debt Default</option>
                <option value="Conquered / Captured by Enemy">Conquered / Captured by Enemy</option>
                <option value="Voluntarily Ceded / Sold by Player">Voluntarily Ceded / Sold by Player</option>
                <option value="Destroyed / Razed to Ground">Destroyed / Razed to Ground</option>
              </select>

              <label className="flex items-center gap-2 pt-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={refundGoldOnRevoke}
                  onChange={(e) => setRefundGoldOnRevoke(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-slate-200 focus:ring-0"
                />
                <span>Refund purchase cost to {revokingItem.ownerName} ({revokingItem.estate.purchaseCost})</span>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setRevokingItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteRevoke}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-all shadow-[0_0_12px_rgba(239,68,68,0.4)] flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Revocation</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: TRANSFER DEED (DM ACTION) */}
      {/* ========================================================================= */}
      {transferringItem && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTransferringItem(null);
          }}
        >
          <div className="bg-slate-900 border-2 border-slate-300 text-slate-100 p-5 sm:p-6 rounded-xl max-w-md w-full space-y-4 shadow-2xl relative my-auto">
            <button
              onClick={() => setTransferringItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-slate-200" />
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Transfer Deed Ownership
                </h3>
                <p className="text-xs text-slate-400">
                  Transfer <strong className="text-white">{transferringItem.estate.name}</strong> from <strong className="text-white">{transferringItem.ownerName}</strong>
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1.5 text-xs">
              <label className="block font-mono uppercase text-slate-400">Select New Landlord:</label>
              <select
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(e.target.value)}
                className="w-full bg-slate-900 text-white border border-slate-700 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-slate-300"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Lvl {c.level} {c.className})
                  </option>
                ))}
                <option value="shared_party">Shared Party Holdings (All Adventurers)</option>
              </select>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTransferringItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteTransfer}
                className="px-4 py-2 text-xs font-bold text-slate-950 bg-white hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Confirm Transfer</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
