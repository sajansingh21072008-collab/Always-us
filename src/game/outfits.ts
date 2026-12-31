export type OutfitGender = 'boy' | 'girl';

export type TopStyle =
  | 'casual_tee'
  | 'dress_shirt'
  | 'tucked_shirt'
  | 'oversized_shirt'
  | 'blazer_suit'
  | 'hoodie'
  | 'leather_jacket'
  | 'kurta'
  | 'polo'
  | 'crop_top'
  | 'saree_blouse'
  | 'lehenga_choli'
  | 'gown_bodice'
  | 'kurti'
  | 'sundress_top';

export type BottomStyle =
  | 'jeans'
  | 'dress_pants'
  | 'chinos'
  | 'shorts'
  | 'joggers'
  | 'dhoti_pajama'
  | 'saree_drape'
  | 'lehenga_skirt'
  | 'gown_skirt'
  | 'mini_skirt'
  | 'high_waist_pant'
  | 'wide_pants'
  | 'cargo_pants'
  | 'sundress_skirt';

export type OutfitCategory = 'all' | 'formal' | 'ethnic' | 'casual' | 'party' | 'pool';

export interface OutfitConfig {
  id: string;
  gender: OutfitGender;
  topStyle: TopStyle;
  bottomStyle: BottomStyle;
  topColor: string;
  accentColor: string; // collar / border / zari / tie / lapel
  bottomColor: string;
  shoeColor: string;
  hasBelt?: boolean;
  hasTie?: boolean;
  hasWatch?: boolean;
  hasChain?: boolean;
  hasGlasses?: boolean;
  hasEarrings?: boolean;
  hasBindi?: boolean;
  hasDupatta?: boolean;
  dupattaColor?: string;
}

export interface OutfitPreset extends OutfitConfig {
  label: string;
  tag: string;
  category: Exclude<OutfitCategory, 'all'>;
}

export const TOP_STYLE_LABELS: Record<TopStyle, string> = {
  casual_tee: 'T-Shirt',
  dress_shirt: 'Dress Shirt',
  tucked_shirt: 'Tucked Shirt',
  oversized_shirt: 'Relaxed Shirt',
  blazer_suit: 'Blazer Suit',
  hoodie: 'Hoodie',
  leather_jacket: 'Leather Jacket',
  kurta: 'Royal Kurta',
  polo: 'Polo Shirt',
  crop_top: 'Crop Top',
  saree_blouse: 'Saree Blouse',
  lehenga_choli: 'Lehenga Choli',
  gown_bodice: 'Gown Bodice',
  kurti: 'Anarkali Kurti',
  sundress_top: 'Sundress Top',
};

export const BOTTOM_STYLE_LABELS: Record<BottomStyle, string> = {
  jeans: 'Denim Jeans',
  dress_pants: 'Dress Pants',
  chinos: 'Slim Chinos',
  shorts: 'Shorts',
  joggers: 'Joggers',
  dhoti_pajama: 'Churidar',
  saree_drape: 'Saree Drape',
  lehenga_skirt: 'Lehenga Skirt',
  gown_skirt: 'Gown Skirt',
  mini_skirt: 'Pleated Skirt',
  high_waist_pant: 'High-Waist Pant',
  wide_pants: 'Wide-Leg Pant',
  cargo_pants: 'Cargo Pants',
  sundress_skirt: 'Flared Dress',
};

export const BOY_TOP_STYLES: TopStyle[] = [
  'dress_shirt',
  'blazer_suit',
  'casual_tee',
  'polo',
  'hoodie',
  'leather_jacket',
  'kurta',
];

export const BOY_BOTTOM_STYLES: BottomStyle[] = [
  'dress_pants',
  'jeans',
  'chinos',
  'joggers',
  'shorts',
  'dhoti_pajama',
];

export const GIRL_TOP_STYLES: TopStyle[] = [
  'tucked_shirt',
  'oversized_shirt',
  'crop_top',
  'blazer_suit',
  'saree_blouse',
  'lehenga_choli',
  'gown_bodice',
  'sundress_top',
  'casual_tee',
  'hoodie',
];

export const GIRL_BOTTOM_STYLES: BottomStyle[] = [
  'wide_pants',
  'high_waist_pant',
  'jeans',
  'cargo_pants',
  'saree_drape',
  'lehenga_skirt',
  'mini_skirt',
  'gown_skirt',
  'sundress_skirt',
  'shorts',
];

