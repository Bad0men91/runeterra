import React, { useState } from 'react';
import { Character, CharacterHome, HomeVaultItem, StoredAnimal, StoredVehicle, EstateProperty } from '../types';
import { ANIMALS_CATALOG, VEHICLES_CATALOG, ALL_PURCHASABLE_ASSETS, PurchasableAsset, purchaseAssetForCharacter } from '../data/assetsData';
import { useCampaign } from '../context/CampaignContext';
import { 
  Home, Package, Plus, Trash2, ArrowRight, ArrowLeft, 
  Coins, Sparkles, Check, X, Search, Shield, Anchor, Heart, 
  Edit, HelpCircle, ChevronDown, ChevronRight, ShoppingBag, Eye,
  Crown, Building2, Landmark, ShieldAlert, Key, AlertTriangle
} from 'lucide-react';

interface HomeUniversalStorageTabProps {
  character: Character;
  onUpdateCharacter: (updated: Character) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opts?: any) => void;
}

export interface ResidencePreset {
  id: string;
  name: string;
  type: CharacterHome['homeType'];
  location: string;
  costGold: number;
  icon: string;
  description: string;
  deedStatus: string;
}

export const RESIDENCE_PRESETS: ResidencePreset[] = [
  {
    id: 'preset_zaun_sump_loft',
    name: 'Zaun Sump Loft',
    type: 'Townhouse',
    location: 'Zaun — Promenade & Sump Levels',
    costGold: 500,
    icon: '🧪',
    description: 'A reinforced steel-and-glass loft suspended above the Zaun Sump with a chem-sealed vault locker, hoverboard charging rack, and filtered ventilation hood.',
    deedStatus: 'Chem-Baron Writ',
  },
  {
    id: 'preset_piltover_hextech_workshop',
    name: 'Piltover Hextech Workshop',
    type: 'Tower',
    location: 'Piltover — University & Sun Gates District',
    costGold: 2000,
    icon: '⚙️',
    description: 'A gleaming brass-and-marble clockwork studio featuring an articulated Hextech crane, Hex-crystal vault safe, and rooftop airship mooring pad.',
    deedStatus: 'Piltover Council Charter',
  },
  {
    id: 'preset_bilgewater_dockside_tavern',
    name: 'Bilgewater Dockside Tavern',
    type: 'Guildhall',
    location: 'Bilgewater — Slaughter Docks & Serpent Pier',
    costGold: 1400,
    icon: '🏴‍☠️',
    description: 'A timber-planked waterfront tavern built over the tide with a private Serpent-Hunter boat slip, smuggler\'s bilge vault, and bustling rum taproom.',
    deedStatus: 'Corsair Dockside Deed',
  },
  {
    id: 'preset_ionian_bamboo_sanctuary',
    name: 'Ionian Bamboo Sanctuary',
    type: 'Cottage',
    location: 'Ionia — Placidium & Navori Highlands',
    costGold: 1100,
    icon: '🎋',
    description: 'A tranquil woven-bamboo pavilion beside a spirit-blossom koi pond, complete with a harmony relic vault, herbal meditation garden, and silverwing roost.',
    deedStatus: 'Kinkou Sanctuary Blessing',
  },
  {
    id: 'preset_demacian_stone_manor',
    name: 'Demacian Stone Manor',
    type: 'Manor',
    location: 'Demacia — Great City & High Silvermere',
    costGold: 4000,
    icon: '🏛️',
    description: 'A stately white petricite-stone estate with gilded balustrades, anti-magic warded treasury vault, marble courtyard, and Demacian Raptor stables.',
    deedStatus: 'Demacian Crown Patent',
  },
  {
    id: 'preset_noxian_war_keep',
    name: 'Noxian War-Keep',
    type: 'Keep',
    location: 'Noxus — Noxus Prime & Immortal Bastion Frontier',
    costGold: 6000,
    icon: '🏯',
    description: 'An imposing black-iron citadel forged with jagged battlements, fortified Trifarian armory vault, war-room command hall, and armored Basilisk & warhorse pens.',
    deedStatus: 'Trifarix Conquest Commission',
  },
  {
    id: 'preset_freljordian_hearth_lodge',
    name: 'Freljordian Hearth-Lodge',
    type: 'Longhouse',
    location: 'The Freljord — Hearth-Home & Rakelstake Slopes',
    costGold: 1200,
    icon: '🪵',
    description: 'A massive timber-and-basalt lodge warmed by an ever-burning Hearthblood forge fire, featuring a permafrost larder vault, ice-sled bay, and Drüvask boar pens.',
    deedStatus: 'Avarosan Clan Oath',
  },
  {
    id: 'preset_shuriman_oasis_outpost',
    name: 'Shuriman Oasis Outpost',
    type: 'Farmstead',
    location: 'Shurima — Nashramae & Sun-Disc Trade Roads',
    costGold: 2600,
    icon: '🏜️',
    description: 'A sun-baked sandstone caravanserai guarding a crystal desert oasis, equipped with a subterranean Sun-Disc vault, sand-skimmer hangar, and cool courtyard palms.',
    deedStatus: 'Ascended Trade Charter',
  },
];

