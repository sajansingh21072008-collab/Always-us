import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Armchair,
  ArrowUp,
  BedDouble,
  Box,
  Camera,
  Car,
  ChefHat,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coffee,
  Crown,
  Disc,
  DoorClosed,
  DoorOpen,
  Eye,
  Flame,
  Flower2,
  Frown,
  Gem,
  Hammer,
  Hand,
  Handshake,
  Heart,
  HeartHandshake,
  Home,
  Lamp,
  Laugh,
  LayoutGrid,
  MessageCircle,
  Mic,
  Moon,
  MoonStar,
  Music,
  Palette,
  PartyPopper,
  PersonStanding,
  RefreshCw,
  Send,
  Settings,
  Shield,
  Shirt,
  Smile,
  SmilePlus,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  ThumbsUp,
  Trash2,
  Trees,
  Tv,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { CityHUD } from './components/CityHUD';
import { ModeHomePage } from './components/ModeHomePage';
import { VegDiningMenu } from './components/VegDiningMenu';
import { WardrobeStudio } from './components/WardrobeStudio';
import { HearthblockEngine } from './game/engine';
import {
  BOY_OUTFITS,
  DEFAULT_BOY_OUTFIT,
  DEFAULT_GIRL_OUTFIT,
  GIRL_OUTFITS,
  OutfitConfig,
} from './game/outfits';
import {
  BUILD_BLOCK_META,
  BuildBlockType,
  CameraMode,
  DEFAULT_PARTNER_APPEARANCE,
  DEFAULT_PLAYER_APPEARANCE,
  EmoteType,
  GameHUDState,
  HairStyle,
  PartnerAppearance,
  TimePreset,
} from './game/types';

type EmoteCategory = 'all' | 'love' | 'mood' | 'social' | 'fun' | 'sleep';

interface EmoteDef {
  id: Exclude<EmoteType, 'none'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  category: Exclude<EmoteCategory, 'all'>;
  accent?: 'rose' | 'amber';
}

const EMOTE_CATEGORIES: { id: EmoteCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'love', label: 'Love' },
  { id: 'mood', label: 'Mood' },
  { id: 'social', label: 'Social' },
  { id: 'fun', label: 'Fun' },
  { id: 'sleep', label: 'Sleep' },
];

const ALL_EMOTES: EmoteDef[] = [
  { id: 'hug', label: 'Hug', icon: Heart, category: 'love', accent: 'rose' },
  { id: 'sidehug', label: 'Side Hug', icon: HeartHandshake, category: 'love', accent: 'rose' },
  { id: 'kiss', label: 'Kiss', icon: Sparkles, category: 'love', accent: 'rose' },
  { id: 'foreheadkiss', label: 'Forehead', icon: HeartHandshake, category: 'love', accent: 'rose' },
  { id: 'cheekkiss', label: 'Cheek', icon: Heart, category: 'love', accent: 'rose' },
  { id: 'blowkiss', label: 'Blow', icon: Send, category: 'love', accent: 'rose' },
  { id: 'cuddle', label: 'Cuddle', icon: Armchair, category: 'love', accent: 'rose' },
  { id: 'holdhands', label: 'Hands', icon: Users, category: 'love', accent: 'rose' },
  { id: 'slowdance', label: 'Dance', icon: Music, category: 'love', accent: 'rose' },
  { id: 'propose', label: 'Propose', icon: Gem, category: 'love', accent: 'rose' },
  { id: 'shy', label: 'Shy', icon: Flower2, category: 'love', accent: 'rose' },
  { id: 'blush', label: 'Blush', icon: SmilePlus, category: 'love', accent: 'rose' },
  { id: 'heartarms', label: 'Love', icon: Heart, category: 'love', accent: 'rose' },
  { id: 'pathead', label: 'Pat', icon: Hand, category: 'love', accent: 'amber' },
  { id: 'boop', label: 'Boop', icon: Zap, category: 'love', accent: 'amber' },
  { id: 'piggyback', label: 'Carry', icon: Crown, category: 'love', accent: 'rose' },
  { id: 'scold', label: 'Scold', icon: AlertCircle, category: 'mood', accent: 'rose' },
  { id: 'angry', label: 'Angry', icon: Frown, category: 'mood', accent: 'rose' },
  { id: 'sad', label: 'Sad', icon: CloudRain, category: 'mood' },
  { id: 'happy', label: 'Happy', icon: Smile, category: 'mood', accent: 'amber' },
  { id: 'laugh', label: 'Laugh', icon: Laugh, category: 'mood', accent: 'amber' },
  { id: 'handshake', label: 'Shake', icon: Handshake, category: 'social' },
  { id: 'highfive', label: 'Hi-Five', icon: ThumbsUp, category: 'social', accent: 'amber' },
  { id: 'fistbump', label: 'Bump', icon: Shield, category: 'social' },
  { id: 'wave', label: 'Wave', icon: Hand, category: 'social' },
  { id: 'bow', label: 'Bow', icon: PersonStanding, category: 'social' },
  { id: 'salute', label: 'Salute', icon: Shield, category: 'social' },
  { id: 'wink', label: 'Wink', icon: Eye, category: 'social', accent: 'rose' },
  { id: 'cheer', label: 'Cheer', icon: PartyPopper, category: 'fun', accent: 'amber' },
  { id: 'jumpjoy', label: 'Jump', icon: ArrowUp, category: 'fun', accent: 'amber' },
  { id: 'spin', label: 'Spin', icon: RefreshCw, category: 'fun', accent: 'amber' },
  { id: 'groove', label: 'Groove', icon: Disc, category: 'fun', accent: 'amber' },
  { id: 'sing', label: 'Sing', icon: Mic, category: 'fun', accent: 'amber' },
  { id: 'dab', label: 'Dab', icon: Wind, category: 'fun' },
  { id: 'sleep_hug', label: 'Sleep Hug', icon: HeartHandshake, category: 'sleep', accent: 'rose' },
  { id: 'sleep_shoulder', label: 'Shoulder', icon: MoonStar, category: 'sleep', accent: 'rose' },
];

const STORAGE_APPEARANCE_KEY = 'hearthblock_appearances_v1';

