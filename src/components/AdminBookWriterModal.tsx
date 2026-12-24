import React, { useState, useRef } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { WorldBook, GearItem } from '../types';
import { 
  BookOpen, Plus, Trash2, X, Sparkles, Eye, CheckCircle2, 
  Coins, MapPin, Feather, Palette, SplitSquareVertical, Layers,
  Upload, Image as ImageIcon, Link as LinkIcon, RefreshCw, FileUp
} from 'lucide-react';
import { paginateBookContent, AnimatedBookReaderModal } from './AnimatedBookReaderModal';

interface AdminBookWriterModalProps {
  onClose: () => void;
  editingBook?: WorldBook | null;
}

const COVER_STYLES: Array<{
  id: WorldBook['coverStyle'];
  label: string;
  bgGradient: string;
  borderClass: string;
  defaultColor: string;
}> = [
  { id: 'leather', label: 'Rich Calfskin Leather', bgGradient: 'from-[#451e12] to-[#1c0a05]', borderClass: 'border-[#78350f]', defaultColor: '#451e12' },
  { id: 'dragonhide', label: 'Crimson Dragonhide', bgGradient: 'from-[#7f1d1d] to-[#3f0808]', borderClass: 'border-[#b91c1c]', defaultColor: '#7f1d1d' },
  { id: 'arcane', label: 'Arcane Starlight Tome', bgGradient: 'from-[#1e1b4b] via-[#312e81] to-[#0f172a]', borderClass: 'border-[#6366f1]', defaultColor: '#1e1b4b' },
  { id: 'ironbound', label: 'Noxian Ironbound', bgGradient: 'from-[#27272a] via-[#3f3f46] to-[#18181b]', borderClass: 'border-[#71717a]', defaultColor: '#27272a' },
  { id: 'velvet', label: 'Royal Emerald Velvet', bgGradient: 'from-[#064e3b] via-[#065f46] to-[#022c22]', borderClass: 'border-[#10b981]', defaultColor: '#064e3b' },
  { id: 'bone', label: 'Necromantic Bone-Inlaid', bgGradient: 'from-[#18181b] to-[#09090b]', borderClass: 'border-[#e2e8f0]', defaultColor: '#18181b' },
  { id: 'ancient', label: 'Ancient Weathered Vellum', bgGradient: 'from-[#78350f] to-[#451a03]', borderClass: 'border-[#d97706]', defaultColor: '#78350f' },
];

const EMBLEMS = ['📖', '🐉', '⚔️', '⚡', '👑', '💀', '🌿', '⚖️', '🔮', '🌙', '☀️', '🛡️', '🗝️', '🦅', '🔥'];

