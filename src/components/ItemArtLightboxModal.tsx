import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import {
  normalizeItemImageKey,
  getItemStatProfile,
  formatStatProfileBadges,
} from '../utils/equipmentStats';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { X, Upload, Trash2, Sparkles, Shield, Swords, FlaskConical, Package } from 'lucide-react';

interface ItemArtLightboxModalProps {
  item: any;
  kind?: string;
  onClose: () => void;
  onDeleteCompendiumItem?: () => Promise<void> | void;
}

export function getCategoryFallbackEmoji(item: any, kind?: string): string {
  const cat = String(item?.category || kind || '').toLowerCase();
  if (cat.includes('weapon') || item?.damageDice) return '⚔️';
  if (cat.includes('shield') || item?.armorType === 'Shield') return '🛡️';
  if (cat.includes('armor') || ['light', 'medium', 'heavy'].includes(String(item?.armorType || '').toLowerCase())) return '🦺';
  if (cat.includes('potion') || kind === 'potions') return '🧪';
  if (cat.includes('jewelry')) return '💍';
  if (cat.includes('clothing')) return '👘';
  if (cat.includes('container') || item?.isContainer) return '🎒';
  if (cat.includes('book') || item?.isBook) return '📖';
  if (kind === 'animals') return item?.icon || '🐎';
  if (kind === 'vehicles') return item?.icon || '⛵';
  if (cat.includes('wondrous')) return '💎';
  return '⚙️';
}

