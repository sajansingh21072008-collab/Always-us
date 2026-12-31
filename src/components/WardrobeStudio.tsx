import React, { useState } from 'react';
import {
  Check,
  Heart,
  Lock,
  RotateCw,
  Shirt,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  BOTTOM_STYLE_LABELS,
  BOY_BOTTOM_STYLES,
  BOY_OUTFITS,
  BOY_TOP_STYLES,
  COUPLE_MATCH_PAIRS,
  GARMENT_SWATCHES,
  GIRL_BOTTOM_STYLES,
  GIRL_OUTFITS,
  GIRL_TOP_STYLES,
  OutfitCategory,
  OutfitConfig,
  TOP_STYLE_LABELS,
} from '../game/outfits';
import { HairStyle, PartnerAppearance } from '../game/types';

interface WardrobeStudioProps {
  activeSide: 'boy' | 'girl';
  player: PartnerAppearance;
  partner: PartnerAppearance;
  onSpin: (side: 'boy' | 'girl') => void;
  onClose: () => void;
  onUpdateOutfit: (who: 'player' | 'partner', next: OutfitConfig) => void;
  onUpdateAppearance: (who: 'player' | 'partner', patch: Partial<PartnerAppearance>) => void;
  onCoupleMatch: (boyPresetId: string, girlPresetId: string) => void;
}

const CATEGORIES: { id: OutfitCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ethnic', label: 'Ethnic' },
  { id: 'formal', label: 'Formal' },
  { id: 'party', label: 'Party' },
  { id: 'casual', label: 'Casual' },
  { id: 'pool', label: 'Pool' },
];

const HAIR_OPTIONS: HairStyle[] = ['long', 'wavy', 'halfup', 'ponytail', 'bob', 'bun', 'swept', 'short'];
const SKIN_SWATCHES = ['#f5d4bc', '#f0c7a4', '#e8b996', '#d69d75', '#b57b52', '#8a593a'];
const HAIR_SWATCHES = ['#2a1d19', '#3b2820', '#6e472b', '#b5844c', '#c95c48', '#3c4654'];

