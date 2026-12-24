import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Wallet, Character, LedgerTransaction } from '../types';
import { 
  Coins, ArrowRightLeft, Sparkles, Check, Users, Shield, 
  PlusCircle, MinusCircle, History, Calculator, ArrowUpRight, ArrowDownLeft 
} from 'lucide-react';

const CURRENCIES = [
  { key: 'goldGears', label: 'Gold Gears', short: 'GG', icon: '⚙️', rateToGold: 1 },
  { key: 'silverSerpents', label: 'Silver Serpents', short: 'SS', icon: '🐍', rateToGold: 0.1 },
  { key: 'bronzeCogs', label: 'Bronze Cogs', short: 'BC', icon: '🔩', rateToGold: 0.01 },
  { key: 'hexCrystals', label: 'Hex Crystals', short: 'HX', icon: '💎', rateToGold: 50 },
  { key: 'noxianMarks', label: 'Noxian Marks', short: 'NM', icon: '⚔️', rateToGold: 5 },
] as const;

export const TreasurySplitterView: React.FC = () => {
  const { campaign, saveCampaign, characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  // Mode: 'split' | 'deposit' | 'converter'
  const [activeSubTab, setActiveSubTab] = useState<'split' | 'deposit' | 'history' | 'converter'>('split');

  // Coin Splitter State
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<string[]>(() => 
    characters.map(c => c.id)
  );
  const [splitMode, setSplitMode] = useState<'all' | 'single' | 'custom'>('all');
  const [singleCurrencyKey, setSingleCurrencyKey] = useState<keyof Wallet>('goldGears');
  const [customHaul, setCustomHaul] = useState<Wallet>({
    goldGears: 100,
    silverSerpents: 50,
    bronzeCogs: 200,
    hexCrystals: 2,
    noxianMarks: 10,
  });
  const [splitNote, setSplitNote] = useState('Rift Expedition Split');

  // Manual Adjustment State
  const [adjustForm, setAdjustForm] = useState({
    currency: 'goldGears' as keyof Wallet,
    amount: 25,
    direction: 'earn' as 'earn' | 'spend',
    note: '',
  });

  // Converter State
  const [convertAmount, setConvertAmount] = useState<number>(100);
  const [convertFrom, setConvertFrom] = useState<keyof Wallet>('goldGears');
  const [convertTo, setConvertTo] = useState<keyof Wallet>('silverSerpents');

  const treasury = campaign.treasury || {
    goldGears: 0,
    silverSerpents: 0,
    bronzeCogs: 0,
    hexCrystals: 0,
    noxianMarks: 0,
  };

  const handleToggleCharacter = (charId: string) => {
    setSelectedCharacterIds(prev => 
      prev.includes(charId) ? prev.filter(id => id !== charId) : [...prev, charId]
    );
  };

  const handleSelectAllCharacters = () => {
    if (selectedCharacterIds.length === characters.length) {
      setSelectedCharacterIds([]);
    } else {
      setSelectedCharacterIds(characters.map(c => c.id));
    }
  };

  // Calculate Coin Split Shares
  const calculateSplit = () => {
    const recipientCount = selectedCharacterIds.length;
    if (recipientCount === 0) return { shares: {}, remainder: {} };

    const source: Wallet = splitMode === 'custom' 
      ? customHaul 
      : splitMode === 'single'
      ? { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0, [singleCurrencyKey]: treasury[singleCurrencyKey] || 0 }
      : treasury;

    const shares: Record<string, number> = {};
    const remainder: Record<string, number> = {};

    CURRENCIES.forEach(c => {
      const total = Math.max(0, source[c.key] || 0);
      const perPerson = Math.floor(total / recipientCount);
      const rem = total % recipientCount;
      shares[c.key] = perPerson;
      remainder[c.key] = rem;
    });

    return { shares, remainder };
  };

  const { shares, remainder } = calculateSplit();

  // Execute 1-Click Split
  const handleExecuteSplit = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 18, spread: 45, colors: ['#f59e0b', '#fbbf24', '#10b981', '#38bdf8'] });

    if (selectedCharacterIds.length === 0) {
      showToast('Select at least one adventurer to receive loot!');
      return;
    }

    const recipientCount = selectedCharacterIds.length;
    const isCustom = splitMode === 'custom';

    // Calculate total distributed
    const distributedTotals: Partial<Wallet> = {};
    const activeKeys: (keyof Wallet)[] = splitMode === 'single' 
      ? [singleCurrencyKey] 
      : ['goldGears', 'silverSerpents', 'bronzeCogs', 'hexCrystals', 'noxianMarks'];

    activeKeys.forEach(k => {
      const perPerson = shares[k] || 0;
      if (perPerson > 0) {
        distributedTotals[k] = perPerson * recipientCount;
      }
    });

    const hasAnyCoins = Object.values(distributedTotals).some(v => (v || 0) > 0);
    if (!hasAnyCoins) {
      showToast('No coins available to distribute in this split!');
      return;
    }

    const nowStr = new Date().toISOString().slice(0, 10);
    const reasonText = splitNote.trim() || 'Party Treasury Dividend';

    // 1. Update Character sheets & individual ledgers
    const updatedCharacters = characters.map(c => {
      if (!selectedCharacterIds.includes(c.id)) return c;

      const currentWallet = { ...c.wallet };
      const newLedgerEntries: LedgerTransaction[] = [];

      activeKeys.forEach(k => {
        const amt = shares[k] || 0;
        if (amt > 0) {
          currentWallet[k] = (currentWallet[k] || 0) + amt;
          newLedgerEntries.push({
            id: `split-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            currency: String(k),
            amount: amt,
            direction: 'earn',
            note: `${reasonText} (${recipientCount} way split)`,
            date: nowStr,
          });
        }
      });

      return {
        ...c,
        wallet: currentWallet,
        ledger: [...newLedgerEntries, ...(c.ledger || [])],
      };
    });

    // 2. Update Group Treasury
    const newTreasury = { ...treasury };
    const newTreasuryLogs: LedgerTransaction[] = [];

    activeKeys.forEach(k => {
      const totalDeducted = isCustom ? 0 : (distributedTotals[k] || 0);
      if (!isCustom) {
        newTreasury[k] = Math.max(0, (treasury[k] || 0) - totalDeducted);
      }

      const totalGiven = distributedTotals[k] || 0;
      if (totalGiven > 0) {
        newTreasuryLogs.push({
          id: `tlog-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          currency: String(k),
          amount: totalGiven,
          direction: 'spend',
          note: `Coin Split Dividend to ${recipientCount} heroes: "${reasonText}"`,
          date: nowStr,
        });
      }
    });

    await saveCharacters(updatedCharacters);
    await saveCampaign({
      treasury: newTreasury,
      treasuryLog: [...newTreasuryLogs, ...(campaign.treasuryLog || [])],
    });

    showToast(`⚡ Split complete! Deposited coins directly into ${recipientCount} character sheets.`);
  };

  // Handle Manual Treasury Form (Earn/Spend)
  const handleTreasuryTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(adjustForm.amount) || 0;
    if (amount <= 0) return;

    const curVal = treasury[adjustForm.currency] || 0;
    const delta = adjustForm.direction === 'earn' ? amount : -amount;
    const newVal = Math.max(0, curVal + delta);

    const newTreasury = { ...treasury, [adjustForm.currency]: newVal };
    const newLog: LedgerTransaction = {
      id: Math.random().toString(36).substring(2, 9),
      currency: String(adjustForm.currency),
      amount,
      direction: adjustForm.direction,
      note: adjustForm.note || (adjustForm.direction === 'earn' ? 'Party Funds Added' : 'Party Expense'),
      date: new Date().toISOString().slice(0, 10),
    };

    await saveCampaign({
      treasury: newTreasury,
      treasuryLog: [newLog, ...(campaign.treasuryLog || [])],
    });

    setAdjustForm({ currency: 'goldGears', amount: 25, direction: 'earn', note: '' });
    showToast(`Group treasury updated: ${adjustForm.direction === 'earn' ? '+' : '-'}${amount} ${adjustForm.currency}`);
  };

  // Conversion Math
  const fromCurrency = CURRENCIES.find(c => c.key === convertFrom)!;
  const toCurrency = CURRENCIES.find(c => c.key === convertTo)!;
  const goldValue = (convertAmount || 0) * fromCurrency.rateToGold;
  const convertedResult = goldValue / toCurrency.rateToGold;

  return (
    <div className="space-y-4">
      {/* Header & Balance Cards */}
      <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/80 rounded-lg p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-start border-b border-[var(--line)] pb-3 flex-wrap gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
              <Coins className="w-5 h-5 text-[var(--gold)]" />
              <span>Shared Group Treasury & 1-Click Coin Splitter</span>
            </h3>
            <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
              Manage joint party funds and automatically divide loot dividends among active adventurer sheets.
            </p>
          </div>

          {/* Sub-nav tabs */}
          <div className="flex gap-1.5 flex-wrap">
            {[
              { id: 'split', label: '⚡ 1-Click Splitter', icon: ArrowRightLeft },
              { id: 'deposit', label: '➕ Adjust Treasury', icon: PlusCircle },
              { id: 'history', label: '📜 Treasury Ledger', icon: History },
              { id: 'converter', label: '💱 Currency Exchange', icon: Calculator },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-mono transition-all flex items-center gap-1.5 ${
                  activeSubTab === tab.id
                    ? 'bg-[var(--gold)] text-black font-bold shadow-md'
                    : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Currency Total Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {CURRENCIES.map(c => {
            const val = treasury[c.key] || 0;
            return (
              <div 
                key={c.key} 
                className="bg-[var(--bg)] border border-[var(--gold)]/30 hover:border-[var(--gold)] p-3 rounded-lg text-center transition-all group"
              >
                <div className="text-base sm:text-lg mb-0.5">{c.icon}</div>
                <div className="font-display font-bold text-lg sm:text-xl text-[var(--gold-bright)]">
                  {val.toLocaleString()}
                </div>
                <div className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] mt-0.5 truncate">
                  {c.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SUB-VIEW 1: 1-CLICK COIN SPLITTER & DIVIDEND ENGINE */}
      {activeSubTab === 'split' && (
        <div className="bg-[var(--bg-elev-2)] border border-[var(--gold)]/60 rounded-lg p-5 space-y-5 shadow-lg">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h4 className="font-display font-bold text-sm sm:text-base text-[var(--gold-bright)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                <span>Automated Party Dividend & Coin Splitter</span>
              </h4>
              <p className="text-xs text-[var(--parchment-dim)]">
                Divides coins evenly and writes credited transactions into each adventurer's personal ledger sheet.
              </p>
            </div>

            {/* Split Mode Selector */}
            <div className="flex gap-1 bg-[var(--bg)] p-1 rounded border border-[var(--line)] text-xs">
              <button
                type="button"
                onClick={() => setSplitMode('all')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  splitMode === 'all' ? 'bg-[var(--gold)] text-black font-bold' : 'text-[var(--parchment-dim)]'
                }`}
              >
                Split All Treasury
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('single')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  splitMode === 'single' ? 'bg-[var(--gold)] text-black font-bold' : 'text-[var(--parchment-dim)]'
                }`}
              >
                Single Currency
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('custom')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  splitMode === 'custom' ? 'bg-[var(--gold)] text-black font-bold' : 'text-[var(--parchment-dim)]'
                }`}
              >
                Custom Haul
              </button>
            </div>
          </div>

          {/* If Single Currency Mode */}
          {splitMode === 'single' && (
            <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg flex items-center gap-3">
              <span className="text-xs font-mono uppercase text-[var(--parchment-dim)]">Select Coin Type:</span>
              <select
                value={singleCurrencyKey}
                onChange={e => setSingleCurrencyKey(e.target.value as keyof Wallet)}
                className="bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)]"
              >
                {CURRENCIES.map(c => (
                  <option key={c.key} value={c.key}>{c.icon} {c.label} ({treasury[c.key] || 0} in Vault)</option>
                ))}
              </select>
            </div>
          )}

          {/* If Custom Haul Mode */}
          {splitMode === 'custom' && (
            <div className="p-4 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-lg space-y-2">
              <div className="text-xs font-mono text-[var(--gold-bright)] uppercase font-semibold flex items-center gap-1.5">
                <span>Enter Fresh Expedition Loot Haul:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CURRENCIES.map(c => (
                  <div key={c.key}>
                    <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                      {c.icon} {c.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={customHaul[c.key] || 0}
                      onChange={e => setCustomHaul({ ...customHaul, [c.key]: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] text-center focus:border-[var(--gold)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Select Active Party Members */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[var(--gold)]" />
                <span>Included Adventurers ({selectedCharacterIds.length} of {characters.length}):</span>
              </span>
              <button
                type="button"
                onClick={handleSelectAllCharacters}
                className="text-[11px] text-[var(--gold)] hover:underline font-mono"
              >
                {selectedCharacterIds.length === characters.length ? 'Deselect All' : 'Select All Party'}
              </button>
            </div>

            {characters.length === 0 ? (
              <div className="p-4 bg-[var(--bg)] border border-dashed border-[var(--line)] rounded text-xs text-center text-[var(--parchment-dim)]">
                No characters created yet! Create characters in the Party section to distribute loot.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {characters.map(char => {
                  const isSelected = selectedCharacterIds.includes(char.id);
                  return (
                    <div
                      key={char.id}
                      onClick={() => handleToggleCharacter(char.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between select-none ${
                        isSelected
                          ? 'bg-[var(--gold)]/15 border-[var(--gold)] shadow-sm'
                          : 'bg-[var(--bg)] border-[var(--line)] opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-5 h-5 rounded flex items-center justify-center border text-xs ${
                          isSelected ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--line)] bg-[var(--bg-elev)]'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div>
                          <div className="font-display font-bold text-xs text-[var(--parchment)]">{char.name}</div>
                          <div className="text-[10px] font-mono text-[var(--parchment-dim)]">
                            Lvl {char.level} {char.className} &middot; ({char.wallet?.goldGears || 0} GG)
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Live Dividend Preview Matrix */}
          <div className="p-4 bg-[var(--bg)] border-2 border-[var(--gold)]/40 rounded-lg space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2 flex-wrap gap-2">
              <span className="font-mono text-xs text-[var(--gold-bright)] uppercase font-semibold">
                📊 Calculated Dividend per Adventurer ({selectedCharacterIds.length} shares):
              </span>
              <span className="text-[11px] font-mono text-[var(--parchment-dim)]">
                Remainders remain safely in Group Treasury
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {CURRENCIES.map(c => {
                const perPerson = shares[c.key] || 0;
                const rem = remainder[c.key] || 0;
                const isRelevant = splitMode === 'all' || splitMode === 'custom' || singleCurrencyKey === c.key;

                return (
                  <div
                    key={c.key}
                    className={`p-2.5 rounded border text-center transition-all ${
                      isRelevant && perPerson > 0
                        ? 'bg-[var(--gold)]/10 border-[var(--gold)]'
                        : 'bg-[var(--bg-elev)] border-[var(--line)] opacity-50'
                    }`}
                  >
                    <div className="text-xs font-mono text-[var(--parchment-dim)]">{c.icon} {c.label}</div>
                    <div className="font-display font-bold text-base text-[var(--gold-bright)] mt-0.5">
                      +{perPerson.toLocaleString()}
                    </div>
                    <div className="text-[9px] font-mono text-[var(--parchment-dim)] mt-0.5">
                      {rem > 0 ? `(${rem} left in vault)` : '(Exact split)'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Note Input & Action */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={splitNote}
                onChange={e => setSplitNote(e.target.value)}
                placeholder="Reason / Expedition Title (e.g. Dragon Lair Dividend)"
                className="flex-1 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              />

              <button
                type="button"
                onClick={handleExecuteSplit}
                disabled={selectedCharacterIds.length === 0}
                className="btn solid text-xs py-2.5 px-6 font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>Execute 1-Click Split</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: MANUAL ADJUSTMENT (DEPOSIT / WITHDRAW) */}
      {activeSubTab === 'deposit' && (
        <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg p-5 space-y-4">
          <div>
            <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
              Manual Treasury Deposit or Expenditure
            </h4>
            <p className="text-xs text-[var(--parchment-dim)]">
              Add loot from sold items, pay for tavern tabs, cart repairs, or group guild fees.
            </p>
          </div>

          <form onSubmit={handleTreasuryTransaction} className="bg-[var(--bg)] p-4 border border-[var(--line)] rounded-lg space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Currency</label>
                <select
                  value={adjustForm.currency}
                  onChange={(e) => setAdjustForm({ ...adjustForm, currency: e.target.value as keyof Wallet })}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                >
                  {CURRENCIES.map(c => (
                    <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Transaction Type</label>
                <select
                  value={adjustForm.direction}
                  onChange={(e) => setAdjustForm({ ...adjustForm, direction: e.target.value as any })}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                >
                  <option value="earn">➕ Deposit to Vault (+)</option>
                  <option value="spend">➖ Spend / Withdraw (−)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Amount</label>
                <input
                  type="number"
                  min="1"
                  value={adjustForm.amount}
                  onChange={(e) => setAdjustForm({ ...adjustForm, amount: Number(e.target.value) || 0 })}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Reason / Note</label>
              <input
                type="text"
                value={adjustForm.note}
                onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
                placeholder="e.g. Sold salvaged Hextech parts in Piltover, or paid Bilgewater dock fees"
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
              />
            </div>

            <button type="submit" className="btn solid text-xs py-2 w-full">
              Confirm Vault Transaction
            </button>
          </form>
        </div>
      )}

      {/* SUB-VIEW 3: HISTORY & LEDGER */}
      {activeSubTab === 'history' && (
        <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
              Vault Transaction History
            </h4>
            <span className="font-mono text-xs text-[var(--parchment-dim)]">
              {(campaign.treasuryLog || []).length} Recorded Entries
            </span>
          </div>

          {(campaign.treasuryLog || []).length === 0 ? (
            <p className="text-xs font-mono text-[var(--parchment-dim)] italic py-8 text-center border border-dashed border-[var(--line)] rounded">
              No transactions recorded in the treasury ledger yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {(campaign.treasuryLog || []).map(log => {
                const isEarn = log.direction === 'earn';
                return (
                  <div
                    key={log.id}
                    className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded ${isEarn ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950 text-rose-400'}`}>
                        {isEarn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="font-display font-bold text-[var(--parchment)]">{log.note}</div>
                        <div className="text-[10px] font-mono text-[var(--parchment-dim)]">{log.date}</div>
                      </div>
                    </div>

                    <div className={`font-mono font-bold text-sm ${isEarn ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isEarn ? '+' : '-'}{log.amount.toLocaleString()} {log.currency}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW 4: CURRENCY EXCHANGE GUIDE */}
      {activeSubTab === 'converter' && (
        <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg p-5 space-y-4">
          <div>
            <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
              Regional Currency Exchange & Converter
            </h4>
            <p className="text-xs text-[var(--parchment-dim)]">
              Standard commercial exchange rates maintained across the regions and trade guilds of Runeterra.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Interactive Calculator */}
            <div className="p-4 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-lg space-y-3">
              <span className="font-mono text-xs uppercase text-[var(--gold-bright)] font-bold">
                💱 Money Changer Calculator
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Convert Amount</label>
                  <input
                    type="number"
                    min="1"
                    value={convertAmount}
                    onChange={e => setConvertAmount(Math.max(1, Number(e.target.value) || 0))}
                    className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">From Currency</label>
                  <select
                    value={convertFrom}
                    onChange={e => setConvertFrom(e.target.value as keyof Wallet)}
                    className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Target Currency</label>
                <select
                  value={convertTo}
                  onChange={e => setConvertTo(e.target.value as keyof Wallet)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                >
                  {CURRENCIES.map(c => (
                    <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
                  ))}
                </select>
              </div>

              <div className="p-3 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded text-center">
                <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Exchange Valuation:</div>
                <div className="font-display font-bold text-xl text-[var(--gold-bright)] mt-0.5">
                  {convertedResult.toFixed(2)} {toCurrency.label}
                </div>
              </div>
            </div>

            {/* Reference Table */}
            <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
              <span className="font-mono text-xs uppercase text-[var(--parchment-dim)] font-bold">
                📜 Standard Realm Exchange Ratios:
              </span>
              <div className="space-y-1.5 text-xs">
                <div className="p-2 bg-[var(--bg-elev)] rounded flex justify-between">
                  <span>⚙️ 1 Gold Gear</span>
                  <span className="font-mono text-[var(--gold-bright)]">= 10 Silver Serpents (Piltover Standard)</span>
                </div>
                <div className="p-2 bg-[var(--bg-elev)] rounded flex justify-between">
                  <span>🔩 100 Bronze Cogs</span>
                  <span className="font-mono text-[var(--gold-bright)]">= 1.00 Gold Gear (Zaun Sump Scrip)</span>
                </div>
                <div className="p-2 bg-[var(--bg-elev)] rounded flex justify-between">
                  <span>⚔️ 1 Noxian Mark</span>
                  <span className="font-mono text-[var(--gold-bright)]">= 5.00 Gold Gears (Imperial War Coin)</span>
                </div>
                <div className="p-2 bg-[var(--bg-elev)] rounded flex justify-between">
                  <span>💎 1 Hex Crystal</span>
                  <span className="font-mono text-[var(--gold-bright)]">= 50.00 Gold Gears (Refined Arcane Shard)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
