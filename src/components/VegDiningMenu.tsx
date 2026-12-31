import React, { useMemo, useState } from 'react';
import { Check, Leaf, Search, UtensilsCrossed, X } from 'lucide-react';
import { VEG_CATEGORIES, VEG_DISHES, VegCategory } from '../game/vegMenu';

interface VegDiningMenuProps {
  activeDishId: string | null;
  isEating: boolean;
  onServeDish: (dishId: string) => void;
  onStopEating: () => void;
  onClose: () => void;
}

const SPICE_STYLES: Record<string, string> = {
  Mild: 'bg-[#3c7349]/35 text-[#b5f0c1]',
  Medium: 'bg-[#996b27]/35 text-[#fae0a5]',
  Rich: 'bg-[#993f2b]/35 text-[#f7bfb3]',
  Sweet: 'bg-[#8a4576]/35 text-[#f7c1e6]',
};

export const VegDiningMenu: React.FC<VegDiningMenuProps> = ({
  activeDishId,
  isEating,
  onServeDish,
  onStopEating,
  onClose,
}) => {
  const [category, setCategory] = useState<VegCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VEG_DISHES.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q);
    });
  }, [category, query]);

  const activeDish = VEG_DISHES.find((d) => d.id === activeDishId);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed top-3.5 bottom-[84px] right-3.5 z-40 w-[min(93vw,356px)] flex flex-col rounded-2xl bg-[#12161e]/96 border border-white/14 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-[#2f6f42]/35 border border-[#6bd186]/45">
              <Leaf className="w-3.5 h-3.5 text-[#7ee399]" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#f7f4ee] leading-tight">Pure Veg Dining Menu</div>
              <div className="text-[10px] text-[#9eb5a3]">24 fresh vegetarian dishes</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Veg Menu"
            className="p-1 rounded-lg hover:bg-white/12 text-[#c9c3b8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Currently eating banner */}
        {activeDish && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#275436]/45 border border-[#6bd186]/35">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm leading-none">{activeDish.emoji}</span>
              <span className="text-[11px] font-semibold text-[#e6faea] truncate">
                {isEating ? `Eating ${activeDish.name}` : activeDish.name}
              </span>
            </div>
            {isEating ? (
              <button
                type="button"
                onClick={onStopEating}
                className="px-2 py-0.5 rounded-lg bg-white/12 hover:bg-white/22 text-[10px] font-semibold text-white shrink-0 cursor-pointer"
              >
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onServeDish(activeDish.id)}
                className="px-2 py-0.5 rounded-lg bg-[#4e9c63] hover:bg-[#5eb375] text-[10px] font-semibold text-white shrink-0 cursor-pointer"
              >
                Eat
              </button>
            )}
          </div>
        )}

        {/* Search input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8c94a3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paneer, dosa, biryani, pizza..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/6 border border-white/10 text-[11px] text-[#f3efe8] placeholder:text-[#7e8796] outline-none focus:border-[#78d490]/60"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {VEG_CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4f9f65] text-white'
                    : 'bg-white/6 text-[#cdc7bc] hover:bg-white/12'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dish Cards Grid */}
      <div className="flex-1 overflow-y-auto p-2.5 grid grid-cols-1 gap-1.5">
        {filtered.map((dish) => {
          const selected = activeDishId === dish.id;
          return (
            <button
              key={dish.id}
              type="button"
              onClick={() => onServeDish(dish.id)}
              className={`group flex items-start gap-2.5 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#2a4a35]/55 border-[#76d891]/55'
                  : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/8'
              }`}
            >
              {/* Dish color + emoji thumbnail */}
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border border-white/15 shadow-inner"
                style={{ backgroundColor: dish.dishColor }}
              >
                {dish.emoji}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-semibold text-[#f5f2eb] truncate">
                    {dish.name}
                  </span>
                  {selected && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#4f9f65] text-[9px] font-semibold text-white shrink-0">
                      <Check className="w-2.5 h-2.5" />
                      {isEating ? 'Eating' : 'Served'}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#b4bac6] leading-snug line-clamp-1 mt-0.5">
                  {dish.desc}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold ${SPICE_STYLES[dish.spice]}`}>
                    {dish.spice}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-[#8be0a2]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6cd688]" />
                    Pure Veg
                  </span>
                  <span className="ml-auto inline-flex items-center gap-0.5 text-[9.5px] text-[#ded9d0] opacity-75 group-hover:opacity-100">
                    <UtensilsCrossed className="w-2.5 h-2.5" />
                    Serve
                  </span>
                </div>
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-8 text-center text-xs text-[#9ca3af]">
            No veg dishes match &ldquo;{query}&rdquo;
          </div>
        )}
      </div>
    </div>
  );
};