export const WardrobeStudio: React.FC<WardrobeStudioProps> = ({
  activeSide,
  player,
  partner,
  onSpin,
  onClose,
  onUpdateOutfit,
  onUpdateAppearance,
  onCoupleMatch,
}) => {
  const [tab, setTab] = useState<'presets' | 'mix' | 'style'>('presets');
  const [category, setCategory] = useState<OutfitCategory>('all');
  const [matchIdx, setMatchIdx] = useState(0);

  const isGirl = activeSide === 'girl';
  const who: 'player' | 'partner' = isGirl ? 'partner' : 'player';
  const app = isGirl ? partner : player;
  const outfit = app.outfit;

  const presets = (isGirl ? GIRL_OUTFITS : BOY_OUTFITS).filter(
    (p) => category === 'all' || p.category === category
  );
  const topStyles = isGirl ? GIRL_TOP_STYLES : BOY_TOP_STYLES;
  const bottomStyles = isGirl ? GIRL_BOTTOM_STYLES : BOY_BOTTOM_STYLES;

  const patchOutfit = (patch: Partial<OutfitConfig>) => {
    onUpdateOutfit(who, { ...outfit, ...patch, id: 'custom' });
  };

  const handleNextCoupleMatch = () => {
    const pair = COUPLE_MATCH_PAIRS[matchIdx % COUPLE_MATCH_PAIRS.length];
    onCoupleMatch(pair.boy, pair.girl);
    setMatchIdx((i) => i + 1);
  };

  const toggleExtras: { key: keyof OutfitConfig; label: string; girlOnly?: boolean }[] = [
    { key: 'hasBelt', label: 'Belt' },
    { key: 'hasTie', label: 'Necktie' },
    { key: 'hasWatch', label: 'Watch' },
    { key: 'hasChain', label: 'Chain' },
    { key: 'hasGlasses', label: 'Shades' },
    { key: 'hasEarrings', label: 'Earrings' },
    { key: 'hasBindi', label: 'Bindi' },
    { key: 'hasDupatta', label: 'Dupatta', girlOnly: true },
  ];

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed top-3.5 bottom-4 right-3.5 z-40 w-[min(92vw,338px)] flex flex-col rounded-2xl bg-[#12161e]/96 border border-white/14 shadow-2xl overflow-hidden"
    >
      {/* Top Luxury Header */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shirt className={`w-4 h-4 ${isGirl ? 'text-[#e89fb0]' : 'text-[#e5c273]'}`} />
            <span className="text-xs font-semibold text-[#f7f4ee]">
              {isGirl ? 'Hers Dressing Almira' : 'His Dressing Almira'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSpin(activeSide)}
              title="Turn Character"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/8 hover:bg-white/16 text-[10px] font-medium text-[#ede8e0] cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>Turn</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Almira"
              className="p-1 rounded-lg hover:bg-white/12 text-[#c9c3b8] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Strict Owner Lock Badge + Couple Match */}
        <div className="flex items-center gap-1.5">
          <div
            className={`flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10.5px] font-semibold ${
              isGirl
                ? 'bg-[#c95f78]/16 border-[#e3869c]/35 text-[#f9cbd6]'
                : 'bg-[#d9b25e]/16 border-[#e5c273]/35 text-[#f5dda4]'
            }`}
          >
            <Lock className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {isGirl ? `${partner.name}'s Almira · Girl Only` : `${player.name}'s Almira · Boy Only`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleNextCoupleMatch}
            title="Match Couple Outfits"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#c95f78]/20 hover:bg-[#c95f78]/35 border border-[#e3869c]/35 text-[10px] font-semibold text-[#f8c4d1] cursor-pointer shrink-0"
          >
            <Heart className="w-3 h-3 fill-[#f08aa3]/40" />
            <span>Match</span>
          </button>
        </div>

        {/* Studio Sub-tabs */}
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'presets', label: 'Outfits', icon: Sparkles },
              { id: 'mix', label: 'Mix & Match', icon: Shirt },
              { id: 'style', label: 'Style', icon: User },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#f4f1eb] text-[#15181e]'
                    : 'bg-white/6 text-[#b9b3a8] hover:bg-white/12 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 no-scrollbar">
        {tab === 'presets' && (
          <>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-medium shrink-0 transition-colors cursor-pointer ${
                    category === cat.id
                      ? isGirl
                        ? 'bg-[#c95f78] text-white'
                        : 'bg-[#d9b25e] text-[#14171c]'
                      : 'bg-white/6 text-[#bcb6ac] hover:bg-white/12'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {presets.map((p) => {
                const selected = outfit.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateOutfit(who, { ...p })}
                    className={`relative flex flex-col items-start gap-1.5 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? isGirl
                          ? 'bg-[#c95f78]/22 border-[#ea91a6]'
                          : 'bg-[#d9b25e]/20 border-[#e5c273]'
                        : 'bg-white/5 border-white/8 hover:bg-white/10'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <div className="flex items-center -space-x-1">
                        <span
                          className="w-4 h-4 rounded-full border border-white/30"
                          style={{ backgroundColor: p.topColor }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-white/30"
                          style={{ backgroundColor: p.bottomColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: p.accentColor }}
                        />
                      </div>
                      {selected && (
                        <Check
                          className={`w-3.5 h-3.5 ${isGirl ? 'text-[#f3a6b8]' : 'text-[#f0cc75]'}`}
                        />
                      )}
                    </div>
                    <div className="min-w-0 w-full">
                      <div className="text-[11px] font-semibold text-[#f5f2ec] truncate">
                        {p.label}
                      </div>
                      <div className="text-[9.5px] text-[#aba59a] truncate">{p.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'mix' && (
          <div className="flex flex-col gap-3">
            {/* Top Garment Picker */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#b5afa4]">Top Style</span>
              <div className="grid grid-cols-2 gap-1">
                {topStyles.map((ts) => (
                  <button
                    key={ts}
                    type="button"
                    onClick={() => patchOutfit({ topStyle: ts })}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-medium text-left truncate transition-colors cursor-pointer ${
                      outfit.topStyle === ts
                        ? isGirl
                          ? 'bg-[#c95f78] text-white'
                          : 'bg-[#d9b25e] text-[#14171c]'
                        : 'bg-white/6 text-[#d6d0c6] hover:bg-white/12'
                    }`}
                  >
                    {TOP_STYLE_LABELS[ts]}
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Garment Picker */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#b5afa4]">Bottom Style</span>
              <div className="grid grid-cols-2 gap-1">
                {bottomStyles.map((bs) => (
                  <button
                    key={bs}
                    type="button"
                    onClick={() => patchOutfit({ bottomStyle: bs })}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-medium text-left truncate transition-colors cursor-pointer ${
                      outfit.bottomStyle === bs
                        ? isGirl
                          ? 'bg-[#c95f78] text-white'
                          : 'bg-[#d9b25e] text-[#14171c]'
                        : 'bg-white/6 text-[#d6d0c6] hover:bg-white/12'
                    }`}
                  >
                    {BOTTOM_STYLE_LABELS[bs]}
                  </button>
                ))}
              </div>
            </div>

            <ColorGrid
              label="Top Color"
              value={outfit.topColor}
              onChange={(c) => patchOutfit({ topColor: c })}
            />
            <ColorGrid
              label="Bottom / Saree Color"
              value={outfit.bottomColor}
              onChange={(c) => patchOutfit({ bottomColor: c })}
            />
            <ColorGrid
              label="Zari / Accent / Tie"
              value={outfit.accentColor}
              onChange={(c) => patchOutfit({ accentColor: c, dupattaColor: c })}
            />
            <ColorGrid
              label="Shoes Color"
              value={outfit.shoeColor}
              onChange={(c) => patchOutfit({ shoeColor: c })}
            />
          </div>
        )}

        {tab === 'style' && (
          <div className="flex flex-col gap-3">
            {/* Accessories Toggle Chips */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#b5afa4]">Accessories</span>
              <div className="grid grid-cols-3 gap-1">
                {toggleExtras
                  .filter((e) => !e.girlOnly || isGirl)
                  .map((ex) => {
                    const on = Boolean(outfit[ex.key]);
                    return (
                      <button
                        key={ex.key}
                        type="button"
                        onClick={() => patchOutfit({ [ex.key]: !on })}
                        className={`py-1.5 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                          on
                            ? isGirl
                              ? 'bg-[#c95f78] text-white'
                              : 'bg-[#d9b25e] text-[#14171c]'
                            : 'bg-white/6 text-[#c7c1b6] hover:bg-white/12'
                        }`}
                      >
                        {ex.label}
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Name */}
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#b5afa4]">Name</span>
              <input
                type="text"
                maxLength={16}
                value={app.name}
                onChange={(e) => onUpdateAppearance(who, { name: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg bg-white/8 border border-white/12 text-xs text-white focus:outline-none focus:border-white/35"
              />
            </label>

            {/* Hair Style */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#b5afa4]">Hair Style</span>
              <div className="grid grid-cols-4 gap-1">
                {HAIR_OPTIONS.map((hs) => (
                  <button
                    key={hs}
                    type="button"
                    onClick={() => onUpdateAppearance(who, { hairStyle: hs })}
                    className={`py-1.5 rounded-lg text-[10px] capitalize transition-colors cursor-pointer ${
                      app.hairStyle === hs
                        ? 'bg-[#f4f1eb] text-[#15181e] font-semibold'
                        : 'bg-white/6 text-[#cbc6bd] hover:bg-white/12'
                    }`}
                  >
                    {hs}
                  </button>
                ))}
              </div>
            </div>

            <MiniSwatchRow
              label="Hair Color"
              colors={HAIR_SWATCHES}
              value={app.hair}
              onChange={(c) => onUpdateAppearance(who, { hair: c })}
            />
            <MiniSwatchRow
              label="Skin Tone"
              colors={SKIN_SWATCHES}
              value={app.skin}
              onChange={(c) => onUpdateAppearance(who, { skin: c })}
            />
          </div>
        )}
      </div>

      {/* Footer Done Bar */}
      <div className="px-3.5 py-2.5 border-t border-white/10 flex items-center justify-between gap-2">
        <span className="text-[10px] text-[#9d978c]">Saved automatically</span>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 rounded-lg bg-[#f4f1eb] hover:bg-white text-[11px] font-semibold text-[#15181e] cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

function ColorGrid({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-medium text-[#b5afa4]">{label}</span>
      <div className="grid grid-cols-8 gap-1">
        {GARMENT_SWATCHES.map((col) => (
          <button
            key={col}
            type="button"
            aria-label={`${label} ${col}`}
            onClick={() => onChange(col)}
            className={`w-full aspect-square rounded-md border-2 transition-transform cursor-pointer ${
              value.toLowerCase() === col.toLowerCase()
                ? 'border-white scale-110'
                : 'border-white/15 hover:scale-105'
            }`}
            style={{ backgroundColor: col }}
          />
        ))}
      </div>
    </div>
  );
}

function MiniSwatchRow({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-medium text-[#b5afa4]">{label}</span>
      <div className="flex items-center gap-1.5">
        {colors.map((col) => (
          <button
            key={col}
            type="button"
            aria-label={`${label} ${col}`}
            onClick={() => onChange(col)}
            className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
              value.toLowerCase() === col.toLowerCase()
                ? 'border-white scale-110'
                : 'border-white/20 hover:scale-105'
            }`}
            style={{ backgroundColor: col }}
          />
        ))}
      </div>
    </div>
  );
}
