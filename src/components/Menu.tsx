import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MENU_DATA } from '../constants';
import { Flame, Leaf, Award, Star, ChevronRight, X, Maximize2, Sparkles, Info, UtensilsCrossed, Thermometer, Loader2, Box } from 'lucide-react';
import { MenuItem } from '../types';
import { getSmartRecommendations } from '../services/geminiService';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

const ModelViewer = 'model-viewer' as any;

const getIngredientKcal = (ingredientName: string, totalCalories: number, numIngredients: number) => {
  const baseMap: Record<string, number> = {
    'Basmati Rice': 205,
    'Black Lentil': 120,
    'Mustard Greens': 30,
    'Gundruk': 25,
    'Achar': 40,
    'Minced Chicken': 180,
    'Onion': 15,
    'Ginger': 5,
    'Garlic': 5,
    'Himalayan Spices': 10,
    'Paneer': 220,
    'Tomato': 20,
    'Cream': 110,
    'Butter': 100,
    'Cashew Paste': 90,
    'Local Lamb': 320,
    'Himalayan Herbs': 8,
    'Dry Red Chili': 12,
    'Mustard Oil': 80,
    'Goat Meat': 240,
    'Ginger-Garlic Paste': 15,
    'Cumin': 10,
    'Coriander': 8,
    'Lemon': 5,
    'Mixed Greens': 15,
    'Chickpeas': 140,
    'Moong Sprouts': 60,
    'Pomegranate': 55,
    'Lemon Dressing': 25
  };
  
  if (baseMap[ingredientName]) {
    return baseMap[ingredientName];
  }
  return Math.round(totalCalories / numIngredients);
};

