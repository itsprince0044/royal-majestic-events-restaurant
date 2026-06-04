import React from 'react';
import { motion } from 'framer-motion';
import { Award, Star, ShieldCheck, Users } from 'lucide-react';

const STAFF_PROFILES = [
  {
    name: "Chef Rajesh Karki",
    role: "Head Executive Chef",
    bio: "With over 20 years of experience in fine dining across Asia, Chef Rajesh specializes in blending traditional Nepali flavors with modern culinary techniques. His signature Royal Signature Lamb is a testament to his mastery of Himalayan herbs.",
    image: "https://images.unsplash.com/photo-1583394293214-28ded15ee548?q=80&w=600&auto=format&fit=crop",
    achievements: ["Best Chef Nepal 2022", "Culinary Excellence Award"]
  },
  {
    name: "Anjali Sharma",
    role: "Senior Event Manager",
    bio: "Anjali is the creative force behind our most majestic weddings. Her attention to detail and passion for storytelling ensure that every celebration is unique, seamless, and truly unforgettable. She has successfully managed over 500 grand events.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop",
    achievements: ["Event Planner of the Year", "Certified Wedding Specialist"]
  }
];

const TRUST_STATS = [
  { icon: ShieldCheck, label: "Certified Safety", value: "100%" },
  { icon: Star, label: "Average Rating", value: "4.0/5" },
  { icon: Users, label: "Happy Clients", value: "5k+" },
  { icon: Award, label: "Industry Awards", value: "15+" }
];

export default function TrustAuthority() {
  return (
    <section id="trust" className="py-32 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-royal-blue/10 text-royal-blue mb-6"
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-black uppercase tracking-widest">Trust & Authority</span>
          </motion.div>
          <h2 className="text-6xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter">
            The Hands Behind <br />
            <span className="text-gradient">The Majesty</span>
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg font-medium">
            Meet the elite professionals dedicated to making your experience at Royal Majestic truly exceptional.
          </p>
        </div>

        {/* Staff Profiles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-32">
          {STAFF_PROFILES.map((staff, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: i === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="glass p-10 rounded-[4rem] border border-slate-100 flex flex-col md:flex-row gap-10 items-center group"
            >
              <div className="relative shrink-0">
                <div className="absolute -inset-4 bg-royal-blue/10 rounded-[3rem] blur-xl group-hover:bg-royal-blue/20 transition-colors" />
                <div className="relative w-48 h-64 rounded-[2.5rem] overflow-hidden shadow-2xl">
                  <img 
                    src={staff.image} 
                    alt={staff.name} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <div className="mb-4">
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">{staff.name}</h3>
                  <p className="text-royal-blue font-black text-xs uppercase tracking-widest">{staff.role}</p>
                </div>
                <p className="text-slate-500 font-medium leading-relaxed mb-6">
                  {staff.bio}
                </p>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  {staff.achievements.map((ach, j) => (
                    <span key={j} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                      {ach}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Trust Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {TRUST_STATS.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center p-8 rounded-[3rem] bg-slate-50 border border-slate-100"
            >
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <stat.icon className="w-6 h-6 text-royal-blue" />
              </div>
              <p className="text-3xl font-black text-slate-900 mb-1">{stat.value}</p>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
