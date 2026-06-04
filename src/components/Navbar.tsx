import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Menu as MenuIcon, X, Sparkles, User, ShieldCheck, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface NavbarProps {
  onAuthClick: () => void;
  onAdminClick: () => void;
  onBookingClick: () => void;
}

export default function Navbar({ onAuthClick, onAdminClick, onBookingClick }: NavbarProps) {
  const { user, role } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (window.scrollY / totalScroll) * 100;
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Menu', href: '#menu' },
    { name: 'Venue', href: '#venue' },
    { name: 'Events', href: '#events' },
    { name: 'About Us', href: '#about' },
    { name: 'Booking', href: '#booking' },
    { name: 'Contact', href: '#footer' }
  ];

  return (
    <nav className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 w-[95%] max-w-7xl ${
      isScrolled ? 'top-2' : 'top-6'
    }`}>
      {/* Scroll Progress Bar */}
      <div className="absolute top-0 left-6 right-6 h-1 bg-slate-200/20 rounded-full overflow-hidden z-20">
        <motion.div 
          className="h-full bg-gradient-to-r from-royal-blue to-majestic-gold"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <div className={`glass rounded-3xl px-6 py-4 flex justify-between items-center transition-all duration-500 relative ${
        isScrolled ? 'py-3 shadow-2xl' : 'py-5'
      }`}>
        <a href="#" className="flex items-center gap-4 group">
          <motion.div 
            whileHover={{ rotate: 12, scale: 1.15 }}
            className="relative bg-gradient-to-br from-royal-blue via-royal-blue to-majestic-gold p-3 rounded-[1.5rem] shadow-[0_15px_35px_-10px_rgba(0,35,149,0.6)] border border-white/30 overflow-hidden"
          >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/30 to-transparent opacity-60" />
            
            {/* Custom Majestic Crown SVG (Matching Attachment 1) */}
            <svg 
              viewBox="0 0 24 24" 
              className="w-8 h-8 text-white drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)] relative z-10"
              fill="currentColor"
            >
              <path d="M12 4.5C12.5523 4.5 13 4.05228 13 3.5C13 2.94772 12.5523 2.5 12 2.5C11.4477 2.5 11 2.94772 11 3.5C11 4.05228 11.4477 4.5 12 4.5ZM12 6C11.3 6 10.6 6.2 10 6.5L8.5 10L4 6.5C3.4 6.2 2.7 6 2 6C0.9 6 0 6.9 0 8C0 8.7 0.4 9.3 1 9.7L3 18H21L23 9.7C23.6 9.3 24 8.7 24 8C24 6.9 23.1 6 22 6C21.3 6 20.6 6.2 20 6.5L15.5 10L14 6.5C13.4 6.2 12.7 6 12 6ZM12 21.5C12.5523 21.5 13 21.0523 13 20.5H11C11 21.0523 11.4477 21.5 12 21.5Z" className="hidden" />
              {/* Refined path for 5-point crown with circles */}
              <circle cx="12" cy="3" r="1.5" />
              <circle cx="4" cy="7" r="1.5" />
              <circle cx="20" cy="7" r="1.5" />
              <circle cx="7.5" cy="5" r="1.2" />
              <circle cx="16.5" cy="5" r="1.2" />
              <path d="M12 5L14 10L19 8L17.5 16H6.5L5 8L10 10L12 5Z" />
              <path d="M5 17H19V19H5V17Z" />
            </svg>
            
            {/* Animated Shine */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-12"
            />
          </motion.div>
          <div className="flex flex-col leading-none">
            <span className="text-3xl font-black tracking-tighter text-royal-blue drop-shadow-sm">
              Royal
            </span>
            <span className="text-[10px] font-bold text-majestic-gold mt-0.5">
              Royal Majestic
            </span>
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mt-0.5">
              Events & Restaurant
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(link => (
            <a
              key={link.name}
              href={link.href}
              className="px-5 py-2 text-sm font-bold text-slate-700 hover:text-royal-blue transition-all rounded-xl hover:bg-royal-blue/5"
            >
              {link.name}
            </a>
          ))}
          <motion.button 
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBookingClick}
            className="ml-4 bg-gradient-to-r from-royal-blue to-majestic-gold text-white px-7 py-2.5 rounded-2xl text-sm font-extrabold shadow-xl shadow-royal-blue/30 flex items-center gap-2 relative overflow-hidden group"
          >
            <motion.div
              initial={{ x: '-100%' }}
              whileHover={{ x: '100%' }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12"
            />
            <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" /> Book Now
          </motion.button>

          {(role === 'admin' || role === 'staff') && (
            <motion.button 
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={onAdminClick}
              className="ml-2 bg-slate-900 text-white px-7 py-2.5 rounded-2xl text-sm font-extrabold shadow-xl shadow-slate-900/30 flex items-center gap-2 relative overflow-hidden group"
            >
              <ShieldCheck className="w-4 h-4 group-hover:scale-110 transition-transform" /> Admin Panel
            </motion.button>
          )}

          {/* Auth and Theme Toggle Actions */}
          <div className="flex items-center gap-2 ml-2">
            {user ? (
              <div className="flex items-center gap-3">
                {/* Profile Icon (Left) */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onAuthClick}
                  className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 shadow-lg hover:bg-slate-50 transition-colors"
                  title="My Profile"
                >
                  <User className="w-5 h-5" />
                </motion.button>

                {/* Theme Toggle (Right) */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleTheme}
                  className="p-2.5 rounded-2xl glass hover:bg-white/20 transition-colors flex items-center justify-center text-slate-700 dark:text-slate-300"
                  title="Toggle Theme"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5 text-majestic-gold" /> : <Moon className="w-5 h-5 text-royal-blue" />}
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {/* Sign In Button */}
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onAuthClick}
                  className="flex items-center gap-2 bg-gradient-to-r from-royal-blue to-majestic-gold text-white px-6 py-2.5 rounded-2xl text-sm font-black shadow-xl shadow-royal-blue/20 hover:shadow-royal-blue/40 transition-all relative overflow-hidden group"
                >
                  <motion.div
                    initial={{ x: '-100%' }}
                    whileHover={{ x: '100%' }}
                    transition={{ duration: 0.6 }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12"
                  />
                  <User className="w-4 h-4 relative z-10" /> <span className="relative z-10">Sign In</span>
                </motion.button>

                {/* Theme Toggle */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleTheme}
                  className="p-2.5 rounded-2xl glass hover:bg-white/20 transition-colors flex items-center justify-center text-slate-700 dark:text-slate-300"
                  title="Toggle Theme"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5 text-majestic-gold" /> : <Moon className="w-5 h-5 text-royal-blue" />}
                </motion.button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Toggle */}
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-900"
        >
          {isMobileMenuOpen ? <X /> : <MenuIcon />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 10, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="md:hidden glass rounded-3xl mt-2 overflow-hidden shadow-2xl"
          >
            <div className="p-6 space-y-4">
              {navLinks.map(link => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block text-xl font-bold text-slate-800 hover:text-royal-blue"
                >
                  {link.name}
                </a>
              ))}
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onBookingClick();
                }}
                className="block w-full bg-gradient-to-r from-royal-blue to-majestic-gold text-white text-center py-4 rounded-2xl font-black shadow-xl"
              >
                Book Now
              </button>
              
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onAuthClick();
                }}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl"
              >
                <User className="w-5 h-5" /> {user ? 'My Profile' : 'Sign In'}
              </button>
              
              {user && (role === 'admin' || role === 'staff') && (
                <button 
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onAdminClick();
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-royal-blue text-white py-4 rounded-2xl font-black shadow-xl"
                >
                  <ShieldCheck className="w-5 h-5" /> Admin Panel
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
