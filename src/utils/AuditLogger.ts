const STORAGE_KEY = 'admin_audit_store';

export interface AuditRecord {
  id: string;
  eventType: string;
  source: string;
  triggeredBy: string;
  timestamp: string;
  resource: string;
  status: 'SUCCESS' | 'FAILED';
  details: string;
  ipAddress: string;
  deviceBrowser: string;
  sessionId: string;
}

export const AuditLogger = {
  record: (eventType: string, triggeredBy: string, resource: string, status: 'SUCCESS' | 'FAILED', details: string) => {
    const existing = AuditLogger.getAll();
    const id = `LOG-${(existing.length + 1).toString().padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    
    // basic device detection
    const ua = navigator.userAgent;
    let deviceBrowser = 'Unknown Device';
    if (ua.includes('Chrome')) deviceBrowser = 'Chrome';
    else if (ua.includes('Safari')) deviceBrowser = 'Safari';
    else if (ua.includes('Firefox')) deviceBrowser = 'Firefox';
    if (ua.includes('Windows')) deviceBrowser += ' on Windows';
    else if (ua.includes('Mac OS')) deviceBrowser += ' on Mac';
    else if (ua.includes('iPhone')) deviceBrowser += ' on iPhone';
    else if (ua.includes('Linux')) deviceBrowser += ' on Linux';

    const sessionMatch = document.cookie.match(/session_id=([^;]+)/);
    let sessionId = sessionMatch ? sessionMatch[1] : sessionStorage.getItem('audit_session_id');
    if (!sessionId) {
      sessionId = `sess_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('audit_session_id', sessionId);
    }

    let ipAddress = sessionStorage.getItem('audit_mock_ip');
    if (!ipAddress) {
      ipAddress = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
      sessionStorage.setItem('audit_mock_ip', ipAddress);
    }

    let source = 'User Client';
    if (eventType === 'AUTH_FAILED' || eventType === 'USER_LOGIN' || eventType === 'USER_LOGOUT') {
      source = 'Auth Service';
    } else if (eventType.includes('DB_')) {
      source = 'Database Worker';
    } else if (eventType === 'EXPORT_TRIGGERED') {
      source = 'Export Worker';
    }

    const record: AuditRecord = {
      id,
      eventType,
      source,
      triggeredBy,
      timestamp,
      resource,
      status,
      details,
      ipAddress: ipAddress || '127.0.0.1',
      deviceBrowser,
      sessionId
    };
    
    existing.unshift(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    
    // Dispatch custom event for real-time update in UI
    window.dispatchEvent(new CustomEvent('audit_log_updated', { detail: record }));
    
    return record;
  },
  
  getAll: (): AuditRecord[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  clear: () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new CustomEvent('audit_log_updated', { detail: null }));
  },

  exportCSV: () => {
    const logs = AuditLogger.getAll();
    if (logs.length === 0) return;
    const headers = ['Log ID,Timestamp,Event Type,Source,Triggered By,Affected Resource,Status,Details,IP Address,Device/Browser,Session ID\n'];
    const rows = logs.map(l => 
      `"${l.id}","${new Date(l.timestamp).toLocaleString()}","${l.eventType}","${l.source}","${l.triggeredBy}","${l.resource}","${l.status}","${l.details.replace(/"/g, '""')}","${l.ipAddress}","${l.deviceBrowser}","${l.sessionId}"`
    );
    const blob = new Blob([headers.join('') + rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `system_audit_logs_${new Date().toISOString()}.csv`;
    a.click();
    
    // Automatically trigger EXPORT_TRIGGERED event asynchronously to avoid infinite loops
    setTimeout(() => {
      AuditLogger.record('EXPORT_TRIGGERED', 'system', 'CSV Logs Export', 'SUCCESS', 'Exported full log history to CSV');
    }, 100);
  }
};
