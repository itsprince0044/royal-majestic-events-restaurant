import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Star, Sparkles } from 'lucide-react';

export default function Hero() {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <section className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-warm-bg">
      {/* Cinematic Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-warm-bg/90 via-warm-bg/40 to-warm-bg z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-warm-bg/90 via-transparent to-warm-bg/80 z-10" />
        
        <motion.img 
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.8 }}
          transition={{ duration: 2, ease: "easeOut" }}
          src="https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?q=80&w=2000&auto=format&fit=crop" 
          alt="Cinematic Restaurant" 
          className="w-full h-full object-cover mix-blend-overlay"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            x: [0, 100, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-24 -left-24 w-96 h-96 bg-majestic-gold/30 rounded-full blur-3xl"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.5, 1],
            rotate: [0, -90, 0],
            x: [0, -100, 0],
            y: [0, -50, 0]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-24 -right-24 w-[500px] h-[500px] bg-amber/20 rounded-full blur-3xl"
        />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10 w-full">
        <div className="max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="inline-flex items-center gap-3 px-6 py-2.5 rounded-2xl glass mb-10 border border-majestic-gold/20">
              <Sparkles className="w-4 h-4 text-majestic-gold" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-theme-text/80">The Pinnacle of Luxury</span>
            </div>
            
            <h1 className="text-7xl md:text-8xl lg:text-[10rem] font-black text-theme-text mb-10 leading-[0.8] tracking-tighter">
              Where <span className="text-gradient">Dining</span> <br />
              Meets <span className="italic font-serif font-light text-majestic-gold/80">Celebration.</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-theme-text/80 mb-14 leading-relaxed max-w-2xl font-medium">
              Experience the majestic blend of traditional Nepali warmth and ultra-modern culinary excellence in the heart of the city.
            </p>

            <div className="flex flex-wrap gap-8 items-center">
              <motion.a 
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                href="#menu" 
                className="bg-gradient-to-r from-royal-blue to-majestic-gold text-white px-12 py-6 rounded-[2rem] font-black text-xl shadow-[0_20px_50px_rgba(0,35,149,0.3)] flex items-center gap-4 group hover:shadow-[0_20px_50px_rgba(197,160,89,0.4)] transition-shadow"
              >
                Explore Menu 
                <div className="bg-white/20 p-1 rounded-full group-hover:translate-x-1 transition-transform">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </motion.a>
              
              <motion.a 
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                href="#booking" 
                className="glass border border-white/60 px-12 py-6 rounded-[2rem] font-black text-xl text-royal-blue flex items-center gap-4 hover:bg-white/80 transition-all shadow-lg"
              >
                Book a Table
              </motion.a>

              {/* Dynamic Rating Badge */}
              <motion.div
                onHoverStart={() => setIsHovered(true)}
                onHoverEnd={() => setIsHovered(false)}
                className="relative cursor-pointer"
              >
                <div className="flex items-center gap-4 glass px-6 py-4 rounded-[2rem] border border-white/60 shadow-xl">
                  <div className="flex flex-col">
                    <div className="flex gap-1 text-amber mb-1">
                      {[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3 fill-current" />)}
                    </div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">4.9 Google Rating</p>
                  </div>
                  <div className="w-px h-8 bg-slate-200" />
                  <div className="flex -space-x-3">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden shadow-sm">
                        <img src={`https://picsum.photos/seed/user${i}/50/50`} alt="User" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                  </div>
                </div>

                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.9 }}
                      className="absolute bottom-full left-0 mb-4 w-64 glass p-6 rounded-[2rem] border border-white/80 shadow-2xl z-50 pointer-events-none"
                    >
                      <p className="text-sm font-bold text-theme-text mb-2">"Best dining experience in Nepal! The ambiance is truly majestic."</p>
                      <p className="text-[10px] font-black text-royal-blue uppercase tracking-widest">— Sarah J.</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2"
      >
        <div className="w-px h-12 bg-gradient-to-b from-royal-blue/50 to-transparent" />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]" style={{ writingMode: 'vertical-rl' }}>Scroll</span>
      </motion.div>

      {/* Decorative Elements */}
      <div className="absolute top-1/2 right-10 -translate-y-1/2 hidden lg:flex flex-col gap-8">
        <div className="w-1 h-32 bg-slate-200 rounded-full relative overflow-hidden">
          <motion.div 
            animate={{ top: ["-100%", "100%"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="absolute left-0 w-full h-1/2 bg-gradient-to-b from-transparent via-amber to-transparent"
          />
        </div>
        <div className="flex flex-col gap-4 text-slate-400">
          <span className="text-xs font-black rotate-90">01</span>
          <span className="text-xs font-black rotate-90">02</span>
          <span className="text-xs font-black rotate-90">03</span>
        </div>
      </div>
    </section>
  );
}
