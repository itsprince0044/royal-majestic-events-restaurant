import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, PartyPopper, Briefcase, ChevronRight, Users, Sparkles, Camera, Utensils, Award, Calculator, CheckCircle2, Plus } from 'lucide-react';

const EVENT_TYPES = [
  {
    id: 'wedding',
    title: 'Weddings',
    subtitle: 'A Royal Union',
    icon: Heart,
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1200&auto=format&fit=crop',
    description: 'Experience the pinnacle of romance in our grand banquet hall. From traditional ceremonies to modern receptions, we make your dream wedding a majestic reality.',
    features: ['1000+ Guest Capacity', 'Custom Floral Decor', 'In-house Bridal Suite', 'Gourmet Catering'],
    color: 'from-pink-500 to-rose-600',
    basePrice: 1800
  },
  {
    id: 'birthday',
    title: 'Birthdays',
    subtitle: 'Epic Milestones',
    icon: PartyPopper,
    image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=1200&auto=format&fit=crop',
    description: 'Celebrate life\'s milestones with energy and style. Our rooftop and boutique spaces are perfect for unforgettable birthday bashes of all sizes.',
    features: ['Theme Customization', 'Live DJ & Sound', 'Specialty Cakes', 'Interactive Food Stalls'],
    color: 'from-amber-400 to-orange-500',
    basePrice: 1200
  },
  {
    id: 'corporate',
    title: 'Corporate',
    subtitle: 'Elite Networking',
    icon: Briefcase,
    image: 'https://images.unsplash.com/photo-1431540015161-0bf868a2d407?q=80&w=1200&auto=format&fit=crop',
    description: 'Elevate your business events in our state-of-the-art meeting suites. Perfect for conferences, product launches, and high-stakes networking.',
    features: ['High-speed Connectivity', 'AV Equipment', 'Business Catering', 'VIP Lounge Access'],
    color: 'from-slate-700 to-slate-900',
    basePrice: 1500
  }
];

const ADD_ONS = [
  { id: 'decor', name: 'Premium Decor', price: 50000, type: 'flat', icon: Sparkles },
  { id: 'music', name: 'Live Music & DJ', price: 25000, type: 'flat', icon: PartyPopper },
  { id: 'bar', name: 'Premium Open Bar', price: 800, type: 'per-guest', icon: Utensils },
  { id: 'photo', name: 'Photography & Video', price: 45000, type: 'flat', icon: Camera },
];

const CORPORATE_PACKAGES = [
  { name: 'Executive Day', price: 'Rs. 2,500', per: 'per guest', features: ['Full Day Hall Access', 'Morning/Evening Tea', 'Buffet Lunch', 'AV Equipment'] },
  { name: 'Elite Seminar', price: 'Rs. 3,500', per: 'per guest', features: ['Premium Hall Setup', 'Gourmet Lunch', 'Cocktail Hour', 'VIP Lounge Access'] },
  { name: 'Gala Dinner', price: 'Rs. 4,500', per: 'per guest', features: ['Evening Hall Access', 'Grand Buffet', 'Live Music', 'Premium Decor'] }
];

import AiPlannerModal from './AiPlannerModal';
import BookingModal from './BookingModal';
import InquiryModal from './InquiryModal';

