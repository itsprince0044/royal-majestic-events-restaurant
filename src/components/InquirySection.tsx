import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, MessageSquare, User, Mail, Phone, Loader2, CheckCircle2, ChevronRight } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';

export default function InquirySection() {
  const { user } = useAuth();
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    type: 'General Inquiry',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Basic Validation
    if (formData.firstName.length < 2 || formData.lastName.length < 2) {
      setError('Please provide your full name.');
      setLoading(false);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }
    if (formData.phone.length < 5) {
      setError('Please enter a valid phone number.');
      setLoading(false);
      return;
    }
    if (formData.message.length < 10) {
      setError('Please provide a message with at least 10 characters.');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('auth_token');
      
      const inquiryData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        type: formData.type,
        message: formData.message,
        userId: user?.id || 'guest',
        status: 'pending',
        priority: 'Medium',
        createdAt: serverTimestamp(),
      };

      const inquiryRef = await addDoc(collection(db, 'inquiries'), inquiryData);

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#002395', '#D4AF37', '#FFFFFF']
      });

      // Optional Backend notification
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      fetch('/api/inquiry', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...inquiryData,
          inquiryId: inquiryRef.id,
          createdAt: new Date().toISOString()
        }),
      }).catch(err => console.warn('Inquiry notification failed:', err));

      setStep('success');
    } catch (err: any) {
      console.error('Inquiry error:', err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="inquiry" className="py-32 relative overflow-hidden bg-slate-900 text-white rounded-[3rem] mx-4 md:mx-10 my-20 shadow-2xl">
      {/* Background Decor */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-royal-blue/30 rounded-full blur-[100px]" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-majestic-gold/20 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="mb-10 lg:mb-0"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 text-white mb-6 backdrop-blur-sm border border-white/10">
              <Sparkles className="w-4 h-4 text-majestic-gold" />
              <span className="text-xs font-black uppercase tracking-widest text-slate-200">Got Questions?</span>
            </div>
            
            <h2 className="text-5xl md:text-6xl font-black mb-6 tracking-tighter leading-tight text-white">
              LET'S MAKE IT <br />
              <span className="text-majestic-gold">MAJESTIC.</span>
            </h2>
            
            <p className="text-slate-300 text-lg font-medium leading-relaxed max-w-lg mb-10">
              Planning a wedding, corporate event, or a grand celebration? Send us an inquiry and our dedicated event specialists will craft a bespoke experience just for you.
            </p>

            <div className="space-y-6">
              <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="w-12 h-12 rounded-full bg-majestic-gold/20 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-majestic-gold" />
                </div>
                <div>
                  <h4 className="font-black text-white text-sm uppercase tracking-widest">Call Us Directly</h4>
                  <p className="text-slate-400 text-sm font-medium">+1 (800) 123-4567</p>
                </div>
              </div>
              <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="w-12 h-12 rounded-full bg-majestic-gold/20 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-majestic-gold" />
                </div>
                <div>
                  <h4 className="font-black text-white text-sm uppercase tracking-widest">Email Us</h4>
                  <p className="text-slate-400 text-sm font-medium">events@royalmajestic.com</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Form Side */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-3xl p-8 md:p-10 shadow-2xl relative"
          >
            {step === 'form' ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-6">Send an Inquiry</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      First Name
                      <span className="tooltip">Enter your first name.</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input
                        required
                        type="text"
                        placeholder="John"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      Last Name
                      <span className="tooltip">Enter your last name.</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input
                        required
                        type="text"
                        placeholder="Doe"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                    Email Address
                    <span className="tooltip">We will reply to this email address.</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input
                      required
                      type="email"
                      placeholder="john@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      Phone Number
                      <span className="tooltip">Your primary contact number.</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input
                        required
                        type="tel"
                        placeholder="(555) 123-4567"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                      Inquiry Type
                      <span className="tooltip">What are you planning?</span>
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all cursor-pointer"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Wedding">Wedding Event</option>
                      <option value="Corporate">Corporate Event</option>
                      <option value="Birthday">Birthday Party</option>
                      <option value="Catering">Catering Services</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 has-tooltip cursor-help">
                    Message
                    <span className="tooltip">Provide dates, details, or questions.</span>
                  </label>
                  <div className="relative">
                    <MessageSquare className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-300" />
                    <textarea
                      required
                      rows={3}
                      placeholder="Tell us about your event details..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-transparent focus:border-royal-blue outline-none font-bold text-slate-700 text-sm transition-all resize-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-red-500 text-xs font-bold bg-red-50 p-3 rounded-xl">{error}</p>
                )}

                <button
                  disabled={loading}
                  type="submit"
                  className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-sm uppercase tracking-widest shadow-lg shadow-slate-200 hover:bg-royal-blue hover:shadow-royal-blue/30 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Submit Inquiry
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="py-12 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6"
                >
                  <CheckCircle2 className="w-10 h-10" />
                </motion.div>
                <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Inquiry Sent!</h3>
                <p className="text-slate-500 text-sm font-medium mb-8 max-w-xs mx-auto">
                  Thank you! Our dedicated team will get back to you at <span className="text-royal-blue font-bold">{formData.email}</span> shortly.
                </p>
                <button
                  onClick={() => {
                    setStep('form');
                    setFormData({ ...formData, message: '' });
                  }}
                  className="px-8 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-slate-200 transition-all"
                >
                  Send Another
                </button>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
