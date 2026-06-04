import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, User, MessageSquare, Sparkles, CheckCircle2, Loader2, Lock, Phone } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: string;
}

export default function InquiryModal({ isOpen, onClose, type }: InquiryModalProps) {
  const { user, isAuthReady } = useAuth();
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Client-side validation
    if (formData.firstName.trim().length < 2) {
      setError('First name must be at least 2 characters.');
      setLoading(false);
      return;
    }
    if (formData.lastName.trim().length < 2) {
      setError('Last name must be at least 2 characters.');
      setLoading(false);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }
    if (formData.phone.trim().length < 5) {
      setError('Please enter a valid phone number.');
      setLoading(false);
      return;
    }
    if (formData.message.trim().length < 10) {
      setError('Message must be at least 10 characters long.');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('auth_token');
      
      // 1. Save to Firestore
      const inquiryData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        message: formData.message,
        type: type,
        userId: user?.id || 'guest',
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const inquiryRef = await addDoc(collection(db, 'inquiries'), inquiryData);

      // 2. Trigger confetti
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#002395', '#D4AF37', '#FFFFFF']
      });

      // 3. Send Notification via Backend (Optional Auth)
      const headers: Record<string, string> = { 
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/inquiry', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...inquiryData,
          inquiryId: inquiryRef.id,
          createdAt: new Date().toISOString()
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        console.warn('Inquiry notification failed:', result.message);
      }

      setStep('success');
    } catch (err: any) {
      console.error('Inquiry error:', err);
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
                    <span className="text-[10px] font-black uppercase tracking-widest">Inquiry</span>
                  </div>
                  <h2 className="text-4xl font-black text-slate-900 tracking-tight">Plan Your <span className="text-gradient">Majestic</span> {type}</h2>
                  <p className="text-slate-500 font-medium mt-2">Provide your details and we'll get back to you shortly.</p>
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
                        Gmail (Email)
                        <span className="tooltip">We will send a confirmation email here.</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                        <input
                          required
                          type="email"
                          placeholder="john@gmail.com"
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
                          type="text"
                          placeholder="Phone (e.g. 98XXXXXXXX)"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full pl-12 pr-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-royal-blue focus:bg-white transition-all outline-none font-bold text-slate-700"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      Reason for Reservation / Message
                      <span className="tooltip">Tell us about any specific preferences, dates or requests.</span>
                    </label>
                    <div className="relative">
                      <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
                      <textarea
                        required
                        rows={4}
                        placeholder="Tell us more about your event and requirements..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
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
                        Sending...
                      </>
                    ) : (
                      <>Send Inquiry</>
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
                <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Inquiry Sent!</h2>
                <p className="text-slate-500 text-lg font-medium mb-10">
                  Thank you for your interest. Our events team will contact you at <span className="text-royal-blue font-bold">{formData.email}</span> within 24 hours.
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
