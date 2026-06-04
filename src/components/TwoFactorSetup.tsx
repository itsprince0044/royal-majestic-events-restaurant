import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import * as otplib from 'otplib';
import { QRCodeSVG } from 'qrcode.react';
import { doc, updateDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import GlassIcon from './GlassIcon';

const authenticator = (otplib as any).authenticator || otplib;

export default function TwoFactorSetup({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [secret] = useState(authenticator.generateSecret());
  const [token, setToken] = useState('');
  const [error, setError] = useState('');

  const otpauth = authenticator.keyuri(
    auth.currentUser?.email || 'user',
    'Royal Majestic',
    secret
  );

  const handleVerify = async () => {
    const isValid = authenticator.check(token, secret);
    if (isValid) {
      try {
        const userRef = doc(db, 'users', auth.currentUser!.uid);
        await updateDoc(userRef, {
          twoFactorSecret: secret,
          twoFactorEnabled: true
        });
        setStep(3);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser?.uid}`);
      }
    } else {
      setError('Invalid code. Please try again.');
    }
  };

  return (
    <div className="glass p-8 rounded-[3rem] max-w-md w-full mx-auto border border-white/40 shadow-2xl">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <GlassIcon icon={Shield} size="lg" className="bg-royal-blue shadow-royal-blue/20" iconClassName="text-white" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Secure Your Account</h2>
        <p className="text-slate-500 font-medium">Step {step} of 3</p>
      </div>

      {step === 1 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center">
            <QRCodeSVG value={otpauth} size={200} />
          </div>
          <p className="text-sm text-slate-600 text-center font-medium">
            Scan this QR code with Google Authenticator or Authy.
          </p>
          <button
            onClick={() => setStep(2)}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all"
          >
            I've Scanned It
          </button>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-2">Verification Code</label>
            <div className="relative">
              <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="000000"
                className="w-full bg-white/60 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl pl-12 pr-5 py-4 text-lg font-black tracking-[0.5em] focus:ring-4 focus:ring-royal-blue/5 outline-none transition-all"
              />
            </div>
          </div>
          {error && (
            <div className="flex items-center gap-2 text-red-500 bg-red-50 p-3 rounded-xl text-xs font-bold">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}
          <button
            onClick={handleVerify}
            className="w-full bg-gradient-to-r from-royal-blue to-majestic-gold text-white py-4 rounded-2xl font-black shadow-xl hover:shadow-royal-blue/30 transition-all"
          >
            Verify & Enable
          </button>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-6">
          <div className="bg-emerald-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          </div>
          <h3 className="text-2xl font-black text-slate-900">2FA Enabled!</h3>
          <p className="text-slate-500 font-medium">Your account is now protected with elite-level security.</p>
          <button
            onClick={onComplete}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-xl"
          >
            Go to Dashboard
          </button>
        </motion.div>
      )}
    </div>
  );
}
