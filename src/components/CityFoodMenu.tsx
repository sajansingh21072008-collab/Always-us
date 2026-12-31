import React, { useState } from 'react';
import { Utensils, X } from 'lucide-react';
import { CITY_FOOD_ITEMS, CityFoodItem, CityFoodPlace } from '../game/cityFood';

interface CityFoodMenuProps {
  place: CityFoodPlace;
  activeDishId: string | null;
  onOrderDish: (item: CityFoodItem) => void;
  onClose: () => void;
}

const PLACE_TITLE: Record<CityFoodPlace, string> = {
  restaurant: 'Rosewood Veg Menu',
  park: 'Park Chaat & Ice Cream',
  mall: '4F Mall Food Court',
};

export function CityFoodMenu({ place, activeDishId, onOrderDish, onClose }: CityFoodMenuProps) {
  const items = CITY_FOOD_ITEMS.filter((i) => i.place === place);
  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const [cat, setCat] = useState('All');

  const visible = cat === 'All' ? items : items.filter((i) => i.category === cat);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-[132px] left-1/2 -translate-x-1/2 z-40 w-[min(94vw,380px)] rounded-2xl bg-[#131922]/96 border border-white/16 shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-[#f5bf5b]" />
          <span className="font-display text-xs font-bold text-[#f7f3ed] tracking-wide">
            {PLACE_TITLE[place]}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Menu"
          className="p-1 rounded-lg hover:bg-white/10 text-[#c9c3b8] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1 px-3 py-2 overflow-x-auto no-scrollbar border-b border-white/8">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              cat === c
                ? 'bg-[#e8558c] text-white'
                : 'bg-white/7 text-[#cbc5ba] hover:bg-white/14'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Dish Grid */}
      <div className="grid grid-cols-2 gap-1.5 p-2.5 max-h-[34vh] overflow-y-auto no-scrollbar">
        {visible.map((item) => {
          const active = activeDishId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOrderDish(item)}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2a5c3c] border-[#6ee095]/65 text-white'
                  : 'bg-white/6 hover:bg-white/13 border-white/10 text-[#f3efe8]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                  style={{ backgroundColor: item.color }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold truncate">{item.name}</div>
                  <div className="text-[9.5px] text-[#b8c0cc]">{item.category}</div>
                </div>
              </div>
              <span className="text-[10px] font-bold text-[#f5ca72] shrink-0">{item.price}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