export const BOY_OUTFITS: OutfitPreset[] = [
  {
    id: 'boy_white_formal',
    gender: 'boy',
    label: 'Crisp Oxford',
    tag: 'Shirt & Pant',
    category: 'formal',
    topStyle: 'dress_shirt',
    bottomStyle: 'dress_pants',
    topColor: '#f3f1ec',
    accentColor: '#d0d7e2',
    bottomColor: '#1f293b',
    shoeColor: '#2c1e16',
    hasBelt: true,
    hasWatch: true,
  },
  {
    id: 'boy_tuxedo',
    gender: 'boy',
    label: 'Midnight Tux',
    tag: 'Suit & Tie',
    category: 'party',
    topStyle: 'blazer_suit',
    bottomStyle: 'dress_pants',
    topColor: '#1c2028',
    accentColor: '#c43248',
    bottomColor: '#161920',
    shoeColor: '#121215',
    hasBelt: true,
    hasTie: true,
    hasWatch: true,
  },
  {
    id: 'boy_sky_chino',
    gender: 'boy',
    label: 'Sky Smart',
    tag: 'Shirt & Chino',
    category: 'formal',
    topStyle: 'dress_shirt',
    bottomStyle: 'chinos',
    topColor: '#7caed4',
    accentColor: '#f0f4f8',
    bottomColor: '#b99c74',
    shoeColor: '#6d472c',
    hasBelt: true,
    hasWatch: true,
  },
  {
    id: 'boy_leather_street',
    gender: 'boy',
    label: 'Biker Moto',
    tag: 'Jacket & Jean',
    category: 'party',
    topStyle: 'leather_jacket',
    bottomStyle: 'jeans',
    topColor: '#232429',
    accentColor: '#e5e7eb',
    bottomColor: '#2f4968',
    shoeColor: '#1e1f24',
    hasChain: true,
    hasGlasses: true,
  },
  {
    id: 'boy_royal_kurta',
    gender: 'boy',
    label: 'Royal Maroon',
    tag: 'Kurta Set',
    category: 'ethnic',
    topStyle: 'kurta',
    bottomStyle: 'dhoti_pajama',
    topColor: '#7a1f32',
    accentColor: '#e0b863',
    bottomColor: '#f2ead8',
    shoeColor: '#6e4526',
    hasWatch: true,
  },
  {
    id: 'boy_emerald_kurta',
    gender: 'boy',
    label: 'Jade Festive',
    tag: 'Silk Kurta',
    category: 'ethnic',
    topStyle: 'kurta',
    bottomStyle: 'dhoti_pajama',
    topColor: '#1d5e4f',
    accentColor: '#f0cc75',
    bottomColor: '#efe7d6',
    shoeColor: '#5b3920',
    hasChain: true,
  },
  {
    id: 'boy_navy_blazer',
    gender: 'boy',
    label: 'Gold Blazer',
    tag: 'Date Night',
    category: 'formal',
    topStyle: 'blazer_suit',
    bottomStyle: 'chinos',
    topColor: '#1d3454',
    accentColor: '#e6be6a',
    bottomColor: '#d8ceb8',
    shoeColor: '#5e3c24',
    hasBelt: true,
    hasWatch: true,
  },
  {
    id: 'boy_sage_pool',
    gender: 'boy',
    label: 'Poolside Polo',
    tag: 'Polo & Short',
    category: 'pool',
    topStyle: 'polo',
    bottomStyle: 'shorts',
    topColor: '#558778',
    accentColor: '#f2ede4',
    bottomColor: '#d8c3a5',
    shoeColor: '#f2efe9',
    hasGlasses: true,
  },
  {
    id: 'boy_mint_resort',
    gender: 'boy',
    label: 'Linen Breeze',
    tag: 'Resort Shirt',
    category: 'pool',
    topStyle: 'dress_shirt',
    bottomStyle: 'shorts',
    topColor: '#8ec7bd',
    accentColor: '#f5f5f2',
    bottomColor: '#f0ece1',
    shoeColor: '#c49b6c',
    hasGlasses: true,
  },
  {
    id: 'boy_cozy_hoodie',
    gender: 'boy',
    label: 'Cloud Hoodie',
    tag: 'Loungewear',
    category: 'casual',
    topStyle: 'hoodie',
    bottomStyle: 'joggers',
    topColor: '#4c5f7a',
    accentColor: '#dce3ed',
    bottomColor: '#2c3038',
    shoeColor: '#f0ece6',
  },
];

