export type CityFoodPlace = 'restaurant' | 'park' | 'mall';

export interface CityFoodItem {
  id: string;
  name: string;
  place: CityFoodPlace;
  category: string;
  price: string;
  color: string;
  reaction: string;
}

export const CITY_FOOD_ITEMS: CityFoodItem[] = [
  // === ROSEWOOD VEG RESTAURANT (South Indian + Pure Veg Classics) ===
  { id: 'masala_dosa', name: 'Masala Dosa', place: 'restaurant', category: 'Dosa', price: '₹90', color: '#e5a64a', reaction: 'Crispy golden Masala Dosa with coconut chutney — pure heaven!' },
  { id: 'plain_dosa', name: 'Ghee Roast Dosa', place: 'restaurant', category: 'Dosa', price: '₹80', color: '#f0b85c', reaction: 'So crunchy and buttery, sharing bites with you!' },
  { id: 'rava_dosa', name: 'Rava Dosa', place: 'restaurant', category: 'Dosa', price: '₹95', color: '#d89b45', reaction: 'Spiced crisp rava dosa tastes amazing hot!' },
  { id: 'idli_sambar', name: 'Idli Sambar', place: 'restaurant', category: 'Tiffin', price: '₹60', color: '#f5f2eb', reaction: 'Soft fluffy idlis dipped in warm tangy sambar!' },
  { id: 'veg_palav', name: 'Veg Palav', place: 'restaurant', category: 'Rice', price: '₹110', color: '#9ec45a', reaction: 'Fragrant green masala Veg Palav with fresh raita!' },
  { id: 'medu_vada', name: 'Medu Vada', place: 'restaurant', category: 'Tiffin', price: '₹65', color: '#b57234', reaction: 'Crispy outside, soft inside — best paired with chutney!' },
  { id: 'poori_bhaji', name: 'Poori Bhaji', place: 'restaurant', category: 'Tiffin', price: '₹85', color: '#e8b954', reaction: 'Puffy warm pooris with spiced potato bhaji!' },
  { id: 'pongal', name: 'Ghee Pongal', place: 'restaurant', category: 'Tiffin', price: '₹75', color: '#f0d27a', reaction: 'Comforting pepper-cashew Ghee Pongal!' },
  { id: 'uttapam', name: 'Onion Uttapam', place: 'restaurant', category: 'Dosa', price: '₹85', color: '#e6b87a', reaction: 'Thick savory uttapam loaded with caramelized onions!' },
  { id: 'paneer_biryani', name: 'Paneer Biryani', place: 'restaurant', category: 'Rice', price: '₹160', color: '#d97a38', reaction: 'Aromatic dum Paneer Biryani — sharing this bowl together!' },
  { id: 'curd_rice', name: 'Curd Rice', place: 'restaurant', category: 'Rice', price: '₹70', color: '#fafaf7', reaction: 'Cool tempered Curd Rice with pomegranate!' },
  { id: 'filter_coffee', name: 'Filter Coffee', place: 'restaurant', category: 'Drinks', price: '₹45', color: '#7a4a2a', reaction: 'Frothy hot South Indian Filter Coffee!' },
  { id: 'badam_milk', name: 'Badam Milk', place: 'restaurant', category: 'Drinks', price: '₹60', color: '#f5dd8a', reaction: 'Warm saffron Badam Milk with almond slivers!' },

  // === BLOSSOM PARK FOOD SHOPS (Pani Puri, Bhel Puri, Ice Cream, Juice) ===
  { id: 'pani_puri', name: 'Pani Puri', place: 'park', category: 'Chaat', price: '₹40', color: '#61b85a', reaction: 'Tangy spicy mint water crunch — one more plate please!' },
  { id: 'bhel_puri', name: 'Bhel Puri', place: 'park', category: 'Chaat', price: '₹45', color: '#e6a845', reaction: 'Sweet, tangy, crunchy Bhel Puri right in the park!' },
  { id: 'sev_puri', name: 'Sev Puri', place: 'park', category: 'Chaat', price: '₹50', color: '#f2be49', reaction: 'Loaded Sev Puri with chutneys & crisp sev!' },
  { id: 'dahi_puri', name: 'Dahi Puri', place: 'park', category: 'Chaat', price: '₹55', color: '#f7f1e8', reaction: 'Cool creamy Dahi Puri melting in every bite!' },
  { id: 'masala_puri', name: 'Masala Puri', place: 'park', category: 'Chaat', price: '₹50', color: '#cc6a38', reaction: 'Steaming hot crushed Masala Puri perfection!' },
  { id: 'mango_icecream', name: 'Mango Ice Cream', place: 'park', category: 'Ice Cream', price: '₹60', color: '#ffc23b', reaction: 'Sweet Alphonso Mango scoop under the pink trees!' },
  { id: 'choco_cone', name: 'Chocolate Cone', place: 'park', category: 'Ice Cream', price: '₹65', color: '#6b3e26', reaction: 'Rich waffle-cone chocolate ice cream — don’t let it drip!' },
  { id: 'straw_sundae', name: 'Strawberry Sundae', place: 'park', category: 'Ice Cream', price: '₹80', color: '#ff7fa8', reaction: 'Pink strawberry sundae matching the blossom park!' },
  { id: 'malai_kulfi', name: 'Malai Kulfi', place: 'park', category: 'Ice Cream', price: '₹50', color: '#f2e0b6', reaction: 'Traditional creamy pistachio Malai Kulfi!' },
  { id: 'sugarcane_juice', name: 'Sugarcane Juice', place: 'park', category: 'Drinks', price: '₹35', color: '#b4e05a', reaction: 'Refreshing chilled sugarcane juice with lemon & ginger!' },
  { id: 'butter_popcorn', name: 'Butter Popcorn', place: 'park', category: 'Snacks', price: '₹40', color: '#f7dc74', reaction: 'Warm buttery popcorn to share on our park walk!' },

  // === MALL 4F FOOD COURT (Quick Veg Bites & Drinks) ===
  { id: 'mall_pizza', name: 'Margherita Pizza', place: 'mall', category: 'Food Court', price: '₹180', color: '#e85d3f', reaction: 'Cheesy hot slice right at the 4th floor Food Court!' },
  { id: 'mall_burger', name: 'Veg Cheese Burger', place: 'mall', category: 'Food Court', price: '₹120', color: '#d9913b', reaction: 'Crispy veggie patty & melted cheese with fries!' },
  { id: 'mall_noodles', name: 'Hakka Veg Noodles', place: 'mall', category: 'Food Court', price: '₹140', color: '#e3b857', reaction: 'Sizzling wok-tossed Hakka noodles!' },
  { id: 'mall_dosa', name: 'Mini Masala Dosa', place: 'mall', category: 'Food Court', price: '₹95', color: '#e5a64a', reaction: 'Even at the mall, nothing beats a hot Masala Dosa!' },
  { id: 'mall_sundae', name: 'Oreo Shake', place: 'mall', category: 'Drinks', price: '₹110', color: '#6b5a52', reaction: 'Thick creamy Oreo milkshake with whipped cream!' },
  { id: 'mall_mojito', name: 'Mint Lime Cooler', place: 'mall', category: 'Drinks', price: '₹85', color: '#6be3a7', reaction: 'Sparkling fresh mint lime cooler after shopping!' },
];
