import React, { useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Users, Mail, Phone, User, X, Sparkles } from 'lucide-react';

interface AdminCalendarProps {
  bookings: any[];
}

export default function AdminCalendar({ bookings }: AdminCalendarProps) {
  const [date, setDate] = useState(new Date());
  const [selectedBookings, setSelectedBookings] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getBookingsForDate = (d: Date) => {
    const dateStr = d.toISOString().split('T')[0];
    return bookings.filter(b => b.date === dateStr);
  };

  const handleDateChange = (newDate: any) => {
    const d = newDate as Date;
    setDate(d);
    const dayBookings = getBookingsForDate(d);
    if (dayBookings.length > 0) {
      setSelectedBookings(dayBookings);
      setIsModalOpen(true);
    }
  };

  const tileContent = ({ date, view }: { date: Date, view: string }) => {
    if (view === 'month') {
      const dayBookings = getBookingsForDate(date);
      if (dayBookings.length > 0) {
        return (
          <div className="flex justify-center mt-1">
            <div className="w-2 h-2 rounded-full bg-royal-blue animate-pulse" />
          </div>
        );
      }
    }
    return null;
  };

  const tileClassName = ({ date, view }: { date: Date, view: string }) => {
    if (view === 'month') {
      const dayBookings = getBookingsForDate(date);
      if (dayBookings.length > 0) {
        return 'has-bookings';
      }
    }
    return '';
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Availability Calendar</h3>
            <p className="text-slate-400 font-medium">Visual overview of all majestic reservations</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-royal-blue" />
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Booked</span>
            </div>
          </div>
        </div>

        <div className="calendar-container">
          <Calendar
            onChange={handleDateChange}
            value={date}
            tileContent={tileContent}
            tileClassName={tileClassName}
            className="royal-calendar"
          />
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass p-10 rounded-[3rem] max-w-2xl w-full relative max-h-[80vh] overflow-y-auto"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-xl transition-all"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex items-center gap-4 mb-8">
                <div className="bg-royal-blue/10 p-4 rounded-2xl">
                  <Clock className="w-8 h-8 text-royal-blue" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter">
                    {date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </h3>
                  <p className="text-slate-500 font-medium">{selectedBookings.length} Majestic Reservations</p>
                </div>
              </div>

              <div className="space-y-6">
                {selectedBookings.map((booking, i) => (
                  <div key={i} className="p-8 border border-slate-100 rounded-[2.5rem] hover:shadow-xl transition-all group bg-white/50">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-royal-blue to-majestic-gold flex items-center justify-center text-xl font-black text-white shadow-lg">
                          {(booking.firstName || booking.name || '?')[0]}
                        </div>
                        <div>
                          <h4 className="text-xl font-black text-slate-900">{booking.firstName} {booking.lastName}</h4>
                          <div className="flex items-center gap-2 text-slate-400 text-sm font-medium">
                            <Mail className="w-3 h-3" /> {booking.email}
                          </div>
                        </div>
                      </div>
                      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' : 
                        booking.status === 'pending' ? 'bg-majestic-gold/10 text-majestic-gold' : 'bg-red-100 text-red-600'
                      }`}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Time</p>
                        <p className="font-bold text-slate-800 flex items-center gap-2"><Clock className="w-3 h-3 text-royal-blue" /> {booking.time || 'TBD'}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Guests</p>
                        <p className="font-bold text-slate-800 flex items-center gap-2"><Users className="w-3 h-3 text-royal-blue" /> {booking.guests}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Type</p>
                        <p className="font-bold text-slate-800 flex items-center gap-2"><Sparkles className="w-3 h-3 text-royal-blue" /> {booking.type}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Phone</p>
                        <p className="font-bold text-slate-800 flex items-center gap-2"><Phone className="w-3 h-3 text-royal-blue" /> {booking.phone}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .royal-calendar {
          width: 100% !important;
          border: none !important;
          font-family: inherit !important;
          background: transparent !important;
        }
        .react-calendar__navigation {
          margin-bottom: 2rem !important;
        }
        .react-calendar__navigation button {
          font-weight: 900 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.1em !important;
          font-size: 0.8rem !important;
          color: #1e293b !important;
          border-radius: 1rem !important;
        }
        .react-calendar__navigation button:hover {
          background-color: #f8fafc !important;
        }
        .react-calendar__month-view__weekdays {
          font-weight: 900 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.1em !important;
          font-size: 0.7rem !important;
          color: #94a3b8 !important;
          margin-bottom: 1rem !important;
        }
        .react-calendar__month-view__weekdays__weekday abbr {
          text-decoration: none !important;
        }
        .react-calendar__tile {
          padding: 2rem 1rem !important;
          border-radius: 1.5rem !important;
          font-weight: 700 !important;
          color: #475569 !important;
          transition: all 0.3s ease !important;
          position: relative !important;
        }
        .react-calendar__tile:hover {
          background-color: #f1f5f9 !important;
          color: #002395 !important;
        }
        .react-calendar__tile--now {
          background: #f1f5f9 !important;
          color: #002395 !important;
        }
        .react-calendar__tile--active {
          background: #002395 !important;
          color: white !important;
          box-shadow: 0 10px 20px -5px rgba(0,35,149,0.3) !important;
        }
        .react-calendar__tile--active:enabled:hover,
        .react-calendar__tile--active:enabled:focus {
          background: #002395 !important;
        }
        .has-bookings {
          color: #002395 !important;
          font-weight: 900 !important;
        }
      `}</style>
    </div>
  );
}
