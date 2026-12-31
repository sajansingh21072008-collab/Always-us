import React, { useEffect, useState } from 'react';
import {
  Bike,
  Building2,
  Car,
  ChevronDown,
  ChevronUp,
  Flower2,
  GraduationCap,
  Heart,
  Home,
  Layers,
  MapPin,
  MessageCircle,
  Navigation,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Trees,
  UserMinus,
  UserPlus,
  Utensils,
  Waves,
} from 'lucide-react';
import { CityFoodItem, CityFoodPlace } from '../game/cityFood';
import { ActiveVehicleHUD, CityPlaceHUD, CityPlaceId, VehicleId } from '../game/types';
import { CityFoodMenu } from './CityFoodMenu';

interface CityHUDProps {
  partnerName: string;
  partnerWithPlayer: boolean;
  activeVehicle: ActiveVehicleHUD | null;
  activeCitySitLabel: string | null;
  cityTalkLine: string | null;
  cityPlaces: CityPlaceHUD[];
  onGoPlace: (id: CityPlaceId) => void;
  onEnterVehicle: (id: VehicleId, withPartner?: boolean) => void;
  onExitVehicle: () => void;
  onDropPartner: () => void;
  onPickUpPartner: () => void;
  onHugPartner: () => void;
  onKissPartner: () => void;
  onTalkInCity: () => void;
  onStandUp: () => void;
  inMall: boolean;
  mallFloor: number;
  onSetMallFloor: (floor: 1 | 2 | 3 | 4) => void;
  activeCityFoodPlace: CityFoodPlace | null;
  activeCityDishId: string | null;
  cityFoodReaction: string | null;
  onOrderFood: (item: CityFoodItem) => void;
}

const RIDES: { id: VehicleId; label: string; kind: 'car' | 'bike' | 'cycle'; accent: string }[] = [
  { id: 'lambo', label: 'Lambo', kind: 'car', accent: 'text-[#f3ca78]' },
  { id: 'thar', label: 'Thar', kind: 'car', accent: 'text-[#f08383]' },
  { id: 'bmw', label: 'BMW', kind: 'car', accent: 'text-[#7db3f5]' },
  { id: 'police', label: 'Police', kind: 'car', accent: 'text-[#66b2ff]' },
  { id: 'bike', label: 'Bike', kind: 'bike', accent: 'text-[#ff7084]' },
  { id: 'cycle', label: 'Cycle', kind: 'cycle', accent: 'text-[#67d8c9]' },
];

const PLACE_ICON: Record<CityPlaceId, React.ComponentType<{ className?: string }>> = {
  hub: Building2,
  park: Flower2,
  pool: Waves,
  restaurant: Utensils,
  market: Store,
  homes: Home,
  mall: ShoppingBag,
  skytower: Building2,
  school: GraduationCap,
  police: Shield,
  bridge: Navigation,
};

