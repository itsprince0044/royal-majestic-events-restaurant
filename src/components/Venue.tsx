import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Users, Briefcase, PartyPopper, Sparkles, MapPin, ChevronLeft, ChevronRight, Utensils, Crown, Car } from 'lucide-react';
import { VENUE_INFO } from '../constants';

const FEATURE_ICONS: Record<string, any> = {
  "Grand Banquet Hall (1000+ Capacity)": Users,
  "Boutique Dining Experience": Utensils,
  "State-of-the-art Meeting Rooms": Briefcase,
  "Dedicated VIP Lounge": Crown,
  "Secure Multi-level Parking": Car,
  "Exquisite In-house Catering": Sparkles
};

const VENUE_IMAGES = [
  {
    url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=1200&auto=format&fit=crop",
    title: "Grand Banquet Hall",
    category: "Wedding"
  },
  {
    url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop",
    title: "Exquisite Dining Area",
    category: "Dining"
  },
  {
    url: "https://images.unsplash.com/photo-1431540015161-0bf868a2d407?q=80&w=1200&auto=format&fit=crop",
    title: "Corporate Meeting Suite",
    category: "Corporate"
  },
  {
    url: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=1200&auto=format&fit=crop",
    title: "Rooftop Celebration Space",
    category: "Events"
  }
];

import AiPlannerModal from './AiPlannerModal';

