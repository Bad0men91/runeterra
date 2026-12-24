import React, { useState } from 'react';
import { Character, CurrencyConfig, Wallet, LedgerTransaction } from '../types';
import { useCampaign } from '../context/CampaignContext';
import { Landmark, ArrowDownRight, ArrowUpRight, ArrowLeftRight, X, ShieldAlert, Sparkles, History, Vault } from 'lucide-react';

interface BankModalProps {
  character: Character;
  isOpen: boolean;
  onClose: () => void;
  onUpdateCharacter: (updated: Character) => void;
}

const CURRENCIES: CurrencyConfig[] = [
  { key: 'goldGears', label: '⚙️ Gold Gears', short: 'Gears', land: 'Piltover & Runeterra Standard (1 GG)' },
  { key: 'silverSerpents', label: '🐍 Silver Serpents', short: 'Serpents', land: 'Bilgewater & Coastal Trade (1/10 GG)' },
  { key: 'bronzeCogs', label: '🔩 Bronze Cogs', short: 'Cogs', land: 'Zaun Sump & Common Scrip (1/100 GG)' },
  { key: 'hexCrystals', label: '💎 Hex Crystals', short: 'Crystals', land: 'Piltover Arcane Shards (50 GG)' },
  { key: 'noxianMarks', label: '⚔️ Noxian Marks', short: 'Marks', land: 'Noxus Imperial Iron Marks (5 GG)' },
];