export const GIRL_OUTFITS: OutfitPreset[] = [
  {
    id: 'girl_mocha_shirt_pant',
    gender: 'girl',
    label: 'Mocha Aesthetic',
    tag: 'Shirt & Pant',
    category: 'casual',
    topStyle: 'tucked_shirt',
    bottomStyle: 'wide_pants',
    topColor: '#f6f1ea',
    accentColor: '#d9c5b2',
    bottomColor: '#8d6e58',
    shoeColor: '#f2ece4',
    hasBelt: true,
    hasWatch: true,
    hasChain: true,
    hasEarrings: true,
  },
  {
    id: 'girl_sage_oversized',
    gender: 'girl',
    label: 'Sage Street',
    tag: 'Shirt & Jean',
    category: 'casual',
    topStyle: 'oversized_shirt',
    bottomStyle: 'jeans',
    topColor: '#9eb8a8',
    accentColor: '#f4f6f2',
    bottomColor: '#5c7c9e',
    shoeColor: '#f7f5f0',
    hasChain: true,
    hasGlasses: true,
    hasEarrings: true,
  },
  {
    id: 'girl_sky_shirt_pant',
    gender: 'girl',
    label: 'Cloud Linen',
    tag: 'Shirt & Pant',
    category: 'formal',
    topStyle: 'tucked_shirt',
    bottomStyle: 'high_waist_pant',
    topColor: '#a6c8e0',
    accentColor: '#f7f9fc',
    bottomColor: '#f2eee6',
    shoeColor: '#d6be9c',
    hasBelt: true,
    hasWatch: true,
    hasEarrings: true,
  },
  {
    id: 'girl_pink_croptop',
    gender: 'girl',
    label: 'Blush Crop',
    tag: 'Crop & Jean',
    category: 'casual',
    topStyle: 'crop_top',
    bottomStyle: 'jeans',
    topColor: '#f09bb0',
    accentColor: '#fff0f4',
    bottomColor: '#4c7198',
    shoeColor: '#f5f2ec',
    hasChain: true,
    hasEarrings: true,
  },
  {
    id: 'girl_sage_cargo',
    gender: 'girl',
    label: 'Y2K Cargo',
    tag: 'Crop & Cargo',
    category: 'casual',
    topStyle: 'crop_top',
    bottomStyle: 'cargo_pants',
    topColor: '#f7f2ec',
    accentColor: '#d9c8b4',
    bottomColor: '#6d7a64',
    shoeColor: '#f3f1ec',
    hasChain: true,
    hasWatch: true,
    hasGlasses: true,
  },
  {
    id: 'girl_black_blazer',
    gender: 'girl',
    label: 'Noir Power',
    tag: 'Blazer & Pant',
    category: 'formal',
    topStyle: 'blazer_suit',
    bottomStyle: 'wide_pants',
    topColor: '#22242d',
    accentColor: '#f2d0b4',
    bottomColor: '#2a2d36',
    shoeColor: '#1a1b20',
    hasBelt: true,
    hasWatch: true,
    hasChain: true,
    hasEarrings: true,
  },
  {
    id: 'girl_pastel_pink_saree',
    gender: 'girl',
    label: 'Rose Chiffon',
    tag: 'Pastel Saree',
    category: 'ethnic',
    topStyle: 'saree_blouse',
    bottomStyle: 'saree_drape',
    topColor: '#f2a5b8',
    accentColor: '#f7dfd4',
    bottomColor: '#f5b8c7',
    shoeColor: '#f2d6c4',
    hasEarrings: true,
    hasBindi: true,
    hasChain: true,
    hasDupatta: true,
    dupattaColor: '#f7c5d2',
  },
  {
    id: 'girl_lavender_saree',
    gender: 'girl',
    label: 'Lilac Organza',
    tag: 'Sheer Saree',
    category: 'ethnic',
    topStyle: 'saree_blouse',
    bottomStyle: 'saree_drape',
    topColor: '#b99ce0',
    accentColor: '#ece4f8',
    bottomColor: '#c9b2e8',
    shoeColor: '#e6ddf5',
    hasEarrings: true,
    hasBindi: true,
    hasDupatta: true,
    dupattaColor: '#d3bff0',
  },
  {
    id: 'girl_midnight_saree',
    gender: 'girl',
    label: 'Noir Sequins',
    tag: 'Party Saree',
    category: 'party',
    topStyle: 'saree_blouse',
    bottomStyle: 'saree_drape',
    topColor: '#1e1f28',
    accentColor: '#e8d098',
    bottomColor: '#272936',
    shoeColor: '#d9bd7a',
    hasEarrings: true,
    hasChain: true,
    hasDupatta: true,
    dupattaColor: '#242633',
  },
  {
    id: 'girl_blush_lehenga',
    gender: 'girl',
    label: 'Peach Lehenga',
    tag: 'Pastel Flare',
    category: 'ethnic',
    topStyle: 'lehenga_choli',
    bottomStyle: 'lehenga_skirt',
    topColor: '#f0b2a3',
    accentColor: '#f5d9a8',
    bottomColor: '#f5c2b6',
    shoeColor: '#e8c796',
    hasEarrings: true,
    hasBindi: true,
    hasChain: true,
    hasDupatta: true,
    dupattaColor: '#fce4dc',
  },
  {
    id: 'girl_emerald_lehenga',
    gender: 'girl',
    label: 'Mint Lehenga',
    tag: 'Mirror Work',
    category: 'ethnic',
    topStyle: 'lehenga_choli',
    bottomStyle: 'lehenga_skirt',
    topColor: '#2e8772',
    accentColor: '#f2d999',
    bottomColor: '#3ca38b',
    shoeColor: '#e6cb8e',
    hasEarrings: true,
    hasBindi: true,
    hasChain: true,
    hasDupatta: true,
    dupattaColor: '#b8e3d6',
  },
  {
    id: 'girl_lavender_skirt',
    gender: 'girl',
    label: 'Lilac Date',
    tag: 'Crop & Skirt',
    category: 'party',
    topStyle: 'crop_top',
    bottomStyle: 'mini_skirt',
    topColor: '#c3a4eb',
    accentColor: '#f7f2ff',
    bottomColor: '#2a2433',
    shoeColor: '#f5f2ec',
    hasChain: true,
    hasEarrings: true,
  },
  {
    id: 'girl_champagne_gown',
    gender: 'girl',
    label: 'Satin Gown',
    tag: 'Evening Glam',
    category: 'party',
    topStyle: 'gown_bodice',
    bottomStyle: 'gown_skirt',
    topColor: '#e6c6a2',
    accentColor: '#fff4e0',
    bottomColor: '#d9b28a',
    shoeColor: '#f0d49c',
    hasChain: true,
    hasEarrings: true,
  },
  {
    id: 'girl_ivory_sundress',
    gender: 'girl',
    label: 'Ivory Resort',
    tag: 'Sundress',
    category: 'pool',
    topStyle: 'sundress_top',
    bottomStyle: 'sundress_skirt',
    topColor: '#f7f1e6',
    accentColor: '#f0aab8',
    bottomColor: '#f4ecde',
    shoeColor: '#d4a678',
    hasGlasses: true,
    hasChain: true,
  },
  {
    id: 'girl_coral_pool',
    gender: 'girl',
    label: 'Coral Breeze',
    tag: 'Crop & Short',
    category: 'pool',
    topStyle: 'crop_top',
    bottomStyle: 'shorts',
    topColor: '#f07c8a',
    accentColor: '#fff5f7',
    bottomColor: '#f5f2ec',
    shoeColor: '#f7f5f0',
    hasGlasses: true,
  },
];

