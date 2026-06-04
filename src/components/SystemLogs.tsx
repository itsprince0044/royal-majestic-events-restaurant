import React, { useState, useEffect } from 'react';
import { Download, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { AuditLogger, AuditRecord } from '../utils/AuditLogger';

interface SystemLogsProps {
  activities?: any[]; // Kept for backwards compatibility
}

export default function SystemLogs({ activities }: SystemLogsProps = {}) {
  const [logs, setLogs] = useState<AuditRecord[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  const entriesPerPage = 50;

  useEffect(() => {
    // Initial load from local storage via AuditLogger
    setLogs(AuditLogger.getAll());

    const handleAuditUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<AuditRecord | null>;
      if (customEvent.detail === null) {
        setLogs([]);
      } else {
        setLogs(prev => [customEvent.detail!, ...prev]);
      }
    };

    window.addEventListener('audit_log_updated', handleAuditUpdate);
    return () => window.removeEventListener('audit_log_updated', handleAuditUpdate);
  }, []);

  const getLevelColor = (eventType: string, status: string) => {
    if (eventType === 'AUTH_FAILED' || eventType === 'PERMISSION_DENIED' || status === 'FAILED') return 'text-red-500 bg-red-50';
    if (eventType === 'USER_LOGIN') return 'text-green-600 bg-green-50';
    if (eventType === 'USER_LOGOUT' || eventType === 'SESSION_EXPIRED') return 'text-yellow-600 bg-yellow-50';
    return 'text-blue-500 bg-blue-50';
  };

  const filteredLogs = logs.filter(log => {
    let impliedLevel = 'INFO';
    if (log.eventType === 'AUTH_FAILED' || log.eventType === 'PERMISSION_DENIED' || log.status === 'FAILED') impliedLevel = 'ERROR';
    else if (log.eventType === 'USER_LOGOUT' || log.eventType === 'SESSION_EXPIRED') impliedLevel = 'WARN';
    
    if (levelFilter !== 'ALL' && impliedLevel !== levelFilter) return false;
    
    if (searchQuery) {
      const term = searchQuery.toLowerCase();
      return (
        log.triggeredBy.toLowerCase().includes(term) || 
        log.eventType.toLowerCase().includes(term) ||
        log.status.toLowerCase().includes(term) ||
        new Date(log.timestamp).toLocaleString().toLowerCase().includes(term)
      );
    }
    return true;
  });

  const totalPages = Math.ceil(filteredLogs.length / entriesPerPage);
  const currentLogs = filteredLogs.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage);

  const exportLogs = (format: 'csv' | 'json') => {
    if (format === 'csv') {
      AuditLogger.exportCSV();
    } else {
      const allLogs = AuditLogger.getAll();
      if (allLogs.length === 0) return;
      const blob = new Blob([JSON.stringify(allLogs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `system_logs_${new Date().toISOString()}.json`;
      a.click();
      setTimeout(() => {
        AuditLogger.record('EXPORT_TRIGGERED', 'system', 'JSON Logs Export', 'SUCCESS', 'Exported full log history to JSON');
      }, 100);
    }
  };

  return (
    <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 flex flex-col h-[800px]">
      <div className="flex justify-between items-center mb-8 shrink-0">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tighter">System Logs</h3>
          <p className="text-slate-400 font-medium text-sm">Showing {filteredLogs.length} entries</p>
        </div>
        
        <div className="flex gap-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Search User/Date/Action..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-600 outline-none w-56"
            />
          </div>

          <select 
            value={levelFilter}
            onChange={(e) => { setLevelFilter(e.target.value); setCurrentPage(1); }}
            className="bg-slate-50 border-none rounded-xl px-4 py-2 text-sm font-bold text-slate-600 outline-none"
          >
            <option value="ALL">All Levels</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
          </select>

          <div className="flex bg-slate-50 p-1 rounded-xl">
            <button 
              onClick={() => exportLogs('csv')}
              className="px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-white hover:shadow rounded-lg transition-all flex items-center gap-1"
            >
              CSV
            </button>
            <button 
              onClick={() => exportLogs('json')}
              className="px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-white hover:shadow rounded-lg transition-all flex items-center gap-1"
            >
              JSON
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto rounded-2xl border border-slate-100 bg-slate-50/30">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="sticky top-0 bg-white shadow-sm ring-1 ring-slate-100 z-10">
            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="p-4">Timestamp</th>
              <th className="p-4">ID & Session</th>
              <th className="p-4">User</th>
              <th className="p-4">Action & Resource</th>
              <th className="p-4">Result</th>
              <th className="p-4">Device & IP</th>
              <th className="p-4 w-full">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-xs">
            {currentLogs.map(log => (
              <tr key={log.id} className="hover:bg-white transition-colors">
                <td className="p-4 text-slate-500 font-bold">{new Date(log.timestamp).toLocaleString()}</td>
                <td className="p-4">
                  <div className="font-bold text-slate-700">{log.id}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{log.sessionId}</div>
                </td>
                <td className="p-4 font-sans font-bold text-slate-700">
                  <div>{log.triggeredBy}</div>
                </td>
                <td className="p-4">
                  <div className="font-black text-slate-800">{log.eventType}</div>
                  <div className="text-[10px] text-slate-400 font-mono tracking-tighter mt-1">{log.resource}</div>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-widest ${getLevelColor(log.eventType, log.status)}`}>
                    {log.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED'}
                  </span>
                </td>
                <td className="p-4 text-slate-400">
                  <div className="text-slate-600">{log.ipAddress}</div>
                  <div className="text-[10px]">{log.deviceBrowser}</div>
                </td>
                <td className="p-4 text-slate-600 truncate max-w-sm whitespace-normal break-all font-sans">
                  {log.details}
                </td>
              </tr>
            ))}
            {currentLogs.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400 font-bold font-sans">
                  No logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between pt-6 mt-2 border-t border-slate-50 shrink-0">
        <span className="text-xs font-bold text-slate-400">
          Page {currentPage} of {totalPages || 1}
        </span>
        <div className="flex gap-2">
          <button 
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            className="p-2 rounded-xl bg-slate-50 text-slate-600 disabled:opacity-50 hover:bg-slate-100 transition-all font-bold text-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button 
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            className="p-2 rounded-xl bg-slate-50 text-slate-600 disabled:opacity-50 hover:bg-slate-100 transition-all font-bold text-sm"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
