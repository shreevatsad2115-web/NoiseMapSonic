import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip, CartesianGrid } from 'recharts';
import { User, Mic, Activity, Shield, Zap, Award, TrendingUp, MapPin, Clock, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = (value - start) / 40;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(Math.round(start));
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <>{display}{suffix}</>;
}

const weeklyData = [
  { day: 'Mon', recordings: 3 }, { day: 'Tue', recordings: 7 },
  { day: 'Wed', recordings: 2 }, { day: 'Thu', recordings: 9 },
  { day: 'Fri', recordings: 5 }, { day: 'Sat', recordings: 1 },
  { day: 'Sun', recordings: 4 },
];
const COLORS = ['#ff506b','#ff1e56','#22d3ee','#ff1e56','#ff506b','#2dd4bf','#2dd4bf'];

const BADGES = [
  { icon: Mic,    label: 'First Recording',    desc: 'Made your first noise measurement',    color: '#ff1e56', unlocked: true },
  { icon: MapPin, label: 'Zone Explorer',       desc: 'Measured noise in 3+ zones',            color: '#22d3ee', unlocked: true },
  { icon: Activity, label: 'Data Collector',   desc: '10+ noise readings submitted',          color: '#2dd4bf', unlocked: true },
  { icon: Zap,    label: 'Acoustic Detective',  desc: 'Identified 5 high-noise hotspots',      color: '#a78bfa', unlocked: false },
  { icon: Shield, label: 'Health Guardian',     desc: 'Tracked noise health risk 7 days',      color: '#f87171', unlocked: false },
  { icon: Star,   label: 'Sonic Elite',         desc: '50+ recordings in the network',         color: '#facc15', unlocked: false },
];

