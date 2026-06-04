import React, { useMemo, useState } from 'react';
import { Clock, Users, Timer, CheckCircle, Flame, Snowflake, ThermometerSun, AlertCircle, XCircle, Archive, Trash2 } from 'lucide-react';
import { updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AuditLogger } from '../utils/AuditLogger';

type TicketTier = 'hot' | 'warm' | 'cold';
type TicketStatus = 'open' | 'in-process' | 'closed';

export default function TicketBoard({ bookings, onStatusChange, user }: { bookings: any[], onStatusChange: (booking: any, status: string) => Promise<void>, user: any }) {
  
  const [isArchiving, setIsArchiving] = useState(false);

  // Categorize into tiers based on date
  const tieredBookings = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return bookings.map(b => {
      const bookDate = new Date(b.date);
      const diffTime = Math.abs(bookDate.getTime() - today.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let tier: TicketTier = 'cold';
      if (bookDate < today || diffDays === 0) tier = 'hot';
      else if (diffDays <= 7) tier = 'warm';
      
      // Override status if it's legacy
      let status = b.status || 'open';
      if (status === 'pending') status = 'open';
      if (status === 'confirmed') status = 'in-process';
      if (status === 'declined' || status === 'cancelled') status = 'closed';

      return { ...b, tier, displayStatus: status };
    });
  }, [bookings]);

  const columns: { id: TicketStatus, label: string }[] = [
    { id: 'open', label: 'Open' },
    { id: 'in-process', label: 'In-Process' },
    { id: 'closed', label: 'Closed' }
  ];

  const getTierIcon = (tier: TicketTier) => {
    switch (tier) {
      case 'hot': return <Flame className="w-3 h-3 sm:w-4 sm:h-4 text-rose-500" />;
      case 'warm': return <ThermometerSun className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500" />;
      case 'cold': return <Snowflake className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500" />;
    }
  };

  const getTierColor = (tier: TicketTier) => {
    switch (tier) {
      case 'hot': return 'bg-rose-50 border-rose-200 text-rose-700';
      case 'warm': return 'bg-amber-50 border-amber-200 text-amber-700';
      case 'cold': return 'bg-blue-50 border-blue-200 text-blue-700';
    }
  };
  
  const handleBulkArchive = async (closedTickets: any[]) => {
    if (!window.confirm(`Are you sure you want to archive ${closedTickets.length} closed tickets? This removes them entirely.`)) return;
    setIsArchiving(true);
    for (const ticket of closedTickets) {
      if (!ticket.id) continue;
      try {
        await deleteDoc(doc(db, 'bookings', ticket.id));
        AuditLogger.record('RECORD_DELETED', user?.email || 'system', `bookings/${ticket.id}`, 'SUCCESS', 'Bulk archived closed booking');
      } catch (err) {
        console.error("Error archiving ticket", err);
      }
    }
    setIsArchiving(false);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 overflow-x-auto pb-4">
      {columns.map(col => {
        const columnBookings = tieredBookings.filter(b => b.displayStatus === col.id);
        
        return (
          <div key={col.id} className="flex-1 min-w-[280px] sm:min-w-[300px] bg-slate-50/50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 flex flex-col h-[500px] sm:h-[600px]">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs sm:text-sm flex items-center gap-2">
                {col.id === 'open' && <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 text-rose-500" />}
                {col.id === 'in-process' && <Timer className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500" />}
                {col.id === 'closed' && <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500" />}
                {col.label}
              </h4>
              <div className="flex items-center gap-2">
                {col.id === 'closed' && columnBookings.length > 0 && (
                  <button
                    onClick={() => handleBulkArchive(columnBookings)}
                    disabled={isArchiving}
                    className="flex items-center gap-1.5 px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest transition-colors"
                  >
                    <Archive className="w-3 h-3" />
                    Archive All
                  </button>
                )}
                <span className="bg-white px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold text-slate-500 shadow-sm border border-slate-100">
                  {columnBookings.length}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 sm:space-y-4 pr-1 sm:pr-2 custom-scrollbar">
              {columnBookings.map(ticket => (
                <div key={ticket.id} className="bg-white p-4 sm:p-5 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100 group relative flex flex-col gap-2 sm:gap-3 transition-transform hover:-translate-y-1">
                  
                  <div className="flex items-start justify-between gap-1 sm:gap-2">
                    <div className={`px-2 sm:px-2.5 py-1 rounded-md text-[9px] sm:text-[10px] font-black uppercase tracking-widest border flex items-center gap-1 sm:gap-1.5 w-max ${getTierColor(ticket.tier)}`}>
                      {getTierIcon(ticket.tier)}
                      {ticket.tier}
                    </div>
                    
                    <select 
                      value={ticket.displayStatus}
                      onChange={(e) => onStatusChange(ticket, e.target.value)}
                      className="text-[9px] sm:text-[10px] uppercase tracking-widest font-bold bg-slate-50 border border-slate-200 rounded p-1 outline-none text-slate-600 cursor-pointer"
                    >
                      <option value="open">Move to Open</option>
                      <option value="in-process">Move to In-Process</option>
                      <option value="closed">Move to Closed</option>
                    </select>
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-900 text-sm sm:text-base line-clamp-1">{ticket.firstName} {ticket.lastName}</h5>
                    <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">{ticket.email}</p>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4 text-[10px] sm:text-xs font-bold text-slate-500 mt-1 sm:mt-2 bg-slate-50 p-2 sm:p-2.5 rounded-lg sm:rounded-xl">
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {ticket.date} @ {ticket.time}
                    </div>
                    <div className="flex items-center gap-1 sm:gap-1.5 border-l border-slate-200 pl-3 sm:pl-4">
                      <Users className="w-3 h-3 text-slate-400" />
                      {ticket.guests}
                    </div>
                  </div>
                  
                  {ticket.specialRequests && (
                     <p className="text-[9px] sm:text-[10px] text-slate-400 italic line-clamp-2 mt-1">"{ticket.specialRequests}"</p>
                  )}
                </div>
              ))}
              
              {columnBookings.length === 0 && (
                <div className="h-32 sm:h-40 flex flex-col items-center justify-center text-slate-400 text-xs sm:text-sm font-medium border-2 border-dashed border-slate-200 rounded-xl">
                  No tickets
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
