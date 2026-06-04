import React from 'react';
import { motion } from 'framer-motion';
import { Facebook, MessageSquare, Calendar } from 'lucide-react';
import { VENUE_INFO } from '../constants';

export default function SocialBar() {
  const socials = [
    { icon: Facebook, url: VENUE_INFO.social.facebook, color: 'bg-[#1877F2]', label: 'Facebook' },
    { icon: Calendar, url: '#booking', color: 'bg-royal-blue', label: 'Book Now', internal: true },
  ];

  return (
    <div className="fixed left-6 top-1/2 -translate-y-1/2 z-[100] hidden xl:flex flex-col gap-4">
      {socials.map((social, index) => (
        <motion.a
          key={social.label}
          href={social.url}
          target={social.internal ? undefined : "_blank"}
          rel={social.internal ? undefined : "noopener noreferrer"}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 + 1 }}
          whileHover={{ x: 10, scale: 1.1 }}
          className={`${social.color} p-4 rounded-2xl text-white shadow-2xl shadow-black/20 group relative`}
        >
          <social.icon className="w-6 h-6" />
          <span className="absolute left-full ml-4 px-3 py-1 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            {social.label}
          </span>
        </motion.a>
      ))}
      
      <motion.div 
        initial={{ height: 0 }}
        animate={{ height: 100 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="w-px bg-gradient-to-b from-royal-blue to-transparent mx-auto mt-4"
      />
    </div>
  );
}
