import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, Loader2, AlertCircle, Volume2, Wifi } from 'lucide-react';
import { apiLogin, apiSignup } from '../lib/auth';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  duration: Math.random() * 8 + 6,
  delay: Math.random() * 5,
}));

export default function AuthScreen() {
  const { setUser, setToken } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = mode === 'login'
        ? await apiLogin(email, password)
        : await apiSignup(username, email, password);
      setToken(result.token);
      setUser(result.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await apiLogin('demo@noisemap.io', 'demo1234');
      setToken(result.token);
      setUser(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060a14] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background particles */}
      {mounted && PARTICLES.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.id % 3 === 0 ? '#ff1e56' : p.id % 3 === 1 ? '#22d3ee' : '#2dd4bf',
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0.1, 0.5, 0.1],
            scale: [1, 1.5, 1],
          }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-[#ff1e56]/8 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-[400px] h-[400px] bg-[#22d3ee]/6 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-md z-10"
      >
        {/* Brand */}
        <motion.div className="text-center mb-10" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shadow-xl shadow-[#ff1e56]/30">
              <Volume2 className="w-6 h-6 text-white" />
            </div>
            <span className="text-4xl font-black text-white tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>NoiseMap</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Wifi className="w-3 h-3 text-[#2dd4bf] animate-pulse" />
            <span className="text-xs font-bold text-[#2dd4bf] uppercase tracking-[0.25em]">Urban Sound Intelligence · London</span>
          </div>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="relative bg-white/[0.04] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-8 shadow-[0_32px_80px_rgba(0,0,0,0.6)]"
          style={{ boxShadow: '0 32px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)' }}
        >
          {/* Subtle top highlight */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent rounded-full" />

          {/* Tab toggle */}
          <div className="flex bg-black/30 rounded-2xl p-1 mb-8 gap-1">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(''); }}
                className={cn(
                  'flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-300',
                  mode === m
                    ? 'bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white shadow-lg shadow-[#ff1e56]/25'
                    : 'text-slate-500 hover:text-slate-300'
                )}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, x: mode === 'login' ? -16 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === 'login' ? 16 : -16 }}
              transition={{ duration: 0.25 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] mb-2">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoComplete="username"
                    placeholder="explorer_01"
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-sm text-white placeholder-slate-600 focus:ring-2 focus:ring-[#ff1e56]/40 focus:border-[#ff1e56]/40 focus:outline-none transition-all"
                  />
                </motion.div>
              )}
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-sm text-white placeholder-slate-600 focus:ring-2 focus:ring-[#ff1e56]/40 focus:border-[#ff1e56]/40 focus:outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="••••••••"
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 pr-12 text-sm text-white placeholder-slate-600 focus:ring-2 focus:ring-[#ff1e56]/40 focus:border-[#ff1e56]/40 focus:outline-none transition-all"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-300 transition-colors">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
                    className="flex items-center gap-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-xl"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />{error}
                  </motion.div>
                )}
              </AnimatePresence>

              <button type="submit" disabled={loading}
                className="w-full relative bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white font-bold py-3.5 rounded-xl hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#ff1e56]/25 overflow-hidden group mt-2"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span className="relative">{loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              </button>

              <div className="relative flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-white/5" /><span className="text-[11px] text-slate-700 font-medium">or</span><div className="flex-1 h-px bg-white/5" />
              </div>

              <button type="button" onClick={demoLogin} disabled={loading}
                className="w-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.15] text-slate-400 hover:text-white font-bold py-3.5 rounded-xl transition-all text-sm"
              >
                ⚡ Try Demo Account
              </button>
            </motion.form>
          </AnimatePresence>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-[11px] text-slate-700 mt-6"
        >
          Real-time Urban Noise Intelligence · Powered by AI
        </motion.p>
      </motion.div>
    </div>
  );
}