const HAIR_OPTIONS: HairStyle[] = ['long', 'wavy', 'halfup', 'ponytail', 'bob', 'bun', 'swept', 'short'];
const SKIN_SWATCHES = ['#f5d4bc', '#f0c7a4', '#e8b996', '#d69d75', '#b57b52', '#8a593a'];
const HAIR_SWATCHES = ['#2a1d19', '#3b2820', '#6e472b', '#b5844c', '#c95c48', '#3c4654'];
const SHIRT_SWATCHES = ['#3e6d8e', '#b85c6c', '#5b7f64', '#6d5c8c', '#c9884a', '#353c47'];

function loadAppearances(): { player: PartnerAppearance; partner: PartnerAppearance } {
  try {
    const raw = localStorage.getItem(STORAGE_APPEARANCE_KEY);
    if (!raw) return { player: DEFAULT_PLAYER_APPEARANCE, partner: DEFAULT_PARTNER_APPEARANCE };
    const parsed = JSON.parse(raw);
    return {
      player: {
        ...DEFAULT_PLAYER_APPEARANCE,
        ...parsed.player,
        outfit: { ...DEFAULT_BOY_OUTFIT, ...(parsed.player?.outfit ?? {}) },
      },
      partner: {
        ...DEFAULT_PARTNER_APPEARANCE,
        ...parsed.partner,
        outfit: { ...DEFAULT_GIRL_OUTFIT, ...(parsed.partner?.outfit ?? {}) },
      },
    };
  } catch {
    return { player: DEFAULT_PLAYER_APPEARANCE, partner: DEFAULT_PARTNER_APPEARANCE };
  }
}

const INITIAL_HUD: GameHUDState = {
  zone: 'Living Lounge',
  timePreset: 'day',
  tvChannel: 'sunset',
  lightsOn: true,
  fireplaceOn: true,
  musicOn: false,
  doorOpen: true,
  roofMode: 'auto',
  cameraMode: 'follow',
  partnerFollow: true,
  activeEmote: 'none',
  playerActivity: 'idle',
  partnerActivity: 'idle',
  isHoldingHands: false,
  isSleeping: false,
  bedTalkLine: null,
  isSwimming: false,
  isCooking: false,
  dinnerServed: false,
  activeDishId: null,
  isEating: false,
  eatReactionLine: null,
  wardrobeOpen: null,
  activeCar: null,
  carSpeedKmh: 0,
  worldMode: 'home',
  activeVehicle: null,
  partnerWithPlayer: true,
  partnerPlaceLabel: '',
  playerWorldPos: { x: 0, z: 0, yaw: 0 },
  partnerWorldPos: { x: 0, z: 0 },
  cityPlaces: [],
  distanceKm: 0,
  activeCitySitLabel: null,
  cityTalkLine: null,
  inMall: false,
  mallFloor: 1,
  activeCityFoodPlace: null,
  activeCityDishId: null,
  cityFoodReaction: null,
  buildMode: false,
  selectedBlock: 'oak',
  placedBlockCount: 0,
  nearbyPrompt: null,
  playerName: DEFAULT_PLAYER_APPEARANCE.name,
  partnerName: DEFAULT_PARTNER_APPEARANCE.name,
  moodLabel: 'At Home Together',
  errorMessage: null,
};