export default function ProfileScreen() {
  const { user } = useApp();

  const stats = [
    { icon: Mic,       label: 'Recordings',    value: user?.recordings ?? 12, suffix: '',    color: '#ff1e56', bg: 'rgba(255,30,86,0.07)',   border: 'rgba(255,30,86,0.15)' },
    { icon: Activity,  label: 'Avg Noise',     value: user?.avgNoise ?? 68,   suffix: ' dB', color: '#22d3ee', bg: 'rgba(34,211,238,0.07)',  border: 'rgba(34,211,238,0.15)' },
    { icon: TrendingUp,label: 'City Readings', value: 847,                    suffix: '',    color: '#2dd4bf', bg: 'rgba(45,212,191,0.07)',  border: 'rgba(45,212,191,0.15)' },
    { icon: Clock,     label: 'Days Active',   value: 28,                     suffix: '',    color: '#a78bfa', bg: 'rgba(167,139,250,0.07)', border: 'rgba(167,139,250,0.15)' },
  ];

  return (
    <main className="flex-1 overflow-y-auto bg-[#060a14]/60 p-6 lg:p-8 no-scrollbar">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Hero card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="relative rounded-[2rem] border border-white/[0.06] overflow-hidden p-8"
          style={{ background: 'linear-gradient(135deg,rgba(255,30,86,0.06) 0%,rgba(255,255,255,0.02) 100%)' }}
        >
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full blur-[100px] -mr-24 -mt-24 pointer-events-none" style={{ background: 'rgba(255,30,86,0.07)' }} />
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 relative z-10">
            <div className="relative">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shadow-2xl shadow-[#ff1e56]/30">
                <User className="w-9 h-9 text-white" />
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-xl bg-[#2dd4bf] border-2 border-[#060a14] flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="inline-flex items-center gap-2 bg-[#ff1e56]/10 border border-[#ff1e56]/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-[#ff1e56] mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-[#ff1e56] animate-pulse" />Acoustic Contributor
              </div>
              <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{user?.username ?? 'Demo User'}</h1>
              <p className="text-sm text-slate-500 mt-1">{user?.email}</p>
              <p className="text-[11px] text-slate-700 mt-1">
                Member since {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                  : 'February 2026'}
              </p>
            </div>
            <div className="hidden sm:block text-right">
              <div className="text-[10px] font-bold text-slate-600 uppercase mb-1">Network Rank</div>
              <div className="text-3xl font-black" style={{ color: '#ff1e56', fontFamily: 'Space Grotesk, sans-serif' }}>#142</div>
              <div className="text-[10px] text-slate-600">Top 8%</div>
            </div>
          </div>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              whileHover={{ y: -3, scale: 1.01 }}
              className="rounded-2xl border p-5 flex flex-col gap-3 cursor-default transition-all"
              style={{ background: s.bg, borderColor: s.border }}
            >
              <s.icon className="w-4 h-4" style={{ color: s.color }} />
              <div>
                <div className="text-2xl font-black" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>
                  <AnimatedNumber value={s.value} suffix={s.suffix} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-600 mt-1">{s.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly chart */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}
            className="rounded-3xl border border-white/[0.05] p-6"
            style={{ background: 'rgba(255,255,255,0.025)' }}
          >
            <div className="flex justify-between items-start mb-5">
              <div>
                <h2 className="text-lg font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Weekly Activity</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Recordings this week</p>
              </div>
              <div className="text-2xl font-black" style={{ color: '#ff1e56', fontFamily: 'Space Grotesk, sans-serif' }}>
                {weeklyData.reduce((a, b) => a + b.recordings, 0)}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={weeklyData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12, color: '#f8fafc' }} />
                <Bar dataKey="recordings" radius={[6, 6, 0, 0]}>
                  {weeklyData.map((_, i) => <Cell key={i} fill={COLORS[i]} opacity={0.9} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Recent activity */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            className="rounded-3xl border border-white/[0.05] p-6"
            style={{ background: 'rgba(255,255,255,0.025)' }}
          >
            <h2 className="text-lg font-bold mb-5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Recent Activity</h2>
            <div className="space-y-2.5">
              {[
                { action: 'Recorded 82 dB reading', loc: 'Central · Oxford Circus',  time: '2h ago',   color: '#f87171' },
                { action: 'Recorded 71 dB reading', loc: 'East · Whitechapel',        time: '6h ago',   color: '#fb923c' },
                { action: 'Recorded 59 dB reading', loc: 'West · Notting Hill',       time: '1d ago',   color: '#2dd4bf' },
                { action: 'Pinned AI prediction',   loc: 'North · Islington',         time: '2d ago',   color: '#22d3ee' },
              ].map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.36 + i * 0.06 }}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.04] transition-colors cursor-default"
                >
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.action}</p>
                    <p className="text-[10px] text-slate-600 truncate">{item.loc}</p>
                  </div>
                  <span className="text-[10px] text-slate-700 shrink-0">{item.time}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Badges */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42 }}
          className="rounded-3xl border border-white/[0.05] p-6"
          style={{ background: 'rgba(255,255,255,0.025)' }}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Achievements</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">{BADGES.filter(b => b.unlocked).length}/{BADGES.length} earned</p>
            </div>
            <div className="flex items-center gap-2 bg-[#facc15]/10 border border-[#facc15]/20 px-3 py-1.5 rounded-full">
              <Award className="w-3 h-3 text-[#facc15]" />
              <span className="text-[10px] font-bold text-[#facc15]">{BADGES.filter(b => b.unlocked).length} Earned</span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {BADGES.map((badge, i) => (
              <motion.div key={badge.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.44 + i * 0.06 }}
                whileHover={badge.unlocked ? { y: -2, scale: 1.02 } : {}}
                className={cn('p-4 rounded-2xl border transition-all cursor-default', badge.unlocked ? '' : 'opacity-40')}
                style={{ background: badge.unlocked ? `${badge.color}09` : 'rgba(255,255,255,0.02)', borderColor: badge.unlocked ? `${badge.color}22` : 'rgba(255,255,255,0.05)' }}
              >
                <div className="p-2.5 rounded-xl w-fit mb-3" style={{ backgroundColor: badge.unlocked ? `${badge.color}18` : 'rgba(255,255,255,0.05)' }}>
                  <badge.icon className="w-4 h-4" style={{ color: badge.unlocked ? badge.color : '#334155' }} />
                </div>
                <p className="text-xs font-bold mb-0.5" style={{ color: badge.unlocked ? '#f8fafc' : '#334155' }}>{badge.label}</p>
                <p className="text-[10px] leading-relaxed" style={{ color: badge.unlocked ? '#64748b' : '#1e293b' }}>{badge.desc}</p>
                {badge.unlocked && (
                  <div className="mt-2 flex items-center gap-1 text-[9px] font-bold text-[#2dd4bf]">
                    <div className="w-1 h-1 rounded-full bg-[#2dd4bf]" />Earned
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </main>
  );
}