export default function Events() {
  const [activeType, setActiveType] = useState(EVENT_TYPES[0]);
  const [isAiPlannerOpen, setIsAiPlannerOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  
  // Calculator State
  const [guestCount, setGuestCount] = useState(100);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);

  const estimate = useMemo(() => {
    let total = activeType.basePrice * guestCount;
    
    selectedAddOns.forEach(id => {
      const addOn = ADD_ONS.find(a => a.id === id);
      if (addOn) {
        if (addOn.type === 'flat') {
          total += addOn.price;
        } else {
          total += addOn.price * guestCount;
        }
      }
    });

    return total;
  }, [activeType, guestCount, selectedAddOns]);

  const toggleAddOn = (id: string) => {
    setSelectedAddOns(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  return (
    <section id="events" className="py-32 bg-warm-bg relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-royal-blue/10 text-royal-blue mb-6"
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-black uppercase tracking-widest">Event Showcase</span>
          </motion.div>
          <h2 className="text-6xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter">
            Grand <span className="text-gradient">Celebrations</span>
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg font-medium">
            From intimate gatherings to massive galas, we provide the perfect majestic backdrop for your most important moments.
          </p>
        </div>

        {/* Event Type Selector */}
        <div className="flex flex-wrap justify-center gap-6 mb-20">
          {EVENT_TYPES.map((type) => (
            <motion.button
              key={type.id}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveType(type)}
              className={`px-10 py-5 rounded-[2rem] flex items-center gap-4 transition-all ${
                activeType.id === type.id 
                  ? 'bg-slate-900 text-white shadow-2xl' 
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <type.icon className={`w-6 h-6 ${activeType.id === type.id ? 'text-majestic-gold' : 'text-royal-blue'}`} />
              <span className="text-lg font-black tracking-tight">{type.title}</span>
            </motion.button>
          ))}
        </div>

        {/* Active Event Showcase */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeType.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-32"
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-br from-royal-blue/20 to-majestic-gold/20 rounded-[4rem] blur-2xl" />
              <div className="relative rounded-[3.5rem] overflow-hidden shadow-2xl border-8 border-white">
                <img 
                  src={activeType.image} 
                  alt={activeType.title} 
                  className="w-full aspect-[4/3] object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className={`absolute inset-0 bg-gradient-to-t ${activeType.color} opacity-20`} />
              </div>
              
              {/* Floating Stat */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -bottom-10 -right-10 glass p-8 rounded-[2.5rem] shadow-2xl border border-white/60"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-royal-blue/10 text-royal-blue">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Capacity</p>
                    <p className="text-xl font-black text-slate-800">Up to 1200</p>
                  </div>
                </div>
              </motion.div>
            </div>

            <div>
              <span className="text-royal-blue font-black text-xs uppercase tracking-[0.3em] mb-4 block">
                {activeType.subtitle}
              </span>
              <h3 className="text-5xl md:text-6xl font-black text-slate-900 mb-8 tracking-tighter leading-none">
                {activeType.title} <br />
                <span className="text-gradient">Redefined.</span>
              </h3>
              <p className="text-slate-500 text-xl font-medium leading-relaxed mb-10">
                {activeType.description}
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12">
                {activeType.features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-majestic-gold" />
                    <span className="text-slate-700 font-bold">{feature}</span>
                  </div>
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (activeType.id === 'wedding' || activeType.id === 'corporate' || activeType.id === 'birthday') {
                    setIsInquiryOpen(true);
                  } else {
                    setIsAiPlannerOpen(true);
                  }
                }}
                className="bg-slate-900 text-white px-12 py-6 rounded-[2rem] font-black text-xl shadow-2xl flex items-center gap-3"
              >
                Plan Your {activeType.id === 'wedding' ? 'Wedding' : activeType.id === 'birthday' ? 'Birthday' : 'Corporate'} <ChevronRight className="w-6 h-6" />
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dynamic Sub-sections Removed */}

        {/* Pricing Calculator Section */}
        <div className="mb-32">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-majestic-gold/10 text-majestic-gold mb-6">
              <Calculator className="w-4 h-4" />
              <span className="text-xs font-black uppercase tracking-widest">Pricing Estimator</span>
            </div>
            <h3 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight">Estimate Your Majestic Event</h3>
            <p className="text-slate-500 font-medium">Get a real-time estimate for your grand celebration based on your specific needs.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Inputs */}
            <div className="lg:col-span-2 space-y-8">
              <div className="glass p-10 rounded-[3rem] border border-white/40">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-2xl bg-royal-blue/10 text-royal-blue">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 tracking-tight has-tooltip cursor-help">
                    Guest Count
                    <span className="tooltip">Drag to estimate costs based on guest attendance.</span>
                  </h4>
                </div>
                
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-bold">Number of Guests</span>
                    <span className="text-2xl font-black text-royal-blue">{guestCount}</span>
                  </div>
                  <input 
                    type="range" 
                    min="50" 
                    max="1200" 
                    step="10"
                    value={guestCount}
                    onChange={(e) => setGuestCount(parseInt(e.target.value))}
                    className="w-full h-3 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-royal-blue"
                  />
                  <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <span>50 Guests</span>
                    <span>1200 Guests</span>
                  </div>
                </div>
              </div>

              <div className="glass p-10 rounded-[3rem] border border-white/40">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-2xl bg-majestic-gold/10 text-majestic-gold">
                    <Plus className="w-6 h-6" />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 tracking-tight has-tooltip cursor-help">
                    Majestic Add-ons
                    <span className="tooltip">Select extra luxury services for your package.</span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ADD_ONS.map((addon) => (
                    <motion.button
                      key={addon.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleAddOn(addon.id)}
                      className={`p-6 rounded-3xl border-2 text-left transition-all flex items-center gap-4 ${
                        selectedAddOns.includes(addon.id)
                          ? 'border-royal-blue bg-royal-blue/5 shadow-lg'
                          : 'border-slate-100 bg-white/50 hover:border-royal-blue/30'
                      }`}
                    >
                      <div className={`p-3 rounded-2xl ${selectedAddOns.includes(addon.id) ? 'bg-royal-blue text-white' : 'bg-slate-100 text-slate-400'}`}>
                        <addon.icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-black text-slate-900 text-sm">{addon.name}</p>
                        <p className="text-xs font-bold text-slate-400">
                          Rs. {addon.price.toLocaleString()} {addon.type === 'per-guest' ? '/ guest' : 'flat'}
                        </p>
                      </div>
                      {selectedAddOns.includes(addon.id) && (
                        <CheckCircle2 className="w-6 h-6 text-royal-blue" />
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="lg:col-span-1">
              <div className="glass p-10 rounded-[3rem] border border-royal-blue/20 sticky top-32 bg-gradient-to-br from-white to-royal-blue/5">
                <h4 className="text-2xl font-black text-slate-900 mb-8 tracking-tight">Estimate Summary</h4>
                
                <div className="space-y-6 mb-10">
                  <div className="flex justify-between items-center pb-4 border-bottom border-slate-100">
                    <span className="text-slate-500 font-bold">Base Venue & Catering</span>
                    <span className="font-black text-slate-900">Rs. {(activeType.basePrice * guestCount).toLocaleString()}</span>
                  </div>
                  
                  {selectedAddOns.map(id => {
                    const addon = ADD_ONS.find(a => a.id === id);
                    if (!addon) return null;
                    const price = addon.type === 'flat' ? addon.price : addon.price * guestCount;
                    return (
                      <div key={id} className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-medium">{addon.name}</span>
                        <span className="font-bold text-slate-700">+ Rs. {price.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-8 border-t-2 border-dashed border-slate-200 mb-10">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Estimate</p>
                      <p className="text-4xl font-black text-royal-blue tracking-tighter">Rs. {estimate.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Per Guest</p>
                      <p className="text-lg font-black text-slate-900">Rs. {Math.round(estimate / guestCount).toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-medium mb-10 italic">
                  * This is a preliminary estimate. Final pricing may vary based on specific customization and seasonal factors.
                </p>

                <button 
                  onClick={() => setIsBookingOpen(true)}
                  className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black text-xl shadow-2xl hover:bg-royal-blue transition-all flex items-center justify-center gap-3"
                >
                  Lock This Price <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Packages / Trust */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="glass p-10 rounded-[3rem] text-center">
            <div className="w-16 h-16 bg-royal-blue/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Utensils className="w-8 h-8 text-royal-blue" />
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-3">Custom Catering</h4>
            <p className="text-slate-500 text-sm font-medium">Multi-cuisine menus tailored to your taste and culture.</p>
          </div>
          <div className="glass p-10 rounded-[3rem] text-center">
            <div className="w-16 h-16 bg-majestic-gold/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Award className="w-8 h-8 text-majestic-gold" />
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-3">Award Winning</h4>
            <p className="text-slate-500 text-sm font-medium">Voted the #1 event venue in the region for 3 years running.</p>
          </div>
          <div className="glass p-10 rounded-[3rem] text-center">
            <div className="w-16 h-16 bg-royal-blue/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Users className="w-8 h-8 text-royal-blue" />
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-3">Expert Team</h4>
            <p className="text-slate-500 text-sm font-medium">Dedicated event managers to handle every majestic detail.</p>
          </div>
        </div>
      </div>

      <AiPlannerModal 
        isOpen={isAiPlannerOpen} 
        onClose={() => setIsAiPlannerOpen(false)} 
      />

      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        initialType={activeType.id === 'wedding' ? 'Wedding' : activeType.id === 'birthday' ? 'Birthday' : 'Corporate'}
      />

      <InquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        type={activeType.id === 'wedding' ? 'Wedding' : activeType.id === 'birthday' ? 'Birthday' : 'Corporate'}
      />
    </section>
  );
}