function getPromptIcon(id: string) {
  if (id === 'bed') return BedDouble;
  if (id === 'sofa' || id === 'window_bench' || id === 'garden_bench' || id === 'pool_loungers' || id.startsWith('city_sit_')) return Armchair;
  if (id === 'almira_boy' || id === 'almira_girl') return Shirt;
  if (id === 'pool') return Waves;
  if (id === 'pond_table') return Coffee;
  if (id.startsWith('car_') || id.startsWith('city_veh_')) return Car;
  if (id === 'pickup_partner') return Users;
  if (id === 'tv') return Tv;
  if (id === 'dining') return Utensils;
  if (id === 'fireplace' || id === 'campfire') return Flame;
  if (id === 'jukebox') return Music;
  if (id === 'door') return DoorOpen;
  return Sparkles;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HearthblockEngine | null>(null);

  const [hud, setHud] = useState<GameHUDState>(INITIAL_HUD);
  const [showModeHome, setShowModeHome] = useState(true);
  const [muted, setMuted] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [homeOpen, setHomeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [togetherOpen, setTogetherOpen] = useState(false);
  const [vegMenuOpen, setVegMenuOpen] = useState(false);
  const [emoteCat, setEmoteCat] = useState<EmoteCategory>('all');
  const [appearances, setAppearances] = useState<{ player: PartnerAppearance; partner: PartnerAppearance }>(
    () => loadAppearances()
  );

  // Auto-open the 24-dish Veg Dining Menu when sitting at the lunch/dining table
  useEffect(() => {
    if (hud.playerActivity === 'sit_dining_l') {
      setVegMenuOpen(true);
    } else {
      setVegMenuOpen(false);
    }
  }, [hud.playerActivity]);

  // Initialize Three.js engine once on mount with error protection
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const initial = loadAppearances();
    let engine: HearthblockEngine | null = null;
    try {
      engine = new HearthblockEngine(mount, initial.player, initial.partner, (next) => {
        setHud(next);
      });
      engineRef.current = engine;
    } catch {
      setHud((prev) => ({
        ...prev,
        errorMessage: 'WebGL graphics could not start. Please reload the page.',
      }));
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          engineRef.current?.setAudioMuted(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setAudioMuted(next);
      return next;
    });
  };

  const applyOutfitChange = (who: 'player' | 'partner', nextOutfit: OutfitConfig) => {
    setAppearances((prev) => {
      const next = {
        ...prev,
        [who]: {
          ...prev[who],
          shirt: nextOutfit.topColor,
          shirtAccent: nextOutfit.accentColor,
          pants: nextOutfit.bottomColor,
          shoes: nextOutfit.shoeColor,
          outfit: nextOutfit,
        },
      };
      try {
        localStorage.setItem(STORAGE_APPEARANCE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      engineRef.current?.updateAppearances(next.player, next.partner);
      return next;
    });
  };

  const applyCoupleMatch = (boyId: string, girlId: string) => {
    const boyPreset = BOY_OUTFITS.find((o) => o.id === boyId);
    const girlPreset = GIRL_OUTFITS.find((o) => o.id === girlId);
    if (!boyPreset || !girlPreset) return;
    setAppearances((prev) => {
      const next = {
        player: {
          ...prev.player,
          shirt: boyPreset.topColor,
          shirtAccent: boyPreset.accentColor,
          pants: boyPreset.bottomColor,
          shoes: boyPreset.shoeColor,
          outfit: { ...boyPreset },
        },
        partner: {
          ...prev.partner,
          shirt: girlPreset.topColor,
          shirtAccent: girlPreset.accentColor,
          pants: girlPreset.bottomColor,
          shoes: girlPreset.shoeColor,
          outfit: { ...girlPreset },
        },
      };
      try {
        localStorage.setItem(STORAGE_APPEARANCE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateAppearances(next.player, next.partner);
      return next;
    });
  };

  const applyAppearanceChange = (
    who: 'player' | 'partner',
    patch: Partial<PartnerAppearance>
  ) => {
    setAppearances((prev) => {
      const next = {
        ...prev,
        [who]: { ...prev[who], ...patch },
      };
      try {
        localStorage.setItem(STORAGE_APPEARANCE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      engineRef.current?.updateAppearances(next.player, next.partner);
      return next;
    });
  };

  const isOnBedAwake =
    hud.playerActivity === 'bed_sit_edge' ||
    hud.playerActivity === 'bed_sit_lean' ||
    hud.playerActivity === 'bed_sit_cross' ||
    hud.playerActivity === 'bed_sit_kneel' ||
    hud.playerActivity === 'bed_both_hands' ||
    hud.playerActivity === 'bed_side_hug' ||
    hud.playerActivity === 'bed_talk';

  const isDining = hud.playerActivity === 'sit_dining_l';

  const isSeated =
    hud.playerActivity !== 'idle' &&
    hud.playerActivity !== 'walk' &&
    hud.playerActivity !== 'sleep_l' &&
    hud.playerActivity !== 'cook_stove' &&
    hud.playerActivity !== 'cook_watch' &&
    hud.playerActivity !== 'swim_l' &&
    hud.playerActivity !== 'swim_r' &&
    hud.playerActivity !== 'drive_car' &&
    hud.playerActivity !== 'ride_car' &&
    hud.playerActivity !== 'ride_bike' &&
    hud.playerActivity !== 'pillion_bike' &&
    hud.playerActivity !== 'ride_cycle' &&
    hud.playerActivity !== 'pillion_cycle';

  const isBusy =
    isSeated ||
    hud.isSleeping ||
    hud.isSwimming ||
    hud.isCooking ||
    hud.activeCar !== null ||
    hud.activeVehicle !== null;

  const PromptIcon = hud.nearbyPrompt ? getPromptIcon(hud.nearbyPrompt.id) : Sparkles;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#14171c] select-none touch-none">
      {/* Isolated full-viewport 3D WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full touch-none" />

      {/* Sleek Top-Left World Mode Switcher: Modes | Home | City World */}
      <div
        className="absolute top-3.5 left-3.5 z-30 flex items-center gap-0.5 p-0.5 rounded-xl bg-[#14181f]/90 border border-white/14 shadow-xl"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="Mode Home"
          aria-label="Mode Home"
          onClick={() => {
            setTogetherOpen(false);
            setEmotesOpen(false);
            setHomeOpen(false);
            setSettingsOpen(false);
            setShowModeHome(true);
          }}
          className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#d9d4cb] hover:bg-white/10 transition-colors cursor-pointer"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Modes</span>
        </button>
        <div className="w-px h-4 bg-white/12 mx-0.5" />
        <button
          type="button"
          onClick={() => {
            setTogetherOpen(false);
            setEmotesOpen(false);
            setHomeOpen(false);
            engineRef.current?.setWorldMode('home');
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            hud.worldMode === 'home'
              ? 'bg-[#f4f1eb] text-[#15181e]'
              : 'text-[#cbc5ba] hover:bg-white/10'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTogetherOpen(false);
            setEmotesOpen(false);
            setHomeOpen(false);
            engineRef.current?.setWorldMode('city');
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            hud.worldMode === 'city'
              ? 'bg-[#f3ca78] text-[#15181e]'
              : 'text-[#cbc5ba] hover:bg-white/10'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>World</span>
        </button>
      </div>

      {/* City World Open-Map HUD (Zero location/minimap box; clean Places, Rides, Hug, Drop/Pick, Sit & Talk) */}
      {hud.worldMode === 'city' && (
        <CityHUD
          partnerName={hud.partnerName}
          partnerWithPlayer={hud.partnerWithPlayer}
          activeVehicle={hud.activeVehicle}
          activeCitySitLabel={hud.activeCitySitLabel}
          cityTalkLine={hud.cityTalkLine}
          cityPlaces={hud.cityPlaces}
          onGoPlace={(id) => engineRef.current?.teleportCityPlace(id)}
          onEnterVehicle={(id, withPartner) => engineRef.current?.enterCityVehicle(id, withPartner)}
          onExitVehicle={() => engineRef.current?.exitCityVehicle()}
          onDropPartner={() => engineRef.current?.dropOffPartner()}
          onPickUpPartner={() => engineRef.current?.pickUpPartner()}
          onHugPartner={() => engineRef.current?.hugPartnerInCity()}
          onKissPartner={() => engineRef.current?.kissPartnerInCity()}
          onTalkInCity={() => engineRef.current?.talkInCity()}
          onStandUp={() => engineRef.current?.standUp()}
          inMall={hud.inMall}
          mallFloor={hud.mallFloor}
          onSetMallFloor={(floor) => engineRef.current?.setMallFloor(floor)}
          activeCityFoodPlace={hud.activeCityFoodPlace}
          activeCityDishId={hud.activeCityDishId}
          cityFoodReaction={hud.cityFoodReaction}
          onOrderFood={(item) => engineRef.current?.orderCityFood(item)}
        />
      )}

      {/* Top-Right Compact Controls: Settings Gear + Small Together & Emotes Chips */}
      <div
        className="absolute top-3.5 right-3.5 z-30 flex flex-col items-end gap-1.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={() => {
            setTogetherOpen(false);
            setEmotesOpen(false);
            setHomeOpen(false);
            setSettingsOpen((v) => !v);
          }}
          className={`flex items-center justify-center w-9 h-9 rounded-xl border shadow-lg transition-colors cursor-pointer ${
            settingsOpen
              ? 'bg-[#f4f1eb] border-white text-[#15181e]'
              : 'bg-[#14181f]/86 border-white/14 text-[#f2eee7] hover:bg-[#1f2631]'
          }`}
        >
          <Settings className="w-[17px] h-[17px]" />
        </button>

        {/* Small Sleek Together Chip (Home Mode only, collapsed by default) */}
        {hud.worldMode === 'home' && (
          <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setEmotesOpen(false);
              setHomeOpen(false);
              setTogetherOpen((v) => !v);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium shadow-lg transition-colors cursor-pointer ${
              togetherOpen
                ? 'bg-[#c95f78] border-[#ea91a6]/60 text-white'
                : 'bg-[#14181f]/86 border-white/14 text-[#f2eee7] hover:bg-[#1f2631]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${togetherOpen ? 'text-white fill-white/30' : 'text-[#df7b93] fill-[#df7b93]/30'}`}
            />
            <span>Together</span>
            {togetherOpen ? (
              <ChevronUp className="w-3 h-3 opacity-80" />
            ) : (
              <ChevronDown className="w-3 h-3 opacity-70" />
            )}
          </button>

          {togetherOpen && (
            <div className="w-[154px] flex flex-col gap-0.5 p-1.5 rounded-xl bg-[#14181f]/95 border border-white/14 shadow-2xl">
              <PanelAction
                icon={ChefHat}
                label={hud.isCooking ? 'Cooking...' : 'Cook'}
                active={hud.isCooking}
                accent="amber"
                onClick={() => engineRef.current?.cookForPartner()}
              />
              <PanelAction
                icon={Sunset}
                label="Window"
                active={hud.playerActivity === 'sit_bench_window'}
                onClick={() => engineRef.current?.sitAtAnchor('sit_bench_window')}
              />
              <PanelAction
                icon={Flame}
                label="Campfire"
                active={hud.playerActivity === 'sit_stump_l'}
                accent="amber"
                onClick={() => engineRef.current?.sitAtAnchor('sit_stump_l')}
              />
              <PanelAction
                icon={Waves}
                label={hud.isSwimming ? 'Exit Pool' : 'Swim Pool'}
                active={hud.isSwimming}
                onClick={() => engineRef.current?.swimTogether()}
              />
              <PanelAction
                icon={Armchair}
                label="Loungers"
                active={hud.playerActivity === 'lounger_l'}
                accent="amber"
                onClick={() => engineRef.current?.sitPoolLoungers()}
              />
              <PanelAction
                icon={Coffee}
                label="Pool Table"
                active={hud.playerActivity === 'sit_pond_table_l'}
                accent="amber"
                onClick={() => engineRef.current?.sitPondTableTogether()}
              />

              <div className="h-px bg-white/8 my-1 mx-1" />

              <PanelAction
                icon={Shirt}
                label="His Almira"
                active={hud.wardrobeOpen === 'boy'}
                accent="amber"
                onClick={() => {
                  setTogetherOpen(false);
                  engineRef.current?.openAlmira('boy');
                }}
              />
              <PanelAction
                icon={Shirt}
                label="Hers Almira"
                active={hud.wardrobeOpen === 'girl'}
                accent="rose"
                onClick={() => {
                  setTogetherOpen(false);
                  engineRef.current?.openAlmira('girl');
                }}
              />

              <div className="h-px bg-white/8 my-1 mx-1" />

              <PanelAction
                icon={Car}
                label={hud.activeCar === 'lambo' ? 'Exit Lambo' : 'Lamborghini'}
                active={hud.activeCar === 'lambo'}
                accent="amber"
                onClick={() => engineRef.current?.enterCarDate('lambo')}
              />
              <PanelAction
                icon={Car}
                label={hud.activeCar === 'thar' ? 'Exit Thar' : 'Thar'}
                active={hud.activeCar === 'thar'}
                accent="rose"
                onClick={() => engineRef.current?.enterCarDate('thar')}
              />
              <PanelAction
                icon={Car}
                label={hud.activeCar === 'bmw' ? 'Exit BMW' : 'BMW'}
                active={hud.activeCar === 'bmw'}
                onClick={() => engineRef.current?.enterCarDate('bmw')}
              />

              <div className="h-px bg-white/8 my-1 mx-1" />

              <PanelAction
                icon={BedDouble}
                label="Sit on Bed"
                active={isOnBedAwake}
                onClick={() => engineRef.current?.sitOnBed('bed_sit_edge')}
              />
              <PanelAction
                icon={Moon}
                label="Sleep"
                active={hud.isSleeping && hud.activeEmote === 'none'}
                onClick={() => engineRef.current?.sleepTogether()}
              />
              <PanelAction
                icon={HeartHandshake}
                label="Sleep Hug"
                active={hud.activeEmote === 'sleep_hug'}
                accent="rose"
                onClick={() => engineRef.current?.sleepHug()}
              />
              <PanelAction
                icon={MoonStar}
                label="Shoulder"
                active={hud.activeEmote === 'sleep_shoulder'}
                accent="rose"
                onClick={() => engineRef.current?.sleepOnShoulder()}
              />
            </div>
          )}
          </div>
        )}

        {/* Small Sleek Emotes Chip Directly Underneath Together */}
        <button
          type="button"
          onClick={() => {
            setSettingsOpen(false);
            setTogetherOpen(false);
            setHomeOpen(false);
            setEmotesOpen((v) => !v);
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium shadow-lg transition-colors cursor-pointer ${
            emotesOpen
              ? 'bg-[#c95f78] border-[#ea91a6]/60 text-white'
              : 'bg-[#14181f]/86 border-white/14 text-[#f2eee7] hover:bg-[#1f2631]'
          }`}
        >
          <SmilePlus className={`w-3.5 h-3.5 ${emotesOpen ? 'text-white' : 'text-[#df7b93]'}`} />
          <span>Emotes</span>
        </button>
      </div>

      {/* Settings Popover (Time of Day, Go To, Camera, Follow, Sound, Customize) */}
      {settingsOpen && (
        <>
          <div
            className="absolute inset-0 z-20"
            onPointerDown={(e) => {
              e.stopPropagation();
              setSettingsOpen(false);
            }}
          />
          <div
            className="absolute top-[56px] right-3.5 z-40 w-[232px] p-2.5 rounded-2xl bg-[#14181f]/95 border border-white/14 shadow-2xl flex flex-col gap-2.5"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-0.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f2eee7]">
                <Settings className="w-3.5 h-3.5 text-[#f3ca78]" />
                <span>Settings</span>
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Settings"
                className="p-0.5 rounded-lg hover:bg-white/10 text-[#cbc6bd] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Time of Day */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-[#a9a398] px-0.5">Time of Day</span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'dawn', label: 'Dawn', icon: Sunrise },
                    { id: 'day', label: 'Day', icon: Sun },
                    { id: 'golden', label: 'Dusk', icon: Sunset },
                    { id: 'night', label: 'Night', icon: Moon },
                  ] as { id: TimePreset; label: string; icon: React.ComponentType<{ className?: string }> }[]
                ).map((t) => {
                  const Icon = t.icon;
                  const active = hud.timePreset === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => engineRef.current?.setTimePreset(t.id)}
                      className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[9px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#c98b3e] text-white'
                          : 'bg-white/6 text-[#d5d0c7] hover:bg-white/12'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Camera View */}
            <div className="flex flex-col gap-1">
              <span className="flex items-center gap-1 text-[10px] font-medium text-[#a9a398] px-0.5">
                <Camera className="w-3 h-3" />
                <span>Camera</span>
              </span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'follow', label: 'Follow' },
                    { id: 'close', label: 'Close' },
                    { id: 'overview', label: 'Wide' },
                    { id: 'cinema', label: 'Orbit' },
                  ] as { id: CameraMode; label: string }[]
                ).map((cm) => (
                  <button
                    key={cm.id}
                    type="button"
                    onClick={() => engineRef.current?.setCameraMode(cm.id)}
                    className={`py-1 rounded-lg text-[9px] font-medium transition-colors cursor-pointer ${
                      hud.cameraMode === cm.id
                        ? 'bg-[#f4f1eb] text-[#15181e]'
                        : 'bg-white/6 text-[#d5d0c7] hover:bg-white/12'
                    }`}
                  >
                    {cm.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Locations */}
            <div className="grid grid-cols-2 gap-1">
              <PanelAction
                icon={Home}
                label="Inside"
                onClick={() => {
                  engineRef.current?.teleportHome();
                  setSettingsOpen(false);
                }}
              />
              <PanelAction
                icon={Trees}
                label="Garden"
                onClick={() => {
                  engineRef.current?.teleportGarden();
                  setSettingsOpen(false);
                }}
              />
            </div>

            <div className="h-px bg-white/8" />

            <div className="flex flex-col gap-0.5">
              <PanelAction
                icon={Users}
                label={hud.partnerFollow ? 'Partner: Follow' : 'Partner: Roam'}
                active={hud.partnerFollow}
                accent="rose"
                onClick={() => engineRef.current?.togglePartnerFollow()}
              />
              <PanelAction
                icon={muted ? VolumeX : Volume2}
                label={muted ? 'Sound: Off' : 'Sound: On'}
                active={!muted}
                onClick={toggleMute}
              />
              <PanelAction
                icon={Palette}
                label="Customize Partners"
                onClick={() => {
                  setSettingsOpen(false);
                  setCustomOpen(true);
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* Graphics Error Banner */}
      {hud.errorMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-[#402124] border border-[#b55c65] text-xs text-[#fce8ea]">
          {hud.errorMessage}
        </div>
      )}

      {/* Dedicated Leave Hand Button — stays visible until explicitly pressed (hidden inside Bed Bar to prevent overlap) */}
      {hud.isHoldingHands && !hud.buildMode && !hud.activeCar && !hud.wardrobeOpen && !isOnBedAwake && (
        <button
          type="button"
          onClick={() => engineRef.current?.leaveHands()}
          className={`absolute left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#b84664] hover:bg-[#cb5574] border border-[#f5b4c4]/55 text-xs font-semibold text-white shadow-xl transition-colors whitespace-nowrap cursor-pointer ${
            hud.nearbyPrompt || isDining ? 'bottom-[132px]' : 'bottom-[78px]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Leave Hand</span>
          <X className="w-3.5 h-3.5 opacity-85" />
        </button>
      )}

      {/* Contextual Interact Prompt (shows Bed, Pond Table, Cars, etc.) */}
      {hud.nearbyPrompt && !hud.buildMode && !hud.activeCar && !isOnBedAwake && !isDining && !hud.activeCitySitLabel && (
        <button
          onClick={() => engineRef.current?.triggerNearbyInteract()}
          title={hud.nearbyPrompt.label}
          className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#14181f]/90 hover:bg-[#202733] border border-white/18 text-xs font-medium text-[#f7f4ee] shadow-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <PromptIcon
            className={`w-4 h-4 ${hud.nearbyPrompt.id === 'bed' ? 'text-[#c9a3f2]' : 'text-[#f3ca78]'}`}
          />
          <span>{hud.nearbyPrompt.label}</span>
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/14 text-[10px] font-semibold">
            {hud.nearbyPrompt.key}
          </span>
        </button>
      )}

      {/* Lunch / Dining Table Floating Bar + Pure Veg Reaction Bubble */}
      {isDining && !hud.buildMode && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[76px] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[96vw]"
        >
          {hud.eatReactionLine && (
            <div className="px-3.5 py-1.5 rounded-2xl bg-[#19281f]/95 border border-[#72d98e]/45 text-xs font-medium text-[#edfcf1] shadow-xl whitespace-nowrap">
              {hud.eatReactionLine}
            </div>
          )}
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#14181f]/95 border border-white/16 shadow-2xl whitespace-nowrap">
            <button
              type="button"
              onClick={() => setVegMenuOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                vegMenuOpen
                  ? 'bg-[#4f9f65] text-white'
                  : 'bg-[#2c5c3a] hover:bg-[#3a754b] text-[#d9fae1]'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>{vegMenuOpen ? 'Hide Veg Menu' : 'Eat · Veg Menu (24)'}</span>
            </button>
            {hud.isEating && (
              <button
                type="button"
                onClick={() => engineRef.current?.stopEating()}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[11px] font-medium text-[#f0ebe2] cursor-pointer"
              >
                Finish Bite
              </button>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.standUp()}
              className="px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/16 text-[11px] font-medium text-[#ded9d0] cursor-pointer"
            >
              Stand Up
            </button>
          </div>
        </div>
      )}

      {/* 24-Dish Pure Veg Dining Menu Drawer */}
      {isDining && vegMenuOpen && !hud.buildMode && (
        <VegDiningMenu
          activeDishId={hud.activeDishId}
          isEating={hud.isEating}
          onServeDish={(id) => engineRef.current?.serveVegDish(id)}
          onStopEating={() => engineRef.current?.stopEating()}
          onClose={() => setVegMenuOpen(false)}
        />
      )}

      {/* Advanced Awake Multi-Position Bed Console (All Positions, Both Hands, Side Hug, Talk, Sleep, Stand) */}
      {isOnBedAwake && !hud.buildMode && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 w-max max-w-[96vw]"
        >
          {hud.bedTalkLine && (
            <div className="px-3.5 py-1.5 rounded-2xl bg-[#181c26]/95 border border-[#e59eb2]/45 text-xs font-medium text-[#fcf5f7] shadow-xl max-w-[90vw] text-center">
              {hud.bedTalkLine}
            </div>
          )}
          <div className="flex flex-col items-center gap-1 p-1.5 rounded-2xl bg-[#14181f]/96 border border-white/16 shadow-2xl">
            {/* Row 1: Sitting Positions + Stand */}
            <div className="flex items-center justify-center flex-wrap gap-1">
              {(
                [
                  { id: 'bed_sit_edge', label: 'Edge' },
                  { id: 'bed_sit_lean', label: 'Lean' },
                  { id: 'bed_sit_cross', label: 'Cross' },
                  { id: 'bed_sit_kneel', label: 'Kneel' },
                ] as const
              ).map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => engineRef.current?.sitOnBed(pos.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                    hud.playerActivity === pos.id
                      ? 'bg-[#f4f1eb] text-[#15181e] font-semibold'
                      : 'bg-white/7 text-[#ded9d0] hover:bg-white/15'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => engineRef.current?.standUp()}
                className="px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/18 text-[11px] font-medium text-[#e6dfd4] cursor-pointer"
              >
                Stand
              </button>
            </div>
            {/* Row 2: Couple Bed Actions */}
            <div className="flex items-center justify-center flex-wrap gap-1">
              <button
                type="button"
                onClick={() => engineRef.current?.sitOnBed('bed_both_hands')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  hud.playerActivity === 'bed_both_hands'
                    ? 'bg-[#d4607e] text-white font-semibold'
                    : 'bg-white/7 text-[#f7c8d4] hover:bg-white/15'
                }`}
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>Both Hands</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.sitOnBed('bed_side_hug')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  hud.playerActivity === 'bed_side_hug'
                    ? 'bg-[#d4607e] text-white font-semibold'
                    : 'bg-white/7 text-[#f7c8d4] hover:bg-white/15'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>Side Hug</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.talkOnBed()}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  hud.playerActivity === 'bed_talk'
                    ? 'bg-[#c95f78] text-white font-semibold'
                    : 'bg-white/7 text-[#f2b8c7] hover:bg-white/15'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Talk</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  hud.isHoldingHands
                    ? engineRef.current?.leaveHands()
                    : engineRef.current?.triggerEmote('holdhands')
                }
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  hud.isHoldingHands
                    ? 'bg-[#b84664] text-white font-semibold'
                    : 'bg-white/7 text-[#ded9d0] hover:bg-white/15'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{hud.isHoldingHands ? 'Leave Hand' : 'Hold Hand'}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.sleepTogether()}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#4f4888] hover:bg-[#5e569e] text-[11px] font-semibold text-white cursor-pointer"
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Sleep</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sleek Active Car Date Readout & Exit Pill */}
      {hud.activeCar && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 pl-3 pr-1.5 py-1.5 rounded-full bg-[#14181f]/92 border border-white/16 shadow-xl whitespace-nowrap"
        >
          <Car className="w-4 h-4 text-[#f3ca78]" />
          <span className="text-[11px] font-semibold text-[#f7f4ee]">
            {hud.activeCar === 'lambo' ? 'Lamborghini' : hud.activeCar === 'thar' ? 'Thar' : 'BMW'}
          </span>
          <span className="w-px h-3.5 bg-white/15" />
          <span className="text-[11px] tabular-nums font-medium text-[#f3ca78] min-w-[48px] text-center">
            {hud.carSpeedKmh} km/h
          </span>
          <button
            type="button"
            onClick={() => engineRef.current?.exitCar()}
            className="px-2.5 py-1 rounded-full bg-[#c95f78] hover:bg-[#da6e87] text-[10px] font-semibold text-white transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}

      {/* Sleep Quick Wake Icon (wakes straight back up to awake sitting on bed!) */}
      {hud.isSleeping && (
        <button
          onClick={() => engineRef.current?.wakeToBed()}
          title="Wake Up"
          aria-label="Wake Up"
          className="absolute top-20 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3.5 h-10 rounded-full bg-[#1f2636]/92 hover:bg-[#2a3347] border border-white/16 text-xs font-medium text-[#f6cb78] cursor-pointer shadow-xl"
        >
          <Sun className="w-4 h-4" />
          <span>Wake Up</span>
        </button>
      )}

      {/* Virtual Joystick + Jump Button (Bottom-Left on desktop, slightly above dock on mobile) */}
      <div
        className="absolute bottom-[78px] left-4 sm:bottom-5 sm:left-5 z-20 flex items-end gap-2.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <VirtualJoystick
          onChange={(x, y) => engineRef.current?.setJoystickInput(x, y)}
        />
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.jump();
          }}
          title="Jump"
          aria-label="Jump"
          className="flex items-center justify-center w-10 h-10 rounded-full bg-[#14181f]/80 hover:bg-[#212732] active:scale-95 border border-white/15 text-[#f4f2ee] transition-transform cursor-pointer touch-none"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </div>

      {/* Build Block Swatches Popover (only shown while Build icon is active) */}
      {hud.buildMode && (
        <div
          className="absolute bottom-[74px] right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#14181f]/90 border border-white/12"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {(Object.keys(BUILD_BLOCK_META) as BuildBlockType[]).map((bt) => {
            const meta = BUILD_BLOCK_META[bt];
            const selected = hud.selectedBlock === bt;
            return (
              <button
                key={bt}
                onClick={() => engineRef.current?.setSelectedBlock(bt)}
                title={meta.label}
                aria-label={meta.label}
                className={`w-6 h-6 rounded-md border-2 transition-transform cursor-pointer ${
                  selected ? 'border-white scale-110' : 'border-black/40 opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: meta.color }}
              />
            );
          })}
          <div className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            onClick={() => engineRef.current?.clearPlacedBlocks()}
            title="Clear Blocks"
            aria-label="Clear Blocks"
            className="flex items-center justify-center w-6 h-6 rounded-md hover:bg-white/10 text-[#e09ca1] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Advanced 31-Emote Drawer with Category Filters */}
      {emotesOpen && (
        <>
          <div
            className="absolute inset-0 z-20"
            onPointerDown={(e) => {
              e.stopPropagation();
              setEmotesOpen(false);
            }}
          />
          <div
            className="absolute top-[132px] right-3.5 z-40 w-[min(92vw,312px)] p-2.5 rounded-2xl bg-[#14181f]/95 border border-white/14 shadow-2xl"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-1.5">
              <div className="flex items-center gap-1.5">
                <SmilePlus className="w-3.5 h-3.5 text-[#df7b93]" />
                <span className="text-[11px] font-semibold text-[#f2eee7]">Emotes</span>
              </div>
              <div className="flex items-center gap-1">
                {hud.activeEmote !== 'none' && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerEmote('none')}
                    className="px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/18 text-[9px] font-medium text-[#e9e4db] cursor-pointer"
                  >
                    Stop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEmotesOpen(false)}
                  aria-label="Close Emotes"
                  className="p-0.5 rounded-lg hover:bg-white/10 text-[#cbc6bd] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 px-0.5 pb-1.5">
              {EMOTE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setEmoteCat(cat.id)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-medium transition-colors cursor-pointer ${
                    emoteCat === cat.id
                      ? 'bg-[#c95f78] text-white'
                      : 'bg-white/6 text-[#bcb6ac] hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-1 max-h-[42vh] overflow-y-auto no-scrollbar">
              {ALL_EMOTES.filter((em) => emoteCat === 'all' || em.category === emoteCat).map((em) => {
                const Icon = em.icon;
                const isActive =
                  em.id === 'holdhands' ? hud.isHoldingHands : hud.activeEmote === em.id;
                const cls = isActive
                  ? em.accent === 'rose'
                    ? 'bg-[#c95f78] text-white'
                    : em.accent === 'amber'
                    ? 'bg-[#c98b3e] text-white'
                    : 'bg-[#f4f1eb] text-[#15181e]'
                  : 'text-[#e3dfd7] hover:bg-white/12 hover:text-white';
                return (
                  <button
                    key={em.id}
                    type="button"
                    title={em.label}
                    aria-label={em.label}
                    onClick={() => {
                      engineRef.current?.triggerEmote(em.id);
                      setEmotesOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-lg transition-colors cursor-pointer ${cls}`}
                  >
                    <Icon className="w-[15px] h-[15px]" />
                    <span className="text-[8.5px] leading-none truncate max-w-full opacity-90">
                      {em.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Home Controls Popover (Door, Lights, Fireplace, Roof inside Home only) */}
      {homeOpen && (
        <>
          <div
            className="absolute inset-0 z-20"
            onPointerDown={(e) => {
              e.stopPropagation();
              setHomeOpen(false);
            }}
          />
          <div
            className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-30 w-[212px] p-2 rounded-2xl bg-[#14181f]/95 border border-white/14 shadow-2xl flex flex-col gap-1"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 py-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f2eee7]">
                <Home className="w-3.5 h-3.5 text-[#f3ca78]" />
                <span>Home Controls</span>
              </span>
              <button
                type="button"
                onClick={() => setHomeOpen(false)}
                aria-label="Close Home Controls"
                className="p-0.5 rounded-lg hover:bg-white/10 text-[#cbc6bd] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="h-px bg-white/8 mx-1 mb-0.5" />
            <PanelAction
              icon={hud.doorOpen ? DoorOpen : DoorClosed}
              label={hud.doorOpen ? 'Close Door' : 'Open Door'}
              active={hud.doorOpen}
              onClick={() => engineRef.current?.toggleDoor()}
            />
            <PanelAction
              icon={Lamp}
              label={hud.lightsOn ? 'Lights: On' : 'Lights: Off'}
              active={hud.lightsOn}
              accent="amber"
              onClick={() => engineRef.current?.toggleLights()}
            />
            <PanelAction
              icon={Flame}
              label={hud.fireplaceOn ? 'Fireplace: On' : 'Fireplace: Off'}
              active={hud.fireplaceOn}
              accent="amber"
              onClick={() => engineRef.current?.toggleFireplace()}
            />
            <PanelAction
              icon={Box}
              label={`Roof: ${hud.roofMode}`}
              active={hud.roofMode === 'off'}
              onClick={() => {
                const next = hud.roofMode === 'auto' ? 'off' : hud.roofMode === 'off' ? 'on' : 'auto';
                engineRef.current?.setRoofMode(next);
              }}
            />
          </div>
        </>
      )}

      {/* Minimalist Bottom Dock: Sit/Stand, Home (menu), Sleep, Build */}
      <div
        className="absolute bottom-4 left-3 right-3 sm:bottom-5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 flex justify-center pointer-events-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-2xl bg-[#14181f]/88 border border-white/12 max-w-full">
          <MiniIcon
            icon={isBusy ? PersonStanding : Armchair}
            title={isBusy ? 'Stand Up' : 'Sit Down'}
            active={isSeated}
            onClick={() => engineRef.current?.toggleSitStand()}
          />
          {hud.worldMode === 'home' && (
            <>
              <MiniIcon
                icon={Home}
                title="Home Controls"
                active={homeOpen}
                accent="amber"
                onClick={() => {
                  setSettingsOpen(false);
                  setTogetherOpen(false);
                  setEmotesOpen(false);
                  setHomeOpen((v) => !v);
                }}
              />
              <MiniIcon
                icon={BedDouble}
                title={hud.isSleeping ? 'Wake Up' : isOnBedAwake ? 'Sleep Now' : 'Sit on Bed'}
                active={hud.isSleeping || isOnBedAwake}
                onClick={() =>
                  hud.isSleeping
                    ? engineRef.current?.wakeToBed()
                    : isOnBedAwake
                    ? engineRef.current?.sleepTogether()
                    : engineRef.current?.sitOnBed('bed_sit_edge')
                }
              />
              <div className="w-px h-5 bg-white/12 mx-0.5 shrink-0" />
              <MiniIcon
                icon={Hammer}
                title={hud.buildMode ? 'Exit Build Mode' : 'Build Blocks'}
                active={hud.buildMode}
                accent="amber"
                onClick={() => engineRef.current?.setBuildMode(!hud.buildMode)}
              />
            </>
          )}
        </div>
      </div>

      {/* Advanced Live 3D Dressing Almira Studio */}
      {hud.wardrobeOpen && (
        <WardrobeStudio
          activeSide={hud.wardrobeOpen}
          player={appearances.player}
          partner={appearances.partner}
          onSpin={(side) => engineRef.current?.spinDressingCharacter(side)}
          onClose={() => engineRef.current?.openAlmira(null)}
          onUpdateOutfit={applyOutfitChange}
          onUpdateAppearance={applyAppearanceChange}
          onCoupleMatch={applyCoupleMatch}
        />
      )}

      {/* Partner Customizer Modal (opened only via Palette icon) */}
      {customOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#161a22] border border-white/15 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <h2 className="font-display text-base font-semibold text-[#f7f4ee]">Customize Partners</h2>
                <p className="text-xs text-[#a5a097]">Saved automatically in your browser.</p>
              </div>
              <button
                onClick={() => setCustomOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg hover:bg-white/10 text-[#cbc6bd] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">
              {(['player', 'partner'] as const).map((who) => {
                const app = appearances[who];
                return (
                  <div key={who} className="p-5 flex flex-col gap-3.5">
                    <div className="text-xs font-semibold text-[#e6e1d9]">
                      {who === 'player' ? 'You' : 'Your Partner'}
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-[#a5a097]">Name</span>
                      <input
                        type="text"
                        maxLength={16}
                        value={app.name}
                        onChange={(e) => applyAppearanceChange(who, { name: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-white/8 border border-white/12 text-sm text-white focus:outline-none focus:border-white/35"
                      />
                    </label>

                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[#a5a097]">Hair Style</span>
                      <div className="grid grid-cols-4 gap-1">
                        {HAIR_OPTIONS.map((hs) => (
                          <button
                            key={hs}
                            onClick={() => applyAppearanceChange(who, { hairStyle: hs })}
                            className={`px-2 py-1.5 rounded-lg text-xs capitalize transition-colors cursor-pointer ${
                              app.hairStyle === hs
                                ? 'bg-[#f4f1eb] text-[#15181e] font-medium'
                                : 'bg-white/7 text-[#cbc6bd] hover:bg-white/12'
                            }`}
                          >
                            {hs}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SwatchRow
                      label="Skin"
                      colors={SKIN_SWATCHES}
                      value={app.skin}
                      onChange={(c) => applyAppearanceChange(who, { skin: c })}
                    />
                    <SwatchRow
                      label="Hair"
                      colors={HAIR_SWATCHES}
                      value={app.hair}
                      onChange={(c) => applyAppearanceChange(who, { hair: c })}
                    />
                    <SwatchRow
                      label="Outfit"
                      colors={SHIRT_SWATCHES}
                      value={app.shirt}
                      onChange={(c) => applyAppearanceChange(who, { shirt: c })}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-white/10">
              <button
                onClick={() => setCustomOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#f4f1eb] hover:bg-white text-xs font-semibold text-[#15181e] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Two-Mode Home Page (always_.us. + heart abhinavu. | Pink Home above Blue World) */}
      {showModeHome && (
        <ModeHomePage
          onSelectMode={(mode) => {
            engineRef.current?.setWorldMode(mode);
            setShowModeHome(false);
          }}
        />
      )}
    </div>
  );
}

function MiniIcon({
  icon: Icon,
  title,
  active,
  accent,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  active?: boolean;
  accent?: 'rose' | 'amber';
  onClick: () => void;
}) {
  const cls = active
    ? accent === 'rose'
      ? 'bg-[#c95f78] text-white'
      : accent === 'amber'
      ? 'bg-[#c98b3e] text-white'
      : 'bg-[#f4f1eb] text-[#15181e]'
    : 'text-[#e3dfd7] hover:bg-white/12 hover:text-white';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`flex items-center justify-center w-9 h-9 rounded-xl transition-colors shrink-0 cursor-pointer ${cls}`}
    >
      <Icon className="w-[17px] h-[17px]" />
    </button>
  );
}

function PanelAction({
  icon: Icon,
  label,
  active,
  accent,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  accent?: 'rose' | 'amber';
  onClick: () => void;
}) {
  const cls = active
    ? accent === 'rose'
      ? 'bg-[#c95f78] text-white'
      : accent === 'amber'
      ? 'bg-[#c98b3e] text-white'
      : 'bg-[#f4f1eb] text-[#15181e]'
    : 'text-[#dedad2] hover:bg-white/10 hover:text-white';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function VirtualJoystick({ onChange }: { onChange: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = 34;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, dy / maxR);
  };

  const reset = (pointerId?: number) => {
    if (pointerId !== undefined && pointerIdRef.current !== pointerId) return;
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Movement Joystick"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        reset(e.pointerId);
      }}
      onPointerCancel={(e) => reset(e.pointerId)}
      className="relative w-24 h-24 rounded-full bg-[#14181f]/68 border border-white/16 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
    >
      <div className="absolute w-12 h-12 rounded-full border border-white/8 pointer-events-none" />
      <div
        className="w-10 h-10 rounded-full bg-[#f4f1eb]/90 shadow-lg pointer-events-none"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}

function SwatchRow({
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
      <span className="text-[11px] text-[#a5a097]">{label}</span>
      <div className="flex items-center gap-2">
        {colors.map((col) => (
          <button
            key={col}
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
