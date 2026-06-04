import React from 'react';
import { motion } from 'framer-motion';
import { History, Target, ShieldCheck, Sparkles } from 'lucide-react';

export default function AboutUs() {
  const values = [
    {
      icon: History,
      title: "Our History",
      description: "Founded in 2010, Royal Majestic began with a simple vision: to bring world-class dining and event experiences to the heart of Kathmandu. Over a decade, we have hosted thousands of grand celebrations and served countless authentic flavors."
    },
    {
      icon: Target,
      title: "Our Mission",
      description: "To provide an exquisite sanctuary where culinary excellence meets grand hospitality. We strive to make every visit a magical memory through attention to detail and a passion for genuine service."
    },
    {
      icon: ShieldCheck,
      title: "Our Values",
      description: "Integrity, excellence, and hospitality. We believe in using the finest local ingredients, maintaining the highest standards of hygiene, and treating every guest with royal care."
    }
  ];

  return (
    <section id="about" className="py-32 relative overflow-hidden bg-white">
      {/* Background Decoration */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-royal-blue/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-majestic-gold/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass mb-6"
          >
            <Sparkles className="w-4 h-4 text-royal-blue" />
            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Royal Heritage</span>
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-slate-900 mb-8 tracking-tighter"
          >
            About <span className="text-gradient">Us</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 text-xl max-w-3xl mx-auto font-medium leading-relaxed"
          >
            More than just a restaurant, Royal Majestic is a destination where traditions are honored and new memories are crafted in an atmosphere of unparalleled elegance.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {values.map((item, index) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 + 0.3 }}
              className="glass p-10 rounded-[3rem] hover:bg-royal-blue/5 transition-all group border border-slate-100"
            >
              <div className="bg-gradient-to-br from-royal-blue to-majestic-gold w-16 h-16 rounded-2xl flex items-center justify-center mb-8 shadow-xl shadow-royal-blue/20 group-hover:scale-110 transition-transform">
                <item.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">{item.title}</h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Story Image Section */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-24 relative rounded-[4rem] overflow-hidden aspect-[21/9] shadow-2xl group"
        >
          <img 
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2000&auto=format&fit=crop" 
            alt="Royal Majestic Dining Experience" 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent flex items-end p-12">
            <div className="max-w-2xl">
              <h4 className="text-3xl font-black text-white mb-4 tracking-tight">A Decade of Excellence</h4>
              <p className="text-white/80 font-medium text-lg">
                From intimate gatherings to grand weddings, we have witnessed Kathmandu's most beautiful moments.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
