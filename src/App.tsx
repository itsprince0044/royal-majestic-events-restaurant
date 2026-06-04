import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Utensils, Calendar, Sparkles, Zap, Heart, User, ShieldCheck, Wine, GlassWater, MapPin, ExternalLink } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Menu from './components/Menu';
import Venue from './components/Venue';
import Events from './components/Events';
import AboutUs from './components/AboutUs';
import TrustAuthority from './components/TrustAuthority';
import InquirySection from './components/InquirySection';
import BookingForm from './components/BookingForm';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';
import ChatBot from './components/ChatBot';
import SocialBar from './components/SocialBar';
import BackToTop from './components/BackToTop';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/AdminPanel';
import UserProfile from './components/UserProfile';
import GlassIcon from './components/GlassIcon';
import BookingModal from './components/BookingModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { HelmetProvider } from 'react-helmet-async';
import SEO from './components/SEO';
import { VENUE_INFO, MENU_DATA, REVIEWS } from './constants';
import { db } from './firebase';
import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';

function AppContent() {
  const { user, role, isAuthReady } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const populateInitialData = async () => {
      if (role !== 'admin') return;

      // Wait a bit to ensure Firebase Auth state is fully propagated to Firestore rules engine
      await new Promise(resolve => setTimeout(resolve, 2000));

      try {
        console.log('Checking initial data population...');
        // Check if menu is empty
        const menuSnap = await getDocs(collection(db, 'menu'));
        if (menuSnap.empty) {
          const batch = writeBatch(db);
          MENU_DATA.forEach((item) => {
            const docRef = doc(collection(db, 'menu'), item.id);
            batch.set(docRef, item);
          });
          await batch.commit();
          console.log('Menu populated');
        }

        // Check if reviews are empty
        const reviewsSnap = await getDocs(collection(db, 'reviews'));
        if (reviewsSnap.empty) {
          const batch = writeBatch(db);
          REVIEWS.forEach((review) => {
            const docRef = doc(collection(db, 'reviews'), review.id);
            batch.set(docRef, review);
          });
          await batch.commit();
          console.log('Reviews populated');
        }
      } catch (error) {
        console.error('Error populating initial data:', error);
      }
    };

    if (isAuthReady && role === 'admin') {
      populateInitialData();
    }
  }, [isAuthReady, role]);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-warm-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sunset"></div>
      </div>
    );
  }

  if (showAdmin && (role === 'admin' || role === 'staff')) {
    return <AdminPanel onNavigateHome={() => setShowAdmin(false)} />;
  }

  if (showProfile && user) {
    return <UserProfile onBack={() => setShowProfile(false)} />;
  }

  return (
    <div className="min-h-screen bg-warm-bg selection:bg-sunset/30 selection:text-slate-900 overflow-x-hidden">
      <SEO />
      <Navbar 
        onAuthClick={() => user ? setShowProfile(true) : setIsAuthModalOpen(true)} 
        onAdminClick={() => setShowAdmin(true)} 
        onBookingClick={() => setIsBookingModalOpen(true)}
      />
      
      {isAuthModalOpen && <AuthModal onClose={() => setIsAuthModalOpen(false)} />}
      {isBookingModalOpen && <BookingModal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} />}
      
      <main>
        <Hero />
        
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <Menu />
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <Venue />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <Events />
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <AboutUs />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <TrustAuthority />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <Testimonials />
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <InquirySection />
        </motion.div>
        
        <section id="booking" className="py-32 relative overflow-hidden">
          {/* Background Decoration */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none">
            <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-amber/10 rounded-full blur-[150px]" />
            <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-sunset/10 rounded-full blur-[150px]" />
          </div>

          <div className="max-w-4xl mx-auto px-6 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass mb-6">
                <Zap className="w-4 h-4 text-amber" />
                <span className="text-xs font-black uppercase tracking-widest text-slate-500">Instant Reservation</span>
              </div>
              
              <h2 className="text-6xl md:text-7xl font-black text-slate-900 mb-8 tracking-tighter leading-tight">
                JOIN THE <br />
                <span className="text-gradient">CELEBRATION.</span>
              </h2>
              
              <p className="text-slate-500 text-xl font-medium leading-relaxed max-w-2xl mx-auto">
                Whether it's a futuristic wedding or a happy family dinner, your table is waiting. Let's make it magical together.
              </p>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <BookingForm />
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
      <BackToTop />
      <ChatBot />
      <SocialBar />
    </div>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}

