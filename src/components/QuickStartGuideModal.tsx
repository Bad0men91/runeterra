import React from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  UserPlus,
  Map as MapIcon,
  BookOpen,
  Skull,
  Dices,
  Hammer,
  Crown,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';

interface QuickStartGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartWizard?: () => void;
}

export const QuickStartGuideModal: React.FC<QuickStartGuideModalProps> = ({
  isOpen,
  onClose,
  onStartWizard,
}) => {
  const { setActiveSection } = useCampaign();

  if (!isOpen) return null;

  const jumpTo = (section: string) => {
    setActiveSection(section);
    onClose();
  };

  const steps = [
    {
      num: '01',
      title: 'Create Your Runeterra Champion',
      desc: 'Open Characters and click New Character to launch the 6-step Guided Creator. Pick your Region, Ancestry, League Role, and Runes — or toggle Recommended Build to skip the math.',
      icon: UserPlus,
      accent: 'text-[#0ac8b9]',
      actionLabel: onStartWizard ? 'Launch Creator' : 'Go to Characters',
      onAction: () => {
        onClose();
        if (onStartWizard) {
          setActiveSection('characters');
          setTimeout(() => onStartWizard(), 60);
        } else {
          setActiveSection('characters');
        }
      },
    },
    {
      num: '02',
      title: 'Explore the World Map & Live Climate',
      desc: 'Open World Map (under Atlas) to travel between Piltover, Zaun, Freljord, Demacia, Noxus, Ionia, Shurima, and Bilgewater. Click the Date & Weather pill in the top bar to advance days or inspect regional forecasts.',
      icon: MapIcon,
      accent: 'text-[#c89b3c]',
      actionLabel: 'Open World Map',
      onAction: () => jumpTo('map'),
    },
    {
      num: '03',
      title: 'Look Up Gear, Spells & Rules',
      desc: 'Use Compendium in the top bar (or press Ctrl/Cmd+K for Quick Search) to browse iconic League items, magic traditions, races, classes, and quick tabletop rules.',
      icon: BookOpen,
      accent: 'text-emerald-400',
      actionLabel: 'Browse Compendium',
      onAction: () => jumpTo('equipment'),
    },
    {
      num: '04',
      title: 'Study Villains & Boss Encounters',
      desc: 'Visit the Villains tab to inspect 30 wicked League champions with full lore, powers, and tabletop stat blocks — or build custom homebrew antagonists.',
      icon: Skull,
      accent: 'text-red-400',
      actionLabel: 'Open Villains',
      onAction: () => jumpTo('villains'),
    },
    {
      num: '05',
      title: 'Roll 3D Dice, Downtime & DM Screen',
      desc: 'Tap the floating 3D Dice button in the bottom-right corner anytime to roll d20s or flip the fate coin. Use Downtime for the Tavern, Cooking, Hextech Workshop, and Party Vault. GMs can click the Lock icon (or tap the center emblem 3x) to open the DM Screen.',
      icon: Dices,
      accent: 'text-violet-400',
      actionLabel: 'Visit Tavern',
      onAction: () => jumpTo('tavern'),
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[90] bg-[#010a13]/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-start-title"
      onClick={onClose}
    >
      <div
        className="hextech-panel max-w-3xl w-full overflow-hidden shadow-[0_0_50px_rgba(1,10,19,0.95)] my-auto animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-[#785a28]/60 bg-gradient-to-r from-[#091428] via-[#0e203d] to-[#091428] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 hextech-chamfer bg-[#010a13] border border-[#0ac8b9]/70 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#0ac8b9]" />
            </div>
            <div className="min-w-0">
              <h2 id="quick-start-title" className="font-display font-bold text-lg sm:text-xl text-[#f0e6d2] tracking-wide">
                Quick Start · New Player Guide
              </h2>
              <p className="text-xs text-[#a0b0c8]">
                Everything you need to jump into Adventures in Runeterra in under a minute
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white transition-colors cursor-pointer"
            aria-label="Close Quick Start Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Guide Steps */}
        <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-3.5 rounded bg-[#091428]/80 border border-[#1e3550] hover:border-[#785a28] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded bg-[#010a13] border border-[#785a28]/50 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className={`w-4 h-4 ${step.accent}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-[10px] font-bold text-[#c89b3c] tabular-nums">
                        STEP {step.num}
                      </span>
                      <h3 className="font-display font-semibold text-sm text-[#f0e6d2]">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#a0b0c8] leading-relaxed mt-1">
                      {step.desc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={step.onAction}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-[#010a13] hover:bg-[#102642] border border-[#785a28]/70 hover:border-[#0ac8b9] text-[#f0e6d2] hover:text-[#0ac8b9] flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}

          {/* Quick Tip Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <div className="p-3 rounded bg-[#010a13]/90 border border-[#1e3550] flex items-start gap-2.5">
              <Hammer className="w-4 h-4 text-[#c89b3c] shrink-0 mt-0.5" />
              <div className="text-[11px] text-[#a0b0c8] leading-relaxed">
                <strong className="text-[#f0e6d2]">Cloud Sync Active:</strong> Every character edit, inventory grant, and campaign note syncs automatically with your entire party in real time.
              </div>
            </div>
            <div className="p-3 rounded bg-[#010a13]/90 border border-[#1e3550] flex items-start gap-2.5">
              <Crown className="w-4 h-4 text-[#0ac8b9] shrink-0 mt-0.5" />
              <div className="text-[11px] text-[#a0b0c8] leading-relaxed">
                <strong className="text-[#f0e6d2]">Settings &amp; Backups:</strong> Click the gear icon in the top-right bar to export/load JSON saves, switch High-Contrast mode, or read Patch Notes.
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="px-5 py-3 border-t border-[#785a28]/50 bg-[#010a13]/90 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#a0b0c8]">
            Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-[#091428] border border-[#1e3550] text-[#0ac8b9] font-mono text-[10px]">Ctrl+K</kbd> anytime to search spells, items, or lore.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="hextech-btn-gold px-5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Got It, Let&apos;s Play
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
