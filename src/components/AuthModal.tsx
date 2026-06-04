import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { LogIn, UserPlus, Mail, Lock, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuditLogger } from '../utils/AuditLogger';

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, signup } = useAuth();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Client-side validation
    if (!isLogin && name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      setLoading(false);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
      const body = isLogin ? { email, password } : { name, email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error ? `${data.message}: ${data.error}` : (data.message || 'Authentication failed');
        throw new Error(errorMessage);
      }

      if (isLogin) {
        await login(data.token, data.firebaseToken, data.user, password);
      } else {
        // After signup, we might want to auto-login or just show success
        // For now, let's just switch to login or auto-login if token is returned
        if (data.token) {
          await signup(data.token, data.firebaseToken, data.user, password);
        } else {
          setIsLogin(true);
          setError('Account created! Please sign in.');
          setLoading(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setError(err.message);
      AuditLogger.record('AUTH_FAILED', email, 'Auth/Login', 'FAILED', `Login/Signup failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass p-10 rounded-[3rem] max-w-md w-full relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-royal-blue/10 rounded-full blur-3xl" />
        
        <div className="text-center mb-10">
          <div className="bg-gradient-to-br from-royal-blue to-majestic-gold w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            {isLogin ? <LogIn className="w-8 h-8 text-white" /> : <UserPlus className="w-8 h-8 text-white" />}
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
            {isLogin ? 'Welcome Back' : 'Join the Elite'}
          </h2>
          <p className="text-slate-500 font-medium">Experience Royal Majestic Magic</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5">
          {!isLogin && (
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-2">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/60 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl px-5 py-4 text-sm font-bold outline-none transition-all"
                placeholder="John Doe"
              />
            </div>
          )}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/60 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl pl-12 pr-5 py-4 text-sm font-bold outline-none transition-all"
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/60 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl pl-12 pr-5 py-4 text-sm font-bold outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 bg-red-50 p-4 rounded-2xl text-xs font-bold">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="mt-8 space-y-6">
          <p className="text-center text-sm font-bold text-slate-500">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button onClick={() => setIsLogin(!isLogin)} className="text-royal-blue hover:underline">
              {isLogin ? 'Join Now' : 'Sign In'}
            </button>
          </p>
        </div>

        <button onClick={onClose} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600">
          <Sparkles className="w-6 h-6" />
        </button>
      </motion.div>
    </div>
  );
}