export const AdminBookWriterModal: React.FC<AdminBookWriterModalProps> = ({
  onClose,
  editingBook,
}) => {
  const { saveCompendiumItem, showToast, triggerBurst } = useCampaign();

  // Basic Information
  const [name, setName] = useState(editingBook?.name || '');
  const [author, setAuthor] = useState(editingBook?.author || 'Arch-Scholar of Piltover');
  const [subtitle, setSubtitle] = useState(editingBook?.subtitle || '');
  const [chapterTitle, setChapterTitle] = useState(editingBook?.chapterTitle || '');
  const [category, setCategory] = useState<WorldBook['category']>(editingBook?.category || 'History');
  const [costGold, setCostGold] = useState<number>(editingBook?.costGold ?? 25);
  const [locationFound, setLocationFound] = useState(editingBook?.locationFound || 'Open World - Piltover Academy Library');
  const [rarity, setRarity] = useState<WorldBook['rarity']>(editingBook?.rarity || 'Common');

  // Cover Styling & Uploaded Artwork
  const [coverStyle, setCoverStyle] = useState<WorldBook['coverStyle']>(editingBook?.coverStyle || 'leather');
  const [coverEmblem, setCoverEmblem] = useState<string>(editingBook?.coverEmblem || '📖');
  const [coverImage, setCoverImage] = useState<string>(editingBook?.coverImage || '');
  const [coverDisplayMode, setCoverDisplayMode] = useState<'wrap' | 'frame'>(editingBook?.coverDisplayMode || 'wrap');

  // Image File Upload State & Canvas Optimizer
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [coverSourceTab, setCoverSourceTab] = useState<'upload' | 'url'>('upload');

  const processImageFile = (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('⚠️ Please upload an image file (PNG, JPG, WEBP, or GIF).');
      return;
    }
    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        // High quality cover scaling: max 600x800 for crisp details and fast loading
        const maxW = 600;
        const maxH = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxW || h > maxH) {
          if (w / maxW > h / maxH) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          } else {
            w = Math.round((w * maxH) / h);
            h = maxH;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.88);
          setCoverImage(compressed);
        } else {
          setCoverImage(rawDataUrl);
        }
        setUploadFileName(file.name);
        setIsProcessingImage(false);
        showToast(`📸 Custom cover "${file.name}" uploaded successfully!`);
      };
      img.onerror = () => {
        setCoverImage(rawDataUrl);
        setUploadFileName(file.name);
        setIsProcessingImage(false);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  // Pages State (Up to 150 pages max)
  const [pages, setPages] = useState<string[]>(() => {
    if (editingBook?.pages && editingBook.pages.length > 0) {
      return editingBook.pages;
    }
    if (editingBook?.content) {
      return paginateBookContent(editingBook.content, 150);
    }
    return [''];
  });
  const [activePageIndex, setActivePageIndex] = useState<number>(0);

  // Bulk Raw Text Paste for Auto-Pagination
  const [showBulkPasteModal, setShowBulkPasteModal] = useState<boolean>(false);
  const [bulkText, setBulkText] = useState<string>('');

  // Reader Test Preview
  const [previewBook, setPreviewBook] = useState<WorldBook | null>(null);

  // Current page text
  const currentPageText = pages[activePageIndex] || '';

  const handlePageTextChange = (val: string) => {
    const updated = [...pages];
    updated[activePageIndex] = val;
    setPages(updated);
  };

  const handleAddPage = () => {
    if (pages.length >= 150) {
      showToast('⚠️ Maximum 150 pages reached for this volume.');
      return;
    }
    const updated = [...pages, ''];
    setPages(updated);
    setActivePageIndex(updated.length - 1);
  };

  const handleRemovePage = (indexToRemove: number) => {
    if (pages.length <= 1) {
      showToast('A book must have at least one page.');
      return;
    }
    const updated = pages.filter((_, i) => i !== indexToRemove);
    setPages(updated);
    if (activePageIndex >= updated.length) {
      setActivePageIndex(updated.length - 1);
    }
  };

  // Auto-split bulk prose into up to 150 pages
  const handleAutoPaginate = () => {
    if (!bulkText.trim()) return;
    const splitPages = paginateBookContent(bulkText, 150);
    setPages(splitPages);
    setActivePageIndex(0);
    setShowBulkPasteModal(false);
    showToast(`✨ Generated ${splitPages.length} pages from pasted text!`);
  };

  // Preview in animated reader
  const handlePreview = () => {
    const fullContent = pages.filter(p => p.trim()).join('\n\n---PAGE---\n\n') || 'Blank pages.';
    const tempBook: WorldBook = {
      id: editingBook?.id || 'preview_book',
      name: name || 'Untitled Tome',
      author: author || 'Unknown Author',
      subtitle,
      chapterTitle,
      content: fullContent,
      pages: pages.filter(p => p.trim()),
      coverStyle,
      coverEmblem,
      coverImage,
      coverDisplayMode,
      costGold,
      rarity,
      category,
      locationFound,
      unlockedInShop: true,
    };
    setPreviewBook(tempBook);
  };

  // Save Book and publish to shops as an item
  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('⚠️ Please provide a book title.');
      return;
    }

    const cleanPages = pages.filter(p => p.trim());
    const finalPages = cleanPages.length > 0 ? cleanPages : ['The pages of this volume remain clean parchment.'];
    const fullContent = finalPages.join('\n\n---PAGE---\n\n');

    const bookId = editingBook?.id || `book_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const savedBook: WorldBook = {
      id: bookId,
      name: name.trim(),
      author: author.trim() || 'Anonymous',
      subtitle: subtitle.trim(),
      chapterTitle: chapterTitle.trim(),
      content: fullContent,
      pages: finalPages,
      coverStyle,
      coverEmblem,
      coverImage: coverImage.trim(),
      coverDisplayMode,
      costGold: Number(costGold) || 15,
      rarity,
      category,
      locationFound: locationFound.trim() || 'Open World - Royal Library',
      unlockedInShop: true,
      description: `A ${rarity.toLowerCase()} tome bound in ${coverStyle} cover with ${finalPages.length} pages. Written by ${author}.`,
    };

    // 1. Save to World Books in Compendium
    await saveCompendiumItem('books', savedBook);

    // 2. Automatically register as an item in shop catalog
    const bookShopItem: GearItem = {
      id: `item_${bookId}`,
      name: savedBook.name,
      category: 'Book',
      subCategory: 'Tome',
      desc: savedBook.description || `A tome bound in ${coverStyle} cover. Written by ${savedBook.author}.`,
      effect: `Open-world book with ${finalPages.length} pages. Can be read anytime. Found in: ${locationFound}.`,
      costGold: Number(costGold) || 15,
      rarity: savedBook.rarity,
      weightLbs: 2,
      isBook: true,
      bookId: savedBook.id,
      coverStyle: savedBook.coverStyle,
      coverImage: savedBook.coverImage,
      coverDisplayMode: savedBook.coverDisplayMode,
    };
    await saveCompendiumItem('items', bookShopItem);

    triggerBurst(window.innerWidth / 2, window.innerHeight / 2, { count: 25, colors: ['#ffd700', '#f59e0b', '#38bdf8'] });
    showToast(`📜 Published "${savedBook.name}"! Added to World Lore & Town Market Shops!`);
    onClose();
  };

  const activeStyleDef = COVER_STYLES.find(s => s.id === coverStyle) || COVER_STYLES[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto">
      <div className="bg-[#18181b] border border-[#27272a] text-zinc-100 rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto max-h-[96vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272a] bg-[#09090b]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl shadow-inner">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-lg text-white">
                {editingBook ? 'Edit World Book' : 'Admin Scriptorium: Write World Book'}
              </h2>
              <p className="text-xs text-zinc-400">
                Craft multi-page books (up to 150 pages) that players can discover in the world, read in animated 3D spread, and buy in shops.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePreview}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 text-amber-400" />
              <span>Preview in Reader</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveBook} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Details & Pages Editor */}
            <div className="lg:col-span-2 space-y-5">
              {/* Basic Meta Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#09090b] p-4 rounded-xl border border-[#27272a]">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Book Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., The Marksmanship Lesson, Vol. I"
                    className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-2.5 rounded-lg text-sm focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Author / Scribe</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g., Master Zoaraym"
                    className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-2.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Subtitle / Chapter Header</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g., Trap, or Master Zoaraym's Tale"
                    className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-2.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Genre / Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-2.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                  >
                    <option value="History">History & Chronicles</option>
                    <option value="Arcane & Spells">Arcane & Spells</option>
                    <option value="Legend & Tale">Legend & Tale</option>
                    <option value="Bestiary">Bestiary & Wildlife</option>
                    <option value="Philosophy">Philosophy & Theology</option>
                    <option value="Poetry">Poetry & Song</option>
                    <option value="Diary & Letters">Diary & Letters</option>
                    <option value="Forbidden Lore">Forbidden Lore</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Market Shop Price (Gold GP)</label>
                  <div className="relative">
                    <Coins className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      value={costGold}
                      onChange={(e) => setCostGold(Number(e.target.value) || 1)}
                      className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 pl-9 pr-3 py-2.5 rounded-lg text-xs focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Open World Discovery Location (Where players can find it)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={locationFound}
                      onChange={(e) => setLocationFound(e.target.value)}
                      placeholder="e.g., Hidden bookshelf in the Sunken Vault ruins"
                      className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 pl-9 pr-3 py-2.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Pages & Scriptorium Workspace */}
              <div className="bg-[#09090b] p-4 rounded-xl border border-[#27272a] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-3">
                  <div className="flex items-center gap-2">
                    <Feather className="w-4 h-4 text-amber-400" />
                    <span className="font-semibold text-sm text-zinc-100">
                      Tome Folios & Pages ({pages.length} / 150 Max)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkPasteModal(true)}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-amber-300 font-mono flex items-center gap-1 border border-zinc-700 transition-colors"
                    >
                      <SplitSquareVertical className="w-3.5 h-3.5" />
                      <span>✨ Auto-Paginate Long Text</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAddPage}
                      disabled={pages.length >= 150}
                      className="px-2.5 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-xs text-amber-200 font-semibold flex items-center gap-1 border border-amber-500/50 transition-colors disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Page</span>
                    </button>
                  </div>
                </div>

                {/* Page Tabs Navigator */}
                <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-thin scrollbar-thumb-zinc-700">
                  {pages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePageIndex(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium shrink-0 transition-colors border ${
                        activePageIndex === idx
                          ? 'bg-amber-500 text-black border-amber-400 font-bold shadow'
                          : 'bg-[#18181b] text-zinc-400 border-[#27272a] hover:text-white hover:border-zinc-500'
                      }`}
                    >
                      Page {idx + 1}
                    </button>
                  ))}
                </div>

                {/* Current Page Content Editor */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-zinc-400 font-mono">
                    <span>Editing Page {activePageIndex + 1} of {pages.length}</span>
                    <div className="flex items-center gap-3">
                      <span>{currentPageText.split(/\s+/).filter(Boolean).length} words</span>
                      {pages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePage(activePageIndex)}
                          className="text-rose-400 hover:text-rose-300 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete Page</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    value={currentPageText}
                    onChange={(e) => handlePageTextChange(e.target.value)}
                    rows={12}
                    placeholder={`Write the manuscript text for Page ${activePageIndex + 1}...`}
                    className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-3.5 rounded-xl font-serif text-sm leading-relaxed focus:outline-none focus:border-amber-500 shadow-inner"
                  />
                </div>
              </div>
            </div>

            {/* Right 1 Col: Cover Studio & Live Preview */}
            <div className="space-y-5">
              {/* Cover Design Settings */}
              <div className="bg-[#09090b] p-4 rounded-xl border border-[#27272a] space-y-4">
                <div className="flex items-center gap-2 border-b border-[#27272a] pb-2">
                  <Palette className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold text-sm text-zinc-100">Cover & Binding Studio</span>
                </div>

                {/* Cover Image Upload vs Web URL Switcher */}
                <div className="space-y-2">
                  <label className="block text-xs font-mono uppercase text-zinc-400">
                    Book Cover Artwork
                  </label>

                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  {/* Tabs */}
                  <div className="flex rounded-lg bg-[#18181b] p-1 border border-[#27272a] gap-1">
                    <button
                      type="button"
                      onClick={() => setCoverSourceTab('upload')}
                      className={`flex-1 py-1.5 px-2 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        coverSourceTab === 'upload' ? 'bg-amber-600 text-zinc-950 shadow font-bold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverSourceTab('url')}
                      className={`flex-1 py-1.5 px-2 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        coverSourceTab === 'url' ? 'bg-amber-600 text-zinc-950 shadow font-bold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Web URL</span>
                    </button>
                  </div>

                  {coverSourceTab === 'upload' ? (
                    <div>
                      {!coverImage ? (
                        <div
                          onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
                          onDragLeave={() => setIsDraggingOver(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                            isDraggingOver
                              ? 'border-amber-400 bg-amber-500/10'
                              : 'border-[#3f3f46] hover:border-amber-500/60 bg-[#18181b] hover:bg-[#202024]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
                            <Upload className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-zinc-200">
                              Click to upload book cover or drag & drop
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              PNG, JPG, WEBP, or GIF &bull; Auto-scaled for crisp cover rendering
                            </p>
                          </div>
                          {isProcessingImage && (
                            <span className="text-xs text-amber-400 animate-pulse font-mono">
                              Optimizing artwork...
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={coverImage}
                              alt="Uploaded Cover"
                              className="w-12 h-14 object-cover rounded-lg border border-amber-500/50 shadow"
                            />
                            <div>
                              <span className="text-[11px] font-mono text-amber-400 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Custom Cover Loaded
                              </span>
                              <span className="text-xs text-zinc-300 font-medium truncate block max-w-[170px]">
                                {uploadFileName || 'Custom Artwork'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs border border-zinc-700 hover:text-white transition-colors cursor-pointer"
                              title="Upload another image"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCoverImage('');
                                setUploadFileName('');
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs border border-rose-800/60 hover:text-white transition-colors cursor-pointer"
                              title="Remove image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="relative">
                        <input
                          type="url"
                          value={coverImage}
                          onChange={(e) => setCoverImage(e.target.value)}
                          placeholder="https://... direct image link"
                          className="w-full bg-[#18181b] border border-[#27272a] text-zinc-100 p-2 pr-8 rounded-lg text-xs focus:outline-none focus:border-amber-500 font-mono"
                        />
                        {coverImage && (
                          <button
                            type="button"
                            onClick={() => setCoverImage('')}
                            className="absolute right-2 top-2.5 text-zinc-400 hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Presentation Mode Toggle when image is set */}
                  {coverImage && (
                    <div className="pt-1 space-y-1.5">
                      <label className="block text-[11px] font-mono uppercase text-zinc-400">
                        Cover Artwork Layout
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setCoverDisplayMode('wrap')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            coverDisplayMode === 'wrap'
                              ? 'bg-amber-600/20 border-amber-500 text-amber-200 font-bold'
                              : 'bg-[#18181b] border-[#27272a] text-zinc-400 hover:text-white'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Full Cover Art</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoverDisplayMode('frame')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            coverDisplayMode === 'frame'
                              ? 'bg-amber-600/20 border-amber-500 text-amber-200 font-bold'
                              : 'bg-[#18181b] border-[#27272a] text-zinc-400 hover:text-white'
                          }`}
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>Framed Inlay</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Leather & Texture Styling */}
                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">Leather & Binding Material</label>
                  <div className="grid grid-cols-2 gap-2">
                    {COVER_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setCoverStyle(style.id)}
                        className={`p-2 rounded-lg text-left text-xs font-medium border transition-all cursor-pointer ${
                          coverStyle === style.id
                            ? 'bg-zinc-800 text-white border-amber-500 shadow'
                            : 'bg-[#18181b] text-zinc-400 border-[#27272a] hover:border-zinc-600'
                        }`}
                      >
                        <div className="truncate">{style.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Heraldry Emblem */}
                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">Cover Heraldry Emblem</label>
                  <div className="flex flex-wrap gap-1.5">
                    {EMBLEMS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setCoverEmblem(em)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm border transition-all cursor-pointer ${
                          coverEmblem === em
                            ? 'bg-amber-500/20 border-amber-500 scale-110 shadow'
                            : 'bg-[#18181b] border-[#27272a] hover:border-zinc-500'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Cover Card Preview */}
              <div className="bg-[#09090b] p-4 rounded-xl border border-[#27272a] space-y-3">
                <span className="block text-xs font-mono uppercase text-zinc-400">Live Cover Preview</span>
                <div 
                  className={`w-full aspect-[3/4] rounded-xl p-5 bg-gradient-to-br ${activeStyleDef.bgGradient} border-2 ${activeStyleDef.borderClass} shadow-2xl flex flex-col justify-between text-center relative overflow-hidden transition-all duration-300`}
                >
                  {/* Full Cover Art Mode */}
                  {coverImage && coverDisplayMode === 'wrap' ? (
                    <div className="absolute inset-0 z-0">
                      <img src={coverImage} alt="Cover art" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/85"></div>
                      <div className="absolute top-0 bottom-0 left-0 w-4 bg-gradient-to-r from-black/80 to-transparent pointer-events-none"></div>
                      <div className="absolute inset-2 border border-amber-400/30 rounded-lg pointer-events-none"></div>
                    </div>
                  ) : (
                    /* Subtle Spine Emboss */
                    <div className="absolute top-0 bottom-0 left-0 w-4 bg-black/40 border-r border-white/10 pointer-events-none"></div>
                  )}

                  <div className="space-y-1 z-10">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-amber-400/90 font-semibold block drop-shadow">
                      {category}
                    </span>
                    <h4 className="font-serif font-bold text-base sm:text-lg text-amber-100 leading-tight line-clamp-3 drop-shadow-md">
                      {name || 'Book Title'}
                    </h4>
                    {subtitle && (
                      <p className="font-serif italic text-xs text-amber-200/80 line-clamp-2 drop-shadow">{subtitle}</p>
                    )}
                  </div>

                  <div className="my-auto py-2 z-10 flex flex-col items-center justify-center">
                    {coverImage && coverDisplayMode === 'frame' ? (
                      <img src={coverImage} alt="Cover art" className="w-20 h-24 rounded object-cover border-2 border-amber-500/70 shadow-2xl" />
                    ) : !coverImage ? (
                      <div className="w-16 h-16 rounded-full bg-black/50 border border-amber-500/50 flex items-center justify-center text-3xl shadow-lg">
                        {coverEmblem}
                      </div>
                    ) : null}
                  </div>

                  <div className="border-t border-amber-500/30 pt-2 z-10">
                    <span className="font-serif text-xs text-amber-200/90 italic block truncate drop-shadow">
                      {author ? `By ${author}` : 'Anonymous'}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-300 block mt-0.5 drop-shadow">
                      {pages.length} Pages &middot; {costGold} GP
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-[#27272a]">
            <span className="text-xs text-zinc-400 font-mono">
              Saved books are available in all Town Shops, Loot Chests, and Compendium.
            </span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-600/30 transition-all cursor-pointer active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Publish Book to World</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Bulk Text Auto-Paginator Modal */}
      {showBulkPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 max-w-xl w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2">
                <SplitSquareVertical className="w-5 h-5 text-amber-400" />
                <h3 className="font-semibold text-base text-white">Auto-Paginate Long Story or Manuscript</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPasteModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Paste your entire story, lore chapter, or treatise below. Our Scriptorium engine will automatically chunk and format it into balanced, readable parchment pages (~200 words each) up to 150 pages max!
            </p>

            <textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              rows={10}
              placeholder="Paste long manuscript text here..."
              className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 p-3 rounded-lg text-xs font-serif leading-relaxed focus:outline-none focus:border-amber-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkPasteModal(false)}
                className="px-3 py-1.5 rounded bg-zinc-800 text-zinc-300 text-xs hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAutoPaginate}
                disabled={!bulkText.trim()}
                className="px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Split Into Pages</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reader Test Preview Modal */}
      {previewBook && (
        <AnimatedBookReaderModal
          book={previewBook}
          onClose={() => setPreviewBook(null)}
        />
      )}
    </div>
  );
};
