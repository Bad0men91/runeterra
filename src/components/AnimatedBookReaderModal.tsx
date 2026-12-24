import React, { useState, useEffect, useCallback, useRef } from 'react';
import { WorldBook } from '../types';
import { X } from 'lucide-react';

interface AnimatedBookReaderModalProps {
  book: WorldBook;
  onClose: () => void;
  initialPage?: number;
}

// Synthesize a gentle parchment paper rustle sound using the Web Audio API
const playParchmentTurnSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // Create white noise buffer for realistic paper friction
    const bufferSize = ctx.sampleRate * 0.18; // 180ms
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.05));
    }
    
    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = buffer;

    // Filter to paper scrape band
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    // Gain envelope
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.03);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.17);

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    whiteNoise.start();
    whiteNoise.stop(ctx.currentTime + 0.18);
  } catch (e) {
    // Audio context may be blocked by autoplay policies
  }
};

// Intelligently paginate raw text into readable parchment pages (approx 140-160 words per page)
export const paginateBookContent = (content: string, maxPages = 150): string[] => {
  if (!content || !content.trim()) return ['The pages of this tome are currently blank.'];

  // If content already contains explicit page breaks (e.g. ---PAGE--- or \f)
  if (content.includes('---PAGE---')) {
    return content.split('---PAGE---').map(p => p.trim()).filter(Boolean).slice(0, maxPages);
  }

  const paragraphs = content.split(/\n\s*\n/);
  const pages: string[] = [];
  let currentPage = '';
  let wordCount = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    const pWords = trimmed.split(/\s+/).length;

    // If a single paragraph is enormous, break by sentences
    if (pWords > 160) {
      const sentences = trimmed.match(/[^.!?]+[.!?]+(\s|$)/g) || [trimmed];
      for (const sent of sentences) {
        const sWords = sent.split(/\s+/).length;
        if (wordCount + sWords > 150 && currentPage.trim()) {
          pages.push(currentPage.trim());
          if (pages.length >= maxPages) return pages;
          currentPage = sent;
          wordCount = sWords;
        } else {
          currentPage += (currentPage ? ' ' : '') + sent;
          wordCount += sWords;
        }
      }
      continue;
    }

    if (wordCount + pWords > 150 && currentPage.trim()) {
      pages.push(currentPage.trim());
      if (pages.length >= maxPages) return pages;
      currentPage = trimmed;
      wordCount = pWords;
    } else {
      currentPage += (currentPage ? '\n\n' : '') + trimmed;
      wordCount += pWords;
    }
  }

  if (currentPage.trim()) {
    pages.push(currentPage.trim());
  }

  return pages.length > 0 ? pages.slice(0, maxPages) : ['The pages of this tome are currently blank.'];
};

