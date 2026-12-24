import React, { useState } from 'react';
import { SoloAssetRecord } from '../../types';
import { SOLO_NPCS, SOLO_REGION_LIST } from '../../data/soloStoryData';
import { GENERATED_ART } from '../../data/visualAssets';
import { compressImageFileToDataUrl } from '../../utils/imageUpload';
import { X, Image as ImageIcon, UserCheck, Upload, RotateCcw, Check } from 'lucide-react';

interface SoloAdminModalsProps {
  isOpen: boolean;
  initialTab?: 'backgrounds' | 'npcs';
  soloAssets: Record<string, SoloAssetRecord>;
  onSaveAsset: (key: string, record: Omit<SoloAssetRecord, 'key' | 'updatedAt'>) => Promise<void>;
  onDeleteAsset: (key: string) => Promise<void>;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const BG_TARGETS = [
  { key: 'bg:lobby', label: 'Solo Play Lobby Backdrop', defaultImg: GENERATED_ART.soloIronReturnLobby },
  { key: 'bg:tavern', label: 'Solo Tavern Interior', defaultImg: GENERATED_ART.soloTavernHearth },
  ...SOLO_REGION_LIST.map((r) => ({
    key: `bg:${r.id}`,
    label: `Region · ${r.name}`,
    defaultImg: r.defaultBg,
  })),
];

export const SoloAdminModals: React.FC<SoloAdminModalsProps> = ({
  isOpen,
  initialTab = 'backgrounds',
  soloAssets,
  onSaveAsset,
  onDeleteAsset,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<'backgrounds' | 'npcs'>(initialTab);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [npcDrafts, setNpcDrafts] = useState<Record<string, { name: string; title: string }>>({});

  if (!isOpen) return null;

  const handleUploadBg = async (assetKey: string, file?: File) => {
    if (!file) return;
    setUploadingKey(assetKey);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1024, 0.8);
      await onSaveAsset(assetKey, { kind: 'background', dataUrl });
      onToast('Custom Solo Play background saved to cloud!');
    } catch (err: any) {
      onToast(err?.message || 'Failed to upload background image.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleUploadNpcPortrait = async (npcId: string, file?: File) => {
    if (!file) return;
    const assetKey = `npc:${npcId}`;
    setUploadingKey(assetKey);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 440, 0.8);
      const existing = soloAssets[assetKey];
      await onSaveAsset(assetKey, {
        kind: 'npc_portrait',
        dataUrl,
        customName: existing?.customName,
        customTitle: existing?.customTitle,
      });
      onToast('NPC portrait updated live for all players!');
    } catch (err: any) {
      onToast(err?.message || 'Failed to upload NPC portrait.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveNpcMeta = async (npcId: string) => {
    const npc = SOLO_NPCS[npcId];
    if (!npc) return;
    const assetKey = `npc:${npcId}`;
    const existing = soloAssets[assetKey];
    const draft = npcDrafts[npcId];
    const customName = (draft?.name ?? existing?.customName ?? npc.name).trim();
    const customTitle = (draft?.title ?? existing?.customTitle ?? npc.title).trim();
    try {
      await onSaveAsset(assetKey, {
        kind: 'npc_portrait',
        dataUrl: existing?.dataUrl,
        customName,
        customTitle,
      });
      onToast(`Saved NPC profile for ${customName}!`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to save NPC profile.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-[#010a13]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Admin Solo Play Art & NPC Studio"
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-[#06101e] border border-[#c89b3c] rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#091628] border-b border-[#785a28]/60 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#facc15]">
              Admin Mode · Cloud Persisted
            </div>
            <h2 className="font-display text-lg font-bold text-[#f0e6d2]">
              Solo Play Art &amp; NPC Portrait Studio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#040b14] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close Admin Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 pt-3 pb-2 bg-[#040b14] border-b border-[#1e3550] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('backgrounds')}
            className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              tab === 'backgrounds'
                ? 'bg-[#102642] border-[#0ac8b9] text-white'
                : 'bg-[#07111e] border-[#1e3550] text-[#a0b0c8]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#0ac8b9]" />
            <span>Custom Backgrounds (Lobby &amp; 14 Regions)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('npcs')}
            className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              tab === 'npcs'
                ? 'bg-[#102642] border-[#c89b3c] text-[#facc15]'
                : 'bg-[#07111e] border-[#1e3550] text-[#a0b0c8]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-[#c89b3c]" />
            <span>Story NPC Portraits ({Object.keys(SOLO_NPCS).length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {tab === 'backgrounds' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BG_TARGETS.map((item) => {
                const custom = soloAssets[item.key]?.dataUrl;
                const preview = custom || item.defaultImg;
                const isBusy = uploadingKey === item.key;
                return (
                  <div
                    key={item.key}
                    className="bg-[#091526] border border-[#1e3550] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative h-32 bg-[#02070f]">
                      <img src={preview} alt={item.label} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#030812]/90 via-transparent to-transparent" />
                      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#f0e6d2] truncate">
                          {item.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                            custom
                              ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/50'
                              : 'bg-[#040b14]/90 text-[#a0b0c8] border border-[#1e3550]'
                          }`}
                        >
                          {custom ? 'Custom' : 'Default'}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <label className="flex-1 py-1.5 px-3 rounded bg-[#102642] hover:bg-[#17365e] border border-[#0ac8b9]/70 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#0ac8b9]" />
                        <span>{isBusy ? 'Saving...' : 'Upload Image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isBusy}
                          onChange={(e) => {
                            handleUploadBg(item.key, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {custom && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteAsset(item.key);
                            onToast(`Restored default artwork for ${item.label}.`);
                          }}
                          className="px-2.5 py-1.5 rounded bg-rose-950/70 hover:bg-rose-900 border border-rose-500/60 text-xs text-rose-200 flex items-center gap-1 cursor-pointer"
                          title="Reset to default artwork"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.values(SOLO_NPCS).map((npc) => {
                const assetKey = `npc:${npc.id}`;
                const saved = soloAssets[assetKey];
                const previewPortrait = saved?.dataUrl || npc.defaultPortrait;
                const draftName = npcDrafts[npc.id]?.name ?? saved?.customName ?? npc.name;
                const draftTitle = npcDrafts[npc.id]?.title ?? saved?.customTitle ?? npc.title;
                const isBusy = uploadingKey === assetKey;

                return (
                  <div
                    key={npc.id}
                    className="bg-[#091526] border border-[#1e3550] rounded-xl p-3.5 flex gap-3.5 items-start"
                  >
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <div
                        className="w-20 h-20 rounded-xl overflow-hidden border-2 bg-[#030812] flex items-center justify-center"
                        style={{ borderColor: npc.accentHex }}
                      >
                        {previewPortrait ? (
                          <img src={previewPortrait} alt={draftName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-3xl">{npc.sigil}</span>
                        )}
                      </div>
                      <label className="px-2.5 py-1 rounded bg-[#102642] hover:bg-[#17365e] border border-[#0ac8b9]/70 text-[10px] font-semibold text-white flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3 text-[#0ac8b9]" />
                        <span>{isBusy ? '...' : 'Portrait'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isBusy}
                          onChange={(e) => {
                            handleUploadNpcPortrait(npc.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-[#7e91ab] block">NPC Name</label>
                        <input
                          type="text"
                          value={draftName}
                          onChange={(e) =>
                            setNpcDrafts((prev) => ({
                              ...prev,
                              [npc.id]: { name: e.target.value, title: draftTitle },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded bg-[#040b14] border border-[#1e3550] focus:border-[#c89b3c] text-xs text-[#f0e6d2] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono uppercase text-[#7e91ab] block">Title / Role</label>
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) =>
                            setNpcDrafts((prev) => ({
                              ...prev,
                              [npc.id]: { name: draftName, title: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded bg-[#040b14] border border-[#1e3550] focus:border-[#c89b3c] text-xs text-[#f0e6d2] focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleSaveNpcMeta(npc.id)}
                          className="px-2.5 py-1 rounded bg-[#2a1f0a] hover:bg-[#3d2d0f] border border-[#c89b3c] text-[11px] font-semibold text-[#facc15] flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save Profile</span>
                        </button>
                        {saved && (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteAsset(assetKey);
                              setNpcDrafts((prev) => {
                                const copy = { ...prev };
                                delete copy[npc.id];
                                return copy;
                              });
                              onToast(`Reset ${npc.name} to defaults.`);
                            }}
                            className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900 border border-rose-500/50 text-[11px] text-rose-200 cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
