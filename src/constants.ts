import { MenuItem } from './types';

export const MENU_DATA: MenuItem[] = [
  {
    id: '1',
    name: 'Thakali Thali (Veg)',
    description: 'Traditional Nepali meal with rice, lentils, seasonal vegetables, and pickles.',
    price: 450,
    category: 'Nepali',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Basmati Rice', 'Black Lentil', 'Mustard Greens', 'Gundruk', 'Achar'],
    calories: 650,
    chefTips: 'Mix the ghee with rice for the most authentic experience.',
    spiceLevel: 'Medium',
    isChefSpecial: true
  },
  {
    id: '2',
    name: 'Chicken Mo:Mo',
    description: 'Steamed dumplings filled with minced chicken and spices, served with tomato chutney.',
    price: 300,
    category: 'Non-Veg',
    image: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Minced Chicken', 'Onion', 'Ginger', 'Garlic', 'Himalayan Spices'],
    calories: 450,
    chefTips: 'Dip generously in our signature tomato-sesame chutney.',
    spiceLevel: 'Medium'
  },
  {
    id: '3',
    name: 'Paneer Butter Masala',
    description: 'Cottage cheese cubes in a thick and creamy tomato-based gravy.',
    price: 350,
    category: 'Veg',
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Paneer', 'Tomato', 'Cream', 'Butter', 'Cashew Paste'],
    calories: 550,
    chefTips: 'Best paired with our Garlic Naan.',
    spiceLevel: 'Mild'
  },
  {
    id: '4',
    name: 'Royal Signature Lamb',
    description: 'Slow-cooked lamb with our secret blend of Himalayan herbs.',
    price: 850,
    category: 'Signature',
    image: 'https://images.unsplash.com/photo-1603048297172-c92544798d5a?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Local Lamb', 'Himalayan Herbs', 'Dry Red Chili', 'Mustard Oil'],
    calories: 720,
    chefTips: 'The meat is slow-cooked for 6 hours to achieve maximum tenderness.',
    spiceLevel: 'Hot',
    isChefSpecial: true
  },
  {
    id: '5',
    name: 'Mutton Sekuwa',
    description: 'Traditional Nepali grilled goat meat marinated in local spices.',
    price: 550,
    category: 'Nepali',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Goat Meat', 'Ginger-Garlic Paste', 'Cumin', 'Coriander', 'Lemon'],
    calories: 480,
    chefTips: 'Enjoy with a side of puffed rice (Chiura) and spicy radish pickle.',
    spiceLevel: 'Medium'
  },
  {
    id: '6',
    name: 'Veg Protein Salad',
    description: 'A healthy and nutritious mix of fresh greens, sprouts, and protein-rich legumes.',
    price: 280,
    category: 'Veg',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop',
    ingredients: ['Mixed Greens', 'Chickpeas', 'Moong Sprouts', 'Pomegranate', 'Lemon Dressing'],
    calories: 320,
    chefTips: 'A perfect light meal for health-conscious diners.',
    spiceLevel: 'Mild'
  }
];

export const REVIEWS = [
  {
    id: '1',
    author: 'Sagar Thapa',
    rating: 5,
    text: 'One of the best venues in Kathmandu for weddings. Staff is professional and food is exceptional.',
    date: '2 months ago'
  },
  {
    id: '2',
    author: 'Priyanka Sharma',
    rating: 5,
    text: 'Amazing hospitality and beautiful ambiance. Royal Signature Lamb is a must-try!',
    date: '1 month ago'
  },
  {
    id: '3',
    author: 'Ramesh Karki',
    rating: 4,
    text: 'Great place for corporate events. Spacious halls and excellent technical support.',
    date: '3 weeks ago'
  }
];

export const VENUE_INFO = {
  name: "Royal Majestic Events & Restaurant",
  englishName: "Royal Majestic Events & Restaurant",
  location: "Tinkune, Kathmandu, Nepal",
  mapUrl: "https://www.google.com/maps/place/Royal+Majestic+Events+%26+Restaurant/@27.6861408,85.3458947,17z/data=!3m1!4b1!4m6!3m5!1s0x39eb198c5e17e051:0x2ee8564d01ed595b!8m2!3d27.6861408!4d85.3484696!16s%2Fg%2F11bzwqd1sz",
  capacity: {
    dining: 200,
    wedding: 1000,
    corporate: 300
  },
  features: [
    "Grand Banquet Hall (1000+ Capacity)",
    "Boutique Dining Experience",
    "State-of-the-art Meeting Rooms",
    "Dedicated VIP Lounge",
    "Secure Multi-level Parking",
    "Exquisite In-house Catering"
  ],
  social: {
    facebook: "https://www.facebook.com/royalloungebanquet",
    instagram: "https://www.instagram.com/royalmajestic_nepal",
    twitter: "https://twitter.com/royalmajestic"
  }
};