export const DEFAULT_BOY_OUTFIT: OutfitConfig = { ...BOY_OUTFITS[2] }; // Sky Smart Shirt & Chino
export const DEFAULT_GIRL_OUTFIT: OutfitConfig = { ...GIRL_OUTFITS[0] }; // Mocha Aesthetic Shirt & Wide-Leg Pant

export const GARMENT_SWATCHES = [
  '#f6f1ea',
  '#1f242e',
  '#5c7c9e',
  '#a6c8e0',
  '#b51f3b',
  '#f07c8a',
  '#f2a5b8',
  '#2e8772',
  '#9eb8a8',
  '#8ec7bd',
  '#8d6e58',
  '#c3a4eb',
  '#f0b2a3',
  '#e6c6a2',
  '#d9c5b2',
  '#f2d999',
];

export const COUPLE_MATCH_PAIRS: { boy: string; girl: string; label: string }[] = [
  { boy: 'boy_sky_chino', girl: 'girl_mocha_shirt_pant', label: 'Aesthetic Cafe' },
  { boy: 'boy_royal_kurta', girl: 'girl_pastel_pink_saree', label: 'Pastel Romance' },
  { boy: 'boy_tuxedo', girl: 'girl_midnight_saree', label: 'Cocktail Glam' },
  { boy: 'boy_emerald_kurta', girl: 'girl_emerald_lehenga', label: 'Mint Festive' },
  { boy: 'boy_white_formal', girl: 'girl_black_blazer', label: 'Power Couple' },
  { boy: 'boy_mint_resort', girl: 'girl_ivory_sundress', label: 'Pool Resort' },
  { boy: 'boy_navy_blazer', girl: 'girl_champagne_gown', label: 'Starlight Gala' },
];