export const HomeUniversalStorageTab: React.FC<HomeUniversalStorageTabProps> = ({
  character,
  onUpdateCharacter,
  showToast,
  triggerBurst,
}) => {
  const { dmUnlocked } = useCampaign();
  const hasHome = !!character.home;
  const home = character.home;

  const [activeSubTab, setActiveSubTab] = useState<'vault' | 'stables' | 'vehicles' | 'coffer'>('vault');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Custom deposit state
  const [showCustomDepositModal, setShowCustomDepositModal] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemCategory, setCustomItemCategory] = useState<HomeVaultItem['category']>('curio');
  const [customItemQty, setCustomItemQty] = useState(1);
  const [customItemNotes, setCustomItemNotes] = useState('');

  // Market modal for purchasing new animals and vehicles
  const [showMarketModal, setShowMarketModal] = useState(false);
  const [marketFilter, setMarketFilter] = useState<'all' | 'animal' | 'vehicle'>('all');
  const [marketSearch, setMarketSearch] = useState('');

  // Admin Deed Grant Modal state
  const [showAdminDeedModal, setShowAdminDeedModal] = useState(false);
  const [adminSelectedPresetId, setAdminSelectedPresetId] = useState<string>(RESIDENCE_PRESETS[0].id);
  const [adminName, setAdminName] = useState(RESIDENCE_PRESETS[0].name);
  const [adminType, setAdminType] = useState<CharacterHome['homeType']>(RESIDENCE_PRESETS[0].type);
  const [adminLocation, setAdminLocation] = useState(RESIDENCE_PRESETS[0].location);
  const [adminDesc, setAdminDesc] = useState(RESIDENCE_PRESETS[0].description);
  const [adminCostGold, setAdminCostGold] = useState(RESIDENCE_PRESETS[0].costGold);
  const [adminDeductGold, setAdminDeductGold] = useState(false);
  const [adminInitialCoffer, setAdminInitialCoffer] = useState(0);

  // Admin Edit Home state (when home exists)
  const [isEditingHome, setIsEditingHome] = useState(false);
  const [editName, setEditName] = useState(home?.homeName || '');
  const [editType, setEditType] = useState<CharacterHome['homeType']>(home?.homeType || 'Cottage');
  const [editLocation, setEditLocation] = useState(home?.location || '');
  const [editDesc, setEditDesc] = useState(home?.description || '');

  // Coffer deposit/withdraw
  const [cofferAmount, setCofferAmount] = useState<number>(10);

  const characterGold = character.wallet?.goldGears || 0;
  const homeGold = home?.cofferGold || 0;

  // Save changes helper
  const saveHomeChanges = (updatedHome?: CharacterHome, updatedWallet?: any, updatedInventory?: string[]) => {
    const updatedChar: Character = {
      ...character,
      home: updatedHome,
      storedAnimals: updatedHome ? updatedHome.storedAnimals : character.storedAnimals,
      storedVehicles: updatedHome ? updatedHome.storedVehicles : character.storedVehicles,
      ...(updatedWallet ? { wallet: updatedWallet } : {}),
      ...(updatedInventory ? { inventory: updatedInventory } : {}),
    };
    onUpdateCharacter(updatedChar);
  };

  const handleSelectPreset = (preset: ResidencePreset) => {
    setAdminSelectedPresetId(preset.id);
    setAdminName(preset.name);
    setAdminType(preset.type);
    setAdminLocation(preset.location);
    setAdminDesc(preset.description);
    setAdminCostGold(preset.costGold);
  };

  const handleAdminGrantDeed = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#ffd700', '#f59e0b', '#c084fc'] });

    const finalName = adminName.trim() || `${character.name}'s Haven & Grounds`;
    const finalType = adminType || 'Cottage';
    const finalLocation = adminLocation.trim() || 'Piltover & Zaun';
    const finalDesc = adminDesc.trim() || 'A certified private estate with secure vaults and stables.';
    const cost = Number(adminCostGold) || 0;

    let nextWallet = character.wallet;
    let nextLedger = character.ledger || [];

    if (adminDeductGold && cost > 0 && character.wallet) {
      const currentGold = character.wallet.goldGears || 0;
      const newGold = Math.max(0, currentGold - cost);
      nextWallet = { ...character.wallet, goldGears: newGold };
      nextLedger = [
        {
          id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          date: new Date().toISOString().slice(0, 10),
          amount: cost,
          direction: 'spend',
          currency: 'Gold Gears',
          note: `Purchased deed for ${finalName} (${finalType})`,
        },
        ...nextLedger,
      ];
    }

    const newHome: CharacterHome = {
      homeName: finalName,
      homeType: finalType,
      location: finalLocation,
      description: finalDesc,
      vaultItems: [],
      storedAnimals: character.storedAnimals || [],
      storedVehicles: character.storedVehicles || [],
      cofferGold: Number(adminInitialCoffer) || 0,
    };

    const newEstate: EstateProperty = {
      id: `estate-deed-${Date.now()}`,
      name: finalName,
      type: (finalType === 'Manor' ? 'Manor & Villa' : finalType === 'Farmstead' ? 'Farm & Vineyard' : finalType === 'Keep' ? 'Keep & Stronghold' : 'Townhouse & Shop') as any,
      location: finalLocation,
      purchaseCost: `${cost} Gold`,
      upkeepMonthly: 15,
      incomeMonthly: 30,
      staffOrGuards: 'Estate Caretaker',
      deedStatus: 'Royal Grant',
      purchasedDate: new Date().toISOString().slice(0, 10),
      notes: `[Admin Deeded Estate to ${character.name}] ${finalDesc}`,
    };

    const updatedChar: Character = {
      ...character,
      home: newHome,
      estates: [...(character.estates || []).filter(e => e.name !== finalName), newEstate],
      wallet: nextWallet,
      ledger: nextLedger,
    };

    onUpdateCharacter(updatedChar);
    setShowAdminDeedModal(false);
    showToast(`👑 Successfully deeded "${finalName}" to ${character.name}!`);
  };

  const handleAdminSaveEdit = () => {
    if (!home) return;
    const updatedHome: CharacterHome = {
      ...home,
      homeName: editName.trim() || home.homeName,
      homeType: editType,
      location: editLocation.trim() || home.location,
      description: editDesc.trim() || home.description,
    };

    const updatedEstates = (character.estates || []).map(est => ({
      ...est,
      name: updatedHome.homeName,
      location: updatedHome.location,
    }));

    const updatedChar: Character = {
      ...character,
      home: updatedHome,
      estates: updatedEstates,
    };

    onUpdateCharacter(updatedChar);
    setIsEditingHome(false);
    showToast(`👑 Admin updated estate details for "${updatedHome.homeName}"!`);
  };

  const handleAdminRevokeDeed = () => {
    if (!confirm(`Are you sure you want to revoke ${character.name}'s estate deed (${home?.homeName})? Any vaulted goods will be safely returned to their inventory.`)) return;

    // Return any vaulted items to character inventory
    const vaultItemNames = (home?.vaultItems || []).flatMap(v => Array(v.quantity || 1).fill(v.name));
    const nextInventory = [...(character.inventory || []), ...vaultItemNames];

    const updatedChar: Character = {
      ...character,
      home: undefined,
      estates: (character.estates || []).filter(e => e.name !== home?.homeName),
      inventory: nextInventory,
    };

    onUpdateCharacter(updatedChar);
    showToast(`👑 Estate deed revoked. ${character.name} no longer owns an estate.`);
  };

  // -------------------------------------------------------------
  // VAULT TRANSFERS (SATCHEL <-> HOME VAULT)
  // -------------------------------------------------------------
  const handleDepositFromInventory = (itemName: string, e?: React.MouseEvent) => {
    if (!home) return;
    if (e) triggerBurst(e.clientX, e.clientY, { count: 8, spread: 25 });
    
    const inv = [...(character.inventory || [])];
    const index = inv.indexOf(itemName);
    if (index === -1) return;
    inv.splice(index, 1);

    const vault = [...(home.vaultItems || [])];
    const existing = vault.find(i => i.name.toLowerCase() === itemName.toLowerCase());
    if (existing) {
      existing.quantity = (existing.quantity || 1) + 1;
    } else {
      vault.push({
        id: `vault-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: itemName,
        category: 'misc',
        quantity: 1,
        depositedAt: new Date().toISOString().slice(0, 10),
      });
    }

    saveHomeChanges({ ...home, vaultItems: vault }, undefined, inv);
    showToast(`📦 Stored "${itemName}" in ${home.homeName} vault.`);
  };

  const handleWithdrawToInventory = (item: HomeVaultItem, e?: React.MouseEvent) => {
    if (!home) return;
    if (e) triggerBurst(e.clientX, e.clientY, { count: 8, spread: 25 });
    
    const vault = [...(home.vaultItems || [])];
    const index = vault.findIndex(i => i.id === item.id);
    if (index === -1) return;

    if (vault[index].quantity > 1) {
      vault[index].quantity -= 1;
    } else {
      vault.splice(index, 1);
    }

    const inv = [...(character.inventory || []), item.name];
    saveHomeChanges({ ...home, vaultItems: vault }, undefined, inv);
    showToast(`🎒 Retrieved "${item.name}" from vault to satchel.`);
  };

  const handleAddCustomVaultItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!home || !customItemName.trim()) return;

    const newItem: HomeVaultItem = {
      id: `vault-custom-${Date.now()}`,
      name: customItemName.trim(),
      category: customItemCategory,
      quantity: Math.max(1, Number(customItemQty) || 1),
      notes: customItemNotes.trim() || undefined,
      depositedAt: new Date().toISOString().slice(0, 10),
    };

    const nextVault = [newItem, ...(home.vaultItems || [])];
    saveHomeChanges({ ...home, vaultItems: nextVault });
    setShowCustomDepositModal(false);
    setCustomItemName('');
    setCustomItemNotes('');
    setCustomItemQty(1);
    showToast(`✨ Added custom curio "${newItem.name}" to universal vault.`);
  };

  const handleDeleteVaultItem = (itemId: string) => {
    if (!home || !confirm('Permanently remove this item from your home vault?')) return;
    const nextVault = (home.vaultItems || []).filter(i => i.id !== itemId);
    saveHomeChanges({ ...home, vaultItems: nextVault });
    showToast('Item removed from vault.');
  };

  // -------------------------------------------------------------
  // STABLES & PASTURES (ANIMALS & LIVESTOCK)
  // -------------------------------------------------------------
  const handleToggleAnimalStatus = (animalId: string) => {
    if (!home) return;
    const animals = (home.storedAnimals || []).map(a => {
      if (a.id === animalId) {
        const nextStatus = a.status === 'in_use' ? 'pastured' : 'in_use';
        showToast(nextStatus === 'in_use' 
          ? `🐎 ${a.nickname || a.name} is now saddled and accompanying the party!` 
          : `🏡 ${a.nickname || a.name} returned to graze safely in home pastures.`);
        return { ...a, status: nextStatus as any };
      }
      return a;
    });

    saveHomeChanges({ ...home, storedAnimals: animals });
  };

  const handleEditAnimalNickname = (animalId: string) => {
    if (!home) return;
    const current = (home.storedAnimals || []).find(a => a.id === animalId);
    if (!current) return;
    const nick = prompt(`Enter nickname for this ${current.name}:`, current.nickname || '');
    if (nick !== null) {
      const animals = (home.storedAnimals || []).map(a => 
        a.id === animalId ? { ...a, nickname: nick.trim() || undefined } : a
      );
      saveHomeChanges({ ...home, storedAnimals: animals });
      showToast(`Updated animal name to "${nick.trim() || current.name}".`);
    }
  };

  const handleDeleteAnimal = (animalId: string) => {
    if (!home || !confirm('Are you sure you want to release or sell this animal from your estate?')) return;
    const animals = (home.storedAnimals || []).filter(a => a.id !== animalId);
    saveHomeChanges({ ...home, storedAnimals: animals });
    showToast('Animal released from estate pastures.');
  };

  // -------------------------------------------------------------
  // CARRIAGE HOUSE & HARBOR DOCKS (VEHICLES & VESSELS)
  // -------------------------------------------------------------
  const handleToggleVehicleStatus = (vehicleId: string) => {
    if (!home) return;
    const vehicles = (home.storedVehicles || []).map(v => {
      if (v.id === vehicleId) {
        const nextStatus = v.status === 'in_use' 
          ? (v.type === 'water' ? 'docked_at_home' : 'garaged_at_home')
          : 'in_use';
        showToast(nextStatus === 'in_use'
          ? `🚀 ${v.name} is now hitched / underway on the party expedition!`
          : `🏡 ${v.name} parked securely in home carriage house / dock.`);
        return { ...v, status: nextStatus as any };
      }
      return v;
    });

    saveHomeChanges({ ...home, storedVehicles: vehicles });
  };

  const handleDeleteVehicle = (vehicleId: string) => {
    if (!home || !confirm('Are you sure you want to sell or decommission this vehicle?')) return;
    const vehicles = (home.storedVehicles || []).filter(v => v.id !== vehicleId);
    saveHomeChanges({ ...home, storedVehicles: vehicles });
    showToast('Vehicle decommissioned from carriage house.');
  };

  // -------------------------------------------------------------
  // HOME COFFER (TREASURY GOLD SAFE)
  // -------------------------------------------------------------
  const handleDepositGoldToCoffer = () => {
    if (!home) return;
    const amt = Math.max(1, Number(cofferAmount) || 0);
    if (characterGold < amt) {
      showToast(`Not enough gold in purse! You have ${characterGold} GP.`);
      return;
    }

    const nextCharGold = characterGold - amt;
    const nextHomeGold = homeGold + amt;

    const nextWallet = {
      ...(character.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
      goldGears: nextCharGold,
    };

    saveHomeChanges({ ...home, cofferGold: nextHomeGold }, nextWallet);
    showToast(`⚙️ Stashed ${amt} Gold Gears safely in ${home.homeName} Coffer.`);
  };

  const handleWithdrawGoldFromCoffer = () => {
    if (!home) return;
    const amt = Math.max(1, Number(cofferAmount) || 0);
    if (homeGold < amt) {
      showToast(`Not enough Gold Gears in home coffer! Coffer has ${homeGold} GG.`);
      return;
    }

    const nextHomeGold = homeGold - amt;
    const nextCharGold = characterGold + amt;

    const nextWallet = {
      ...(character.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
      goldGears: nextCharGold,
    };

    saveHomeChanges({ ...home, cofferGold: nextHomeGold }, nextWallet);
    showToast(`🎒 Withdrew ${amt} Gold Gears from Coffer to satchel purse.`);
  };

  // Market Asset Purchase handler
  const handleBuyMarketAsset = (asset: PurchasableAsset, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#ffd700', '#10b981', '#3b82f6'] });
    const result = purchaseAssetForCharacter(character, asset);
    if (result.success) {
      onUpdateCharacter(result.updatedChar);
      showToast(result.message);
    } else {
      showToast(`⚠️ ${result.message}`);
    }
  };

  // Filtered lists
  const vaultItemsList = (home?.vaultItems || []).filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.notes || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const animalsList = (home?.storedAnimals || character.storedAnimals || []).filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.nickname || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.notes || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const vehiclesList = (home?.storedVehicles || character.storedVehicles || []).filter(v => 
    v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.notes || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const availableMarketAssets = [...ANIMALS_CATALOG, ...VEHICLES_CATALOG].filter(a => {
    if (marketFilter === 'animal' && a.type !== 'animal') return false;
    if (marketFilter === 'vehicle' && a.type !== 'vehicle') return false;
    if (marketSearch) {
      const q = marketSearch.toLowerCase();
      return a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q) || a.category.includes(q);
    }
    return true;
  });

  // =========================================================================
  // VIEW A: NO ESTATE CURRENTLY OWNED
  // =========================================================================
  if (!hasHome || !home) {
    return (
      <div className="space-y-4 animate-fade-in">
        {/* Unowned Status Card */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#17120e] via-[#140e0a] to-[#0d0906] border border-amber-900/40 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-full bg-amber-500/5 blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-amber-950/70 border border-amber-600/50 flex items-center justify-center text-3xl shadow-inner shrink-0 text-amber-300">
              🏰
            </div>
            
            <div className="flex-1 text-center md:text-left space-y-1.5">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <h3 className="font-serif font-bold text-lg text-amber-100">
                  No Deeded Estate or Residence Registered
                </h3>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
                  Unowned Property
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed max-w-2xl font-serif">
                In Runeterra, freehold residences, Hextech workshops, manors, and universal storage vaults can only be chartered and deeded by an Admin (Dungeon Master) or Regional Magistrate. 
                Right now, {character.name} does not own a deeded home. When an Admin sets up your estate, your personal universal vault, stables, vehicle dock, and safe coffer will be unlocked here.
              </p>
            </div>

            {dmUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  handleSelectPreset(RESIDENCE_PRESETS[0]);
                  setShowAdminDeedModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer shrink-0 transition-transform active:scale-95"
              >
                <Crown className="w-4 h-4 text-stone-950" />
                <span>👑 Setup & Grant Estate Deed</span>
              </button>
            ) : (
              <div className="px-3 py-2 rounded-lg bg-black/50 border border-zinc-800 text-[11px] text-zinc-400 font-mono text-center shrink-0">
                🔒 Inquire with an Admin to purchase an estate
              </div>
            )}
          </div>
        </div>

        {/* Admin Quick Preset Bar (Visible when DM Unlocked) */}
        {dmUnlocked && (
          <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-mono font-bold text-purple-200">
                  Admin Authority: Quick Residence Deed Presets
                </span>
              </div>
              <span className="text-[10px] font-mono text-purple-300/70">
                Click any preset to review and grant deed
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {RESIDENCE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    handleSelectPreset(preset);
                    setShowAdminDeedModal(true);
                  }}
                  className="p-2.5 rounded-lg bg-[#141417] hover:bg-[#1f1a24] border border-purple-900/40 hover:border-purple-400/60 transition-all text-left flex items-start gap-2.5 group cursor-pointer"
                >
                  <span className="text-xl shrink-0 group-hover:scale-110 transition-transform">{preset.icon}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-serif font-bold text-zinc-200 group-hover:text-purple-200 truncate">
                      {preset.name}
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate">
                      {preset.type} · {preset.location}
                    </p>
                    <p className="text-[9px] font-mono text-amber-300/80 mt-0.5">
                      {preset.costGold} Gold
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Traveling Companions & Expedition Transport (If Any Owned Before Estate) */}
        {((character.storedAnimals && character.storedAnimals.length > 0) || (character.storedVehicles && character.storedVehicles.length > 0)) && (
          <div className="p-4 rounded-xl bg-[#141417] border border-[#27272a] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-semibold text-zinc-200">
                  Travelling Mounts, Working Beasts & Vehicles ({((character.storedAnimals?.length || 0) + (character.storedVehicles?.length || 0))})
                </h4>
              </div>
              <span className="text-[10px] font-mono text-amber-400/90 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/50">
                In Party Baggage (No Deeded Stables)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {(character.storedAnimals || []).map((animal) => (
                <div key={animal.id} className="p-2.5 rounded-lg bg-black/40 border border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{animal.icon || '🐎'}</span>
                    <div>
                      <p className="font-semibold text-zinc-200">{animal.nickname ? `"${animal.nickname}" (${animal.name})` : animal.name}</p>
                      <p className="text-[10px] text-zinc-400">Accompanies party on expeditions</p>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-zinc-800 text-zinc-300">
                    Traveling
                  </span>
                </div>
              ))}

              {(character.storedVehicles || []).map((vehicle) => (
                <div key={vehicle.id} className="p-2.5 rounded-lg bg-black/40 border border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{vehicle.icon || '⛵'}</span>
                    <div>
                      <p className="font-semibold text-zinc-200">{vehicle.name}</p>
                      <p className="text-[10px] text-zinc-400">{vehicle.capacity || 'Party Caravan Transport'}</p>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-zinc-800 text-zinc-300">
                    In Use
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Market Button */}
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setShowMarketModal(true)}
            className="px-4 py-2 text-xs rounded-xl bg-black/50 hover:bg-black/70 border border-amber-700/50 text-amber-300 hover:text-amber-200 flex items-center gap-2 transition-all cursor-pointer shadow"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Browse Livestock, Mounts & Carriage Market</span>
          </button>
        </div>

        {/* Admin Deed Grant Modal */}
        {showAdminDeedModal && dmUnlocked && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 animate-fade-in">
            <div className="bg-[#141417] border border-amber-600/60 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-400" />
                  <h3 className="font-serif font-bold text-base text-amber-200">
                    Admin Authority: Setup & Grant Estate Deed
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminDeedModal(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Preset Selector */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-amber-400/90 mb-1">
                  1. Select Residence Preset Archetype
                </label>
                <select
                  value={adminSelectedPresetId}
                  onChange={(e) => {
                    const preset = RESIDENCE_PRESETS.find(p => p.id === e.target.value);
                    if (preset) handleSelectPreset(preset);
                  }}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                >
                  {RESIDENCE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.icon} {p.name} ({p.type} · {p.location} · {p.costGold} GP)
                    </option>
                  ))}
                </select>
              </div>

              {/* Editable Fields */}
              <div className="space-y-3 pt-1">
                <label className="block text-[10px] font-mono uppercase tracking-wider text-amber-400/90">
                  2. Customize Deed & Residence Details (Admin Configured)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Estate Title / Name</label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Dwelling Classification</label>
                    <select
                      value={adminType}
                      onChange={(e) => setAdminType(e.target.value as any)}
                      className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    >
                      <option value="Cottage">Cottage & Gardens</option>
                      <option value="Farmstead">Country Farmstead & Pasture</option>
                      <option value="Townhouse">Urban Merchant Townhouse</option>
                      <option value="Manor">Noble Country Manor</option>
                      <option value="Longhouse">Highland Fir Longhouse</option>
                      <option value="Tower">Arcane Spire Tower</option>
                      <option value="Keep">Fortress Mountain Keep</option>
                      <option value="Guildhall">Wayfarer Guildhall Chapter</option>
                      <option value="Villa">Lakeside Villa</option>
                      <option value="Hideout">Secluded Wood Hideout</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Territory / Realm Location</label>
                    <input
                      type="text"
                      value={adminLocation}
                      onChange={(e) => setAdminLocation(e.target.value)}
                      className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Starting Coffer Gold (GP)</label>
                    <input
                      type="number"
                      min={0}
                      value={adminInitialCoffer}
                      onChange={(e) => setAdminInitialCoffer(Number(e.target.value))}
                      className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Grounds Lore & Architectural Notes</label>
                  <textarea
                    rows={2}
                    value={adminDesc}
                    onChange={(e) => setAdminDesc(e.target.value)}
                    className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-lg bg-black/40 border border-amber-900/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="deductGoldCheckbox"
                      checked={adminDeductGold}
                      onChange={(e) => setAdminDeductGold(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-700 text-amber-500 focus:ring-amber-500"
                    />
                    <label htmlFor="deductGoldCheckbox" className="text-xs text-zinc-300 cursor-pointer">
                      Deduct purchase price ({adminCostGold} GP) from {character.name}&apos;s purse
                    </label>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400/80">
                    Wallet: {characterGold} GP
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#27272a]">
                <button
                  type="button"
                  onClick={() => setShowAdminDeedModal(false)}
                  className="px-4 py-2 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAdminGrantDeed}
                  className="px-4 py-2 text-xs rounded-lg bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-bold flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-stone-950" />
                  <span>Grant & Seal Estate Deed to {character.name}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global Market Modal */}
        {showMarketModal && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 animate-fade-in">
            <div className="bg-[#141417] border border-amber-600/50 rounded-2xl max-w-3xl w-full p-4 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-400" />
                  <h3 className="font-serif font-bold text-base text-amber-100">
                    Realm Livery Stable, Livestock & Shipwright Market
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMarketModal(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/40 text-xs text-amber-300/90 font-serif">
                ℹ️ Purchased animals and vehicles will travel with {character.name}&apos;s party baggage until an estate with stables or a carriage house is deeded by an Admin.
              </div>

              {/* Market Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setMarketFilter('all')}
                    className={`px-3 py-1 rounded border transition-colors ${
                      marketFilter === 'all'
                        ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                        : 'bg-black/40 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    All Goods ({ALL_PURCHASABLE_ASSETS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarketFilter('animal')}
                    className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
                      marketFilter === 'animal'
                        ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                        : 'bg-black/40 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    <span>🐖 Livestock & Mounts ({ANIMALS_CATALOG.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarketFilter('vehicle')}
                    className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
                      marketFilter === 'vehicle'
                        ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                        : 'bg-black/40 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    <span>⛵ Vehicles & Vessels ({VEHICLES_CATALOG.length})</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-2" />
                  <input
                    type="text"
                    placeholder="Search goods..."
                    value={marketSearch}
                    onChange={(e) => setMarketSearch(e.target.value)}
                    className="bg-black/50 border border-zinc-700 pl-7 pr-3 py-1 rounded text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Market Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                {availableMarketAssets.map((asset) => {
                  const canAfford = characterGold >= asset.costGold;
                  return (
                    <div
                      key={asset.id}
                      className="p-3 rounded-xl bg-black/40 border border-[#27272a] hover:border-amber-700/60 transition-all flex flex-col justify-between space-y-2 group"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl p-1 rounded-lg bg-amber-950/40 border border-amber-800/40 shrink-0">
                              {asset.icon}
                            </span>
                            <div>
                              <h4 className="font-serif font-bold text-xs text-amber-200 group-hover:text-amber-100">
                                {asset.name}
                              </h4>
                              <p className="text-[10px] font-mono text-zinc-400 uppercase">
                                {asset.category.replace('_', ' ')}
                              </p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-950/80 text-amber-300 border border-amber-600/50 shrink-0">
                            {asset.costGold} GP
                          </span>
                        </div>

                        <p className="text-[11px] text-zinc-300 mt-2 font-serif leading-snug">
                          {asset.description}
                        </p>

                        <div className="grid grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-400">
                          {asset.speed && <div>⚡ {asset.speed}</div>}
                          {asset.capacity && <div>📦 {asset.capacity}</div>}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={(e) => handleBuyMarketAsset(asset, e)}
                        className={`w-full py-1.5 px-3 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow ${
                          canAfford
                            ? 'bg-amber-600 hover:bg-amber-500 text-stone-950 cursor-pointer active:scale-95'
                            : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{canAfford ? `Purchase for ${asset.costGold} Gold` : `Need ${asset.costGold - characterGold} More Gold`}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW B: HOME & ESTATE IS ACTIVE (OWNED BY CHARACTER)
  // =========================================================================
  return (
    <div className="space-y-4 animate-fade-in">
      {/* ======================================================== */}
      {/* 1. HOME RESIDENCE HEADER */}
      {/* ======================================================== */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-[#1f160e] via-[#170f08] to-[#120a05] border border-amber-600/40 shadow-lg relative overflow-hidden">
        {/* Subtle Warm Ambiance Overlay */}
        <div className="absolute top-0 right-0 w-64 h-full bg-amber-500/5 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-950/80 border border-amber-500/60 flex items-center justify-center text-2xl shadow-inner shrink-0 text-amber-300">
              {home.homeType === 'Manor' || home.homeType === 'Villa' ? '🏰' : 
               home.homeType === 'Farmstead' ? '🌾' : 
               home.homeType === 'Keep' ? '🏯' : 
               home.homeType === 'Tower' ? '🔮' : 
               home.homeType === 'Longhouse' ? '🪵' : '🏡'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif font-bold text-lg text-amber-100">
                  {home.homeName}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-900/60 text-amber-300 border border-amber-500/40">
                  {home.homeType}
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  📍 {home.location}
                </span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-600/40 text-emerald-300">
                  📜 Deeded Property · Tithe Current
                </span>
              </div>
              <p className="text-xs font-serif text-amber-200/80 italic mt-0.5 max-w-xl">
                {home.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
            {/* Admin Controls: Edit & Revoke Deed */}
            {dmUnlocked && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditName(home.homeName);
                    setEditType(home.homeType);
                    setEditLocation(home.location);
                    setEditDesc(home.description);
                    setIsEditingHome(!isEditingHome);
                  }}
                  className="px-2.5 py-1 text-xs rounded bg-purple-950/60 hover:bg-purple-900/80 text-purple-200 hover:text-white border border-purple-500/50 transition-colors flex items-center gap-1.5"
                  title="Admin Authority: Edit estate configuration"
                >
                  <Crown className="w-3.5 h-3.5 text-purple-400" />
                  <span>{isEditingHome ? 'Close Editor' : '👑 Edit Deed'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAdminRevokeDeed}
                  className="px-2.5 py-1 text-xs rounded bg-red-950/60 hover:bg-red-900/80 text-red-200 hover:text-white border border-red-500/40 transition-colors flex items-center gap-1.5"
                  title="Admin Authority: Revoke and remove estate"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  <span>Revoke</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowMarketModal(true)}
              className="px-3 py-1 text-xs rounded bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-bold transition-all shadow flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Buy Livestock & Vehicles</span>
            </button>
          </div>
        </div>

        {/* Admin Home Detail Editor */}
        {isEditingHome && dmUnlocked && (
          <div className="mt-4 pt-3 border-t border-purple-900/60 bg-purple-950/20 p-3 rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-purple-200 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-purple-400" />
                Admin Estate Deed Reconfiguration
              </span>
              <span className="text-[10px] text-zinc-400">
                Preset archetypes or custom modifications
              </span>
            </div>

            {/* Quick Archetype Switch */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
              <span className="text-[10px] font-mono text-purple-300 uppercase shrink-0">Presets:</span>
              {RESIDENCE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setEditName(p.name);
                    setEditType(p.type);
                    setEditLocation(p.location);
                    setEditDesc(p.description);
                  }}
                  className="px-2 py-0.5 rounded bg-black/40 hover:bg-purple-900/40 text-zinc-300 hover:text-white border border-zinc-700/60 shrink-0"
                >
                  {p.icon} {p.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Residence Title</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-1.5 rounded text-xs focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Dwelling Classification</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as any)}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-1.5 rounded text-xs focus:border-purple-500 focus:outline-none"
                >
                  <option value="Cottage">Cottage & Gardens</option>
                  <option value="Farmstead">Country Farmstead & Pasture</option>
                  <option value="Townhouse">Urban Merchant Townhouse</option>
                  <option value="Manor">Noble Country Manor</option>
                  <option value="Longhouse">Highland Fir Longhouse</option>
                  <option value="Tower">Arcane Spire Tower</option>
                  <option value="Keep">Fortress Mountain Keep</option>
                  <option value="Guildhall">Wayfarer Guildhall Chapter</option>
                  <option value="Villa">Lakeside Villa</option>
                  <option value="Hideout">Secluded Wood Hideout</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Territory / Location</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-1.5 rounded text-xs focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Estate Lore & Grounds Notes</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="flex-1 bg-black/60 border border-zinc-700 text-zinc-100 p-1.5 rounded text-xs focus:border-purple-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAdminSaveEdit}
                    className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded text-xs cursor-pointer shadow"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 2. UNIVERSAL STORAGE SUB-TABS */}
      {/* ======================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('vault')}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 font-medium ${
              activeSubTab === 'vault'
                ? 'bg-amber-950/80 text-amber-200 border-amber-500 shadow-sm font-semibold'
                : 'bg-[#18181b] text-zinc-400 hover:text-white border-[#27272a]'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-amber-400" />
            <span>Cellar Vault & Curios</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/60 font-mono text-zinc-300">
              {(home.vaultItems || []).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('stables')}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 font-medium ${
              activeSubTab === 'stables'
                ? 'bg-amber-950/80 text-amber-200 border-amber-500 shadow-sm font-semibold'
                : 'bg-[#18181b] text-zinc-400 hover:text-white border-[#27272a]'
            }`}
          >
            <span className="text-sm">🐎</span>
            <span>Stables & Pastures</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/60 font-mono text-zinc-300">
              {(home.storedAnimals || []).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('vehicles')}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 font-medium ${
              activeSubTab === 'vehicles'
                ? 'bg-amber-950/80 text-amber-200 border-amber-500 shadow-sm font-semibold'
                : 'bg-[#18181b] text-zinc-400 hover:text-white border-[#27272a]'
            }`}
          >
            <span className="text-sm">⛵</span>
            <span>Carriage House & Docks</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/60 font-mono text-zinc-300">
              {(home.storedVehicles || []).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('coffer')}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 font-medium ${
              activeSubTab === 'coffer'
                ? 'bg-amber-950/80 text-amber-200 border-amber-500 shadow-sm font-semibold'
                : 'bg-[#18181b] text-zinc-400 hover:text-white border-[#27272a]'
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>Home Coffer</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-950 text-amber-300 font-mono font-bold">
              {homeGold} GP
            </span>
          </button>
        </div>

        {/* Search Filter */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-2" />
          <input
            type="text"
            placeholder="Search vault / assets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-[#18181b] border border-[#27272a] pl-7 pr-3 py-1 rounded text-xs text-zinc-200 focus:border-amber-500 focus:outline-none w-44 sm:w-56"
          />
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. SUB-TAB CONTENT PANELS */}
      {/* ======================================================== */}

      {/* SUB-TAB A: CELLAR VAULT & CURIOS */}
      {activeSubTab === 'vault' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/40 border border-[#27272a] text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <Package className="w-4 h-4 text-amber-400" />
              <span>Universal Inventory Storage: Store satchel gear, heirlooms, crafting parts, and books safely.</span>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomDepositModal(true)}
              className="px-2.5 py-1 text-xs rounded bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Add Custom Curio / Relic</span>
            </button>
          </div>

          {/* Quick Deposit from Character's Current Satchel */}
          <div className="p-3 rounded-lg bg-[#141417] border border-[#27272a] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider">
                Quick-Deposit from {character.name}&apos;s Satchel ({character.inventory?.length || 0} items)
              </span>
              <span className="text-[10px] text-zinc-500">Click an item to store in home vault</span>
            </div>

            {(!character.inventory || character.inventory.length === 0) ? (
              <p className="text-xs text-zinc-500 italic py-1">Satchel is currently empty.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                {character.inventory.map((itemName, idx) => (
                  <button
                    key={`${itemName}-${idx}`}
                    type="button"
                    onClick={(e) => handleDepositFromInventory(itemName, e)}
                    className="group px-2 py-1 rounded bg-black/50 hover:bg-amber-950/60 border border-zinc-800 hover:border-amber-600 text-xs text-zinc-300 hover:text-amber-200 transition-colors flex items-center gap-1.5"
                    title={`Deposit "${itemName}" into home vault`}
                  >
                    <span>{itemName}</span>
                    <ArrowRight className="w-3 h-3 text-zinc-500 group-hover:text-amber-400 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stored Vault Items Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] text-amber-300/80 uppercase tracking-wider">
                Items Inside Vault ({vaultItemsList.length})
              </span>
            </div>

            {vaultItemsList.length === 0 ? (
              <div className="text-center py-10 bg-black/30 border border-dashed border-zinc-800 rounded-xl space-y-2">
                <Package className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-xs text-zinc-400 font-serif">Vault is currently empty.</p>
                <p className="text-[11px] text-zinc-500">
                  Click any item from your satchel above or click &ldquo;Add Custom Curio&rdquo; to store items here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {vaultItemsList.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg bg-black/50 border border-[#27272a] hover:border-amber-700/60 transition-colors flex flex-col justify-between space-y-2 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="font-semibold text-xs text-zinc-100 group-hover:text-amber-200">
                          {item.name}
                        </span>
                        {item.quantity > 1 && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-zinc-800 text-amber-300 border border-zinc-700 shrink-0">
                            x{item.quantity}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-[10px] text-zinc-400 italic mt-0.5">{item.notes}</p>
                      )}
                      <p className="text-[9px] font-mono text-zinc-500 mt-1">
                        Stored {item.depositedAt || 'Recently'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-zinc-800/80 text-[10px]">
                      <button
                        type="button"
                        onClick={(e) => handleWithdrawToInventory(item, e)}
                        className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium transition-colors"
                        title="Withdraw back to satchel"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Withdraw to Satchel</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteVaultItem(item.id)}
                        className="text-zinc-600 hover:text-red-400 transition-colors p-0.5"
                        title="Remove from vault"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB B: STABLES & PASTURES (ANIMALS) */}
      {activeSubTab === 'stables' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/40 border border-[#27272a] text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <span className="text-base">🐎</span>
              <span>Pastures & Stables: Manage working livestock, road steeds, guard hounds, and battle mounts.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMarketFilter('animal');
                setShowMarketModal(true);
              }}
              className="px-2.5 py-1 text-xs rounded bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Purchase Animals</span>
            </button>
          </div>

          {animalsList.length === 0 ? (
            <div className="text-center py-10 bg-black/30 border border-dashed border-zinc-800 rounded-xl space-y-2">
              <span className="text-3xl block">🌾</span>
              <p className="text-xs text-zinc-400 font-serif">Pastures and stables are currently empty.</p>
              <p className="text-[11px] text-zinc-500">
                You can purchase horses, donkeys, dairy cows, pigs, or guard hounds from the merchant market.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMarketFilter('animal');
                  setShowMarketModal(true);
                }}
                className="mt-2 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs inline-flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Visit Livestock & Mounts Market</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {animalsList.map((animal) => {
                const isOnRoad = animal.status === 'in_use';
                return (
                  <div
                    key={animal.id}
                    className="p-3 rounded-xl bg-black/50 border border-[#27272a] hover:border-amber-700/60 transition-all flex flex-col justify-between space-y-2 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl p-1 rounded-lg bg-amber-950/40 border border-amber-800/40 shrink-0">
                            {animal.icon || '🐎'}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-serif font-bold text-sm text-zinc-100 group-hover:text-amber-200">
                                {animal.nickname ? `"${animal.nickname}"` : animal.name}
                              </h4>
                              <button
                                type="button"
                                onClick={() => handleEditAnimalNickname(animal.id)}
                                className="text-zinc-500 hover:text-amber-300 p-0.5"
                                title="Edit nickname"
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                            </div>
                            {animal.nickname && (
                              <p className="text-[10px] text-zinc-400">{animal.name}</p>
                            )}
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                          isOnRoad
                            ? 'bg-amber-950/80 text-amber-300 border-amber-600/70'
                            : 'bg-zinc-800/80 text-emerald-300 border-emerald-700/60'
                        }`}>
                          {isOnRoad ? '🚀 In Service (On Road)' : '🏡 Pastured at Home'}
                        </span>
                      </div>

                      {animal.notes && (
                        <p className="text-xs text-zinc-300 mt-2 font-serif leading-snug">
                          {animal.notes}
                        </p>
                      )}

                      {animal.yieldInfo && (
                        <p className="text-[11px] text-amber-200/90 font-mono mt-1.5 bg-amber-950/30 p-1.5 rounded border border-amber-900/30">
                          ✨ {animal.yieldInfo}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs">
                      <button
                        type="button"
                        onClick={() => handleToggleAnimalStatus(animal.id)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                          isOnRoad
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600'
                            : 'bg-amber-600/20 hover:bg-amber-600/30 text-amber-200 border border-amber-500/50'
                        }`}
                      >
                        {isOnRoad ? '🏡 Leave in Home Pastures' : '🐎 Take on Road Expedition'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteAnimal(animal.id)}
                        className="text-zinc-600 hover:text-red-400 transition-colors p-1"
                        title="Sell or release animal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB C: CARRIAGE HOUSE & HARBOR DOCKS (VEHICLES) */}
      {activeSubTab === 'vehicles' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/40 border border-[#27272a] text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <span className="text-base">⛵</span>
              <span>Carriage House & Harbor: Manage wagons, stagecoaches, river barges, and ocean galleons.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMarketFilter('vehicle');
                setShowMarketModal(true);
              }}
              className="px-2.5 py-1 text-xs rounded bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Purchase Vehicles</span>
            </button>
          </div>

          {vehiclesList.length === 0 ? (
            <div className="text-center py-10 bg-black/30 border border-dashed border-zinc-800 rounded-xl space-y-2">
              <span className="text-3xl block">⚓</span>
              <p className="text-xs text-zinc-400 font-serif">Carriage house and docks are currently empty.</p>
              <p className="text-[11px] text-zinc-500">
                You can purchase rowboats, freight wagons, royal stagecoaches, sand-skiffs, or galleons from the market.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMarketFilter('vehicle');
                  setShowMarketModal(true);
                }}
                className="mt-2 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs inline-flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Visit Vehicles & Shipwright Market</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {vehiclesList.map((vehicle) => {
                const isInUse = vehicle.status === 'in_use';
                return (
                  <div
                    key={vehicle.id}
                    className="p-3 rounded-xl bg-black/50 border border-[#27272a] hover:border-amber-700/60 transition-all flex flex-col justify-between space-y-2 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl p-1 rounded-lg bg-amber-950/40 border border-amber-800/40 shrink-0">
                            {vehicle.icon || '⛵'}
                          </span>
                          <div>
                            <h4 className="font-serif font-bold text-sm text-zinc-100 group-hover:text-amber-200">
                              {vehicle.name}
                            </h4>
                            <p className="text-[10px] font-mono text-zinc-400 uppercase">
                              {vehicle.type} · {vehicle.category}
                            </p>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                          isInUse
                            ? 'bg-amber-950/80 text-amber-300 border-amber-600/70'
                            : 'bg-zinc-800/80 text-cyan-300 border-cyan-700/60'
                        }`}>
                          {isInUse 
                            ? '🚀 Underway (On Expedition)' 
                            : vehicle.type === 'water' ? '⚓ Docked at Harbor' : '🏡 Garaged at Home'}
                        </span>
                      </div>

                      {vehicle.notes && (
                        <p className="text-xs text-zinc-300 mt-2 font-serif leading-snug">
                          {vehicle.notes}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-400">
                        <div>📦 {vehicle.capacity || 'Cargo Ready'}</div>
                        <div>⚡ {vehicle.speed || 'Standard Speed'}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs">
                      <button
                        type="button"
                        onClick={() => handleToggleVehicleStatus(vehicle.id)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                          isInUse
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600'
                            : 'bg-amber-600/20 hover:bg-amber-600/30 text-amber-200 border border-amber-500/50'
                        }`}
                      >
                        {isInUse ? '🏡 Park at Home' : '🚀 Hitch for Party Expedition'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteVehicle(vehicle.id)}
                        className="text-zinc-600 hover:text-red-400 transition-colors p-1"
                        title="Decommission vehicle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB D: HOME COFFER (TREASURY VAULT) */}
      {activeSubTab === 'coffer' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-black to-black border border-amber-600/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg bg-amber-900/60 border border-amber-500/50 flex items-center justify-center text-xl text-amber-300">
                  🪙
                </div>
                <div>
                  <h4 className="font-serif font-bold text-sm text-amber-100">
                    {home.homeName} Iron Coffer
                  </h4>
                  <p className="text-xs text-zinc-400">
                    A heavy ironbound chest hidden beneath the cellar floorboards to keep savings safe from bandits.
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">Coffer Balance</span>
                <span className="font-mono font-bold text-2xl text-amber-300">
                  {homeGold} <span className="text-xs text-amber-400/80 font-normal">GP</span>
                </span>
              </div>
            </div>

            {/* Transfer Controls */}
            <div className="pt-3 border-t border-amber-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono text-zinc-400">Purse on Hand:</span>
                <span className="font-mono font-bold text-amber-200">{characterGold} GP</span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[10px] font-mono text-zinc-400 uppercase">Amount (GP):</label>
                <input
                  type="number"
                  min={1}
                  value={cofferAmount}
                  onChange={(e) => setCofferAmount(Math.max(1, Number(e.target.value)))}
                  className="w-20 bg-black/80 border border-zinc-700 text-amber-300 font-mono font-bold p-1 rounded text-xs focus:border-amber-500 focus:outline-none text-center"
                />
                
                <button
                  type="button"
                  onClick={handleDepositGoldToCoffer}
                  className="px-2.5 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/50 font-medium transition-colors"
                  title="Move gold from travel wallet into home coffer"
                >
                  Deposit to Coffer
                </button>

                <button
                  type="button"
                  onClick={handleWithdrawGoldFromCoffer}
                  className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 font-medium transition-colors"
                  title="Withdraw gold from home coffer to travel wallet"
                >
                  Withdraw to Purse
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. MODALS (CUSTOM CURIO & MARKET) */}
      {/* ======================================================== */}

      {/* Custom Item Deposit Modal */}
      {showCustomDepositModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-[#141417] border border-amber-600/50 rounded-2xl max-w-md w-full p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
              <h3 className="font-serif font-bold text-sm text-amber-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Add Curio or Trophy to Universal Vault</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomDepositModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomVaultItem} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Item Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dragon Skull Trophy, Antique Family Signet..."
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Category</label>
                  <select
                    value={customItemCategory}
                    onChange={(e) => setCustomItemCategory(e.target.value as any)}
                    className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                  >
                    <option value="curio">Curio & Relic</option>
                    <option value="equipment">Weapons & Armor</option>
                    <option value="material">Crafting Material</option>
                    <option value="book">Tome / Grimoire</option>
                    <option value="misc">Miscellaneous</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={customItemQty}
                    onChange={(e) => setCustomItemQty(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase mb-0.5">Lore / Inscription / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Plundered from the Sunken Glade crypts."
                  value={customItemNotes}
                  onChange={(e) => setCustomItemNotes(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-700 text-zinc-100 p-2 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#27272a]">
                <button
                  type="button"
                  onClick={() => setShowCustomDepositModal(false)}
                  className="px-3 py-1.5 rounded text-xs border border-zinc-700 text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded text-xs bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold shadow"
                >
                  Store in Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Market Modal */}
      {showMarketModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-[#141417] border border-amber-600/50 rounded-2xl max-w-3xl w-full p-4 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base text-amber-100">
                  Realm Livery Stable, Livestock & Shipwright Market
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMarketModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Market Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setMarketFilter('all')}
                  className={`px-3 py-1 rounded border transition-colors ${
                    marketFilter === 'all'
                      ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                      : 'bg-black/40 text-zinc-300 border-zinc-700'
                  }`}
                >
                  All Goods ({ALL_PURCHASABLE_ASSETS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMarketFilter('animal')}
                  className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
                    marketFilter === 'animal'
                      ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                      : 'bg-black/40 text-zinc-300 border-zinc-700'
                  }`}
                >
                  <span>🐖 Livestock & Mounts ({ANIMALS_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMarketFilter('vehicle')}
                  className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
                    marketFilter === 'vehicle'
                      ? 'bg-amber-600 text-stone-950 font-bold border-amber-400'
                      : 'bg-black/40 text-zinc-300 border-zinc-700'
                  }`}
                >
                  <span>⛵ Vehicles & Vessels ({VEHICLES_CATALOG.length})</span>
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-2" />
                <input
                  type="text"
                  placeholder="Search goods..."
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                  className="bg-black/50 border border-zinc-700 pl-7 pr-3 py-1 rounded text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Market Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {availableMarketAssets.map((asset) => {
                const canAfford = characterGold >= asset.costGold;
                return (
                  <div
                    key={asset.id}
                    className="p-3 rounded-xl bg-black/40 border border-[#27272a] hover:border-amber-700/60 transition-all flex flex-col justify-between space-y-2 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl p-1 rounded-lg bg-amber-950/40 border border-amber-800/40 shrink-0">
                            {asset.icon}
                          </span>
                          <div>
                            <h4 className="font-serif font-bold text-xs text-amber-200 group-hover:text-amber-100">
                              {asset.name}
                            </h4>
                            <p className="text-[10px] font-mono text-zinc-400 uppercase">
                              {asset.category.replace('_', ' ')}
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-950/80 text-amber-300 border border-amber-600/50 shrink-0">
                          {asset.costGold} GP
                        </span>
                      </div>

                      <p className="text-[11px] text-zinc-300 mt-2 font-serif leading-snug">
                        {asset.description}
                      </p>

                      <div className="grid grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-400">
                        {asset.speed && <div>⚡ {asset.speed}</div>}
                        {asset.capacity && <div>📦 {asset.capacity}</div>}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => handleBuyMarketAsset(asset, e)}
                      className={`w-full py-1.5 px-3 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow ${
                        canAfford
                          ? 'bg-amber-600 hover:bg-amber-500 text-stone-950 cursor-pointer active:scale-95'
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{canAfford ? `Purchase for ${asset.costGold} Gold` : `Need ${asset.costGold - characterGold} More Gold`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
