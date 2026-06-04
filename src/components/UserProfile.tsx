import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Shield, Calendar, Clock, Users, CheckCircle, XCircle, Timer, LogOut, ArrowLeft } from 'lucide-react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface Booking {
  id: string;
  date: string;
  time: string;
  guests: number;
  eventType: string;
  status: 'open' | 'in-process' | 'closed';
  createdAt: string;
}

export default function UserProfile({ onBack }: { onBack: () => void }) {
  const { user, role, logout } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!user || !auth.currentUser) {
        setLoading(false);
        return;
      }
      try {
        // Wait a bit to ensure Firebase Auth state is fully propagated to Firestore rules engine
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const q = query(
          collection(db, 'bookings'),
          where('userId', '==', user.id),
          orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        const fetchedBookings = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Booking[];
        setBookings(fetchedBookings);
      } catch (error) {
        console.warn('UserProfile: Failed to fetch bookings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [user]);

  const handleLogout = async () => {
    logout();
    onBack();
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-warm-bg pt-32 pb-20 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
          <div className="flex items-center gap-6">
            <button 
              onClick={onBack}
              className="p-3 bg-white rounded-2xl shadow-lg hover:bg-slate-50 transition-colors group"
            >
              <ArrowLeft className="w-6 h-6 text-slate-600 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">My Profile</h1>
              <p className="text-slate-500 font-medium">Manage your majestic experience</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-black hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-5 h-5" /> Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* User Info Card */}
          <div className="lg:col-span-1 space-y-6">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass p-8 rounded-[3rem] border border-white/60 shadow-xl"
            >
              <div className="bg-gradient-to-br from-royal-blue to-majestic-gold w-20 h-20 rounded-3xl flex items-center justify-center mb-6 shadow-2xl">
                <User className="w-10 h-10 text-white" />
              </div>
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Full Name</label>
                  <p className="text-xl font-black text-slate-900">{user.name || 'Majestic Guest'}</p>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Email Address</label>
                  <div className="flex items-center gap-2 text-slate-600 font-bold">
                    <Mail className="w-4 h-4" /> {user.email}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Account Role</label>
                  <div className="inline-flex items-center gap-2 bg-royal-blue/10 text-royal-blue px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider">
                    <Shield className="w-3.5 h-3.5" /> {role}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Booking History */}
          <div className="lg:col-span-2">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass p-8 rounded-[3rem] border border-white/60 shadow-xl min-h-[500px]"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Booking History</h3>
                <div className="bg-slate-100 px-4 py-1.5 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  {bookings.length} Reservations
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-royal-blue"></div>
                </div>
              ) : bookings.length > 0 ? (
                <div className="space-y-4">
                  {bookings.map((booking) => (
                    <div 
                      key={booking.id}
                      className="bg-white/40 border border-white/60 p-6 rounded-[2rem] hover:bg-white/60 transition-all group"
                    >
                      <div className="flex flex-col md:flex-row justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className={`p-3 rounded-2xl ${
                            booking.status === 'in-process' ? 'bg-amber-50 text-amber-600' :
                            booking.status === 'closed' ? 'bg-slate-100 text-slate-500' :
                            'bg-emerald-50 text-emerald-600'
                          }`}>
                            {booking.status === 'in-process' ? <Timer className="w-6 h-6" /> :
                             booking.status === 'closed' ? <XCircle className="w-6 h-6" /> :
                             <CheckCircle className="w-6 h-6" />}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 text-lg uppercase tracking-tight">
                              {booking.eventType || 'Table Reservation'}
                            </h4>
                            <div className="flex flex-wrap gap-4 mt-2">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500">
                                <Calendar className="w-4 h-4" /> {booking.date}
                              </div>
                              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500">
                                <Clock className="w-4 h-4" /> {booking.time}
                              </div>
                              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500">
                                <Users className="w-4 h-4" /> {booking.guests} Guests
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end justify-center">
                          <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                            booking.status === 'in-process' ? 'bg-amber-100 text-amber-700' :
                            booking.status === 'closed' ? 'bg-slate-200 text-slate-700' :
                            'bg-emerald-100 text-emerald-700'
                          }`}>
                            {booking.status}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 mt-2">
                            Ref: {booking.id.slice(0, 8).toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <div className="bg-slate-50 p-6 rounded-full mb-4">
                    <Calendar className="w-12 h-12 text-slate-300" />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-2">No Bookings Yet</h4>
                  <p className="text-slate-500 font-medium max-w-xs">
                    Your majestic journey is just beginning. Make your first reservation today!
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
