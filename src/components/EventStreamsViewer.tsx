import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Trash2 } from 'lucide-react';
import { AuditLogger, AuditRecord } from '../utils/AuditLogger';

interface EventStreamsViewerProps {
  activities?: any[]; // Keep prop for compatibility if passed in AdminPanel
}

export default function EventStreamsViewer({ activities }: EventStreamsViewerProps = {}) {
  const [events, setEvents] = useState<AuditRecord[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  
  // Filters
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  useEffect(() => {
    // Initial fetch from localStorage
    setEvents(AuditLogger.getAll());

    const handleAuditUpdate = (e: Event) => {
      if (isPaused) return; // Don't process live updates if paused
      const customEvent = e as CustomEvent<AuditRecord | null>;
      if (customEvent.detail === null) {
        setEvents([]); // Clear all
      } else {
        setEvents(prev => [customEvent.detail!, ...prev]);
      }
    };

    window.addEventListener('audit_log_updated', handleAuditUpdate);
    return () => window.removeEventListener('audit_log_updated', handleAuditUpdate);
  }, [isPaused]);

  // Extract unique types for dropdown
  const uniqueTypes = Array.from(new Set(AuditLogger.getAll().map(e => e.eventType)));

  const filteredEvents = events.filter(e => {
    if (typeFilter !== 'all' && e.eventType !== typeFilter) return false;
    
    let eventSeverity = 'info';
    if (e.eventType === 'AUTH_FAILED' || e.eventType === 'PERMISSION_DENIED' || e.status === 'FAILED') eventSeverity = 'error';
    else if (e.eventType === 'USER_LOGIN') eventSeverity = 'success';
    else if (e.eventType === 'DB_SYNC') eventSeverity = 'info';
    else if (e.eventType === 'SESSION_EXPIRED' || e.eventType === 'USER_LOGOUT') eventSeverity = 'warning';

    if (severityFilter !== 'all' && eventSeverity !== severityFilter) return false;
    return true;
  });

  const getSeverityStyle = (event: AuditRecord) => {
    if (event.eventType === 'AUTH_FAILED' || event.eventType === 'PERMISSION_DENIED' || event.status === 'FAILED') {
      return 'bg-red-100 text-red-600 border-red-200';
    } else if (event.eventType === 'USER_LOGIN') {
      return 'bg-emerald-100 text-emerald-600 border-emerald-200';
    } else if (event.eventType === 'DB_SYNC') {
      return 'bg-blue-100 text-blue-600 border-blue-200';
    } else if (event.eventType === 'SESSION_EXPIRED' || event.eventType === 'USER_LOGOUT') {
      return 'bg-yellow-100 text-yellow-600 border-yellow-200';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all event streams and system logs? This action cannot be undone.')) {
      AuditLogger.clear();
      AuditLogger.record('CLEAR_STREAM', 'system', 'EventStreamsViewer', 'SUCCESS', 'Cleared all event stream logs explicitly');
    }
  };

  return (
    <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 flex flex-col h-[800px]">
      <div className="flex justify-between items-center mb-8 shrink-0">
        <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Event Streams</h3>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 mr-4 border-r pr-4 border-slate-100">
            <select 
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-slate-50 border-none rounded-xl px-4 py-2 text-sm font-bold text-slate-600 outline-none"
            >
              <option value="all">All Severities</option>
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>

            <select 
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border-none rounded-xl px-4 py-2 text-sm font-bold text-slate-600 outline-none"
            >
              <option value="all">All Types</option>
              {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <button 
            onClick={() => {
              const newPaused = !isPaused;
              setIsPaused(newPaused);
            }}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${
              isPaused ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </button>
          <button 
            onClick={handleClear}
            className="p-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-all"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-4 space-y-3">
        <AnimatePresence>
          {filteredEvents.map(event => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`p-4 border rounded-2xl flex items-start gap-4 transition-all ${getSeverityStyle(event)}`}
            >
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm">{event.eventType}</span>
                    <span className="text-[10px] uppercase tracking-widest font-bold opacity-70">
                      {event.source}
                    </span>
                  </div>
                  <span className="text-xs font-bold opacity-70">
                    {new Date(event.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="text-xs font-medium opacity-80 mt-2 font-sans flex flex-col gap-1">
                  <span><strong>Triggered By:</strong> {event.triggeredBy}</span>
                  <span><strong>Resource:</strong> {event.resource}</span>
                  <span><strong>Status:</strong> {event.status}</span>
                  <div className="bg-black/5 p-2 rounded-lg mt-2 font-mono whitespace-pre-wrap">
                    {event.details}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredEvents.length === 0 && (
          <div className="text-center text-slate-400 py-10 font-bold">
            No events yet
          </div>
        )}
      </div>
    </div>
  );
}
