import { DEFAULT_BOY_OUTFIT, DEFAULT_GIRL_OUTFIT, OutfitConfig } from './outfits';

export type EmoteType =
  | 'none'
  | 'hug'
  | 'sidehug'
  | 'kiss'
  | 'foreheadkiss'
  | 'cheekkiss'
  | 'blowkiss'
  | 'cuddle'
  | 'holdhands'
  | 'slowdance'
  | 'propose'
  | 'shy'
  | 'blush'
  | 'heartarms'
  | 'pathead'
  | 'boop'
  | 'piggyback'
  | 'handshake'
  | 'highfive'
  | 'fistbump'
  | 'wave'
  | 'bow'
  | 'salute'
  | 'wink'
  | 'laugh'
  | 'cheer'
  | 'jumpjoy'
  | 'spin'
  | 'groove'
  | 'dab'
  | 'sing'
  | 'scold'
  | 'angry'
  | 'sad'
  | 'happy'
  | 'sleep_hug'
  | 'sleep_shoulder';

export type ActivityType =
  | 'idle'
  | 'walk'
  | 'sit_floor'
  | 'sit_sofa_l'
  | 'sit_sofa_r'
  | 'watch_tv'
  | 'bed_sit_edge'
  | 'bed_sit_lean'
  | 'bed_sit_cross'
  | 'bed_sit_kneel'
  | 'bed_both_hands'
  | 'bed_side_hug'
  | 'bed_talk'
  | 'sleep_l'
  | 'sleep_r'
  | 'sit_dining_l'
  | 'sit_dining_r'
  | 'sit_bench_window'
  | 'sit_bench_garden'
  | 'sit_stump_l'
  | 'sit_stump_r'
  | 'cook_stove'
  | 'cook_watch'
  | 'sit_pond_table_l'
  | 'sit_pond_table_r'
  | 'lounger_l'
  | 'lounger_r'
  | 'swim_l'
  | 'swim_r'
  | 'drive_car'
  | 'ride_car'
  | 'ride_bike'
  | 'pillion_bike'
  | 'ride_cycle'
  | 'pillion_cycle';

export type CarId = 'lambo' | 'thar' | 'bmw';

export type WorldMode = 'home' | 'city';

export type VehicleId = 'lambo' | 'thar' | 'bmw' | 'police' | 'bike' | 'cycle';

export type VehicleKind = 'car' | 'bike' | 'cycle';

export type CityPlaceId = 'hub' | 'park' | 'pool' | 'restaurant' | 'market' | 'homes' | 'mall' | 'skytower' | 'school' | 'police' | 'bridge';

export interface ActiveVehicleHUD {
  id: VehicleId;
  kind: VehicleKind;
  label: string;
  speedKmh: number;
  withPartner: boolean;
}

export interface CityPlaceHUD {
  id: CityPlaceId;
  label: string;
  x: number;
  z: number;
}

export type TVChannel = 'off' | 'sunset' | 'racing' | 'fireplace' | 'aquarium';

export type TimePreset = 'dawn' | 'day' | 'golden' | 'night';

export type RoofMode = 'auto' | 'off' | 'on';

export type CameraMode = 'follow' | 'close' | 'overview' | 'cinema';

export type BuildBlockType = 'oak' | 'quartz' | 'glass' | 'brick' | 'lantern' | 'flower';

export type HairStyle = 'short' | 'swept' | 'bob' | 'bun' | 'long' | 'wavy' | 'ponytail' | 'halfup';

export interface PartnerAppearance {
  name: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  shirtAccent: string;
  pants: string;
  shoes: string;
  eyes: string;
  outfit: OutfitConfig;
}

export interface HouseSettings {
  tvChannel: TVChannel;
  lightsOn: boolean;
  fireplaceOn: boolean;
  musicOn: boolean;
  doorOpen: boolean;
  roofMode: RoofMode;
  timePreset: TimePreset;
  partnerFollow: boolean;
}