export default function Menu() {
  const { user, isAuthReady } = useAuth();

  const [menuItems, setMenuItems] = useState<any[]>(MENU_DATA);
  const [serverCategories, setServerCategories] = useState<any[]>([]);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['All']);
  const [selectedSpice, setSelectedSpice] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);
  const [selectedImage, setSelectedImage] = useState<any | null>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [isArActive, setIsArActive] = useState(false);

  // Fetch menu items and categories from Firestore
  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'menu/items/data'), (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMenuItems(items);
      setIsMenuLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'menu/items/data');
      setIsMenuLoading(false);
    });

    const unsubCats = onSnapshot(collection(db, 'menu/categories/data'), (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setServerCategories(cats);
    }, (error) => {
      console.error(error);
    });

    return () => {
      unsubItems();
      unsubCats();
    };
  }, []);

  const categories = useMemo(() => {
    const dynamicCats = serverCategories.sort((a, b) => a.order - b.order).map(c => ({ id: c.id, name: c.name }));
    return [
      { id: 'All', name: 'All' },
      { id: 'Specials', name: "Chef's Specials" },
      ...dynamicCats
    ];
  }, [serverCategories]);

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!isAuthReady) return;
      
      setIsLoadingRecs(true);
      try {
        let orderHistory: string[] = [];
        
        if (auth.currentUser) {
          // Wait a bit to ensure Firebase Auth state is fully propagated to Firestore rules engine
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const q = query(
            collection(db, 'bookings'),
            where('userId', '==', auth.currentUser.uid)
          );
          
          try {
            const querySnapshot = await getDocs(q);
            const bookings = querySnapshot.docs.map(doc => doc.data());
            orderHistory = bookings.flatMap(b => b.items || []);
          } catch (error) {
            console.warn('Firestore recommendations query failed:', error);
            // Don't throw here, just continue with empty history
          }
        }

        const recItems = await getSmartRecommendations(orderHistory);
        setRecommendations(recItems);
      } catch (error) {
        console.error('Failed to fetch recommendations:', error);
      } finally {
        setIsLoadingRecs(false);
      }
    };

    fetchRecommendations();
  }, [isAuthReady, user]);

  const toggleCategory = (catId: string) => {
    if (catId === 'All') {
      setSelectedCategories(['All']);
      return;
    }

    setSelectedCategories(prev => {
      const withoutAll = prev.filter(c => c !== 'All');
      if (prev.includes(catId)) {
        const next = withoutAll.filter(c => c !== catId);
        return next.length === 0 ? ['All'] : next;
      } else {
        return [...withoutAll, catId];
      }
    });
  };

  const filteredMenu = useMemo(() => {
    const rawFiltered = menuItems.filter(item => {
      // Omit hidden items immediately
      if (item.status === 'Hidden') return false;

      const categoryMatch = selectedCategories.includes('All') || 
                          (selectedCategories.includes('Specials') && item.isChefSpecial) ||
                          selectedCategories.includes(item.category);
      
      const spiceMatch = !selectedSpice || item.spiceLevel === selectedSpice;
      const priceMatch = item.price >= priceRange[0] && item.price <= priceRange[1];
      
      return categoryMatch && spiceMatch && priceMatch;
    });

    // Group items by category in the order set in admin
    // We achieve grouping by just sorting based on the serverCategories order
    return rawFiltered.sort((a, b) => {
      const catA = serverCategories.find(c => c.id === a.category)?.order || 999;
      const catB = serverCategories.find(c => c.id === b.category)?.order || 999;
      return catA - catB;
    });
  }, [menuItems, selectedCategories, selectedSpice, priceRange, serverCategories]);

  const getIcon = (category: string) => {
    switch(category) {
      case 'Veg': return <Leaf className="w-4 h-4 text-green-500" />;
      case 'Non-Veg': return <Flame className="w-4 h-4 text-royal-blue" />;
      case 'Signature': return <Award className="w-4 h-4 text-majestic-gold" />;
      default: return <Star className="w-4 h-4 text-royal-blue" />;
    }
  };

  const getSpiceColor = (level?: string) => {
    switch(level) {
      case 'Hot': return 'text-red-500';
      case 'Medium': return 'text-orange-500';
      case 'Mild': return 'text-green-500';
      default: return 'text-slate-400';
    }
  };

  return (
    <section id="menu" className="py-32 bg-warm-bg relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter"
          >
            Majestic <span className="text-gradient">Flavors</span>
          </motion.h2>
          <p className="text-slate-500 max-w-xl mx-auto text-lg font-medium">
            From the heart of the Himalayas to your plate. Every dish is a grand masterpiece of flavor and excellence.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="mb-16 glass p-8 rounded-[3rem] border border-white/40">
          <div className="flex flex-col lg:flex-row gap-12 items-center justify-between">
            {/* Categories */}
            <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
              {categories.map(cat => (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={`px-6 py-2.5 rounded-2xl text-xs font-black transition-all ${
                    selectedCategories.includes(cat.id)
                      ? 'bg-gradient-to-r from-royal-blue to-majestic-gold text-white shadow-lg shadow-royal-blue/20' 
                      : 'bg-white/50 text-slate-600 hover:bg-white'
                  }`}
                >
                  {cat.name}
                </motion.button>
              ))}
            </div>

            <div className="flex flex-wrap gap-8 items-center">
              {/* Spice Level */}
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Spice</span>
                <div className="flex gap-2">
                  {['Mild', 'Medium', 'Hot'].map(level => (
                    <button
                      key={level}
                      onClick={() => setSelectedSpice(selectedSpice === level ? null : level)}
                      className={`px-4 py-1.5 rounded-xl text-[10px] font-black transition-all border ${
                        selectedSpice === level 
                          ? 'bg-royal-blue text-white border-royal-blue' 
                          : 'border-slate-200 text-slate-500 hover:border-royal-blue'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Price</span>
                <input 
                  type="range" 
                  min="0" 
                  max="1000" 
                  step="50"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                  className="w-32 accent-royal-blue"
                />
                <span className="text-xs font-black text-royal-blue">Up to Rs. {priceRange[1]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <div className="mb-20">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 rounded-2xl bg-royal-blue/10 text-royal-blue">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Recommended for You</h3>
                <p className="text-slate-500 text-sm font-medium">AI-powered suggestions based on popular pairings</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {recommendations.slice(0, 2).map((item, index) => {
                const isDiningTheme = index === 0;
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    key={`rec-${item.id}`}
                    className={`group rounded-[2.5rem] p-8 flex gap-6 items-center border-2 transition-all cursor-pointer ${
                      isDiningTheme 
                        ? 'bg-gradient-to-br from-slate-900 via-slate-950 to-royal-blue/20 text-white border-majestic-gold/30 hover:border-majestic-gold shadow-2xl'
                        : 'bg-gradient-to-br from-royal-blue/30 via-slate-900 to-slate-950 text-white border-royal-blue/30 hover:border-royal-blue shadow-2xl'
                    }`}
                    onClick={() => setSelectedImage(item)}
                  >
                    <div className="w-28 h-28 rounded-2xl overflow-hidden flex-shrink-0 bg-slate-800">
                      <motion.img 
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        src={item.photoURL || item.image} 
                        alt={item.name} 
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                        referrerPolicy="no-referrer" 
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className={`w-3.5 h-3.5 ${isDiningTheme ? 'text-majestic-gold fill-majestic-gold' : 'text-royal-blue fill-royal-blue'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full ${
                          isDiningTheme ? 'bg-majestic-gold/20 text-majestic-gold' : 'bg-royal-blue/20 text-royal-blue'
                        }`}>
                          {isDiningTheme ? 'Royal Dining Theme' : 'Majestic Celebration Theme'}
                        </span>
                      </div>
                      <h4 className="text-xl font-black text-slate-100 group-hover:text-majestic-gold transition-colors">{item.name}</h4>
                      <p className="text-slate-400 text-xs line-clamp-1 mb-3">{item.description}</p>
                      <span className="font-black text-base text-majestic-gold">Rs. {item.price}</span>
                    </div>
                    <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-majestic-gold transition-colors" />
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredMenu.map((item, index) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              whileHover={{ 
                scale: 1.02, 
                y: -10,
                transition: { duration: 0.3 }
              }}
              transition={{ delay: index * 0.05 }}
              key={item.id}
              className="group glass rounded-[3rem] overflow-hidden hover:shadow-[0_40px_80px_-20px_rgba(0,35,149,0.3)] transition-all duration-500 border border-white/40 relative"
            >
              {item.isChefSpecial && (
                <div className="absolute top-6 left-6 z-20 bg-gradient-to-r from-royal-blue to-majestic-gold text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-2">
                  <Award className="w-3 h-3" /> Chef's Special
                </div>
              )}
              
              <div 
                className="aspect-[4/3] overflow-hidden relative cursor-zoom-in bg-slate-100"
                onClick={() => setSelectedImage(item)}
              >
                <motion.img 
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  src={item.photoURL || item.image} 
                  alt={item.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-700 ${item.status === 'Sold Out' ? 'grayscale opacity-70' : 'group-hover:scale-110'}`}
                />
                
                {item.status === 'Sold Out' && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-30">
                    <div className="bg-red-500 text-white px-6 py-2 rounded-2xl font-black text-sm uppercase tracking-widest shadow-2xl rotate-[-5deg]">
                      Sold Out
                    </div>
                  </div>
                )}
                
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Maximize2 className="w-10 h-10 text-white drop-shadow-lg" />
                </div>
                <div className="absolute top-6 right-6 glass px-4 py-2 rounded-2xl font-black text-slate-800 z-10">
                  Rs. {item.price}
                </div>
              </div>
              <div className="p-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-slate-100">
                      {getIcon(item.category)}
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {categories.find(c => c.id === item.category)?.name || item.category}
                    </span>
                  </div>
                  {item.spiceLevel && (
                    <div className="flex items-center gap-1">
                      <Flame className={`w-3 h-3 ${getSpiceColor(item.spiceLevel)}`} />
                      <span className={`text-[10px] font-black uppercase tracking-widest ${getSpiceColor(item.spiceLevel)}`}>
                        {item.spiceLevel}
                      </span>
                    </div>
                  )}
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-3 group-hover:text-royal-blue transition-colors">
                  {item.name}
                </h3>
                <p className="text-slate-500 text-sm leading-relaxed mb-6 line-clamp-2">
                  {item.description}
                </p>
                
                <div className="flex items-center gap-6 mb-8">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-300" />
                    <span className="text-xs font-bold text-slate-400">{item.calories} kcal</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <UtensilsCrossed className="w-4 h-4 text-slate-300" />
                    <span className="text-xs font-bold text-slate-400">{item.ingredients?.length || 0} Ingredients</span>
                  </div>
                </div>

                {/* Order Now Button Removed */}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Image Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setSelectedImage(null);
              setIsArActive(false);
            }}
            className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-xl flex items-center justify-center p-6 md:p-12 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-6xl w-full bg-white rounded-[4rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row"
            >
              <div className="lg:w-1/2 h-64 lg:h-auto relative bg-slate-100">
                {isArActive ? (
                  <ModelViewer
                    src="https://modelviewer.dev/shared-assets/models/Astronaut.glb"
                    ios-src="https://modelviewer.dev/shared-assets/models/Astronaut.usdz"
                    alt="AR Preview of the dish"
                    ar
                    ar-modes="webxr scene-viewer quick-look"
                    camera-controls
                    auto-rotate
                    style={{ width: '100%', height: '100%' }}
                  ></ModelViewer>
                ) : (
                  <img 
                    src={selectedImage.photoURL || selectedImage.image} 
                    alt={selectedImage.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
                
                <div className="absolute top-8 left-8 flex flex-col gap-4">
                  {selectedImage.isChefSpecial && (
                    <div className="bg-royal-blue text-white px-6 py-2 rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-2xl">
                      Chef's Masterpiece
                    </div>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsArActive(!isArActive)}
                    className="bg-white text-royal-blue px-6 py-2 rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-2xl flex items-center gap-2 border border-royal-blue/10"
                  >
                    <Box className="w-4 h-4" /> {isArActive ? 'Show Image' : 'View in AR'}
                  </motion.button>
                </div>
              </div>
              
              <div className="lg:w-1/2 p-12 lg:p-20 overflow-y-auto max-h-[80vh] lg:max-h-none">
                <div className="flex items-center justify-between mb-8">
                  <span className="text-royal-blue font-black text-xs uppercase tracking-[0.3em]">
                    {selectedImage.category} Selection
                  </span>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Thermometer className={`w-4 h-4 ${getSpiceColor(selectedImage.spiceLevel)}`} />
                      <span className={`text-xs font-black uppercase tracking-widest ${getSpiceColor(selectedImage.spiceLevel)}`}>
                        {selectedImage.spiceLevel || 'Mild'}
                      </span>
                    </div>
                    <div className="text-2xl font-black text-slate-900">Rs. {selectedImage.price}</div>
                  </div>
                </div>

                <h3 className="text-5xl font-black text-slate-900 tracking-tighter mb-8 leading-none">
                  {selectedImage.name}
                </h3>

                <p className="text-slate-500 text-lg font-medium leading-relaxed mb-12">
                  {selectedImage.description}
                </p>

                <div className="grid grid-cols-2 gap-12 mb-12">
                  <div>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Ingredients</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedImage.ingredients?.map(ing => {
                        const kcal = getIngredientKcal(ing, selectedImage.calories || 400, selectedImage.ingredients.length);
                        return (
                          <span key={ing} className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-bold text-slate-600">
                            {ing} ({kcal} kcal)
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Nutritional Info</h4>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-slate-900">{selectedImage.calories}</span>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Calories</span>
                    </div>
                  </div>
                </div>

                {selectedImage.chefTips && (
                  <div className="bg-royal-blue/5 p-8 rounded-[2rem] border border-royal-blue/10 mb-12">
                    <div className="flex items-center gap-3 mb-4">
                      <Award className="w-5 h-5 text-royal-blue" />
                      <h4 className="text-xs font-black text-royal-blue uppercase tracking-widest">Chef's Secret Tip</h4>
                    </div>
                    <p className="text-slate-600 font-medium italic leading-relaxed">
                      "{selectedImage.chefTips}"
                    </p>
                  </div>
                )}

                <button className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black text-xl shadow-2xl hover:bg-royal-blue transition-colors flex items-center justify-center gap-3">
                  Add to Order <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              <button 
                onClick={() => {
                  setSelectedImage(null);
                  setIsArActive(false);
                }}
                className="absolute top-8 right-8 p-4 bg-slate-100 hover:bg-slate-200 rounded-2xl text-slate-900 transition-all"
              >
                <X className="w-6 h-6" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
