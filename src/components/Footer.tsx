import React from 'react';
import { Crown, Facebook, MapPin, Phone, Mail, Calendar } from 'lucide-react';
import { VENUE_INFO } from '../constants';

export default function Footer() {
  return (
    <footer id="footer" className="bg-slate-950 text-slate-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="bg-royal-blue p-2 rounded-xl">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-2xl font-black tracking-tighter">Royal Majestic</span>
                <span className="text-[10px] font-bold text-majestic-gold mt-1">Events & Restaurant</span>
              </div>
            </div>
            <p className="text-slate-200 text-base leading-relaxed font-medium">
              Serving authentic flavors and creating majestic memories since 2010. Your premium destination for dining and elite celebrations.
            </p>
            <div className="space-y-4">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-majestic-gold">Follow Us & Book</p>
              <div className="flex gap-4">
                <a href={VENUE_INFO.social.facebook} target="_blank" rel="noopener noreferrer" className="p-3 bg-white/10 rounded-xl hover:bg-royal-blue transition-all hover:scale-110 shadow-lg" title="Facebook"><Facebook className="w-6 h-6" /></a>
                <a href="#booking" className="p-3 bg-white/10 rounded-xl hover:bg-royal-blue transition-all hover:scale-110 shadow-lg" title="Book Now"><Calendar className="w-6 h-6" /></a>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-4xl font-black mb-10 text-majestic-gold tracking-tighter uppercase">Quick Links</h4>
            <ul className="space-y-6 text-3xl font-bold text-white">
              <li><a href="#menu" className="hover:text-royal-blue transition-colors flex items-center gap-3">Our Menu</a></li>
              <li><a href="#venue" className="hover:text-royal-blue transition-colors flex items-center gap-3">Venue & Events</a></li>
              <li><a href="#about" className="hover:text-royal-blue transition-colors flex items-center gap-3">About Us</a></li>
              <li><a href="#booking" className="hover:text-royal-blue transition-colors flex items-center gap-3">Book a Table</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-4xl font-black mb-10 text-majestic-gold tracking-tighter uppercase">Opening Hours</h4>
            <ul className="space-y-6 text-3xl font-bold text-white">
              <li className="flex justify-between border-b border-white/10 pb-3"><span>Mon - Fri</span> <span className="text-majestic-gold">10:00 AM - 10:00 PM</span></li>
              <li className="flex justify-between border-b border-white/10 pb-3"><span>Sat - Sun</span> <span className="text-majestic-gold">09:00 AM - 11:00 PM</span></li>
              <li className="text-royal-blue font-black pt-3 flex items-center gap-3">
                <div className="w-5 h-5 bg-royal-blue rounded-full animate-pulse" />
                Venue: 24/7 for Booked Events
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-4xl font-black mb-10 text-majestic-gold tracking-tighter uppercase">Contact Us</h4>
            <ul className="space-y-8 text-3xl font-bold text-white">
              <li>
                <a 
                  href={VENUE_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-5 group"
                >
                  <div className="bg-royal-blue/30 p-5 rounded-2xl group-hover:bg-royal-blue transition-colors">
                    <MapPin className="w-10 h-10 text-white shrink-0" />
                  </div>
                  <span className="group-hover:text-majestic-gold transition-colors leading-tight">{VENUE_INFO.location}</span>
                </a>
              </li>
              <li className="flex items-center gap-5 group">
                <div className="bg-royal-blue/30 p-5 rounded-2xl group-hover:bg-royal-blue transition-colors">
                  <Phone className="w-10 h-10 text-white shrink-0" />
                </div>
                <span className="group-hover:text-majestic-gold transition-colors">+977 1-XXXXXXX, 98XXXXXXXX</span>
              </li>
              <li className="flex items-center gap-5 group">
                <div className="bg-royal-blue/30 p-5 rounded-2xl group-hover:bg-royal-blue transition-colors">
                  <Mail className="w-10 h-10 text-white shrink-0" />
                </div>
                <span className="group-hover:text-majestic-gold transition-colors">info@royalmajestic.com.np</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-12 border-t border-white/10 text-center text-sm font-bold text-slate-400">
          <p>© {new Date().getFullYear()} Royal Majestic Events & Restaurant. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
