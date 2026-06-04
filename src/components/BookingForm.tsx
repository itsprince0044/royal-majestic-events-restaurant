import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Users, Mail, Phone, User, CheckCircle2, Loader2, Sparkles, AlertCircle, X, Wand2, Clock, Lock } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Booking } from '../types';
import { planEvent } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import AiPlannerModal from './AiPlannerModal';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

export default function BookingForm() {
  const { user, isAuthReady } = useAuth();
  const [formData, setFormData] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    date: '',
    time: '18:00',
    guests: 2,
    type: 'Dining' as Booking['type'],
    specialRequests: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');
  const [isAiPlannerOpen, setIsAiPlannerOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    // Client-side validation
    if (formData.firstName.trim().length < 2) {
      setError('First name must be at least 2 characters.');
      setIsSubmitting(false);
      return;
    }
    if (formData.lastName.trim().length < 2) {
      setError('Last name must be at least 2 characters.');
      setIsSubmitting(false);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address.');
      setIsSubmitting(false);
      return;
    }
    if (formData.phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      setIsSubmitting(false);
      return;
    }
    const bookingDate = new Date(formData.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isNaN(bookingDate.getTime()) || bookingDate < today) {
      setError('Please select a date in the future.');
      setIsSubmitting(false);
      return;
    }
    if (formData.guests < 1) {
      setError('At least 1 guest is required.');
      setIsSubmitting(false);
      return;
    }

    try {
      const token = localStorage.getItem('auth_token');

      // 1. Save to Firestore
      const bookingData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        date: formData.date,
        time: formData.time,
        guests: formData.guests,
        type: formData.type,
        specialRequests: formData.specialRequests,
        userId: user?.id || 'guest',
        status: 'open',
        createdAt: serverTimestamp()
      };
      
      const docRef = await addDoc(collection(db, 'bookings'), bookingData);

      // 2. Trigger confetti
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#002395', '#D4AF37', '#FFFFFF']
      });

      // 3. Trigger email confirmation via backend (Optional Auth)
      const headers: Record<string, string> = { 
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/book', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          ...bookingData, 
          bookingId: docRef.id,
          createdAt: new Date().toISOString() 
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        console.warn('Booking notification failed:', result.message);
        // We don't throw here because the booking was already saved to Firestore
      }

      setIsSuccess(true);
      setFormData({ firstName: '', lastName: '', email: '', phone: '', date: '', time: '18:00', guests: 2, type: 'Dining', specialRequests: '' });
    } catch (err: any) {
      setError(err.message || 'Failed to book your table. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, 'bookings');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthReady) return null;

  if (isSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass p-12 rounded-[3rem] text-center space-y-6"
      >
        <div className="bg-gradient-to-br from-royal-blue to-majestic-gold w-24 h-24 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
          <CheckCircle2 className="w-12 h-12 text-white" />
        </div>
        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Grand! Your Booking is Confirmed.</h3>
        <p className="text-slate-500 font-medium">We have received your request. Our team will contact you shortly to confirm your grand event.</p>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsSuccess(false)}
          className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black transition-all shadow-xl"
        >
          Make Another Booking
        </motion.button>
      </motion.div>
    );
  }

  return (
    <div className="glass p-10 md:p-12 rounded-[4rem] relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-10">
        <Sparkles className="w-32 h-32 text-royal-blue" />
      </div>
      
      <div className="flex justify-between items-center mb-8">
        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Secure Your <span className="text-royal-blue">Grand Space.</span></h3>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsAiPlannerOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-royal-blue/10 text-royal-blue font-black text-xs uppercase tracking-widest hover:bg-royal-blue/20 transition-all border border-royal-blue/20"
        >
          <Wand2 className="w-4 h-4" /> AI Planner
        </motion.button>
      </div>
      
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <User className="w-4 h-4 text-royal-blue" /> First Name
              <span className="tooltip">Enter your first name as it appears on official docs.</span>
            </label>
            <input
              required
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800"
              placeholder="John"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <User className="w-4 h-4 text-royal-blue" /> Last Name
              <span className="tooltip">Enter your family name or last name.</span>
            </label>
            <input
              required
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800"
              placeholder="Doe"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <Mail className="w-4 h-4 text-majestic-gold" /> Email
              <span className="tooltip">We will send a confirmation email here.</span>
            </label>
            <input
              required
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-majestic-gold/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-majestic-gold/5 outline-none transition-all font-bold text-slate-800"
              placeholder="john@example.com"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <Phone className="w-4 h-4 text-amber" /> Phone Number
              <span className="tooltip">Your mobile number for urgent booking updates.</span>
            </label>
            <input
              required
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-amber/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-amber/5 outline-none transition-all font-bold text-slate-800"
              placeholder="Phone (e.g. 98XXXXXXXX)"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <Calendar className="w-4 h-4 text-royal-blue" /> Date
              <span className="tooltip">Select the date of your grand event.</span>
            </label>
            <input
              required
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <Clock className="w-4 h-4 text-royal-blue" /> Time
              <span className="tooltip">Specify the start time for your reservation.</span>
            </label>
            <input
              required
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              <Users className="w-4 h-4 text-royal-blue" /> Guests
              <span className="tooltip">Number of people attending. Limit is 1200.</span>
            </label>
            <input
              required
              type="number"
              min="1"
              value={formData.guests}
              onChange={(e) => setFormData({ ...formData, guests: parseInt(e.target.value) })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              Event Type
              <span className="tooltip">Choose a category matching your event.</span>
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as Booking['type'] })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800 appearance-none"
            >
              <option value="Dining">Dining</option>
              <option value="Wedding">Wedding</option>
              <option value="Birthday">Birthday</option>
              <option value="Corporate">Corporate</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="space-y-3 md:col-span-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 has-tooltip cursor-help">
              Special Notes (Optional)
              <span className="tooltip">Any dietary guidelines, setup preferences, etc.</span>
            </label>
            <textarea
              rows={3}
              value={formData.specialRequests}
              onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
              className="w-full bg-white/50 border-2 border-transparent focus:border-royal-blue/20 rounded-[1.5rem] px-6 py-4 focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all font-bold text-slate-800 resize-none"
              placeholder="Any dietary requirements or special arrangements?"
            />
          </div>

          {error && (
            <p className="md:col-span-2 text-red-500 text-sm font-bold text-center">{error}</p>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={isSubmitting}
            className="md:col-span-2 bg-gradient-to-r from-royal-blue via-majestic-gold to-royal-blue bg-[length:200%_auto] hover:bg-right transition-all duration-500 text-white py-5 rounded-[2rem] font-black text-xl shadow-2xl shadow-royal-blue/30 flex items-center justify-center gap-3 mt-4"
          >
            {isSubmitting ? <Loader2 className="w-7 h-7 animate-spin" /> : (
              <>Confirm Booking <Sparkles className="w-6 h-6" /></>
            )}
          </motion.button>
        </form>
      
      <AiPlannerModal 
        isOpen={isAiPlannerOpen} 
        onClose={() => setIsAiPlannerOpen(false)} 
      />
    </div>
  );
}