export function CityHUD({
  partnerName,
  partnerWithPlayer,
  activeVehicle,
  activeCitySitLabel,
  cityTalkLine,
  cityPlaces,
  onGoPlace,
  onEnterVehicle,
  onExitVehicle,
  onDropPartner,
  onPickUpPartner,
  onHugPartner,
  onKissPartner,
  onTalkInCity,
  onStandUp,
  inMall,
  mallFloor,
  onSetMallFloor,
  activeCityFoodPlace,
  activeCityDishId,
  cityFoodReaction,
  onOrderFood,
}: CityHUDProps) {
  const [placesOpen, setPlacesOpen] = useState(false);
  const [ridesOpen, setRidesOpen] = useState(false);
  const [soloPref, setSoloPref] = useState(false);
  const [foodMenuOpen, setFoodMenuOpen] = useState(false);

  useEffect(() => {
    if (activeCityFoodPlace) {
      setFoodMenuOpen(true);
    } else {
      setFoodMenuOpen(false);
    }
  }, [activeCityFoodPlace]);

  return (
    <>
      {/* Clean Top-Right Compact Controls ONLY — ZERO location box, ZERO minimap on top-left! */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-[98px] right-3.5 z-30 flex flex-col items-end gap-1.5"
      >
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => {
              setRidesOpen(false);
              setPlacesOpen((v) => !v);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium shadow-lg transition-colors cursor-pointer ${
              placesOpen
                ? 'bg-[#f4f1eb] border-white text-[#15181e]'
                : 'bg-[#14181f]/88 border-white/14 text-[#f2eee7] hover:bg-[#1f2631]'
            }`}
          >
            <Trees className="w-3.5 h-3.5 text-[#f79bc0]" />
            <span>Places</span>
            {placesOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {placesOpen && (
            <div className="w-[178px] p-1.5 rounded-xl bg-[#14181f]/95 border border-white/14 shadow-2xl grid grid-cols-1 gap-0.5">
              {cityPlaces.map((pl) => {
                const Icon = PLACE_ICON[pl.id] ?? MapPin;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      onGoPlace(pl.id);
                      setPlacesOpen(false);
                    }}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/12 text-[11px] font-medium text-[#eee9e0] text-left cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#f3ca78] shrink-0" />
                    <span>{pl.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setPlacesOpen(false);
              setRidesOpen((v) => !v);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium shadow-lg transition-colors cursor-pointer ${
              ridesOpen
                ? 'bg-[#f3ca78] border-[#fae0a8] text-[#15181e]'
                : 'bg-[#14181f]/88 border-white/14 text-[#f2eee7] hover:bg-[#1f2631]'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Rides</span>
            {ridesOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {ridesOpen && (
            <div className="w-[196px] p-2 rounded-xl bg-[#14181f]/95 border border-white/14 shadow-2xl flex flex-col gap-1.5">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/6">
                <button
                  type="button"
                  onClick={() => setSoloPref(false)}
                  className={`flex-1 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                    !soloPref ? 'bg-[#c95f78] text-white' : 'text-[#c9c3b8]'
                  }`}
                >
                  With {partnerName}
                </button>
                <button
                  type="button"
                  onClick={() => setSoloPref(true)}
                  className={`flex-1 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                    soloPref ? 'bg-[#f4f1eb] text-[#15181e]' : 'text-[#c9c3b8]'
                  }`}
                >
                  Ride Solo
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {RIDES.map((r) => {
                  const isAct = activeVehicle?.id === r.id;
                  const Icon = r.kind === 'car' ? Car : Bike;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onEnterVehicle(r.id, !soloPref);
                        setRidesOpen(false);
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        isAct
                          ? 'bg-[#f4f1eb] text-[#15181e]'
                          : 'bg-white/7 hover:bg-white/14 text-[#f0ebe2]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isAct ? 'text-[#15181e]' : r.accent}`} />
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct Hug & Kiss Partner Buttons (work anywhere in Park, Mall, Restaurant or Street!) */}
          <button
            type="button"
            onClick={() => {
              setPlacesOpen(false);
              setRidesOpen(false);
              onHugPartner();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#d6457e]/90 hover:bg-[#e4538d] border border-[#ffb3d1]/50 text-[11px] font-semibold text-white shadow-lg transition-colors cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-white/30" />
            <span>Hug</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlacesOpen(false);
              setRidesOpen(false);
              onKissPartner();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#b83f8a]/90 hover:bg-[#ca4f9b] border border-[#f8b3e2]/50 text-[11px] font-semibold text-white shadow-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Kiss</span>
          </button>

          {/* Drop / Pick Up Partner Button (Zero location text!) */}
          <button
            type="button"
            onClick={() => (partnerWithPlayer ? onDropPartner() : onPickUpPartner())}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold shadow-lg transition-colors cursor-pointer ${
              partnerWithPlayer
                ? 'bg-[#14181f]/88 border-white/14 hover:bg-[#1f2631] text-[#f7c8d4]'
                : 'bg-[#2c8a5e] border-[#7fe0b2]/45 hover:bg-[#36a16f] text-white'
            }`}
          >
            {partnerWithPlayer ? (
              <>
                <UserMinus className="w-3.5 h-3.5" />
                <span>Drop</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>Pick Up</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sleek 4-Floor Mall Lift Switcher (shown only when inside City Mall!) */}
      {inMall && !activeVehicle && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-[56px] left-3.5 z-30 flex items-center gap-1 p-1 rounded-xl bg-[#14181f]/92 border border-white/15 shadow-2xl"
        >
          <Layers className="w-3.5 h-3.5 text-[#f79bc0] ml-1 mr-0.5 shrink-0" />
          {([
            { f: 1, label: '1F', hint: 'Atrium' },
            { f: 2, label: '2F', hint: 'Dress' },
            { f: 3, label: '3F', hint: 'Toys' },
            { f: 4, label: '4F', hint: 'Food' },
          ] as const).map((item) => {
            const active = mallFloor === item.f;
            return (
              <button
                key={item.f}
                type="button"
                title={item.hint}
                onClick={() => onSetMallFloor(item.f)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e8558c] text-white'
                    : 'bg-white/6 hover:bg-white/14 text-[#e0dad0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Standalone Toast for Water Fountain / Washroom when walking inside Mall */}
      {cityFoodReaction && !activeCitySitLabel && !activeVehicle && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[132px] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-2xl bg-[#16272f]/95 border border-[#6be0ff]/45 text-xs font-medium text-[#e6f9ff] shadow-xl max-w-[90vw] text-center"
        >
          {cityFoodReaction}
        </div>
      )}

      {/* Bottom Active City Vehicle Speedometer + Drop/Pick Up Partner + Exit */}
      {activeVehicle && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full bg-[#14181f]/94 border border-white/16 shadow-2xl whitespace-nowrap"
        >
          {activeVehicle.kind === 'car' ? (
            <Car className="w-4 h-4 text-[#f3ca78]" />
          ) : (
            <Bike className="w-4 h-4 text-[#ff7c94]" />
          )}
          <span className="text-[11px] font-semibold text-[#f7f4ee]">{activeVehicle.label}</span>
          <span className="w-px h-3.5 bg-white/15" />
          <span className="text-[11px] tabular-nums font-medium text-[#f3ca78] min-w-[54px] text-center">
            {activeVehicle.speedKmh} km/h
          </span>
          <button
            type="button"
            onClick={() => (activeVehicle.withPartner ? onDropPartner() : onPickUpPartner())}
            className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
              activeVehicle.withPartner
                ? 'bg-white/12 hover:bg-white/20 text-[#f7c8d4]'
                : 'bg-[#3b8a62] hover:bg-[#49a376] text-white'
            }`}
          >
            {activeVehicle.withPartner ? `Drop ${partnerName}` : `Pick Up ${partnerName}`}
          </button>
          <button
            type="button"
            onClick={onExitVehicle}
            className="px-2.5 py-1 rounded-full bg-[#c95f78] hover:bg-[#da6e87] text-[10px] font-semibold text-white transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}

      {/* Bottom City / Park / Restaurant / Mall Sit, Food Order, Talk, Hug & Kiss Bar */}
      {activeCitySitLabel && !activeVehicle && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 max-w-[96vw]"
        >
          {cityFoodReaction && (
            <div className="px-3.5 py-1.5 rounded-2xl bg-[#19281f]/95 border border-[#72d98e]/45 text-xs font-medium text-[#edfcf1] shadow-xl max-w-[90vw] text-center">
              {cityFoodReaction}
            </div>
          )}
          {cityTalkLine && !cityFoodReaction && (
            <div className="px-3.5 py-1.5 rounded-2xl bg-[#181c26]/95 border border-[#e59eb2]/45 text-xs font-medium text-[#fcf5f7] shadow-xl max-w-[88vw] text-center">
              {cityTalkLine}
            </div>
          )}
          <div className="flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-[#14181f]/95 border border-white/16 shadow-2xl whitespace-nowrap">
            <Flower2 className="w-3.5 h-3.5 text-[#f79bc0]" />
            <span className="text-[11px] font-semibold text-[#f7f4ee] hidden sm:inline">
              {activeCitySitLabel}
            </span>
            <span className="w-px h-3.5 bg-white/15 mx-0.5 hidden sm:inline-block" />
            {activeCityFoodPlace && (
              <button
                type="button"
                onClick={() => setFoodMenuOpen((v) => !v)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  foodMenuOpen
                    ? 'bg-[#4f9f65] text-white'
                    : 'bg-[#2c5c3a] hover:bg-[#3a754b] text-[#d9fae1]'
                }`}
              >
                <Utensils className="w-3 h-3" />
                <span>{foodMenuOpen ? 'Hide' : 'Eat'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTalkInCity}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#c95f78] hover:bg-[#dc6e88] text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3 h-3" />
              <span>Talk</span>
            </button>
            <button
              type="button"
              onClick={onHugPartner}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e04884] hover:bg-[#ef5b95] text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              <Heart className="w-3 h-3 fill-white/30" />
              <span>Hug</span>
            </button>
            <button
              type="button"
              onClick={onKissPartner}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#b83f8a] hover:bg-[#ca4f9b] text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Kiss</span>
            </button>
            <button
              type="button"
              onClick={onStandUp}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-medium text-[#ece6dc] transition-colors cursor-pointer"
            >
              Stand
            </button>
          </div>
        </div>
      )}

      {/* Restaurant / Park Shops / 4F Mall Food Court Veg Menu Drawer */}
      {activeCitySitLabel && activeCityFoodPlace && foodMenuOpen && !activeVehicle && (
        <CityFoodMenu
          place={activeCityFoodPlace}
          activeDishId={activeCityDishId}
          onOrderDish={onOrderFood}
          onClose={() => setFoodMenuOpen(false)}
        />
      )}
    </>
  );
}