export interface GameHUDState {
  zone: string;
  timePreset: TimePreset;
  tvChannel: TVChannel;
  lightsOn: boolean;
  fireplaceOn: boolean;
  musicOn: boolean;
  doorOpen: boolean;
  roofMode: RoofMode;
  cameraMode: CameraMode;
  partnerFollow: boolean;
  activeEmote: EmoteType;
  playerActivity: ActivityType;
  partnerActivity: ActivityType;
  isHoldingHands: boolean;
  isSleeping: boolean;
  bedTalkLine: string | null;
  isSwimming: boolean;
  isCooking: boolean;
  dinnerServed: boolean;
  activeDishId: string | null;
  isEating: boolean;
  eatReactionLine: string | null;
  wardrobeOpen: 'boy' | 'girl' | null;
  activeCar: CarId | null;
  carSpeedKmh: number;
  worldMode: WorldMode;
  activeVehicle: ActiveVehicleHUD | null;
  partnerWithPlayer: boolean;
  partnerPlaceLabel: string;
  playerWorldPos: { x: number; z: number; yaw: number };
  partnerWorldPos: { x: number; z: number };
  cityPlaces: CityPlaceHUD[];
  distanceKm: number;
  activeCitySitLabel: string | null;
  cityTalkLine: string | null;
  inMall: boolean;
  mallFloor: number;
  activeCityFoodPlace: 'restaurant' | 'park' | 'mall' | null;
  activeCityDishId: string | null;
  cityFoodReaction: string | null;
  buildMode: boolean;
  selectedBlock: BuildBlockType;
  placedBlockCount: number;
  nearbyPrompt: { id: string; label: string; key: string } | null;
  playerName: string;
  partnerName: string;
  moodLabel: string;
  errorMessage: string | null;
}

export const DEFAULT_PLAYER_APPEARANCE: PartnerAppearance = {
  name: 'Alex',
  skin: '#f0c7a4',
  hair: '#3b2820',
  hairStyle: 'swept',
  shirt: DEFAULT_BOY_OUTFIT.topColor,
  shirtAccent: DEFAULT_BOY_OUTFIT.accentColor,
  pants: DEFAULT_BOY_OUTFIT.bottomColor,
  shoes: DEFAULT_BOY_OUTFIT.shoeColor,
  eyes: '#2b3b4e',
  outfit: { ...DEFAULT_BOY_OUTFIT },
};

export const DEFAULT_PARTNER_APPEARANCE: PartnerAppearance = {
  name: 'Maya',
  skin: '#e8b996',
  hair: '#2a1d19',
  hairStyle: 'long',
  shirt: DEFAULT_GIRL_OUTFIT.topColor,
  shirtAccent: DEFAULT_GIRL_OUTFIT.accentColor,
  pants: DEFAULT_GIRL_OUTFIT.bottomColor,
  shoes: DEFAULT_GIRL_OUTFIT.shoeColor,
  eyes: '#3b2a22',
  outfit: { ...DEFAULT_GIRL_OUTFIT },
};

export const TV_CHANNEL_LABELS: Record<TVChannel, string> = {
  off: 'TV Off',
  sunset: 'Sunset Cinema',
  racing: 'Voxel Racing',
  fireplace: 'Fireplace Loop',
  aquarium: 'Aquarium',
};

export const TIME_PRESET_LABELS: Record<TimePreset, string> = {
  dawn: 'Dawn',
  day: 'Day',
  golden: 'Golden Hour',
  night: 'Night',
};

export const BUILD_BLOCK_META: Record<BuildBlockType, { label: string; color: string }> = {
  oak: { label: 'Oak', color: '#a87c4f' },
  quartz: { label: 'Quartz', color: '#eae6de' },
  glass: { label: 'Glass', color: '#9fd0e8' },
  brick: { label: 'Brick', color: '#9f5243' },
  lantern: { label: 'Lantern', color: '#f5c05b' },
  flower: { label: 'Flower', color: '#e67d9e' },
};
