import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Settings, 
  LayoutDashboard, 
  Calendar, 
  LogOut, 
  Search, 
  Filter, 
  MoreVertical,
  ShieldCheck,
  Globe,
  Bell,
  X,
  Wine,
  GlassWater,
  Trash2,
  Sparkles,
  FileText,
  TrendingUp,
  Activity,
  Cpu,
  Zap,
  Shield,
  Database,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Loader2,
  Timer,
  XCircle,
  ExternalLink
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar
} from 'recharts';
import { collection, onSnapshot, query, doc, updateDoc, deleteDoc, addDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import TwoFactorSetup from './TwoFactorSetup';
import * as otplib from 'otplib';
import GlassIcon from './GlassIcon';
import { generateDescription } from '../services/geminiService';
const authenticator = (otplib as any).authenticator || otplib;

import AdminCalendar from './AdminCalendar';
import EventStreamsViewer from './EventStreamsViewer';
import InquiryMatrix from './InquiryMatrix';
import SystemLogs from './SystemLogs';
import MenuManagement from './MenuManagement';
import TicketBoard from './TicketBoard';
import { AuditLogger } from '../utils/AuditLogger';

export default function AdminPanel({ onNavigateHome }: { onNavigateHome?: () => void }) {
  const { user, role, logout, twoFactorVerified, setTwoFactorVerified } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [otpError, setOtpError] = useState('');
  const [is2FASetupOpen, setIs2FASetupOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [addingUser, setAddingUser] = useState(false);
  const [addUserError, setAddUserError] = useState('');

  const [activities, setActivities] = useState<any[]>([]);
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiType, setAiType] = useState<'menu' | 'event'>('menu');
  const [generatedDescription, setGeneratedDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [systemHealth, setSystemHealth] = useState({
    database: 'healthy',
    server: 'healthy',
    ai: 'healthy',
    latency: '24ms'
  });
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (!user || role !== 'admin') return;

    // Real system health monitoring
    const checkHealth = async () => {
      try {
        const start = Date.now();
        await getDoc(doc(db, '_health_check', 'status'));
        const latency = Date.now() - start;
        setSystemHealth(prev => ({
          ...prev,
          database: 'healthy',
          latency: `${latency}ms`
        }));
      } catch (err) {
        console.error('Health check failed:', err);
        setSystemHealth(prev => ({
          ...prev,
          database: 'error'
        }));
      }
    };

    const healthInterval = setInterval(checkHealth, 10000);
    checkHealth();

    // Check if 2FA is enabled for this admin
    const unsubUser = onSnapshot(doc(db, 'users', user.id), (snap) => {
      const data = snap.data();
      if (data?.twoFactorEnabled && !twoFactorVerified) {
        setTwoFactorRequired(true);
      } else if (!data?.twoFactorEnabled) {
        setTwoFactorRequired(false);
      }
    });

    // Fetch Users
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'users'));

    // Fetch Bookings
    const unsubBookings = onSnapshot(collection(db, 'bookings'), (snap) => {
      setBookings(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('AdminPanel: Failed to fetch bookings:', err);
    });

    // Fetch Inquiries
    const unsubInquiries = onSnapshot(collection(db, 'inquiries'), (snap) => {
      setInquiries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('AdminPanel: Failed to fetch inquiries:', err);
    });

    // Fetch Activities
    const unsubActivities = onSnapshot(collection(db, 'activity'), (snap) => {
      setActivities(snap.docs.map(d => ({ id: d.id, ...d.data() } as any)).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'activity'));

    return () => {
      clearInterval(healthInterval);
      unsubUser();
      unsubUsers();
      unsubBookings();
      unsubInquiries();
      unsubActivities();
    };
  }, [user, role, twoFactorVerified]);

  useEffect(() => {
    if (user) {
      if (role === 'admin') {
        AuditLogger.record('PAGE_VISIT', user.email || 'system', 'AdminPanel/Dashboard', 'SUCCESS', 'User visited Admin Panel');
      } else {
        AuditLogger.record('PERMISSION_DENIED', user.email || 'system', 'AdminPanel', 'FAILED', 'Attempted to access Admin panel without admin role');
      }
    }
  }, [user, role]);

  const handleStatusChange = async (booking: any, newStatus: string) => {
    try {
      if (newStatus === booking.status) return;
      
      await updateDoc(doc(db, 'bookings', booking.id), { status: newStatus });
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', `bookings/${booking.id}`, 'SUCCESS', `Updated status to ${newStatus}`);

      if (newStatus === 'in-process' || newStatus === 'confirmed') {
        await addDoc(collection(db, 'mail'), {
          to: booking.email,
          message: {
            subject: 'Reservation Confirmed - Royal Majestic',
            text: `Hello ${booking.firstName},\n\nYour reservation for ${booking.date} at ${booking.time} has been confirmed. We look forward to hosting you!`,
            html: `<p>Hello ${booking.firstName},</p><p>Your reservation for <strong>${booking.date}</strong> at <strong>${booking.time}</strong> has been confirmed. We look forward to hosting you!</p>`
          },
          timestamp: serverTimestamp()
        });
        alert(`Booking Confirmed! Verification email queued to ${booking.email}`);
      } else if (newStatus === 'closed' || newStatus === 'declined') {
        await addDoc(collection(db, 'mail'), {
          to: booking.email,
          message: {
            subject: 'Reservation Declined - Royal Majestic',
            text: `Hello ${booking.firstName},\n\nUnfortunately, we are unable to accommodate your reservation request for ${booking.date}. Please contact us for alternative arrangements.`,
            html: `<p>Hello ${booking.firstName},</p><p>Unfortunately, we are unable to accommodate your reservation request for <strong>${booking.date}</strong>. Please contact us for alternative arrangements.</p>`
          },
          timestamp: serverTimestamp()
        });
        alert(`Booking Declined/Closed! Email queued to ${booking.email}`);
      }
    } catch (err) {
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', `bookings/${booking.id}`, 'FAILED', 'Failed to update booking status');
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  const generateAiInsight = async () => {
    setIsAnalyzing(true);
    try {
      const bookingStats = bookings.reduce((acc: any, b: any) => {
        acc[b.type] = (acc[b.type] || 0) + 1;
        return acc;
      }, {});
      
      const prompt = `Analyze these booking statistics for Royal Majestic: ${JSON.stringify(bookingStats)}. 
      Provide a high-level strategic insight for the business in 2 sentences. 
      Focus on growth opportunities and operational efficiency.`;
      
      const insight = await generateDescription('event', prompt);
      setAiInsight(insight);
      
      // Log activity
      AuditLogger.record('AI_ANALYZE_DATA', user!.email, 'BookingStats', 'SUCCESS', 'Generated strategic AI insights from booking data');
    } catch (err) {
      console.error('AI Analysis failed:', err);
      AuditLogger.record('AI_ANALYZE_DATA', user?.email || 'system', 'BookingStats', 'FAILED', 'Failed to generate AI insights');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getChartData = () => {
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    return last7Days.map(date => ({
      name: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
      bookings: bookings.filter(b => b.date === date).length,
      inquiries: inquiries.filter(i => {
        if (!i.createdAt) return false;
        const d = i.createdAt.toDate ? i.createdAt.toDate() : new Date(i.createdAt);
        return d.toISOString().split('T')[0] === date;
      }).length,
      revenue: bookings.filter(b => b.date === date).length * 150 // Estimated revenue
    }));
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
      // Log activity
      AuditLogger.record('RECORD_UPDATED', user!.email, `/users/${userId}`, 'SUCCESS', `Updated user to role ${newRole}`);
      setSelectedUser(null);
    } catch (err) {
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', `/users/${userId}`, 'FAILED', 'Failed to update user role');
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
      // Log activity
      AuditLogger.record('RECORD_DELETED', user!.email, `/users/${userId}`, 'SUCCESS', 'Deleted user');
      setSelectedUser(null);
    } catch (err) {
      AuditLogger.record('RECORD_DELETED', user?.email || 'system', `/users/${userId}`, 'FAILED', 'Failed to delete user');
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingUser(true);
    setAddUserError('');
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newUserForm.name, 
          email: newUserForm.email, 
          password: newUserForm.password 
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create user');
      }

      // If a role was specified and it's not the default 'user', update it immediately
      if (newUserForm.role !== 'user' && data.user?.id) {
        await updateDoc(doc(db, 'users', data.user.id), { role: newUserForm.role });
      }

      AuditLogger.record('USER_CREATED', user?.email || 'system', `users/${data.user?.id}`, 'SUCCESS', `Created new user ${newUserForm.email}`);
      setIsAddUserModalOpen(false);
      setNewUserForm({ name: '', email: '', password: '', role: 'user' });
    } catch (err: any) {
      setAddUserError(err.message);
      AuditLogger.record('USER_CREATED', user?.email || 'system', `users`, 'FAILED', `Failed to create user ${newUserForm.email}: ${err.message}`);
    } finally {
      setAddingUser(false);
    }
  };

  const handleVerify2FA = async () => {
    try {
      const userSnap = await getDoc(doc(db, 'users', user!.id));
      const secret = userSnap.data()?.twoFactorSecret;
      if (authenticator.check(otpToken, secret)) {
        setTwoFactorVerified(true);
        setTwoFactorRequired(false);
      } else {
        setOtpError('Invalid code');
      }
    } catch (err) {
      console.error('2FA Verification failed:', err);
      setOtpError('Verification failed');
    }
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    AuditLogger.record('PAGE_VISIT', user?.email || 'system', `AdminPanel/${tabId}`, 'SUCCESS', `Switched to ${tabId} tab`);
  };

  if (!user || role !== 'admin') {
    return (
      <div className="min-h-screen bg-warm-bg flex items-center justify-center p-6">
        <div className="glass p-10 rounded-[3rem] max-w-md w-full text-center space-y-8">
          <div className="bg-red-500/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-10 h-10 text-red-500" />
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Access Denied</h2>
            <p className="text-slate-500 font-medium">You do not have administrative privileges to access this area.</p>
          </div>
          <button
            onClick={() => window.location.href = '/'}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  if (twoFactorRequired) {
    return (
      <div className="min-h-screen bg-warm-bg flex items-center justify-center p-6">
        <div className="glass p-10 rounded-[3rem] max-w-md w-full text-center space-y-8">
          <div className="bg-royal-blue/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-10 h-10 text-royal-blue" />
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">2FA Required</h2>
            <p className="text-slate-500 font-medium">Enter the code from your authenticator app</p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value)}
              placeholder="000000"
              className="w-full bg-white/60 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl px-5 py-4 text-center text-2xl font-black tracking-[0.5em] outline-none transition-all"
            />
            {otpError && <p className="text-red-500 text-xs font-bold">{otpError}</p>}
            <button
              onClick={handleVerify2FA}
              className="w-full bg-royal-blue text-white py-4 rounded-2xl font-black shadow-xl shadow-royal-blue/20"
            >
              Verify Identity
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCF8] flex">
      {/* Sidebar */}
      <aside className="w-80 bg-slate-900 text-white flex flex-col relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-royal-blue rounded-full blur-[100px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-majestic-gold rounded-full blur-[100px]" />
        </div>

        <div className="p-10 relative z-10">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 bg-gradient-to-br from-royal-blue to-majestic-gold rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tighter">MAJESTIC</h2>
              <p className="text-[10px] font-black text-majestic-gold tracking-[0.3em] uppercase">Control Center</p>
            </div>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Neural Core' },
              { id: 'menu', icon: Wine, label: 'Menu Mgmt' },
              { id: 'users', icon: Users, label: 'Identity Matrix' },
              { id: 'bookings', icon: Calendar, label: 'Event Streams' },
              { id: 'inquiries', icon: FileText, label: 'Inquiry Matrix' },
              { id: 'calendar', icon: Globe, label: 'Temporal View' },
              { id: 'ai-tools', icon: Sparkles, label: 'Cognitive Engine' },
              { id: 'activity', icon: Activity, label: 'System Logs' },
              { id: 'settings', icon: Settings, label: 'Protocols' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all relative group ${
                  activeTab === item.id 
                    ? 'bg-white/10 text-white shadow-xl backdrop-blur-md' 
                    : 'text-slate-500 hover:text-white hover:bg-white/5'
                }`}
              >
                {activeTab === item.id && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute left-0 w-1 h-8 bg-majestic-gold rounded-r-full"
                  />
                )}
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-majestic-gold' : ''}`} />
                <span className="font-black text-xs uppercase tracking-widest">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-10 relative z-10 space-y-2">
          <button 
            onClick={() => {
              if (onNavigateHome) onNavigateHome();
              else window.location.href = '/';
            }}
            className="w-full flex items-center gap-4 px-6 py-4 text-slate-500 hover:text-royal-blue hover:bg-royal-blue/10 rounded-2xl transition-all group"
          >
            <ExternalLink className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-black text-xs uppercase tracking-widest">Front Page</span>
          </button>
          
          <button 
            onClick={() => {
              AuditLogger.record('USER_LOGOUT', user?.email || 'system', 'AdminPanel/Logout', 'SUCCESS', 'Admin logged out');
              logout();
            }}
            className="w-full flex items-center gap-4 px-6 py-4 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-2xl transition-all group"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-black text-xs uppercase tracking-widest">Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-12">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter capitalize">{activeTab}</h1>
            <p className="text-slate-400 font-medium">Welcome back, {user?.name || 'Admin'}</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search anything..." 
                className="bg-white border-none rounded-2xl pl-12 pr-6 py-3 w-64 shadow-sm focus:ring-2 focus:ring-royal-blue/20 outline-none font-medium"
              />
            </div>
            <button className="p-3 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all relative">
              <Bell className="w-6 h-6 text-slate-600" />
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-majestic-gold rounded-full border-2 border-white" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-blue to-majestic-gold shadow-lg" />
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-10">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { label: 'Total Users', value: users.length, trend: '+12%', icon: Users, color: 'text-royal-blue', bg: 'bg-royal-blue/10' },
                { label: 'Active Bookings', value: bookings.filter(b => b.status === 'confirmed').length, trend: '+5%', icon: Calendar, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                { label: 'New Bookings Today', value: bookings.filter(b => b.date === new Date().toISOString().split('T')[0]).length, trend: 'Today', icon: Clock, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                { label: 'Pending Inquiries', value: inquiries.filter(i => i.status === 'pending').length, trend: 'Action Required', icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
                { label: 'Revenue (Est)', value: `$${bookings.filter(b => b.status === 'confirmed').length * 150}`, trend: '+18%', icon: TrendingUp, color: 'text-majestic-gold', bg: 'bg-majestic-gold/10' },
                { label: 'System Health', value: '99.9%', trend: 'Stable', icon: Activity, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
              ].map((stat, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-50 relative overflow-hidden group"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className={`${stat.bg} p-4 rounded-2xl`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <div className="flex items-center gap-1 text-emerald-500 font-black text-xs">
                      <ArrowUpRight className="w-4 h-4" />
                      {stat.trend}
                    </div>
                  </div>
                  <p className="text-slate-400 font-black text-xs uppercase tracking-widest mb-1">{stat.label}</p>
                  <p className="text-4xl font-black text-slate-900 tracking-tighter">{stat.value}</p>
                </motion.div>
              ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-50">
                <div className="flex justify-between items-center mb-10">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Performance Matrix</h3>
                    <p className="text-slate-400 font-medium">Real-time booking and revenue analytics</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                      <div className="w-3 h-3 rounded-full bg-royal-blue" /> Bookings
                    </span>
                    <span className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                      <div className="w-3 h-3 rounded-full bg-emerald-500" /> Inquiries
                    </span>
                    <span className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                      <div className="w-3 h-3 rounded-full bg-majestic-gold" /> Revenue
                    </span>
                  </div>
                </div>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={getChartData()}>
                      <defs>
                        <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#002395" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#002395" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorInquiries" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', fontWeight: 700 }}
                      />
                      <Area type="monotone" dataKey="bookings" stroke="#002395" strokeWidth={4} fillOpacity={1} fill="url(#colorBookings)" />
                      <Area type="monotone" dataKey="inquiries" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorInquiries)" />
                      <Area type="monotone" dataKey="revenue" stroke="#D4AF37" strokeWidth={4} fillOpacity={0} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-8">
                {/* AI Insight Card */}
                <div className="bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Sparkles className="w-32 h-32 text-white" />
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="bg-white/10 p-3 rounded-xl backdrop-blur-md">
                        <Cpu className="w-6 h-6 text-majestic-gold" />
                      </div>
                      <span className="text-xs font-black text-white/60 uppercase tracking-widest">AI Strategic Insight</span>
                    </div>
                    
                    {aiInsight ? (
                      <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-white font-medium leading-relaxed mb-8 italic"
                      >
                        "{aiInsight}"
                      </motion.p>
                    ) : (
                      <p className="text-white/40 font-medium mb-8">Analyze your data to unlock elite strategic insights powered by Gemini.</p>
                    )}

                    <button 
                      onClick={generateAiInsight}
                      disabled={isAnalyzing}
                      className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black shadow-xl hover:bg-majestic-gold hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isAnalyzing ? 'Analyzing...' : (
                        <>
                          <Zap className="w-5 h-5" />
                          Generate Insight
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* System Health Card */}
                <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-50">
                  <h3 className="text-xl font-black text-slate-900 tracking-tighter mb-6">System Integrity</h3>
                  <div className="space-y-4">
                    {[
                      { label: 'Cloud Firestore', status: systemHealth.database, icon: Database },
                      { label: 'API Gateway', status: systemHealth.server, icon: Globe },
                      { label: 'Gemini AI Engine', status: systemHealth.ai, icon: Cpu },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <item.icon className="w-5 h-5 text-slate-400" />
                          <span className="text-sm font-bold text-slate-600">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${item.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.status}</span>
                        </div>
                      </div>
                    ))}
                    <div className="pt-4 flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span>Network Latency</span>
                      <span className="text-emerald-500">{systemHealth.latency}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Bookings Ticket Board */}
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Reservation Tickets</h3>
                <button onClick={() => handleTabChange('bookings')} className="text-royal-blue font-black text-sm uppercase tracking-widest hover:underline">View Full Ledger</button>
              </div>
              <TicketBoard bookings={bookings} onStatusChange={handleStatusChange} user={user} />
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <MenuManagement />
        )}

        {activeTab === 'users' && (
          <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
            <div className="flex justify-between items-center mb-10">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter">User Directory</h3>
                <p className="text-slate-400 font-medium">Manage access and security protocols</p>
              </div>
              <div className="flex gap-4">
                <button className="flex items-center gap-2 px-6 py-3 bg-slate-50 rounded-2xl text-sm font-black text-slate-600 hover:bg-slate-100 transition-all">
                  <Filter className="w-4 h-4" /> Filter
                </button>
                <button 
                  onClick={() => setIsAddUserModalOpen(true)}
                  className="px-6 py-3 bg-royal-blue text-white rounded-2xl text-sm font-black shadow-xl shadow-royal-blue/20"
                >
                  Add New User
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {users.map(u => (
                <div key={u.id} className="p-8 border border-slate-100 rounded-[2.5rem] hover:shadow-2xl hover:border-royal-blue/20 transition-all group bg-white">
                  <div className="flex justify-between items-start mb-8">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center text-3xl font-black text-slate-400 shadow-inner">
                        {u.name?.[0] || u.email[0].toUpperCase()}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-4 border-white ${u.lastLogin ? 'bg-emerald-500' : 'bg-slate-300'} shadow-sm`} />
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        u.role === 'admin' ? 'bg-royal-blue/10 text-royal-blue' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {u.role}
                      </span>
                      {u.twoFactorEnabled && (
                        <div className="flex items-center gap-1 text-emerald-500">
                          <ShieldCheck className="w-4 h-4" />
                          <span className="text-[8px] font-black uppercase tracking-widest">Secure</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <h4 className="text-xl font-black text-slate-900 mb-1 truncate">{u.name || 'Anonymous User'}</h4>
                  <p className="text-sm text-slate-400 font-medium mb-8 truncate">{u.email}</p>
                  
                  <div className="space-y-4 mb-8">
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span>Last Activity</span>
                      <span className="text-slate-600">{u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
                      <div className="w-full h-full bg-emerald-500/20" />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => setSelectedUser(u)}
                      className="flex-1 bg-slate-50 text-slate-600 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-royal-blue hover:text-white transition-all"
                    >
                      Configure
                    </button>
                    <button 
                      onClick={() => handleDeleteUser(u.id)}
                      className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-red-50 hover:text-red-500 transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Reservations Management</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b border-slate-50">
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Customer</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Date/Time</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Guests</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Status</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="group hover:bg-slate-50/50 transition-all">
                      <td className="py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400">
                            {(booking.firstName || booking.name || '?')[0]}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{booking.firstName} {booking.lastName}</p>
                            <p className="text-xs text-slate-400">{booking.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-6">
                        <p className="font-bold text-slate-700">{booking.date}</p>
                        <p className="text-xs text-slate-400">{booking.time}</p>
                      </td>
                      <td className="py-6">
                        <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-black text-slate-600">{booking.guests} Guests</span>
                      </td>
                      <td className="py-6">
                        <div className="relative w-max">
                          <select 
                            value={['confirmed', 'in-process'].includes(booking.status) ? 'in-process' : ['pending', 'open'].includes(booking.status) ? 'open' : 'closed'}
                            onChange={(e) => handleStatusChange(booking, e.target.value)}
                            className={`pl-8 pr-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest outline-none appearance-none cursor-pointer ${
                              ['in-process', 'confirmed'].includes(booking.status) ? 'bg-amber-100 text-amber-700' : 
                              ['closed', 'declined', 'cancelled'].includes(booking.status) ? 'bg-slate-200 text-slate-700' : 
                              'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <option value="open">OPEN</option>
                            <option value="in-process">IN-PROCESS</option>
                            <option value="closed">CLOSED</option>
                          </select>
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                              {['in-process', 'confirmed'].includes(booking.status) ? <Timer className="w-3 h-3 text-amber-700" /> : 
                               ['closed', 'declined', 'cancelled'].includes(booking.status) ? <XCircle className="w-3 h-3 text-slate-700" /> :
                               <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                          </div>
                        </div>
                      </td>
                      <td className="py-6">
                        <div className="flex gap-2">
                          <button 
                            onClick={async () => {
                              if (!window.confirm('Delete this booking?')) return;
                              try {
                                await deleteDoc(doc(db, 'bookings', booking.id));
                                AuditLogger.record('RECORD_DELETED', user?.email || 'system', `bookings/${booking.id}`, 'SUCCESS', 'Deleted booking');
                              } catch (err) {
                                AuditLogger.record('RECORD_DELETED', user?.email || 'system', `bookings/${booking.id}`, 'FAILED', 'Failed to delete booking');
                                handleFirestoreError(err, OperationType.DELETE, `bookings/${booking.id}`);
                              }
                            }}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inquiries' && (
          <>
            <InquiryMatrix inquiries={inquiries} />
            {/* Original Inquiries block
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Inquiry Matrix</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b border-slate-50">
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Inquirer</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Type</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Message</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Status</th>
                    <th className="pb-4 text-slate-400 font-black text-xs uppercase tracking-widest">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {inquiries.map((inquiry) => (
                    <tr key={inquiry.id} className="group hover:bg-slate-50/50 transition-all">
                      <td className="py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400">
                            {inquiry.firstName?.[0] || '?'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{inquiry.firstName} {inquiry.lastName}</p>
                            <p className="text-xs text-slate-400">{inquiry.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-6">
                        <span className="px-3 py-1 bg-royal-blue/10 rounded-lg text-xs font-black text-royal-blue">{inquiry.type}</span>
                      </td>
                      <td className="py-6 max-w-xs">
                        <p className="text-sm text-slate-600 truncate">{inquiry.message}</p>
                      </td>
                      <td className="py-6">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          inquiry.status === 'responded' ? 'bg-emerald-100 text-emerald-600' : 'bg-majestic-gold/10 text-majestic-gold'
                        }`}>
                          {inquiry.status}
                        </span>
                      </td>
                      <td className="py-6">
                        <div className="flex gap-2">
                          {inquiry.status === 'pending' && (
                            <button 
                              onClick={async () => {
                                try {
                                await updateDoc(doc(db, 'inquiries', inquiry.id), { status: 'responded' });
                                AuditLogger.record('INQUIRY_STATUS_CHANGED', user?.email || 'system', `inquiries/${inquiry.id}`, 'SUCCESS', 'Marked inquiry as responded');
                              } catch (err) {
                                AuditLogger.record('INQUIRY_STATUS_CHANGED', user?.email || 'system', `inquiries/${inquiry.id}`, 'FAILED', 'Failed to mark inquiry as responded');
                                handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inquiry.id}`);
                              }
                              }}
                              className="px-4 py-2 bg-royal-blue text-white rounded-xl text-xs font-black shadow-lg shadow-royal-blue/20"
                            >
                              Mark Responded
                            </button>
                          )}
                          <button 
                            onClick={async () => {
                              if (!window.confirm('Delete this inquiry?')) return;
                              try {
                                await deleteDoc(doc(db, 'inquiries', inquiry.id));
                                AuditLogger.record('RECORD_DELETED', user?.email || 'system', `inquiries/${inquiry.id}`, 'SUCCESS', 'Deleted inquiry');
                              } catch (err) {
                                AuditLogger.record('RECORD_DELETED', user?.email || 'system', `inquiries/${inquiry.id}`, 'FAILED', 'Failed to delete inquiry');
                                handleFirestoreError(err, OperationType.DELETE, `inquiries/${inquiry.id}`);
                              }
                            }}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          */}
          </>
        )}

        {activeTab === 'calendar' && (
          <AdminCalendar bookings={bookings} />
        )}

        {activeTab === 'ai-tools' && (
          <div className="max-w-4xl space-y-8">
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
              <div className="flex items-center gap-4 mb-8">
                <div className="bg-royal-blue/10 p-4 rounded-2xl">
                  <Sparkles className="w-8 h-8 text-royal-blue" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter">AI Content Generator</h3>
                  <p className="text-slate-500 font-medium">Generate professional descriptions for menu items and event packages.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setAiType('menu')}
                    className={`p-4 rounded-2xl font-bold border-2 transition-all ${aiType === 'menu' ? 'border-royal-blue bg-royal-blue/5 text-royal-blue' : 'border-slate-100 text-slate-400'}`}
                  >
                    Menu Item
                  </button>
                  <button 
                    onClick={() => setAiType('event')}
                    className={`p-4 rounded-2xl font-bold border-2 transition-all ${aiType === 'event' ? 'border-royal-blue bg-royal-blue/5 text-royal-blue' : 'border-slate-100 text-slate-400'}`}
                  >
                    Event Package
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Keywords (comma separated)</label>
                  <input 
                    type="text" 
                    value={aiKeywords}
                    onChange={(e) => setAiKeywords(e.target.value)}
                    placeholder="e.g. spicy, lamb, traditional, himalayan"
                    className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 focus:ring-2 focus:ring-royal-blue/20 outline-none font-medium"
                  />
                </div>

                <button 
                  onClick={async () => {
                    if (!aiKeywords) return;
                    setIsGenerating(true);
                    const desc = await generateDescription(aiType, aiKeywords);
                    setGeneratedDescription(desc);
                    setIsGenerating(false);
                    
                    // Log activity
                    await addDoc(collection(db, 'activity'), {
                      userId: user!.id,
                      userEmail: user!.email,
                      action: 'AI_GENERATE_DESC',
                      details: `Generated AI description for ${aiType} with keywords: ${aiKeywords}`,
                      timestamp: new Date().toISOString()
                    });
                  }}
                  disabled={isGenerating || !aiKeywords}
                  className="w-full bg-royal-blue text-white py-4 rounded-2xl font-black shadow-xl shadow-royal-blue/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isGenerating ? 'Generating...' : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate Description
                    </>
                  )}
                </button>

                {generatedDescription && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 bg-slate-50 rounded-[2rem] border border-slate-100 relative group"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-black uppercase tracking-widest text-slate-400">Generated Description</span>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(generatedDescription);
                        }}
                        className="text-royal-blue text-xs font-bold hover:underline"
                      >
                        Copy to Clipboard
                      </button>
                    </div>
                    <p className="text-slate-700 font-medium leading-relaxed italic">"{generatedDescription}"</p>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <>
            <SystemLogs activities={activities} />
            {/* Original System Logs Documented Below
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter mb-8">System Activity Logs</h3>
            <div className="space-y-4">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all">
                  <div className="bg-slate-100 p-3 rounded-xl">
                    <Globe className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <p className="font-bold text-slate-900">{activity.action}</p>
                      <span className="text-xs text-slate-400 font-medium">{new Date(activity.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-slate-500">{activity.details}</p>
                    <p className="text-xs text-royal-blue font-bold mt-1">{activity.userEmail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          */}
          </>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-8">
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter mb-8">Security Center</h3>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-2xl shadow-sm">
                      <ShieldCheck className="w-6 h-6 text-royal-blue" />
                    </div>
                    <div>
                      <p className="font-black text-slate-900">Two-Factor Authentication</p>
                      <p className="text-xs text-slate-400 font-medium">Add an extra layer of security to your account.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIs2FASetupOpen(true)}
                    className="px-6 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-royal-blue hover:text-white transition-all"
                  >
                    Setup
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {is2FASetupOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <div className="relative w-full max-w-md">
              <button 
                onClick={() => setIs2FASetupOpen(false)}
                className="absolute -top-4 -right-4 bg-white p-2 rounded-xl shadow-xl z-10"
              >
                <X className="w-5 h-5" />
              </button>
              <TwoFactorSetup onComplete={() => setIs2FASetupOpen(false)} />
            </div>
          </div>
        )}

        {selectedUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <div className="glass p-10 rounded-[3rem] max-w-md w-full relative">
              <button 
                onClick={() => setSelectedUser(null)}
                className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-2xl font-black text-slate-900 mb-6">Manage Permissions</h3>
              <p className="text-slate-500 mb-8 font-medium">Update role for <span className="text-royal-blue font-bold">{selectedUser.name || selectedUser.email}</span></p>
              
              <div className="space-y-4 mb-8">
                {['admin', 'manager', 'staff', 'receptionist', 'chef', 'editor', 'client'].map((r) => (
                  <button
                    key={r}
                    onClick={() => handleUpdateRole(selectedUser.id, r)}
                    className={`w-full p-4 rounded-2xl font-bold text-left transition-all flex items-center justify-between ${
                      selectedUser.role === r 
                        ? 'bg-royal-blue text-white shadow-lg' 
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="capitalize">{r}</span>
                    {selectedUser.role === r && <ShieldCheck className="w-5 h-5" />}
                  </button>
                ))}
              </div>

              <div className="pt-8 border-t border-slate-50">
                <button
                  onClick={() => handleDeleteUser(selectedUser.id)}
                  className="w-full p-4 rounded-2xl font-bold text-red-500 bg-red-50 hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete User Permanently
                </button>
              </div>
            </div>
          </div>
        )}

        {isAddUserModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6 z-[200]">
            <div className="bg-white rounded-[3rem] w-full max-w-md p-10 relative">
              <button 
                onClick={() => setIsAddUserModalOpen(false)}
                className="absolute top-8 right-8 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="mb-8">
                <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6">
                  <UserPlus className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Add New User</h3>
                <p className="text-slate-500 font-medium">Create a new identity record</p>
              </div>

              {addUserError && (
                <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p className="text-sm font-bold">{addUserError}</p>
                </div>
              )}

              <form onSubmit={handleAddUser} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full bg-slate-50 border-transparent rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20"
                    placeholder="e.g. John Doe"
                  />
                </div>
                
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Email Address</label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full bg-slate-50 border-transparent rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full bg-slate-50 border-transparent rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20"
                    placeholder="Min. 6 characters"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Assign Role</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full bg-slate-50 border-transparent rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20 appearance-none cursor-pointer"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    <option value="manager">Manager</option>
                    <option value="staff">Staff</option>
                    <option value="receptionist">Receptionist</option>
                    <option value="chef">Chef</option>
                    <option value="editor">Editor</option>
                    <option value="client">Client</option>
                  </select>
                </div>
                
                <button
                  type="submit"
                  disabled={addingUser}
                  className="w-full mt-6 flex items-center justify-center gap-2 py-4 bg-royal-blue text-white rounded-xl font-black shadow-lg shadow-royal-blue/20 hover:-translate-y-0.5 transition-all disabled:opacity-50"
                >
                  {addingUser ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create User'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
