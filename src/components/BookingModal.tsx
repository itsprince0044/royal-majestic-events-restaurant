import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Users, Phone, Mail, User, MessageSquare, Sparkles, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: string;
}

export default function BookingModal({ isOpen, onClose, initialType = 'Dining' }: BookingModalProps) {
  const { user, isAuthReady } = useAuth();
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    date: '',
    time: '18:00',
    guests: '2',
    type: initialType,
    specialRequests: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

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
        guests: parseInt(formData.guests),
        type: formData.type,
        specialRequests: formData.specialRequests,
        userId: user?.id || 'guest',
        status: 'open',
        createdAt: serverTimestamp(),
      };

      const bookingRef = await addDoc(collection(db, 'bookings'), bookingData);

      // 2. Trigger confetti
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#002395', '#D4AF37', '#FFFFFF']
      });

      // 3. Send Confirmation Email via Backend (Optional Auth)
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
          bookingId: bookingRef.id,
          createdAt: new Date().toISOString()
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        console.warn('Booking notification failed:', result.message);
      }

      setStep('success');
    } catch (err: any) {
      console.error('Booking error:', err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthReady) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[3rem] shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
          >
            <button 
              onClick={onClose}
              className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-100 transition-colors z-10"
            >
              <X className="w-6 h-6 text-slate-400" />
            </button>

            {step === 'form' ? (
              <div className="p-10 md:p-16">
                <div className="mb-10">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-royal-blue/10 text-royal-blue mb-4">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Reservation</span>
                  </div>
                  <h2 className="text-4xl font-black text-slate-900 tracking-tight">Book Your <span className="text-gradient">Majestic</span> Experience</h2>
                  <p className="text-slate-500 font-medium mt-2">Fill in the details below to secure your spot.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        First Name
                        <span className="tooltip">Enter your first name.</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="text"
                          placeholder="John"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Last Name
                        <span className="tooltip">Enter your family name or last name.</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="text"
                          placeholder="Doe"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Email Address
                        <span className="tooltip">We will send a confirmation email here.</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="email"
                          placeholder="john@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Phone Number
                        <span className="tooltip">Your mobile number for urgent updates.</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="tel"
                          placeholder="Phone (e.g. 98XXXXXXXX)"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Booking Type
                        <span className="tooltip">Choose a category matching your event.</span>
                      </label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700 appearance-none"
                      >
                        <option value="Dining">Table Reservation (Dining)</option>
                        <option value="Wedding">Wedding Event</option>
                        <option value="Birthday">Birthday Celebration</option>
                        <option value="Corporate">Corporate Meeting</option>
                        <option value="Other">Other Event</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Date
                        <span className="tooltip">Select the date of your reservation.</span>
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Time
                        <span className="tooltip">Specify the start time for your reservation.</span>
                      </label>
                      <input
                        required
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                        Number of Guests
                        <span className="tooltip">Number of people attending. Limit is 1200.</span>
                      </label>
                      <div className="relative">
                        <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="number"
                          min="1"
                          max="1200"
                          value={formData.guests}
                          onChange={(e) => setFormData({ ...formData, guests: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      Special Notes (Optional)
                      <span className="tooltip">Any dietary requirements, setup preferences, etc.</span>
                    </label>
                    <div className="relative">
                      <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
                      <textarea
                        rows={3}
                        placeholder="Any dietary requirements or special arrangements?"
                        value={formData.specialRequests}
                        onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                        className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700 resize-none"
                      />
                    </div>
                  </div>

                  {error && (
                    <p className="text-red-500 text-sm font-bold text-center">{error}</p>
                  )}

                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black text-xl shadow-2xl hover:bg-royal-blue transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Confirm Booking</>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-16 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8"
                >
                  <CheckCircle2 className="w-12 h-12" />
                </motion.div>
                <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Booking Received!</h2>
                <p className="text-slate-500 text-lg font-medium mb-10">
                  Your reservation has been successfully received. A confirmation email has been sent to <span className="text-royal-blue font-bold">{formData.email}</span>.
                </p>
                <button
                  onClick={onClose}
                  className="bg-slate-900 text-white px-12 py-5 rounded-2xl font-black text-lg shadow-xl hover:bg-royal-blue transition-all"
                >
                  Back to Website
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