export const AnimatedBookReaderModal: React.FC<AnimatedBookReaderModalProps> = ({
  book,
  onClose,
  initialPage = 0,
}) => {
  // Determine pages: either explicit array or auto-paginated content
  const pages = React.useMemo(() => {
    if (book.pages && Array.isArray(book.pages) && book.pages.length > 0) {
      return book.pages.slice(0, 150);
    }
    return paginateBookContent(book.content, 150);
  }, [book.pages, book.content]);

  // Current page index (0-indexed; on desktop, spread shows [page, page+1])
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Detect mobile viewport
  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const totalPages = pages.length;

  // Turn page actions
  const handleNextPage = useCallback(() => {
    if (isFlipping) return;
    const step = isMobile ? 1 : 2;
    if (currentPage + (isMobile ? 1 : 2) < totalPages || (isMobile && currentPage + 1 < totalPages)) {
      setIsFlipping(true);
      setFlipDirection('next');
      playParchmentTurnSound();
      setTimeout(() => {
        setCurrentPage((prev) => Math.min(totalPages - 1, prev + step));
        setIsFlipping(false);
        setFlipDirection(null);
      }, 350);
    }
  }, [currentPage, totalPages, isFlipping, isMobile]);

  const handlePrevPage = useCallback(() => {
    if (isFlipping) return;
    const step = isMobile ? 1 : 2;
    if (currentPage > 0) {
      setIsFlipping(true);
      setFlipDirection('prev');
      playParchmentTurnSound();
      setTimeout(() => {
        setCurrentPage((prev) => Math.max(0, prev - step));
        setIsFlipping(false);
        setFlipDirection(null);
      }, 350);
    }
  }, [currentPage, isFlipping, isMobile]);

  // Keyboard navigation: ArrowLeft, ArrowRight, Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNextPage, handlePrevPage, onClose]);

  // Touch swipe support for mobile
  const touchStartX = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    if (diff > 45) {
      handleNextPage(); // Swiped left -> Next
    } else if (diff < -45) {
      handlePrevPage(); // Swiped right -> Prev
    }
  };

  // Content for left and right pages
  const leftPageNum = currentPage + 1;
  const rightPageNum = currentPage + 2;
  const leftPageContent = pages[currentPage] || '';
  const rightPageContent = (!isMobile && currentPage + 1 < totalPages) ? pages[currentPage + 1] : '';

  const canGoPrev = currentPage > 0;
  const canGoNext = isMobile ? currentPage + 1 < totalPages : currentPage + 2 < totalPages;

  // Clean author name so "By" is not duplicated if already included
  const cleanAuthor = book.author ? book.author.replace(/^by\s+/i, '').trim() : '';

  // Leather binding frame styling based on book cover style
  const getCoverFrameBorder = () => {
    switch (book.coverStyle) {
      case 'dragonhide':
        return 'border-[#7f1d1d] shadow-[0_20px_60px_rgba(127,29,29,0.35)]';
      case 'arcane':
        return 'border-[#3b82f6] shadow-[0_20px_60px_rgba(59,130,246,0.35)]';
      case 'ironbound':
        return 'border-[#52525b] shadow-[0_20px_60px_rgba(82,82,91,0.35)]';
      case 'velvet':
        return 'border-[#065f46] shadow-[0_20px_60px_rgba(6,95,70,0.35)]';
      case 'bone':
        return 'border-[#e2e8f0] shadow-[0_20px_60px_rgba(226,232,240,0.25)]';
      case 'ancient':
        return 'border-[#78350f] shadow-[0_20px_60px_rgba(120,53,15,0.4)]';
      default:
        return 'border-[#5c2416] shadow-[0_25px_70px_rgba(30,15,10,0.7)]';
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-black/95 backdrop-blur-md select-none p-2 sm:p-4 flex flex-col items-center justify-center animate-fade-in"
      onClick={(e) => {
        // Clicking backdrop closes the book
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Outer Leather Book Frame (Morrowind Authentic Tome Exterior) */}
      <div 
        className={`relative w-full max-w-4xl h-[86vh] max-h-[490px] sm:max-h-[510px] min-h-[320px] rounded-xl sm:rounded-2xl p-2 sm:p-3 bg-gradient-to-b from-[#2e130c] via-[#1c0c07] to-[#120704] border-4 ${getCoverFrameBorder()} flex flex-col justify-between overflow-hidden shadow-2xl transition-all duration-300 my-auto`}
        style={{
          boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 25px 80px rgba(0,0,0,0.95)'
        }}
      >
        {/* Leather Ribbing & Corner Metal Hinges */}
        <div className="absolute top-1 left-1 w-6 h-6 border-t-2 border-l-2 border-amber-700/60 pointer-events-none rounded-tl"></div>
        <div className="absolute top-1 right-1 w-6 h-6 border-t-2 border-r-2 border-amber-700/60 pointer-events-none rounded-tr"></div>
        <div className="absolute bottom-1 left-1 w-6 h-6 border-b-2 border-l-2 border-amber-700/60 pointer-events-none rounded-bl"></div>
        <div className="absolute bottom-1 right-1 w-6 h-6 border-b-2 border-r-2 border-amber-700/60 pointer-events-none rounded-br"></div>

        {/* Subtle Top-Right Quick Exit Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 z-30 p-1 text-amber-200/50 hover:text-amber-100 hover:bg-black/40 rounded transition-colors cursor-pointer"
          title="Close Book (Esc)"
          aria-label="Close Book"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Parchment Open Book Foliage Spread (Clean seam between pages, no dark spine overlay) */}
        <div 
          className="relative flex-1 min-h-0 w-full flex flex-col sm:flex-row rounded-lg overflow-hidden border border-[#8b6538]/60 bg-[#eedcb3] shadow-inner"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, #f4e9c8 0%, #ecd9ae 85%, #dfc38d 100%)`,
          }}
        >
          {/* Subtle Vintage Page Aging Grain & Vignette */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-amber-950/10 via-transparent to-amber-950/20 mix-blend-multiply z-10"></div>

          {/* ======================================================== */}
          {/* LEFT PAGE (Odd Number on desktop, or single page on mobile) */}
          {/* ======================================================== */}
          <div 
            className={`w-full sm:w-1/2 sm:max-w-[50%] min-w-0 flex-1 min-h-0 flex flex-col justify-between p-3 sm:py-3.5 sm:pl-6 sm:pr-4 relative z-10 cursor-default transition-opacity duration-300 ${
              isFlipping && flipDirection === 'prev' ? 'opacity-40 -translate-x-1' : 'opacity-100'
            }`}
            onClick={(e) => {
              // Clicking left page turns back if not clicking a link/button
              if ((e.target as HTMLElement).tagName !== 'BUTTON' && canGoPrev) {
                handlePrevPage();
              }
            }}
          >
            {/* Left Top Header: Book Title / Chapter Title */}
            <div className="w-full min-w-0 text-center pb-1 border-b border-[#a8824a]/30 shrink-0">
              <h3 className="w-full min-w-0 font-serif italic text-xs sm:text-sm font-semibold tracking-wide text-[#3d2415] truncate block px-2">
                {book.chapterTitle || book.name}
              </h3>
            </div>

            {/* Left Page Body Content */}
            <div className="w-full min-w-0 flex-1 min-h-0 my-1 overflow-y-auto scrollbar-thin scrollbar-thumb-amber-900/30 pr-2">
              {/* Decorative Chapter Heading on First Page */}
              {leftPageNum === 1 && (
                <div className="text-center mb-1.5 shrink-0">
                  {book.coverImage && (
                    <div className="mb-1 flex justify-center">
                      <img
                        src={book.coverImage}
                        alt="Book Frontispiece"
                        className="max-h-12 max-w-16 sm:max-h-14 sm:max-w-20 rounded object-cover border border-[#8b5a2b]/60 shadow-sm"
                      />
                    </div>
                  )}
                  <h2 className="font-serif font-bold text-sm sm:text-base text-[#241308] tracking-wide break-words">
                    {book.chapterTitle || book.subtitle || 'Chapter I'}
                  </h2>
                  <div className="w-10 h-px bg-[#8b5a2b]/40 mx-auto my-0.5"></div>
                </div>
              )}

              <div className="font-serif text-xs sm:text-[13px] leading-relaxed text-[#24150b] whitespace-pre-line text-left break-words selection:bg-amber-900/30 selection:text-amber-100">
                {leftPageContent}
              </div>
            </div>

            {/* Left Page Bottom Navigation (Prev on Left, Page Number in Center) */}
            <div className="w-full min-w-0 pt-1.5 pb-0.5 border-t border-[#a8824a]/30 flex items-center justify-between text-xs font-serif text-[#3d2415] shrink-0">
              {/* Prev Button - Always visible, styled disabled when at beginning */}
              <div className="w-16 text-left shrink-0">
                {canGoPrev ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevPage();
                    }}
                    className="font-serif font-bold text-[#3d2415] hover:text-[#8b2518] hover:underline cursor-pointer transition-colors active:scale-95"
                  >
                    Prev
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="font-serif font-bold text-[#8b6538]/30 cursor-not-allowed select-none"
                  >
                    Prev
                  </button>
                )}
              </div>

              {/* Page Number */}
              <div className="font-serif font-semibold text-center text-[#4a2e1b] tracking-wider truncate px-1">
                {leftPageNum}
              </div>

              {/* On mobile only: Show Next and Close on single page */}
              {isMobile ? (
                <div className="flex items-center gap-3 w-28 justify-end shrink-0">
                  {canGoNext ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextPage();
                      }}
                      className="font-serif font-bold text-[#3d2415] hover:text-[#8b2518] hover:underline cursor-pointer transition-colors active:scale-95"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="font-serif font-bold text-[#8b6538]/30 cursor-not-allowed select-none"
                    >
                      Next
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                    className="font-serif font-bold text-[#8b2518] hover:underline cursor-pointer transition-colors active:scale-95"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <div className="w-16 shrink-0"></div>
              )}
            </div>
          </div>

          {/* ======================================================== */}
          {/* RIGHT PAGE (Even Number on desktop) */}
          {/* ======================================================== */}
          {!isMobile && (
            <div 
              className={`w-full sm:w-1/2 sm:max-w-[50%] min-w-0 flex-1 min-h-0 flex flex-col justify-between p-3 sm:py-3.5 sm:pl-4 sm:pr-6 relative z-10 cursor-default border-t sm:border-t-0 sm:border-l border-[#8b6538]/30 transition-opacity duration-300 ${
                isFlipping && flipDirection === 'next' ? 'opacity-40 translate-x-1' : 'opacity-100'
              }`}
              onClick={(e) => {
                // Clicking right page turns next if not clicking a link/button
                if ((e.target as HTMLElement).tagName !== 'BUTTON' && canGoNext) {
                  handleNextPage();
                }
              }}
            >
              {/* Right Top Header: Author / Subtitle */}
              <div className="w-full min-w-0 text-center pb-1 border-b border-[#a8824a]/30 shrink-0">
                <h3 className="w-full min-w-0 font-serif italic text-xs sm:text-sm font-semibold tracking-wide text-[#3d2415] truncate block px-2">
                  {cleanAuthor ? `By ${cleanAuthor}` : book.subtitle || book.name}
                </h3>
              </div>

              {/* Right Page Body Content */}
              <div className="w-full min-w-0 flex-1 min-h-0 my-1 overflow-y-auto scrollbar-thin scrollbar-thumb-amber-900/30 pr-2">
                {rightPageContent ? (
                  <div className="font-serif text-xs sm:text-[13px] leading-relaxed text-[#24150b] whitespace-pre-line text-left break-words selection:bg-amber-900/30 selection:text-amber-100">
                    {rightPageContent}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center italic text-[#705238] font-serif text-sm">
                    {currentPage + 1 >= totalPages ? '— End of Volume —' : ''}
                  </div>
                )}
              </div>

              {/* Right Page Bottom Navigation: Next on Left, Page Number in Center, Close on Right */}
              <div className="w-full min-w-0 pt-1.5 pb-0.5 border-t border-[#a8824a]/30 flex items-center justify-between text-xs font-serif text-[#3d2415] shrink-0">
                {/* Next Button on left of right page (Always visible, styled disabled on last page) */}
                <div className="w-16 text-left shrink-0">
                  {canGoNext ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextPage();
                      }}
                      className="font-serif font-bold text-[#3d2415] hover:text-[#8b2518] hover:underline cursor-pointer transition-colors active:scale-95"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="font-serif font-bold text-[#8b6538]/30 cursor-not-allowed select-none"
                    >
                      Next
                    </button>
                  )}
                </div>

                {/* Page Number */}
                <div className="font-serif font-semibold text-center text-[#4a2e1b] tracking-wider truncate px-1">
                  {rightPageContent ? rightPageNum : ''}
                </div>

                {/* Close Button on Right (Matching Morrowind layout) */}
                <div className="w-16 text-right shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                    className="font-serif font-bold text-[#8b2518] hover:text-[#5c130a] hover:underline cursor-pointer transition-colors active:scale-95"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