export default function Venue() {
  const [currentImage, setCurrentImage] = useState(0);
  const [isAiPlannerOpen, setIsAiPlannerOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % VENUE_IMAGES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextImage = () => setCurrentImage((prev) => (prev + 1) % VENUE_IMAGES.length);
  const prevImage = () => setCurrentImage((prev) => (prev - 1 + VENUE_IMAGES.length) % VENUE_IMAGES.length);

  const events = [
    { title: 'Wedding', icon: Heart, desc: 'A grand celebration of love.', color: 'from-royal-blue to-majestic-gold' },
    { title: 'Corporate', icon: Briefcase, desc: 'Elite professional settings.', color: 'from-slate-800 to-slate-900' },
    { title: 'Birthday', icon: PartyPopper, desc: 'Fun milestone parties.', color: 'from-majestic-gold to-amber' },
    { title: 'Dining', icon: Users, desc: 'Intimate family gatherings.', color: 'from-royal-blue to-deep-blue' }
  ];

  return (
    <section id="venue" className="py-32 bg-slate-950 text-white relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 left-0 w-full h-full">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-royal-blue/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-majestic-gold/20 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center mb-24">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <motion.div
              style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
              whileHover={{ 
                rotateY: 20, 
                rotateX: -15,
                scale: 1.05,
                boxShadow: "0px 20px 40px rgba(0, 35, 149, 0.4)" 
              }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl glass-dark mb-8 cursor-pointer border border-white/10"
            >
              <MapPin className="w-4 h-4 text-majestic-gold" style={{ transform: 'translateZ(20px)' }} />
              <span className="text-xs font-black uppercase tracking-widest text-slate-300" style={{ transform: 'translateZ(20px)' }}>
                {VENUE_INFO.location}
              </span>
              <motion.span 
                animate={{ 
                  scale: [1, 1.15, 1],
                  rotateY: [0, 360, 360]
                }}
                transition={{ 
                  duration: 4, 
                  repeat: Infinity, 
                  ease: "easeInOut",
                  repeatDelay: 2
                }}
                className="inline-block text-base ml-1 select-none"
                style={{ transform: 'translateZ(30px)' }}
              >
                🇳🇵
              </motion.span>
            </motion.div>
            
            <h2 className="text-6xl md:text-7xl font-black mb-8 leading-tight tracking-tighter">
              Majestic <br />
              <span className="text-gradient">Spaces</span>
            </h2>
            
            <p className="text-slate-400 mb-12 text-xl leading-relaxed font-medium">
              Located in the heart of {VENUE_INFO.location.split(',')[0]}, we provide a majestic canvas for your most precious memories.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
              {VENUE_INFO.features.map((feature, i) => {
                const Icon = FEATURE_ICONS[feature] || Sparkles;
                return (
                  <motion.div 
                    key={i} 
                    whileHover={{ 
                      x: 5, 
                      scale: 1.02, 
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      borderColor: 'rgba(255, 255, 255, 0.2)'
                    }}
                    className="flex items-center gap-4 glass-dark p-5 rounded-3xl border border-white/5 transition-all duration-300 group"
                  >
                    <div className="bg-royal-blue/10 p-3 rounded-2xl group-hover:bg-royal-blue/20 transition-colors">
                      <Icon className="w-5 h-5 text-royal-blue group-hover:scale-110 transition-transform" />
                    </div>
                    <span className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">{feature}</span>
                  </motion.div>
                );
              })}
            </div>

            <div className="flex gap-8">
              <div>
                <p className="text-5xl font-black text-gradient">1000+</p>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest mt-1">Guest Capacity</p>
              </div>
              <div className="w-px h-16 bg-white/10" />
              <div>
                <p className="text-5xl font-black text-gradient">24/7</p>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest mt-1">Event Support</p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {events.map((event, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -10 }}
                className="glass-dark p-10 rounded-[3rem] group cursor-pointer"
              >
                <div className={`bg-gradient-to-br ${event.color} w-16 h-16 rounded-[1.5rem] flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 transition-transform`}>
                  <event.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-black mb-3">{event.title}</h3>
                <p className="text-slate-400 text-sm font-medium leading-relaxed">{event.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* AI Planner CTA */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-24 glass-dark p-12 rounded-[4rem] border border-white/5 relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-royal-blue/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 group-hover:bg-royal-blue/20 transition-colors" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-royal-blue/20 text-white mb-6">
                <Sparkles className="w-4 h-4 text-majestic-gold" />
                <span className="text-xs font-black uppercase tracking-widest text-white">AI-Powered Planning</span>
              </div>
              <h3 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tighter">
                Plan Your <span className="text-gradient">Dream Event</span> with AI.
              </h3>
              <p className="text-slate-400 text-lg font-medium leading-relaxed">
                Describe your vision, and our AI assistant will suggest the perfect menu, theme, and package tailored just for you.
              </p>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsAiPlannerOpen(true)}
              className="bg-white text-slate-900 px-12 py-6 rounded-3xl font-black text-xl shadow-2xl flex items-center gap-3 whitespace-nowrap"
            >
              Start Planning <ChevronRight className="w-6 h-6" />
            </motion.button>
          </div>
        </motion.div>

        {/* Image Carousel */}
        <div className="relative rounded-[4rem] overflow-hidden aspect-[21/9] shadow-2xl group">
          <AnimatePresence mode="wait">
            <motion.img
              key={currentImage}
              src={VENUE_IMAGES[currentImage].url}
              alt={VENUE_IMAGES[currentImage].title}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.8 }}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </AnimatePresence>
          
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent flex items-end p-12">
            <div className="max-w-2xl">
              <div className="bg-royal-blue/20 backdrop-blur-md px-4 py-1.5 rounded-full inline-block mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-royal-blue">{VENUE_IMAGES[currentImage].category}</span>
              </div>
              <h4 className="text-4xl font-black text-white mb-2 tracking-tight">{VENUE_IMAGES[currentImage].title}</h4>
              <p className="text-white/60 font-medium">Experience the pinnacle of luxury and elegance at Royal Majestic.</p>
            </div>
          </div>

          {/* Controls */}
          <div className="absolute bottom-12 right-12 flex gap-4">
            <button 
              onClick={prevImage}
              className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button 
              onClick={nextImage}
              className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Indicators */}
          <div className="absolute top-12 right-12 flex gap-2">
            {VENUE_IMAGES.map((_, i) => (
              <div 
                key={i}
                className={`h-1 rounded-full transition-all duration-500 ${i === currentImage ? 'w-8 bg-royal-blue' : 'w-2 bg-white/30'}`}
              />
            ))}
          </div>
        </div>
      </div>
      
      <AiPlannerModal 
        isOpen={isAiPlannerOpen} 
        onClose={() => setIsAiPlannerOpen(false)} 
      />
    </section>
  );
}