export const ItemArtLightboxModal: React.FC<ItemArtLightboxModalProps> = ({
  item,
  kind,
  onClose,
  onDeleteCompendiumItem,
}) => {
  const { dmUnlocked, itemImages, saveItemImage, deleteItemImage, showToast, triggerBurst } =
    useCampaign();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  if (!item) return null;

  const itemName: string = item.name || item.title || 'Runeterra Item';
  const itemKey = normalizeItemImageKey(itemName);
  const customImage = itemImages[itemKey];
  const profile = getItemStatProfile(item);
  const statBadges = formatStatProfileBadges(profile);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 480, 0.8);
      await saveItemImage(itemKey, itemName, dataUrl);
      showToast(`Custom artwork saved for ${itemName}!`);
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, {
        count: 16,
        colors: ['#0ac8b9', '#c89b3c', '#facc15'],
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload item artwork.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    try {
      await deleteItemImage(itemKey);
      showToast(`Removed custom artwork for ${itemName}.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to remove item artwork.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-[#010a13]/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${itemName} Details and Artwork`}
    >
      <div
        className="hextech-panel max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border-[#c89b3c] shadow-[0_0_50px_rgba(1,10,19,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#1e3550] bg-[#091428]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#010a13] border border-[#c89b3c]/70 text-[#c89b3c]">
                {item.category || (kind === 'weapons' ? 'Weapon' : kind === 'potions' ? 'Consumable' : 'Equipment')}
              </span>
              {item.rarity && (
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#0ac8b9]/15 border border-[#0ac8b9]/50 text-[#0ac8b9]">
                  {item.rarity}
                </span>
              )}
              {item.costGold !== undefined && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550] text-amber-300">
                  ⚙️ {item.costGold} GG
                </span>
              )}
            </div>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-[#f0e6d2] mt-1">
              {itemName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close item preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {/* Full-Art Showcase */}
            <div className="sm:col-span-2 flex flex-col gap-2">
              <div className="aspect-square rounded-lg bg-[#010a13] border-2 border-[#785a28] overflow-hidden flex items-center justify-center relative shadow-inner">
                {customImage ? (
                  <img
                    src={customImage}
                    alt={itemName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-center p-4">
                    <span className="text-5xl drop-shadow">{getCategoryFallbackEmoji(item, kind)}</span>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                      No Custom Art Yet
                    </span>
                  </div>
                )}
              </div>

              {/* Admin / DM Persistent Image Upload Controls */}
              {dmUnlocked && (
                <div className="space-y-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full hextech-btn-gold py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploading
                        ? 'Compressing & Saving...'
                        : customImage
                          ? 'Replace Item Art (DM)'
                          : 'Upload Item Art (DM)'}
                    </span>
                  </button>
                  {customImage && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="w-full py-1.5 px-3 rounded bg-red-950/50 hover:bg-red-950 border border-red-500/50 text-red-200 text-[11px] font-mono flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove Custom Art</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Mechanical Stat Bonuses & Lore */}
            <div className="sm:col-span-3 space-y-3">
              {/* Combat & Stat Bonuses */}
              {(statBadges.length > 0 || item.damageDice) && (
                <div className="p-3 rounded bg-[#010a13] border border-[#1e3550] space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Equipped Stat Bonuses (Auto-Applied)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    {item.damageDice && (
                      <span className="px-2 py-0.5 rounded bg-orange-950/60 border border-orange-500/50 text-orange-200 font-semibold">
                        ⚔️ {item.damageDice} {item.damageType || 'physical'}
                      </span>
                    )}
                    {statBadges.map((b) => (
                      <span
                        key={b.label}
                        className={`px-2 py-0.5 rounded border font-semibold ${b.color}`}
                      >
                        {b.label}
                      </span>
                    ))}
                    {profile.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded bg-[#091428] border border-[#c89b3c]/50 text-[#f0e6d2]"
                      >
                        ✦ {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Active / Passive Effect */}
              {(item.effect || item.properties || item.perk || item.styleBonus) && (
                <div className="p-3 rounded bg-[#091428]/90 border border-[#c89b3c]/45 space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#c89b3c] flex items-center gap-1.5">
                    {item.damageDice ? (
                      <Swords className="w-3.5 h-3.5" />
                    ) : kind === 'potions' ? (
                      <FlaskConical className="w-3.5 h-3.5" />
                    ) : item.baseAc ? (
                      <Shield className="w-3.5 h-3.5" />
                    ) : (
                      <Package className="w-3.5 h-3.5" />
                    )}
                    <span>Active / Passive Mechanics</span>
                  </div>
                  <p className="text-xs text-[#f0e6d2] leading-relaxed">
                    {item.effect || item.properties || item.perk || item.styleBonus}
                  </p>
                </div>
              )}

              {/* Description / Lore */}
              {(item.desc || item.description || item.lore) && (
                <div className="p-3 rounded bg-[#010a13]/85 border border-[#1e3550] space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                    Runeterra Lore &amp; Details
                  </div>
                  <p className="text-xs text-[#a0b0c8] leading-relaxed whitespace-pre-line">
                    {item.desc || item.description}
                  </p>
                  {item.lore && (
                    <p className="text-xs text-[#c89b3c]/90 italic pt-1 border-t border-[#1e3550]/60">
                      {item.lore}
                    </p>
                  )}
                </div>
              )}

              {/* Extra Technical Specs */}
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[#a0b0c8]">
                {item.armorType && (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">
                    Type: {item.armorType}
                  </span>
                )}
                {item.minStr ? (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">
                    Min STR: {item.minStr}
                  </span>
                ) : null}
                {item.weightLbs !== undefined && (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">
                    Weight: {item.weightLbs} lbs
                  </span>
                )}
                {item.capacityLbs !== undefined && (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">
                    Capacity: {item.capacityLbs} lbs
                  </span>
                )}
                {item.duration && (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">
                    Duration: {item.duration}
                  </span>
                )}
                {item.keyAbility && (
                  <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550] uppercase">
                    Key Stat: {item.keyAbility}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-[#1e3550] bg-[#091428]">
          {onDeleteCompendiumItem && dmUnlocked ? (
            <button
              type="button"
              onClick={onDeleteCompendiumItem}
              className="btn ember small text-xs"
            >
              Delete Entry (DM)
            </button>
          ) : (
            <span className="text-[11px] font-mono text-[#a0b0c8]">
              {dmUnlocked
                ? 'DM Mode Active — Artwork uploads sync persistently to all players.'
                : 'Unlock DM Screen to upload custom artwork for any item.'}
            </span>
          )}
          <button type="button" onClick={onClose} className="btn solid small px-4 text-xs">
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
