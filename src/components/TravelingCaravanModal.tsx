import React, { useState } from 'react';
import { Character } from '../types';
import { TravelingCaravan, CaravanCurrentStatus, CaravanCommodity } from '../data/caravanData';
import { BilgewaterDiceDuelMinigame } from './BilgewaterDiceDuelMinigame';
import { 
  X, ShoppingBag, Coins, MapPin, Compass, Sparkles, 
  Dice5, BookOpen, Clock, ShieldCheck, ChevronRight, Check
} from 'lucide-react';

interface TravelingCaravanModalProps {
  caravanStatus: CaravanCurrentStatus;
  activeCharacter: Character;
  allCharacters: Character[];
  onUpdateCharacter: (updated: Character) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opt?: any) => void;
  onClose: () => void;
  onSelectCharacter?: (charId: string) => void;
}

export const TravelingCaravanModal: React.FC<TravelingCaravanModalProps> = ({
  caravanStatus,
  activeCharacter,
  allCharacters,
  onUpdateCharacter,
  showToast,
  triggerBurst,
  onClose,
  onSelectCharacter,
}) => {
  const { caravan, status, currentSettlement, nextSettlement, daysRemainingInTown, daysUntilNextTown } = caravanStatus;
  const [activeTab, setActiveTab] = useState<'bazaar' | 'duel' | 'route'>('bazaar');
  const [selectedCommodity, setSelectedCommodity] = useState<CaravanCommodity | null>(caravan.exclusiveWares[0] || null);
  const [buyQty, setBuyQty] = useState<number>(1);

  const currentGold = activeCharacter.wallet?.goldGears || 0;

  // Handle commodity purchase
  const handlePurchase = (item: CaravanCommodity, qty: number, e?: React.MouseEvent) => {
    const totalCost = item.priceGold * qty;
    if (currentGold < totalCost) {
      showToast(`⚠️ Not enough Gold Gears! ${activeCharacter.name} needs ${totalCost} GG, but only has ${currentGold} GG.`);
      return;
    }

    if (e) triggerBurst(e.clientX, e.clientY, { count: 20, spread: 50, colors: ['#fbbf24', '#f59e0b', '#ffffff'] });

    // Deduct gold
    const nextWallet = {
      ...activeCharacter.wallet,
      goldGears: currentGold - totalCost,
    };

    // If ingredient, deposit into character's private pantry
    let nextPantry = { ...(activeCharacter.pantry || {}) };
    if (item.ingredientId) {
      nextPantry[item.ingredientId] = (nextPantry[item.ingredientId] || 0) + qty;
    }

    // Also place into character inventory notes or bag
    const currentBag = activeCharacter.bagContents || {};
    const carriedItems = currentBag['Caravan Wares'] || [];
    const updatedBag = {
      ...currentBag,
      'Caravan Wares': [
        ...carriedItems,
        `${item.name} x${qty} (${item.category.toUpperCase()})`
      ],
    };

    onUpdateCharacter({
      ...activeCharacter,
      wallet: nextWallet,
      pantry: nextPantry,
      bagContents: updatedBag,
    });

    showToast(`🛍️ Purchased ${qty}x ${item.name} for ${totalCost} GP! Deposited into ${activeCharacter.name}'s pantry.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#141210] border-2 border-amber-500 rounded-2xl shadow-2xl p-4 sm:p-6 text-zinc-200 space-y-4 my-auto overflow-hidden">
        {/* Background Arabian/Bazaar tent warm gradient */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-amber-600/40 pb-3 gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <span className="text-4xl sm:text-5xl">{caravan.icon}</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-amber-500 text-black text-[10px] font-mono font-bold uppercase">
                  Wandering Merchant Caravan
                </span>
                <span className="text-xs text-amber-300 font-mono">
                  {caravan.vehicleType} &bull; {caravan.regionName}
                </span>
              </div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-amber-100 mt-0.5">
                {caravan.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Active Character Wallet Pill */}
            <div className="px-3 py-1.5 rounded-xl bg-stone-900 border border-amber-500/40 text-xs font-mono flex items-center gap-2">
              <span className="text-zinc-400">Shopper:</span>
              <strong className="text-amber-300">{activeCharacter.name}</strong>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                {currentGold} GP
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 transition-colors"
              title="Leave Caravan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Route Status Strip */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-stone-900 via-stone-950 to-stone-900 border border-zinc-800 flex flex-wrap items-center justify-between text-xs font-mono gap-2 relative z-10">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span className="text-zinc-400">Status:</span>
            <strong className={`font-semibold ${status === 'Camped in Settlement' ? 'text-emerald-300' : 'text-cyan-300'}`}>
              {status === 'Camped in Settlement' 
                ? `Camped in ${currentSettlement.name} (${daysRemainingInTown} Day${daysRemainingInTown === 1 ? '' : 's'} Remaining)`
                : `On the Road to ${nextSettlement.name} (Arrives in ${daysUntilNextTown} Day${daysUntilNextTown === 1 ? '' : 's'})`}
            </strong>
          </div>

          <div className="flex items-center gap-2 text-zinc-400">
            <span>Next Destination:</span>
            <strong className="text-amber-200">{nextSettlement.name}</strong>
          </div>
        </div>

        {/* Navigation Sub-Tabs */}
        <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2 relative z-10">
          <button
            type="button"
            onClick={() => setActiveTab('bazaar')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border ${
              activeTab === 'bazaar'
                ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border-zinc-800'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Exotic Caravan Bazaar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('duel')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border ${
              activeTab === 'duel'
                ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border-zinc-800'
            }`}
          >
            <Dice5 className="w-3.5 h-3.5" />
            <span>Serpent Dice Duel</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('route')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border ${
              activeTab === 'route'
                ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border-zinc-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Trade Route Itinerary</span>
          </button>
        </div>

        {/* Tab 1: Bazaar Storefront */}
        {activeTab === 'bazaar' && (
          <div className="space-y-4 relative z-10 animate-fade-in">
            {/* Merchant Greeting Box */}
            <div className="p-3.5 rounded-xl bg-stone-900/80 border border-zinc-800 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-amber-400 shrink-0 bg-stone-800">
                <img src={caravan.masterPortrait} alt={caravan.masterName} className="w-full h-full object-cover" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="font-display font-bold text-sm text-amber-200">{caravan.masterName}</h4>
                  <span className="text-[10px] font-mono text-zinc-400">({caravan.masterTitle})</span>
                </div>
                <p className="text-xs text-zinc-300 italic">
                  &ldquo;{caravan.greetingDialogues[0]}&rdquo;
                </p>
              </div>
            </div>

            {/* Wares Grid (2 Columns: Wares list + Inspector / Buy panel) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Left Column: Wares Cards (7 Cols) */}
              <div className="md:col-span-7 space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {caravan.exclusiveWares.map((item) => {
                  const isSelected = selectedCommodity?.id === item.id;
                  const canAfford = currentGold >= item.priceGold;

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedCommodity(item);
                        setBuyQty(1);
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-amber-400 bg-amber-950/40 ring-1 ring-amber-400 shadow-md'
                          : 'border-zinc-800 bg-stone-900/80 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-zinc-700 shrink-0 bg-stone-950">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-display font-bold text-xs sm:text-sm text-amber-200">
                              {item.name}
                            </h5>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 line-clamp-1">{item.description}</p>
                          {item.perkNote && (
                            <span className="text-[10px] font-mono text-emerald-400">
                              ✨ {item.perkNote}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-amber-400 flex items-center justify-end gap-1">
                          <Coins className="w-3 h-3" />
                          <span>{item.priceGold} GP</span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">Max {item.stockMax}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Selected Commodity Details & Buy Action (5 Cols) */}
              <div className="md:col-span-5 bg-stone-900/90 border border-zinc-700 rounded-xl p-4 flex flex-col justify-between space-y-3">
                {selectedCommodity ? (
                  <>
                    <div className="space-y-2.5">
                      <div className="w-full h-32 rounded-lg overflow-hidden border border-zinc-700 relative bg-stone-950">
                        <img 
                          src={selectedCommodity.image} 
                          alt={selectedCommodity.name} 
                          className="w-full h-full object-cover" 
                        />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-amber-300 text-xs font-mono font-bold border border-amber-500/40">
                          {selectedCommodity.priceGold} GP each
                        </span>
                      </div>

                      <div>
                        <h4 className="font-display font-bold text-sm text-amber-200">
                          {selectedCommodity.name}
                        </h4>
                        <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                          {selectedCommodity.description}
                        </p>
                      </div>

                      {selectedCommodity.perkNote && (
                        <div className="p-2 rounded bg-emerald-950/40 border border-emerald-600/40 text-[11px] font-mono text-emerald-300">
                          ✨ {selectedCommodity.perkNote}
                        </div>
                      )}
                    </div>

                    {/* Purchase Controls */}
                    <div className="pt-2 border-t border-zinc-800 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-400">Quantity:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setBuyQty(Math.max(1, buyQty - 1))}
                            className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-bold"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold w-6 text-center">{buyQty}</span>
                          <button
                            type="button"
                            onClick={() => setBuyQty(Math.min(selectedCommodity.stockMax, buyQty + 1))}
                            className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs font-mono pt-1">
                        <span className="text-zinc-400">Total Price:</span>
                        <strong className="text-amber-400 text-sm">
                          {selectedCommodity.priceGold * buyQty} GP
                        </strong>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handlePurchase(selectedCommodity, buyQty, e)}
                        disabled={currentGold < selectedCommodity.priceGold * buyQty}
                        className={`w-full py-2.5 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all ${
                          currentGold >= selectedCommodity.priceGold * buyQty
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950'
                            : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          {currentGold >= selectedCommodity.priceGold * buyQty
                            ? `Buy for ${activeCharacter.name} (${selectedCommodity.priceGold * buyQty} GP)`
                            : 'Not Enough Gold'}
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-500 italic">
                    Select an item from the caravan wares list to view details
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Twisted Fate's Serpent Dice Duel Minigame */}
        {activeTab === 'duel' && (
          <div className="animate-fade-in">
            <BilgewaterDiceDuelMinigame
              activeCharacter={activeCharacter}
              onUpdateCharacter={onUpdateCharacter}
              showToast={showToast}
              triggerBurst={triggerBurst}
            />
          </div>
        )}

        {/* Tab 3: Route Itinerary */}
        {activeTab === 'route' && (
          <div className="space-y-4 relative z-10 animate-fade-in p-2 text-xs">
            <div>
              <h4 className="font-display font-bold text-sm text-amber-200">
                Official Trade Route: {caravan.name}
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                {caravan.lore}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              {caravan.waypoints.map((wp, idx) => {
                const isCurrent = currentSettlement.settlementId === wp.settlementId;
                const isNext = nextSettlement.settlementId === wp.settlementId;

                return (
                  <div
                    key={wp.settlementId}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-950/40 ring-1 ring-amber-400'
                        : isNext
                        ? 'border-cyan-500/60 bg-cyan-950/30'
                        : 'border-zinc-800 bg-stone-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                        isCurrent ? 'bg-amber-400 text-black' : 'bg-zinc-800 text-zinc-300'
                      }`}>
                        {idx + 1}
                      </div>
                      <div>
                        <h5 className="font-display font-bold text-sm text-zinc-200">{wp.name}</h5>
                        <span className="text-[10px] font-mono text-zinc-400">
                          Arrives Day {wp.startDay} of Month &bull; Camped for {wp.stayDurationDays} days
                        </span>
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-mono font-bold">
                        CAMPED HERE NOW
                      </span>
                    ) : isNext ? (
                      <span className="px-2 py-0.5 rounded bg-cyan-900 text-cyan-200 text-[10px] font-mono">
                        NEXT STOPOVER
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