export const BankModal: React.FC<BankModalProps> = ({ character, isOpen, onClose, onUpdateCharacter }) => {
  const { showToast, triggerBurst, dmUnlocked } = useCampaign();

  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'exchange' | 'admin'>('deposit');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('goldGears');
  const [amount, setAmount] = useState<number>(10);
  const [note, setNote] = useState<string>('');

  // Exchange state
  const [exchangeFrom, setExchangeFrom] = useState<string>('goldGears');
  const [exchangeTo, setExchangeTo] = useState<string>('silverSerpents');
  const [exchangeAmount, setExchangeAmount] = useState<number>(10);

  // Admin adjustments
  const [adminTarget, setAdminTarget] = useState<'pouch' | 'vault'>('vault');
  const [adminDirection, setAdminDirection] = useState<'add' | 'deduct'>('add');
  const [adminAmount, setAdminAmount] = useState<number>(50);
  const [adminReason, setAdminReason] = useState<string>('Piltover Council Bounty / DM Award');

  if (!isOpen) return null;

  const pouchWallet: Wallet = character.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
  const bankVault: Wallet = character.bankVault || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
  const ledger: LedgerTransaction[] = character.ledger || [];

  // Helper values in Gold Gears for exchange calculations
  const getGpRate = (currKey: string): number => {
    switch (currKey) {
      case 'hexCrystals': return 50;
      case 'noxianMarks': return 5;
      case 'goldGears': return 1;
      case 'silverSerpents': return 0.1;
      case 'bronzeCogs': return 0.01;
      default: return 1;
    }
  };

  // DEPOSIT: From Carried Pouch to Imperial Vault
  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      showToast('⚠️ Please enter a valid deposit amount');
      return;
    }

    const availablePouch = pouchWallet[selectedCurrency] || 0;
    if (availablePouch < amount) {
      showToast(`⚠️ Insufficient coin in purse! You only carry ${availablePouch} of this currency.`);
      return;
    }

    const nextPouch: Wallet = {
      ...pouchWallet,
      [selectedCurrency]: availablePouch - amount,
    };

    const currentVault = bankVault[selectedCurrency] || 0;
    const nextVault: Wallet = {
      ...bankVault,
      [selectedCurrency]: currentVault + amount,
    };

    const curConfig = CURRENCIES.find(c => c.key === selectedCurrency);
    const newTx: LedgerTransaction = {
      id: `tx_dep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: selectedCurrency,
      amount,
      direction: 'spend', // spend from carried purse into bank
      note: note.trim() || `Deposited into Bank Vault (${curConfig?.short || selectedCurrency})`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    triggerBurst((e as any).clientX || window.innerWidth / 2, (e as any).clientY || window.innerHeight / 2, {
      count: 16,
      colors: ['#ffd700', '#10b981'],
    });

    onUpdateCharacter({
      ...character,
      wallet: nextPouch,
      bankVault: nextVault,
      ledger: [newTx, ...ledger],
    });

    setNote('');
    showToast(`🏛️ Deposited ${amount} ${curConfig?.short || selectedCurrency} into Imperial Vault!`);
  };

  // WITHDRAW: From Imperial Vault to Carried Pouch
  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      showToast('⚠️ Please enter a valid withdrawal amount');
      return;
    }

    const availableVault = bankVault[selectedCurrency] || 0;
    if (availableVault < amount) {
      showToast(`⚠️ Insufficient funds in Bank Vault! Your vault holds ${availableVault} of this currency.`);
      return;
    }

    const nextVault: Wallet = {
      ...bankVault,
      [selectedCurrency]: availableVault - amount,
    };

    const currentPouch = pouchWallet[selectedCurrency] || 0;
    const nextPouch: Wallet = {
      ...pouchWallet,
      [selectedCurrency]: currentPouch + amount,
    };

    const curConfig = CURRENCIES.find(c => c.key === selectedCurrency);
    const newTx: LedgerTransaction = {
      id: `tx_wth_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: selectedCurrency,
      amount,
      direction: 'earn', // earn into carried pouch
      note: note.trim() || `Withdrew from Bank Vault into Purse (${curConfig?.short || selectedCurrency})`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    triggerBurst((e as any).clientX || window.innerWidth / 2, (e as any).clientY || window.innerHeight / 2, {
      count: 14,
      colors: ['#ffd700', '#38bdf8'],
    });

    onUpdateCharacter({
      ...character,
      wallet: nextPouch,
      bankVault: nextVault,
      ledger: [newTx, ...ledger],
    });

    setNote('');
    showToast(`💰 Withdrew ${amount} ${curConfig?.short || selectedCurrency} from Bank Vault into purse!`);
  };

  // DEPOSIT ALL
  const handleDepositAll = (currKey: string) => {
    const val = pouchWallet[currKey] || 0;
    if (val <= 0) {
      showToast(`You have 0 of that currency in your carried pouch.`);
      return;
    }

    const nextPouch = { ...pouchWallet, [currKey]: 0 };
    const nextVault = { ...bankVault, [currKey]: (bankVault[currKey] || 0) + val };
    const curConfig = CURRENCIES.find(c => c.key === currKey);

    const newTx: LedgerTransaction = {
      id: `tx_depall_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: currKey,
      amount: val,
      direction: 'spend',
      note: `Deposited all carried ${curConfig?.short || currKey} to vault`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    onUpdateCharacter({
      ...character,
      wallet: nextPouch,
      bankVault: nextVault,
      ledger: [newTx, ...ledger],
    });

    showToast(`🏛️ Deposited all ${val} ${curConfig?.short} to Bank Vault!`);
  };

  // WITHDRAW ALL
  const handleWithdrawAll = (currKey: string) => {
    const val = bankVault[currKey] || 0;
    if (val <= 0) {
      showToast(`No funds of that currency in your vault.`);
      return;
    }

    const nextVault = { ...bankVault, [currKey]: 0 };
    const nextPouch = { ...pouchWallet, [currKey]: (pouchWallet[currKey] || 0) + val };
    const curConfig = CURRENCIES.find(c => c.key === currKey);

    const newTx: LedgerTransaction = {
      id: `tx_wthall_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: currKey,
      amount: val,
      direction: 'earn',
      note: `Withdrew all ${curConfig?.short || currKey} from vault to pouch`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    onUpdateCharacter({
      ...character,
      wallet: nextPouch,
      bankVault: nextVault,
      ledger: [newTx, ...ledger],
    });

    showToast(`💰 Withdrew all ${val} ${curConfig?.short} to Carried Pouch!`);
  };

  // CURRENCY EXCHANGE
  const handleExchange = (e: React.FormEvent) => {
    e.preventDefault();
    if (exchangeFrom === exchangeTo) {
      showToast('⚠️ Choose two different currencies to exchange.');
      return;
    }
    if (!exchangeAmount || exchangeAmount <= 0) {
      showToast('⚠️ Enter a valid amount to exchange.');
      return;
    }

    const sourceAvailable = (pouchWallet[exchangeFrom] || 0) + (bankVault[exchangeFrom] || 0);
    if (sourceAvailable < exchangeAmount) {
      showToast(`⚠️ Insufficient funds! You only have ${sourceAvailable} total across purse and vault.`);
      return;
    }

    // Rate calculation
    const fromRate = getGpRate(exchangeFrom);
    const toRate = getGpRate(exchangeTo);
    const totalGpVal = exchangeAmount * fromRate;
    const convertedUnits = Math.floor((totalGpVal / toRate) * 100) / 100;

    if (convertedUnits <= 0) {
      showToast('⚠️ Conversion amount is too small.');
      return;
    }

    // Deduct from pouch first, then vault
    let remDeduct = exchangeAmount;
    let nextPouch = { ...pouchWallet };
    let nextVault = { ...bankVault };

    const pouchVal = nextPouch[exchangeFrom] || 0;
    if (pouchVal >= remDeduct) {
      nextPouch[exchangeFrom] = pouchVal - remDeduct;
      remDeduct = 0;
    } else {
      remDeduct -= pouchVal;
      nextPouch[exchangeFrom] = 0;
      nextVault[exchangeFrom] = Math.max(0, (nextVault[exchangeFrom] || 0) - remDeduct);
    }

    // Add converted amount to pouch
    nextPouch[exchangeTo] = Math.round(((nextPouch[exchangeTo] || 0) + convertedUnits) * 100) / 100;

    const fromCfg = CURRENCIES.find(c => c.key === exchangeFrom);
    const toCfg = CURRENCIES.find(c => c.key === exchangeTo);

    const newTx: LedgerTransaction = {
      id: `tx_exc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: exchangeTo,
      amount: convertedUnits,
      direction: 'earn',
      note: `Exchanged ${exchangeAmount} ${fromCfg?.short} for ${convertedUnits} ${toCfg?.short}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    onUpdateCharacter({
      ...character,
      wallet: nextPouch,
      bankVault: nextVault,
      ledger: [newTx, ...ledger],
    });

    showToast(`⚖️ Exchanged ${exchangeAmount} ${fromCfg?.short} into ${convertedUnits} ${toCfg?.short}!`);
  };

  // ADMIN OVERRIDE ADJUSTMENT
  const handleAdminAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminAmount || adminAmount <= 0) {
      showToast('⚠️ Enter a valid amount');
      return;
    }

    const isPouch = adminTarget === 'pouch';
    const targetWallet = isPouch ? { ...pouchWallet } : { ...bankVault };
    const curVal = targetWallet[selectedCurrency] || 0;
    const delta = adminDirection === 'add' ? adminAmount : -adminAmount;
    const newVal = Math.max(0, curVal + delta);
    targetWallet[selectedCurrency] = newVal;

    const curConfig = CURRENCIES.find(c => c.key === selectedCurrency);
    const newTx: LedgerTransaction = {
      id: `tx_adm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: selectedCurrency,
      amount: adminAmount,
      direction: adminDirection === 'add' ? 'earn' : 'spend',
      note: `[Admin / DM] ${adminReason.trim() || 'Crown Adjust'} (${isPouch ? 'Carried Pouch' : 'Bank Vault'})`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    onUpdateCharacter({
      ...character,
      ...(isPouch ? { wallet: targetWallet } : { bankVault: targetWallet }),
      ledger: [newTx, ...ledger],
    });

    showToast(`👑 Admin adjusted ${character.name}'s ${isPouch ? 'Carried Pouch' : 'Bank Vault'}: ${delta > 0 ? `+${delta}` : delta} ${curConfig?.short}!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm overflow-y-auto p-2 sm:p-4 flex justify-center items-start min-h-screen" role="dialog" aria-modal="true" aria-labelledby="bank-modal-title">
      <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl relative my-2 sm:my-6 max-h-[94vh] flex flex-col justify-between overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-[var(--line)] pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-[var(--gold)]/20 border border-[var(--gold)] flex items-center justify-center text-[var(--gold-bright)]">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <h2 id="bank-modal-title" className="font-display text-lg sm:text-xl text-[var(--gold-bright)] flex items-center gap-2">
                <span>{character.name}&apos;s Royal Bank Depository</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 font-normal">
                  Insured Vault
                </span>
              </h2>
              <p className="text-xs text-[var(--parchment-dim)]">
                Secure depository, carried coin pouch management, and multi-realm imperial exchange
              </p>
            </div>
          </div>

          <button
            id="bank-close-btn"
            onClick={onClose}
            className="text-[var(--parchment-dim)] hover:text-white bg-[var(--bg)] border border-[var(--line)] rounded-lg p-1.5 transition-colors"
            aria-label="Close Bank Vault"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Side-by-Side Balance Grid: Carried Pouch vs Bank Vault */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {/* Carried Pouch Card */}
          <div className="bg-[var(--bg)] border border-[var(--line)] rounded-lg p-3 space-y-2">
            <div className="flex justify-between items-center border-b border-[var(--line)]/60 pb-1.5">
              <span className="font-mono text-xs uppercase font-bold text-amber-400 flex items-center gap-1.5">
                <span>👛 Carried Coin Pouch</span>
              </span>
              <span className="text-[10px] font-mono text-[var(--parchment-dim)]">On Person</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {CURRENCIES.map((cur) => (
                <div key={`pouch-${cur.key}`} className="bg-[var(--bg-elev)] border border-[var(--line)]/50 rounded p-1.5 flex justify-between items-center">
                  <span className="text-[11px] text-[var(--parchment-dim)] truncate">{cur.short}:</span>
                  <span className="font-mono font-bold text-amber-300">{pouchWallet[cur.key] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Imperial Vault Card */}
          <div className="bg-[var(--bg)] border-2 border-[var(--gold)]/60 rounded-lg p-3 space-y-2 shadow-inner">
            <div className="flex justify-between items-center border-b border-[var(--line)]/60 pb-1.5">
              <span className="font-mono text-xs uppercase font-bold text-[var(--gold-bright)] flex items-center gap-1.5">
                <Vault className="w-3.5 h-3.5 text-[var(--gold)]" />
                <span>🏛️ Imperial Bank Vault</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">Protected</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {CURRENCIES.map((cur) => (
                <div key={`vault-${cur.key}`} className="bg-[var(--bg-elev)] border border-[var(--gold)]/30 rounded p-1.5 flex justify-between items-center">
                  <span className="text-[11px] text-[var(--gold-bright)] truncate">{cur.short}:</span>
                  <span className="font-mono font-bold text-[var(--parchment)]">{bankVault[cur.key] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Exchange Rate Banner */}
        <div className="mb-3 px-3 py-1.5 bg-[var(--gold)]/10 border border-[var(--gold)]/40 rounded text-[11px] font-mono text-[var(--gold-bright)] flex flex-wrap items-center justify-between gap-1">
          <span className="font-bold">⚖️ Official Piltover Exchange:</span>
          <span>1 Hex Crystal = 50 Gold Gears &middot; 1 Noxian Mark = 5 Gold Gears &middot; 10 Silver Serpents = 1 Gold Gear &middot; 100 Bronze Cogs = 1 Gold Gear</span>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[var(--line)] mb-4 text-xs font-mono font-bold gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('deposit')}
            className={`px-3 py-2 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'deposit'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] bg-[var(--gold)]/10 rounded-t'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <ArrowDownRight className="w-3.5 h-3.5 text-emerald-400" />
            <span>Deposit into Vault</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('withdraw')}
            className={`px-3 py-2 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'withdraw'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] bg-[var(--gold)]/10 rounded-t'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
            <span>Withdraw to Purse</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('exchange')}
            className={`px-3 py-2 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'exchange'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] bg-[var(--gold)]/10 rounded-t'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            <span>Exchange Currency</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-2 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'admin'
                ? 'border-purple-500 text-purple-300 bg-purple-950/40 rounded-t'
                : 'border-transparent text-purple-400/80 hover:text-purple-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
            <span>Admin / DM Wealth Overseer</span>
          </button>
        </div>

        {/* Tab 1: DEPOSIT */}
        {activeTab === 'deposit' && (
          <form onSubmit={handleDeposit} className="space-y-3 bg-[var(--bg)] p-3.5 border border-[var(--line)] rounded-lg mb-4">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase font-bold text-emerald-400 flex items-center gap-1.5">
                <ArrowDownRight className="w-4 h-4" />
                <span>Deposit Funds from Purse to Bank Vault</span>
              </span>
              <span className="text-[10px] text-[var(--parchment-dim)]">
                Carried: <strong className="text-amber-300">{pouchWallet[selectedCurrency] ?? 0}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Currency to Deposit
                </label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.key} value={cur.key}>
                      {cur.label} (Purse: {pouchWallet[cur.key] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Amount to Deposit
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max={pouchWallet[selectedCurrency] || 1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || 0)}
                    className="flex-1 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center focus:border-[var(--gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setAmount(pouchWallet[selectedCurrency] || 0)}
                    className="btn small text-[10px] px-2 py-1"
                  >
                    Max
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Deposit Ledger Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Stashing dungeon loot & adventuring pay"
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="btn solid flex-1 py-2 text-xs flex items-center justify-center gap-1.5"
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                <span>Confirm Deposit to Vault</span>
              </button>
              <button
                type="button"
                onClick={() => handleDepositAll(selectedCurrency)}
                className="btn text-xs px-3 py-2 flex items-center gap-1 text-[var(--gold-bright)]"
              >
                <span>Deposit All</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: WITHDRAW */}
        {activeTab === 'withdraw' && (
          <form onSubmit={handleWithdraw} className="space-y-3 bg-[var(--bg)] p-3.5 border border-[var(--line)] rounded-lg mb-4">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase font-bold text-cyan-400 flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4" />
                <span>Withdraw Funds from Bank Vault to Purse</span>
              </span>
              <span className="text-[10px] text-[var(--parchment-dim)]">
                In Vault: <strong className="text-[var(--gold-bright)]">{bankVault[selectedCurrency] ?? 0}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Currency to Withdraw
                </label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.key} value={cur.key}>
                      {cur.label} (Vault: {bankVault[cur.key] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Amount to Withdraw
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max={bankVault[selectedCurrency] || 1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || 0)}
                    className="flex-1 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center focus:border-[var(--gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setAmount(bankVault[selectedCurrency] || 0)}
                    className="btn small text-[10px] px-2 py-1"
                  >
                    Max
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Withdrawal Reason (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Buying provisions, armory weapons, or estate deed"
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="btn solid flex-1 py-2 text-xs flex items-center justify-center gap-1.5"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Confirm Withdrawal to Purse</span>
              </button>
              <button
                type="button"
                onClick={() => handleWithdrawAll(selectedCurrency)}
                className="btn text-xs px-3 py-2 flex items-center gap-1 text-[var(--gold-bright)]"
              >
                <span>Withdraw All</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: EXCHANGE */}
        {activeTab === 'exchange' && (
          <form onSubmit={handleExchange} className="space-y-3 bg-[var(--bg)] p-3.5 border border-[var(--line)] rounded-lg mb-4">
            <span className="font-mono text-xs uppercase font-bold text-amber-400 flex items-center gap-1.5">
              <ArrowLeftRight className="w-4 h-4" />
              <span>Imperial Moneychanger & Currency Exchange</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Convert From (Owned: {(pouchWallet[exchangeFrom] || 0) + (bankVault[exchangeFrom] || 0)})
                </label>
                <select
                  value={exchangeFrom}
                  onChange={(e) => setExchangeFrom(e.target.value)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.key} value={cur.key}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Convert To
                </label>
                <select
                  value={exchangeTo}
                  onChange={(e) => setExchangeTo(e.target.value)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.key} value={cur.key}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Amount to Exchange
                </label>
                <input
                  type="number"
                  min="1"
                  value={exchangeAmount}
                  onChange={(e) => setExchangeAmount(Number(e.target.value) || 0)}
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded p-2 text-center">
                <span className="text-[10px] font-mono text-[var(--parchment-dim)] block">Estimated Yield:</span>
                <span className="font-mono text-sm font-bold text-emerald-400">
                  {(() => {
                    const fromR = getGpRate(exchangeFrom);
                    const toR = getGpRate(exchangeTo);
                    const res = Math.floor(((exchangeAmount * fromR) / toR) * 100) / 100;
                    const toCfg = CURRENCIES.find(c => c.key === exchangeTo);
                    return `${res} ${toCfg?.short || exchangeTo}`;
                  })()}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="btn solid w-full py-2 text-xs flex items-center justify-center gap-1.5"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Exchange Currencies at Imperial Rate</span>
            </button>
          </form>
        )}

        {/* Tab 4: ADMIN / DM WEALTH OVERSEER */}
        {activeTab === 'admin' && (
          <form onSubmit={handleAdminAdjustment} className="space-y-3 bg-purple-950/20 border border-purple-500/40 p-3.5 rounded-lg mb-4">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase font-bold text-purple-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-purple-400" />
                <span>DM & Admin Sovereign Wealth Control</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-900/60 border border-purple-500 text-purple-200">
                {dmUnlocked ? 'Crown DM Access' : 'Admin Authority'}
              </span>
            </div>

            <p className="text-[11px] text-[var(--parchment-dim)]">
              Manually award campaign loot, royal bounties, or confiscate taxes directly to or from {character.name}&apos;s purse or bank vault.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-purple-300 mb-1">
                  Target Storage
                </label>
                <select
                  value={adminTarget}
                  onChange={(e) => setAdminTarget(e.target.value as 'pouch' | 'vault')}
                  className="w-full bg-[var(--bg)] border border-purple-500/50 text-xs p-2 rounded text-[var(--parchment)] focus:border-purple-400 focus:outline-none"
                >
                  <option value="vault">🏛️ Imperial Bank Vault</option>
                  <option value="pouch">👛 Carried Coin Pouch</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-purple-300 mb-1">
                  Action
                </label>
                <select
                  value={adminDirection}
                  onChange={(e) => setAdminDirection(e.target.value as 'add' | 'deduct')}
                  className="w-full bg-[var(--bg)] border border-purple-500/50 text-xs p-2 rounded text-[var(--parchment)] focus:border-purple-400 focus:outline-none"
                >
                  <option value="add">➕ Grant / Award Funds</option>
                  <option value="deduct">➖ Deduct / Tax / Confiscate</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-purple-300 mb-1">
                  Currency
                </label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-purple-500/50 text-xs p-2 rounded text-[var(--parchment)] focus:border-purple-400 focus:outline-none"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.key} value={cur.key}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <label className="block text-[10px] font-mono uppercase text-purple-300 mb-1">
                  Amount
                </label>
                <input
                  type="number"
                  min="1"
                  value={adminAmount}
                  onChange={(e) => setAdminAmount(Number(e.target.value) || 0)}
                  className="w-full bg-[var(--bg)] border border-purple-500/50 text-xs p-2 rounded text-[var(--parchment)] text-center focus:border-purple-400 focus:outline-none font-bold"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] font-mono uppercase text-purple-300 mb-1">
                  Official DM Note
                </label>
                <input
                  type="text"
                  value={adminReason}
                  onChange={(e) => setAdminReason(e.target.value)}
                  placeholder="e.g. Royal Treasury grant for monster bounty"
                  className="w-full bg-[var(--bg)] border border-purple-500/50 text-xs p-2 rounded text-[var(--parchment)] focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 px-3 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-mono text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apply Admin Wealth Adjustment</span>
            </button>
          </form>
        )}

        {/* Ledger Transaction History */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-mono text-xs uppercase text-[var(--parchment-dim)] flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              <span>Official Vault & Pouch Ledger ({ledger.length})</span>
            </h3>
            <span className="text-[10px] font-mono text-[var(--parchment-dim)]">Permanent Record</span>
          </div>

          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {ledger.length === 0 ? (
              <p className="text-xs text-[var(--parchment-dim)] italic text-center py-3 bg-[var(--bg)] border border-[var(--line)] rounded">
                No bank transactions recorded yet. Deposits, withdrawals, and loot will be permanently logged here.
              </p>
            ) : (
              ledger.map((item) => {
                const cur = CURRENCIES.find((c) => c.key === item.currency);
                return (
                  <div
                    key={item.id}
                    className="flex justify-between items-center bg-[var(--bg)] px-3 py-1.5 border border-[var(--line)] rounded text-xs hover:border-[var(--gold)]/50 transition-colors"
                  >
                    <div>
                      <div className="font-medium text-[var(--parchment)]">{item.note}</div>
                      <div className="text-[10px] font-mono text-[var(--parchment-dim)]">
                        {cur?.label || item.currency} &middot; {item.date}
                      </div>
                    </div>
                    <div
                      className={`font-mono font-bold ${
                        item.direction === 'earn' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {item.direction === 'earn' ? '+' : '−'}{item.amount} {cur?.short}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
