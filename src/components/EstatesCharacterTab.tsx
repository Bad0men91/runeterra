import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, EstateProperty, EstateType } from '../types';
import { PRESET_ESTATES } from '../data/estatesData';
import { useCampaign } from '../context/CampaignContext';
import { 
  Building2, Landmark, Plus, Trash2, Coins, ShieldCheck, Users, 
  MapPin, Check, Sparkles, TrendingUp, TrendingDown, DollarSign, FileText, ChevronRight, X, Crown, ShieldAlert, Edit 
} from 'lucide-react';

interface EstatesCharacterTabProps {
  character: Character;
  onUpdateEstates: (estates: EstateProperty[]) => void;
  onUpdateWallet?: (goldDelta: number) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opts?: any) => void;
}

export const EstatesCharacterTab: React.FC<EstatesCharacterTabProps> = ({
  character,
  onUpdateEstates,
  onUpdateWallet,
  showToast,
  triggerBurst,
}) => {
  const { dmUnlocked } = useCampaign();
  const estates = character.estates || [];
  const [showAcquireModal, setShowAcquireModal] = useState(false);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number | null>(null);
  
  // DM specific modals
  const [dmEditEstate, setDmEditEstate] = useState<EstateProperty | null>(null);
  const [dmRevokeTarget, setDmRevokeTarget] = useState<EstateProperty | null>(null);
  const [dmRevokeReason, setDmRevokeReason] = useState<string>('Royal Attainder / Crown Decreed Forfeiture');
  
  // Custom property form
  const [customForm, setCustomForm] = useState<{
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
    name: '',
    type: 'Manor & Villa',
    location: 'Piltover & Zaun',
    purchaseCost: '2,000 Gold Gears',
    upkeepMonthly: 20,
    incomeMonthly: 50,
    staffOrGuards: '2 Hextech Stewards',
    deedStatus: 'Owned (Clear Title)',
    notes: '',
  });

  // Calculate totals
  const totalUpkeep = estates.reduce((acc, e) => acc + (e.upkeepMonthly || 0), 0);
  const totalIncome = estates.reduce((acc, e) => acc + (e.incomeMonthly || 0), 0);
  const netCashflow = totalIncome - totalUpkeep;

  const handleAcquirePreset = (preset: typeof PRESET_ESTATES[0], e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#ffd700', '#10b981', '#3b82f6'] });

    const newEstate: EstateProperty = {
      ...preset,
      id: `estate-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      purchasedDate: new Date().toISOString().slice(0, 10),
    };

    const updated = [...estates, newEstate];
    onUpdateEstates(updated);

    // Parse gold cost if possible to suggest deduction
    const numericCost = parseInt(preset.purchaseCost.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(numericCost) && onUpdateWallet) {
      if ((character.wallet?.goldGears || 0) >= numericCost) {
        onUpdateWallet(-numericCost);
        showToast(`🏰 Acquired ${preset.name}! Deducted ${numericCost} Gold Gears.`);
      } else {
        showToast(`🏰 Acquired deed for ${preset.name}! (Title recorded).`);
      }
    } else {
      showToast(`🏰 Acquired deed for ${preset.name}!`);
    }

    setShowAcquireModal(false);
  };

  const handleDmGrantRoyal = (preset: typeof PRESET_ESTATES[0], e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#c084fc', '#f1f5f9', '#93c5fd'] });

    const newEstate: EstateProperty = {
      ...preset,
      id: `estate-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      purchasedDate: new Date().toISOString().slice(0, 10),
      deedStatus: 'Royal Grant',
      notes: (preset.notes ? preset.notes + ' ' : '') + `[DM Royal Grant to ${character.name}]`,
    };

    onUpdateEstates([...estates, newEstate]);
    showToast(`👑 DM Royal Grant: Bestowed ${preset.name} to ${character.name} with Clear Title (0 GP cost)!`);
    setShowAcquireModal(false);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.name.trim()) return;

    const newEstate: EstateProperty = {
      ...customForm,
      id: `estate-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      purchasedDate: new Date().toISOString().slice(0, 10),
    };

    onUpdateEstates([...estates, newEstate]);
    setShowAcquireModal(false);
    showToast(`🏰 Registered ${customForm.name} to ${character.name}'s estate ledger!`);
  };

  const handleRemoveEstate = (id: string, name: string) => {
    const updated = estates.filter(e => e.id !== id);
    onUpdateEstates(updated);
    showToast(`Relinquished / Sold deed for ${name}`);
  };

  const handleDmRevokeExecute = () => {
    if (!dmRevokeTarget) return;
    const updated = estates.filter(e => e.id !== dmRevokeTarget.id);
    onUpdateEstates(updated);
    showToast(`👑 DM Seized / Revoked "${dmRevokeTarget.name}" (${dmRevokeReason})`);
    setDmRevokeTarget(null);
  };

  const handleDmSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dmEditEstate) return;
    const updated = estates.map(est => est.id === dmEditEstate.id ? dmEditEstate : est);
    onUpdateEstates(updated);
    showToast(`👑 DM updated deed details for "${dmEditEstate.name}"!`);
    setDmEditEstate(null);
  };

  const handleCollectNetCashflow = (e: React.MouseEvent) => {
    if (netCashflow === 0) {
      showToast('Estates broke even this month (0 net gold).');
      return;
    }
    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#ffd700', '#f59e0b'] });
    if (onUpdateWallet) {
      onUpdateWallet(netCashflow);
      showToast(`🪙 Collected monthly estate dividend: ${netCashflow > 0 ? `+${netCashflow}` : netCashflow} Gold!`);
    } else {
      showToast(`Estates yielded ${netCashflow} Net Gold this month!`);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Portfolio Overview Banner */}
      <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-3.5 sm:p-4 space-y-3 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[var(--gold)]" />
            <div>
              <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                Land Holdings, Estates & Acquired Properties
              </h4>
              <p className="text-[11px] text-[var(--parchment-dim)]">
                Strongholds, merchant taverns, ships, and sovereign properties owned by {character.name || 'Hero'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {estates.length > 0 && (
              <button
                type="button"
                onClick={handleCollectNetCashflow}
                className="btn small solid text-[11px] py-1.5 px-3 flex items-center gap-1.5"
                title="Collect gross revenue minus monthly upkeep"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Collect Month: {netCashflow >= 0 ? `+${netCashflow}` : netCashflow} GP</span>
              </button>
            )}

            {dmUnlocked && (
              <button
                type="button"
                onClick={() => setShowAcquireModal(true)}
                className="btn small text-[11px] py-1.5 px-3 flex items-center gap-1.5 border-[var(--line-gold)] text-[var(--gold-bright)] hover:bg-[var(--gold)]/10"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>👑 Grant Estate</span>
              </button>
            )}
          </div>
        </div>

        {/* DM Admin Banner if DM unlocked */}
        {dmUnlocked && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 px-3 rounded-lg bg-purple-950/40 border border-purple-500/50 text-purple-200 text-xs">
            <div className="flex items-center gap-2 font-mono">
              <Crown className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <span className="font-bold text-white">DM Admin Authority:</span>{' '}
                <span className="text-[11px] text-purple-200/80">You can grant royal deeds at 0 GP, alter title terms, or revoke/confiscate properties for this character.</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAcquireModal(true)}
              className="text-[11px] font-mono py-1 px-3 rounded bg-purple-900/70 hover:bg-purple-800 border border-purple-400 text-white shrink-0 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-purple-300" />
              <span>DM Grant Estate</span>
            </button>
          </div>
        )}

        {/* Financial Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[var(--line)] text-center font-mono">
          <div className="p-2 bg-[var(--bg-elev-2)] rounded-lg border border-[var(--line)]">
            <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Properties</span>
            <span className="text-sm font-bold text-[var(--gold-bright)]">{estates.length} Titles</span>
          </div>
          <div className="p-2 bg-[var(--bg-elev-2)] rounded-lg border border-[var(--line)]">
            <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Monthly Revenue</span>
            <span className="text-sm font-bold text-emerald-400 flex items-center justify-center gap-0.5">
              <TrendingUp className="w-3 h-3" /> +{totalIncome} GP
            </span>
          </div>
          <div className="p-2 bg-[var(--bg-elev-2)] rounded-lg border border-[var(--line)]">
            <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Monthly Upkeep</span>
            <span className="text-sm font-bold text-rose-400 flex items-center justify-center gap-0.5">
              <TrendingDown className="w-3 h-3" /> -{totalUpkeep} GP
            </span>
          </div>
          <div className="p-2 bg-[var(--bg-elev-2)] rounded-lg border border-[var(--line)]">
            <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Net Monthly Flow</span>
            <span className={`text-sm font-bold ${netCashflow >= 0 ? 'text-amber-300' : 'text-rose-400'}`}>
              {netCashflow >= 0 ? `+${netCashflow}` : netCashflow} GP / mo
            </span>
          </div>
        </div>
      </div>

      {/* Estates Cards List */}
      {estates.length === 0 ? (
        <div className="bg-[var(--bg)] border border-dashed border-[var(--line)] rounded-xl p-8 text-center space-y-2.5">
          <Building2 className="w-9 h-9 text-[var(--parchment-dim)] mx-auto opacity-50" />
          <h5 className="font-display font-bold text-sm text-[var(--parchment)]">
            No Land Titles or Estates Acquired
          </h5>
          <p className="text-xs text-[var(--parchment-dim)] max-w-sm mx-auto leading-relaxed">
            {character.name} does not currently own any deeded estates or strongholds in Runeterra. Only an Admin (Dungeon Master) can set up and deed an estate for characters.
          </p>
          {dmUnlocked ? (
            <button
              type="button"
              onClick={() => setShowAcquireModal(true)}
              className="btn small solid text-xs py-1.5 px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>👑 Setup & Grant Estate (Admin)</span>
            </button>
          ) : (
            <div className="text-[11px] font-mono text-zinc-500 pt-1">
              🔒 Inquire with your Dungeon Master to purchase or claim an estate deed.
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {estates.map((estate) => {
            const netItemFlow = (estate.incomeMonthly || 0) - (estate.upkeepMonthly || 0);
            return (
              <div
                key={estate.id}
                className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/70 rounded-xl p-3.5 space-y-2.5 transition-all shadow-sm flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                          {estate.name}
                        </h5>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[var(--gold)]/15 border border-[var(--gold)]/40 text-[var(--gold-bright)]">
                          {estate.type}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[var(--parchment-dim)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[var(--gold)]" />
                        <span>{estate.location}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      {dmUnlocked && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDmEditEstate(estate)}
                            className="p-1 text-[var(--parchment-dim)] hover:text-purple-300 rounded hover:bg-purple-950/40"
                            title="DM Edit Deed Terms & Revenue"
                          >
                            <Edit className="w-3.5 h-3.5 text-purple-300" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDmRevokeTarget(estate);
                              setDmRevokeReason('Royal Attainder / Crown Decreed Forfeiture');
                            }}
                            className="p-1 text-rose-400 hover:text-rose-300 rounded hover:bg-rose-950/40"
                            title="DM Confiscate / Revoke Estate"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveEstate(estate.id, estate.name)}
                        className="text-[var(--parchment-dim)] hover:text-red-400 p-1"
                        title="Relinquish / Sell Deed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Financial & Security Grid */}
                  <div className="grid grid-cols-3 gap-1.5 p-2 bg-[var(--bg-elev-2)] rounded-lg text-[10px] font-mono border border-[var(--line)]">
                    <div>
                      <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Purchase Value:</span>
                      <span className="font-bold text-[var(--parchment)]">{estate.purchaseCost}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Monthly Upkeep:</span>
                      <span className="font-bold text-rose-400">-{estate.upkeepMonthly} GP</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-[var(--parchment-dim)] block">Monthly Revenue:</span>
                      <span className="font-bold text-emerald-400">+{estate.incomeMonthly} GP</span>
                    </div>
                  </div>

                  {estate.staffOrGuards && (
                    <div className="text-[11px] font-mono text-[var(--parchment-dim)] flex items-center gap-1.5 bg-[var(--bg)] px-2 py-1 rounded border border-[var(--line)]">
                      <Users className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
                      <span>Staff & Garrison: <strong>{estate.staffOrGuards}</strong></span>
                    </div>
                  )}

                  {estate.notes && (
                    <p className="text-xs text-[var(--parchment-dim)] leading-relaxed italic bg-[var(--bg-elev-2)]/50 p-2 rounded border border-[var(--line)]/50">
                      {estate.notes}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--line)]/60 flex items-center justify-between text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-300">
                    📜 {estate.deedStatus}
                  </span>
                  <span className={`font-bold ${netItemFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    Net: {netItemFlow >= 0 ? `+${netItemFlow}` : netItemFlow} GP / mo
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: ACQUIRE NEW ESTATE */}
      {showAcquireModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center overflow-y-auto">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col justify-between overflow-hidden">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[var(--gold)]" />
                <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                  Acquire Land Deed or Property for {character.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAcquireModal(false)}
                className="text-[var(--parchment-dim)] hover:text-white p-1 rounded bg-[var(--bg)] border border-[var(--line)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4 text-xs">
              <div>
                <span className="font-mono text-[10px] uppercase text-[var(--gold)] block font-bold mb-2">
                  Curated Runeterra Estates & Strongholds
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRESET_ESTATES.map((pst, idx) => (
                    <div
                      key={pst.name}
                      onClick={() => setSelectedPresetIndex(idx)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1.5 ${
                        selectedPresetIndex === idx
                          ? 'border-[var(--gold)] bg-[var(--gold)]/10 ring-1 ring-[var(--gold)]'
                          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--gold)]/60'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <h5 className="font-display font-bold text-xs text-[var(--gold-bright)]">
                          {pst.name}
                        </h5>
                        <span className="text-[9px] font-mono text-[var(--gold)] font-bold">
                          {pst.purchaseCost}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-[var(--parchment-dim)]">
                        {pst.type} &bull; {pst.location}
                      </p>
                      <div className="flex justify-between text-[10px] font-mono pt-1 text-[var(--parchment-dim)]">
                        <span>Upkeep: -{pst.upkeepMonthly} GP</span>
                        <span className="text-emerald-400 font-bold">Revenue: +{pst.incomeMonthly} GP</span>
                      </div>
                      <div className="flex gap-1.5 mt-1">
                        <button
                          type="button"
                          onClick={(e) => handleAcquirePreset(pst, e)}
                          className="btn small solid flex-1 text-[10px] py-1 flex items-center justify-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Acquire Deed ({pst.purchaseCost.split(' ')[0]} GP)</span>
                        </button>
                        {dmUnlocked && (
                          <button
                            type="button"
                            onClick={(e) => handleDmGrantRoyal(pst, e)}
                            className="text-[10px] py-1 px-2.5 rounded bg-purple-900/70 hover:bg-purple-800 border border-purple-400 text-purple-200 flex items-center justify-center gap-1 font-mono font-bold shrink-0"
                            title="DM Royal Grant (0 GP cost to player)"
                          >
                            <Crown className="w-3 h-3 text-purple-300" />
                            <span>DM Grant</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Deed Form */}
              <div className="pt-3 border-t border-[var(--line)] space-y-3">
                <span className="font-mono text-[10px] uppercase text-[var(--gold)] block font-bold">
                  Or Register Custom Land Deed / Property:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Property Name</label>
                    <input
                      type="text"
                      value={customForm.name}
                      onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
                      placeholder="e.g. Piltover Spire Workshop or Demacian Manor"
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Type</label>
                    <select
                      value={customForm.type}
                      onChange={(e) => setCustomForm({ ...customForm, type: e.target.value as any })}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    >
                      <option value="Manor & Villa">Manor & Villa</option>
                      <option value="Tavern & Inn">Tavern & Inn</option>
                      <option value="Keep & Stronghold">Keep & Stronghold</option>
                      <option value="Farmland & Vineyard">Farmland & Vineyard</option>
                      <option value="Mine & Quarry">Mine & Quarry</option>
                      <option value="Warship & Galley">Warship & Galley</option>
                      <option value="Shop & Workshop">Shop & Workshop</option>
                      <option value="Vault & Safehouse">Vault & Safehouse</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Location</label>
                    <input
                      type="text"
                      value={customForm.location}
                      onChange={(e) => setCustomForm({ ...customForm, location: e.target.value })}
                      placeholder="e.g. Piltover Sun Gates District"
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Valuation / Cost</label>
                    <input
                      type="text"
                      value={customForm.purchaseCost}
                      onChange={(e) => setCustomForm({ ...customForm, purchaseCost: e.target.value })}
                      placeholder="e.g. 3,500 Gold Gears"
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Monthly Upkeep (GP)</label>
                    <input
                      type="number"
                      value={customForm.upkeepMonthly}
                      onChange={(e) => setCustomForm({ ...customForm, upkeepMonthly: Number(e.target.value) })}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Monthly Revenue (GP)</label>
                    <input
                      type="number"
                      value={customForm.incomeMonthly}
                      onChange={(e) => setCustomForm({ ...customForm, incomeMonthly: Number(e.target.value) })}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  {dmUnlocked && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        if (!customForm.name.trim()) return;
                        const newEstate: EstateProperty = {
                          ...customForm,
                          id: `estate-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                          purchasedDate: new Date().toISOString().slice(0, 10),
                          deedStatus: 'Royal Grant',
                          notes: (customForm.notes ? customForm.notes + ' ' : '') + `[DM Royal Grant]`,
                        };
                        onUpdateEstates([...estates, newEstate]);
                        setShowAcquireModal(false);
                        showToast(`👑 DM Bestowed Custom Estate "${customForm.name}" as Royal Grant!`);
                      }}
                      className="text-xs py-2 px-3.5 rounded bg-purple-900/70 hover:bg-purple-800 border border-purple-400 text-purple-200 font-mono font-bold flex items-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5 text-purple-300" />
                      <span>👑 DM Bestow (Free Title)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCreateCustom}
                    className="btn solid text-xs py-2 px-4"
                  >
                    + Register Custom Deed
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--line)] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowAcquireModal(false)}
                className="btn text-xs py-1.5 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: DM REVOKE / SEIZE ESTATE */}
      {dmRevokeTarget && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-[var(--bg-elev-2)] border-2 border-rose-500/80 text-[var(--parchment)] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-rose-400 border-b border-[var(--line)] pb-3">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <div>
                <h4 className="font-display font-bold text-sm text-white">DM Sovereign Seizure / Revocation</h4>
                <p className="text-[10px] font-mono text-[var(--parchment-dim)]">Confiscate title from {character.name}</p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--line)] text-xs space-y-1 font-mono">
              <div className="font-bold text-[var(--gold-bright)]">{dmRevokeTarget.name}</div>
              <div className="text-[10px] text-[var(--parchment-dim)]">{dmRevokeTarget.type} &bull; {dmRevokeTarget.location}</div>
              <div className="text-[10px] text-rose-300">Valuation: {dmRevokeTarget.purchaseCost}</div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)]">
                Reason for Crown Forfeiture:
              </label>
              <select
                value={dmRevokeReason}
                onChange={(e) => setDmRevokeReason(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
              >
                <option value="Royal Attainder / Crown Decreed Forfeiture">Royal Attainder / Crown Decreed Forfeiture</option>
                <option value="High Treason & Contested Title">High Treason & Contested Title</option>
                <option value="Bankruptcy / Defaulted Upkeep Debts">Bankruptcy / Defaulted Upkeep Debts</option>
                <option value="Conquered by Hostile Dragon / Overlord">Conquered by Hostile Dragon / Overlord</option>
                <option value="Administrative Land Registry Removal">Administrative Land Registry Removal</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setDmRevokeTarget(null)}
                className="btn text-xs py-1.5 px-3"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDmRevokeExecute}
                className="btn small text-xs py-1.5 px-3.5 bg-rose-900/80 hover:bg-rose-850 border border-rose-500 text-rose-100 flex items-center gap-1 font-bold"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Confirm Revocation</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: DM IN-PLACE EDIT ESTATE */}
      {dmEditEstate && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[var(--bg-elev-2)] border-2 border-purple-500/80 text-[var(--parchment)] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-purple-400" />
                <h4 className="font-display font-bold text-sm text-white">DM Edit Property & Deed Terms</h4>
              </div>
              <button
                type="button"
                onClick={() => setDmEditEstate(null)}
                className="p-1 rounded bg-[var(--bg)] text-[var(--parchment-dim)] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDmSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Title Name</label>
                  <input
                    type="text"
                    value={dmEditEstate.name}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, name: e.target.value })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Location</label>
                  <input
                    type="text"
                    value={dmEditEstate.location}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, location: e.target.value })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Monthly Upkeep (GP)</label>
                  <input
                    type="number"
                    value={dmEditEstate.upkeepMonthly}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, upkeepMonthly: Number(e.target.value) })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Monthly Revenue (GP)</label>
                  <input
                    type="number"
                    value={dmEditEstate.incomeMonthly}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, incomeMonthly: Number(e.target.value) })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Deed Status</label>
                  <select
                    value={dmEditEstate.deedStatus}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, deedStatus: e.target.value as any })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  >
                    <option value="Owned (Clear Title)">Owned (Clear Title)</option>
                    <option value="Royal Grant">Royal Grant</option>
                    <option value="Contested Claim">Contested Claim</option>
                    <option value="Mortgaged / Indebted">Mortgaged / Indebted</option>
                    <option value="Rented / Leased">Rented / Leased</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Garrison / Staff</label>
                  <input
                    type="text"
                    value={dmEditEstate.staffOrGuards || ''}
                    onChange={(e) => setDmEditEstate({ ...dmEditEstate, staffOrGuards: e.target.value })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">DM / Historical Notes</label>
                <textarea
                  value={dmEditEstate.notes || ''}
                  onChange={(e) => setDmEditEstate({ ...dmEditEstate, notes: e.target.value })}
                  rows={2}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setDmEditEstate(null)}
                  className="btn text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn small solid text-xs py-1.5 px-4 bg-purple-700 hover:bg-purple-600 border border-purple-400"
                >
                  Save Title Updates
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
