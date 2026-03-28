import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import {
  Building2, TrendingUp, AlertTriangle, MapPin, Clock, Zap, Shield,
  BarChart3, Activity, Volume2, CheckCircle2, Loader2, ArrowRight,
  Navigation2, Radio, Users, Factory, TreePine, Car, Home,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useApp, IntelTab } from '../context/AppContext';

function AnimatedNumber({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = (value - start) / 40;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(parseFloat(start.toFixed(decimals)));
    }, 16);
    return () => clearInterval(timer);
  }, [value, decimals]);
  return <>{display.toFixed(decimals)}{suffix}</>;
}

const HOURLY_TREND = [
  { time: '00:00', avg: 48, peak: 62, traffic: 30 },
  { time: '02:00', avg: 44, peak: 55, traffic: 15 },
  { time: '04:00', avg: 42, peak: 52, traffic: 12 },
  { time: '06:00', avg: 58, peak: 72, traffic: 55 },
  { time: '08:00', avg: 78, peak: 91, traffic: 92 },
  { time: '10:00', avg: 72, peak: 84, traffic: 78 },
  { time: '12:00', avg: 82, peak: 95, traffic: 85 },
  { time: '14:00', avg: 79, peak: 90, traffic: 80 },
  { time: '16:00', avg: 76, peak: 88, traffic: 82 },
  { time: '18:00', avg: 85, peak: 97, traffic: 95 },
  { time: '20:00', avg: 68, peak: 80, traffic: 65 },
  { time: '22:00', avg: 57, peak: 70, traffic: 40 },
];

const ZONE_COMPARISON = [
  { zone: 'Central', current: 82, baseline: 74, target: 65 },
  { zone: 'North', current: 65, baseline: 62, target: 60 },
  { zone: 'East', current: 74, baseline: 70, target: 65 },
  { zone: '  West', current: 58, baseline: 61, target: 60 },
  { zone: 'South', current: 69, baseline: 65, target: 65 },
];

const RADAR_DATA = [
  { subject: 'Traffic', value: 88 },
  { subject: 'Industry', value: 62 },
  { subject: 'Social', value: 75 },
  { subject: 'Aviation', value: 45 },
  { subject: 'Construction', value: 70 },
  { subject: 'Public', value: 55 },
];

const POLICY_RECOMMENDATIONS = [
  { icon: Shield, title: 'Install Acoustic Barriers', area: 'A4 & M4 Corridor', priority: 'Critical', impact: 'Reduce dB by ~8', color: '#f87171', type: 'infrastructure' },
  { icon: Car, title: 'Reduce Traffic Flow', area: 'Oxford Street Zone', priority: 'High', impact: 'Reduce dB by ~5', color: '#fb923c', type: 'traffic' },
  { icon: Clock, title: 'Implement Night Curfews', area: 'Central District', priority: 'High', impact: 'Reduce 22:00–06:00 by 40%', color: '#facc15', type: 'policy' },
  { icon: TreePine, title: 'Green Buffer Zones', area: 'East London Industrial', priority: 'Medium', impact: 'Reduce dB by ~3', color: '#2dd4bf', type: 'urban' },
  { icon: Factory, title: 'Reroute Heavy Vehicles', area: 'Residential N1–N7', priority: 'Medium', impact: 'Reduce peak by 12 dB', color: '#22d3ee', type: 'traffic' },
  { icon: Building2, title: 'Soundproof Construction', area: 'All Active Sites', priority: 'Low', impact: 'Limit to 70 dB max', color: '#a78bfa', type: 'regulation' },
];

const SUITABILITY_ZONES = [
  { lat: 51.5103, lng: -0.1277, name: 'Oxford Circus', score: 28, type: 'commercial', db: 82 },
  { lat: 51.5250, lng: -0.0900, name: 'Islington', score: 72, type: 'residential', db: 65 },
  { lat: 51.5000, lng: -0.0500, name: 'Whitechapel', score: 55, type: 'mixed', db: 74 },
  { lat: 51.5000, lng: -0.1800, name: 'Notting Hill', score: 85, type: 'residential', db: 58 },
  { lat: 51.4800, lng: -0.1277, name: 'Brixton', score: 61, type: 'mixed', db: 69 },
];

function StatCard({ icon: Icon, label, value, suffix = '', color, bg, border, sub }: {
  icon: React.ElementType; label: string; value: number; suffix?: string; color: string; bg: string; border: string; sub?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3, scale: 1.01 }}
      className="rounded-2xl border p-5 flex flex-col gap-3 cursor-default transition-all"
      style={{ background: bg, borderColor: border }}
    >
      <Icon className="w-4 h-4" style={{ color }} />
      <div>
        <div className="text-2xl font-black" style={{ color, fontFamily: 'Space Grotesk, sans-serif' }}>
          <AnimatedNumber value={value} suffix={suffix} />
        </div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-600 mt-1">{label}</div>
        {sub && <div className="text-[10px] text-slate-700 mt-0.5">{sub}</div>}
      </div>
    </motion.div>
  );
}

function CityDashboard({ isDemoRunning }: { isDemoRunning: boolean }) {
  const [timeSlider, setTimeSlider] = useState(8);
  const currentHour = HOURLY_TREND[timeSlider];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Volume2} label="City Avg dB" value={isDemoRunning ? 71 : 69} suffix=" dB" color="#ff1e56" bg="rgba(255,30,86,0.07)" border="rgba(255,30,86,0.15)" sub="↑ 3 dB vs last week" />
        <StatCard icon={AlertTriangle} label="Hotspot Zones" value={isDemoRunning ? 7 : 5} color="#f87171" bg="rgba(248,113,113,0.07)" border="rgba(248,113,113,0.15)" sub="Above 75 dB threshold" />
        <StatCard icon={Users} label="People Affected" value={isDemoRunning ? 284000 : 241000} color="#fb923c" bg="rgba(251,146,60,0.07)" border="rgba(251,146,60,0.15)" sub="In high-noise areas" />
        <StatCard icon={Activity} label="Active Sensors" value={isDemoRunning ? 1247 : 847} color="#2dd4bf" bg="rgba(45,212,191,0.07)" border="rgba(45,212,191,0.15)" sub="City-wide network" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
          <div className="flex justify-between items-start mb-5">
            <div>
              <h3 className="text-base font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>24-Hour Noise Trends</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Average · Peak · Traffic correlation</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-600">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#ff1e56] inline-block rounded" />Avg</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#f87171] inline-block rounded" />Peak</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#22d3ee] inline-block rounded" />Traffic</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={HOURLY_TREND}>
              <defs>
                <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff1e56" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#ff1e56" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="trafficGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} domain={[30, 100]} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 11, color: '#f8fafc' }} />
              <Area type="monotone" dataKey="avg" stroke="#ff1e56" strokeWidth={2} fill="url(#avgGrad)" />
              <Area type="monotone" dataKey="peak" stroke="#f87171" strokeWidth={1.5} strokeDasharray="4 2" fill="none" />
              <Area type="monotone" dataKey="traffic" stroke="#22d3ee" strokeWidth={1.5} fill="url(#trafficGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
          <h3 className="text-base font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Noise Sources</h3>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={RADAR_DATA}>
              <PolarGrid stroke="rgba(255,255,255,0.07)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 9 }} />
              <Radar name="Noise" dataKey="value" stroke="#ff1e56" fill="#ff1e56" fillOpacity={0.18} strokeWidth={1.5} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {[{ label: 'Traffic', pct: 62, color: '#ff1e56' }, { label: 'Industrial', pct: 18, color: '#fb923c' }, { label: 'Social', pct: 20, color: '#22d3ee' }].map(s => (
              <div key={s.label} className="flex items-center gap-2 text-[10px]">
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.color }} />
                <span className="text-slate-500 flex-1">{s.label}</span>
                <span className="text-slate-400 font-bold">{s.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-base font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Zone Comparison</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Current vs baseline vs WHO target (65 dB)</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={ZONE_COMPARISON} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
            <XAxis dataKey="zone" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 11, color: '#f8fafc' }} />
            <Bar dataKey="current" name="Current" radius={[4, 4, 0, 0]}>
              {ZONE_COMPARISON.map((z) => <Cell key={z.zone} fill={z.current > 75 ? '#f87171' : z.current > 65 ? '#fb923c' : '#2dd4bf'} />)}
            </Bar>
            <Bar dataKey="baseline" name="Baseline" fill="rgba(255,255,255,0.12)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="target" name="WHO Target" fill="rgba(45,212,191,0.25)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Time-Based Noise Slider</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Simulate noise levels at any hour</p>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-white">{currentHour.time}</div>
            <div className="text-[10px] font-bold" style={{ color: currentHour.avg > 75 ? '#f87171' : currentHour.avg > 65 ? '#fb923c' : '#2dd4bf' }}>
              {currentHour.avg} dB avg
            </div>
          </div>
        </div>
        <input
          type="range" min={0} max={11} value={timeSlider}
          onChange={(e) => setTimeSlider(parseInt(e.target.value))}
          className="w-full accent-[#ff1e56] cursor-pointer"
        />
        <div className="flex justify-between text-[9px] text-slate-700 mt-1">
          <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>22:00</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: 'Avg Level', value: `${currentHour.avg} dB`, color: currentHour.avg > 75 ? '#f87171' : currentHour.avg > 65 ? '#fb923c' : '#2dd4bf' },
            { label: 'Peak Level', value: `${currentHour.peak} dB`, color: '#f87171' },
            { label: 'Traffic Index', value: `${currentHour.traffic}%`, color: '#22d3ee' },
          ].map(s => (
            <div key={s.label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 text-center">
              <div className="text-sm font-black" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>{s.value}</div>
              <div className="text-[9px] text-slate-600 uppercase font-bold mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PolicyInsights({ isDemoRunning }: { isDemoRunning: boolean }) {
  const [filter, setFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState<number | null>(null);

  const filters = ['all', 'infrastructure', 'traffic', 'policy', 'urban', 'regulation'];
  const filtered = filter === 'all' ? POLICY_RECOMMENDATIONS : POLICY_RECOMMENDATIONS.filter(r => r.type === filter);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#ff1e56]/20 p-6" style={{ background: 'rgba(255,30,86,0.05)' }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">AI Policy Analysis</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Gemini AI has analyzed 1,247 sensor readings and generated {isDemoRunning ? 6 : 4} priority recommendations for London authorities.</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 px-2.5 py-1 rounded-full shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf] animate-pulse" />
            <span className="text-[9px] font-bold text-[#2dd4bf] uppercase tracking-widest">AI Active</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={cn('px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all', filter === f ? 'bg-[#ff1e56] text-white' : 'bg-white/[0.05] text-slate-500 hover:text-slate-300 border border-white/[0.08]')}
            >{f}</button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((rec, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-2xl border p-5 cursor-pointer transition-all hover:border-white/[0.15]"
            style={{ background: `${rec.color}06`, borderColor: `${rec.color}20` }}
            onClick={() => setExpanded(expanded === i ? null : i)}
          >
            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${rec.color}18` }}>
                <rec.icon className="w-4 h-4" style={{ color: rec.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-sm font-bold text-white">{rec.title}</span>
                  <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full" style={{ background: `${rec.color}20`, color: rec.color }}>{rec.priority}</span>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{rec.area}</span>
                  <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" />{rec.impact}</span>
                </div>
              </div>
              <ArrowRight className={cn('w-4 h-4 text-slate-600 shrink-0 transition-transform', expanded === i && 'rotate-90')} />
            </div>
            <AnimatePresence>
              {expanded === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="mt-4 pt-4 border-t overflow-hidden" style={{ borderColor: `${rec.color}20` }}
                >
                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <div className="bg-black/20 rounded-xl p-3">
                      <div className="text-slate-500 mb-1 font-bold uppercase text-[9px]">Implementation</div>
                      <div className="text-slate-300">6–18 months timeline. Requires council approval and environmental assessment.</div>
                    </div>
                    <div className="bg-black/20 rounded-xl p-3">
                      <div className="text-slate-500 mb-1 font-bold uppercase text-[9px]">Cost Estimate</div>
                      <div className="text-slate-300">£{Math.floor(Math.random() * 900 + 100)}K–£{Math.floor(Math.random() * 4000 + 1000)}K capital expenditure</div>
                    </div>
                    <div className="bg-black/20 rounded-xl p-3">
                      <div className="text-slate-500 mb-1 font-bold uppercase text-[9px]">Health Benefit</div>
                      <div className="text-slate-300">Reduces cardiovascular risk for ~{Math.floor(Math.random() * 80 + 20)}K residents</div>
                    </div>
                    <div className="bg-black/20 rounded-xl p-3">
                      <div className="text-slate-500 mb-1 font-bold uppercase text-[9px]">WHO Compliance</div>
                      <div className="text-slate-300" style={{ color: '#2dd4bf' }}>Achieves 65 dB target in affected zones</div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <h3 className="text-base font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Impact Projection</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Projected Reduction', value: '12 dB', desc: 'City avg after all implementations', color: '#2dd4bf' },
            { label: 'WHO Compliance', value: '78%', desc: 'Zones meeting 65 dB standard', color: '#22d3ee' },
            { label: 'Health Savings', value: '£2.4M', desc: 'Annual healthcare cost reduction', color: '#a78bfa' },
          ].map(s => (
            <div key={s.label} className="bg-black/20 rounded-2xl p-4 text-center">
              <div className="text-2xl font-black mb-1" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>{s.value}</div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{s.label}</div>
              <div className="text-[10px] text-slate-600 mt-1">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BuilderMode() {
  const [location, setLocation] = useState('');
  const [purpose, setPurpose] = useState<'residential' | 'commercial' | 'industrial'>('residential');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<null | { score: number; suitability: string; avgDb: number; peakDb: number; worstHour: string; recommendation: string; color: string }>(null);

  const analyze = useCallback(async () => {
    if (!location.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    await new Promise(r => setTimeout(r, 1800));
    const hash = location.toLowerCase().split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const avgDb = 52 + (hash % 38);
    const peakDb = avgDb + 8 + (hash % 12);
    const thresholds = { residential: 55, commercial: 70, industrial: 85 };
    const threshold = thresholds[purpose];
    const score = Math.max(10, Math.min(98, Math.round(100 - ((avgDb - 40) / 60) * 100 + (purpose === 'commercial' ? 15 : purpose === 'industrial' ? 25 : 0))));
    const suitability = score >= 75 ? (purpose === 'residential' ? 'Ideal Residential' : 'Excellent Commercial') : score >= 55 ? `Suitable ${purpose.charAt(0).toUpperCase() + purpose.slice(1)}` : `Not Recommended for ${purpose.charAt(0).toUpperCase() + purpose.slice(1)}`;
    const color = score >= 75 ? '#2dd4bf' : score >= 55 ? '#facc15' : '#f87171';
    const hours = ['08:00', '12:00', '17:00', '18:00'];
    const worstHour = hours[hash % hours.length];
    const recommendations: Record<string, string> = {
      residential: avgDb > 65 ? 'Install triple-glazed windows and acoustic insulation. Consider sound barriers on north-facing facade.' : 'Good acoustic environment. Standard building regulations sufficient.',
      commercial: avgDb > 75 ? 'Noise levels exceed comfortable working thresholds. HVAC noise masking recommended.' : 'Suitable for commercial use. Standard acoustic partitioning advised.',
      industrial: 'Industrial use is compatible. Ensure compliance with statutory noise limits for adjacent properties.',
    };
    setResult({ score, suitability, avgDb, peakDb, worstHour, recommendation: recommendations[purpose], color });
    setIsAnalyzing(false);
  }, [location, purpose]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#22d3ee] to-[#2dd4bf] flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Location Noise Assessment</h3>
            <p className="text-[11px] text-slate-500">Enter any London address to receive a detailed acoustic suitability report</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] block mb-2">Location / Address</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && analyze()}
              placeholder="e.g. 123 Oxford Street, London"
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:ring-2 focus:ring-[#22d3ee]/40 focus:border-[#22d3ee]/40 focus:outline-none transition-all"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] block mb-2">Intended Use</label>
            <div className="flex gap-2">
              {(['residential', 'commercial', 'industrial'] as const).map(p => (
                <button key={p} onClick={() => setPurpose(p)}
                  className={cn('flex-1 py-2.5 rounded-xl text-xs font-bold capitalize transition-all border', purpose === p ? 'bg-[#22d3ee]/15 border-[#22d3ee]/40 text-[#22d3ee]' : 'bg-white/[0.03] border-white/[0.08] text-slate-500 hover:text-slate-300')}
                >{p}</button>
              ))}
            </div>
          </div>
          <motion.button onClick={analyze} disabled={!location.trim() || isAnalyzing}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="w-full bg-gradient-to-r from-[#22d3ee] to-[#2dd4bf] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-[#22d3ee]/20"
          >
            {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation2 className="w-4 h-4" />}
            {isAnalyzing ? 'Analyzing acoustic environment...' : 'Run Noise Assessment'}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="rounded-3xl border p-6" style={{ background: `${result.color}08`, borderColor: `${result.color}30` }}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Noise Score</div>
                  <div className="text-5xl font-black" style={{ color: result.color, fontFamily: 'Space Grotesk, sans-serif' }}>{result.score}<span className="text-xl">/100</span></div>
                  <div className="text-sm font-bold mt-1" style={{ color: result.color }}>{result.suitability}</div>
                </div>
                <div className="relative w-24 h-24">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke={result.color} strokeWidth="10"
                      strokeDasharray={`${result.score * 2.513} 251.3`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-sm font-black" style={{ color: result.color }}>{result.score}%</div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Avg dB', value: `${result.avgDb} dB`, color: result.avgDb > 65 ? '#f87171' : '#2dd4bf' },
                  { label: 'Peak dB', value: `${result.peakDb} dB`, color: '#f87171' },
                  { label: 'Worst Hour', value: result.worstHour, color: '#fb923c' },
                  { label: 'Assessment', value: purpose.charAt(0).toUpperCase() + purpose.slice(1), color: '#22d3ee' },
                ].map(s => (
                  <div key={s.label} className="bg-black/20 rounded-xl p-3 text-center">
                    <div className="text-sm font-black" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>{s.value}</div>
                    <div className="text-[9px] text-slate-600 uppercase font-bold mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.05] p-5" style={{ background: 'rgba(255,255,255,0.025)' }}>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: result.color }} />
                <div>
                  <div className="text-xs font-bold text-white mb-1">AI Recommendation</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{result.recommendation}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.05] p-5" style={{ background: 'rgba(255,255,255,0.025)' }}>
              <h4 className="text-xs font-bold text-white mb-3">Comparable Locations</h4>
              <div className="space-y-2">
                {SUITABILITY_ZONES.sort((a, b) => Math.abs(a.score - result.score) - Math.abs(b.score - result.score)).slice(0, 3).map(z => (
                  <div key={z.name} className="flex items-center gap-3 text-xs">
                    <MapPin className="w-3 h-3 text-slate-600 shrink-0" />
                    <span className="text-slate-400 flex-1">{z.name}</span>
                    <span className="font-bold" style={{ color: z.score >= 75 ? '#2dd4bf' : z.score >= 55 ? '#facc15' : '#f87171' }}>Score {z.score}</span>
                    <span className="text-slate-600">{z.db} dB</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!result && !isAnalyzing && (
        <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <h4 className="text-sm font-bold text-white mb-3">Sample Assessments</h4>
          <div className="space-y-2">
            {SUITABILITY_ZONES.map(z => (
              <div key={z.name} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] transition-colors cursor-pointer" onClick={() => setLocation(z.name)}>
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: z.score >= 75 ? '#2dd4bf' : z.score >= 55 ? '#facc15' : '#f87171' }} />
                <span className="text-sm text-slate-300 flex-1">{z.name}</span>
                <span className="text-[10px] font-bold" style={{ color: z.score >= 75 ? '#2dd4bf' : z.score >= 55 ? '#facc15' : '#f87171' }}>Score {z.score}</span>
                <span className="text-[10px] text-slate-600">{z.db} dB</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TrafficAnalyzer({ isDemoRunning }: { isDemoRunning: boolean }) {
  const peakHours = [
    { time: '08:00', noise: 91, congestion: 95, vehicles: 4200, status: 'Critical' },
    { time: '09:00', noise: 85, congestion: 88, vehicles: 3800, status: 'High' },
    { time: '17:00', noise: 89, congestion: 91, vehicles: 4100, status: 'Critical' },
    { time: '18:00', noise: 92, congestion: 97, vehicles: 4400, status: 'Critical' },
    { time: '19:00', noise: 82, congestion: 79, vehicles: 3400, status: 'High' },
    { time: '12:00', noise: 78, congestion: 74, vehicles: 2900, status: 'Moderate' },
  ];

  const congestionZones = [
    { name: 'A4 Westway', noise: 91, vehicles: 52000, trend: '+8%', color: '#f87171' },
    { name: 'Oxford Street', noise: 88, vehicles: 48000, trend: '+12%', color: '#f87171' },
    { name: 'London Bridge', noise: 84, vehicles: 41000, trend: '+5%', color: '#fb923c' },
    { name: 'Euston Road', noise: 81, vehicles: 38000, trend: '+3%', color: '#fb923c' },
    { name: 'Old Street', noise: 74, vehicles: 28000, trend: '-2%', color: '#facc15' },
    { name: 'Brixton High St', noise: 71, vehicles: 24000, trend: '-4%', color: '#2dd4bf' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} label="Peak Hours" value={3} suffix=" zones" color="#f87171" bg="rgba(248,113,113,0.07)" border="rgba(248,113,113,0.15)" sub="Above critical threshold" />
        <StatCard icon={Car} label="Daily Vehicles" value={isDemoRunning ? 284000 : 241000} color="#fb923c" bg="rgba(251,146,60,0.07)" border="rgba(251,146,60,0.15)" sub="City-wide count" />
        <StatCard icon={Activity} label="Avg Speed" value={isDemoRunning ? 14 : 17} suffix=" mph" color="#22d3ee" bg="rgba(34,211,238,0.07)" border="rgba(34,211,238,0.15)" sub="During peak hours" />
        <StatCard icon={TrendingUp} label="Noise Growth" value={isDemoRunning ? 8 : 4} suffix="%" color="#facc15" bg="rgba(250,204,21,0.07)" border="rgba(250,204,21,0.15)" sub="Year-over-year" />
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <h3 className="text-base font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Peak Noise Hours</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={peakHours} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} domain={[60, 100]} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 11, color: '#f8fafc' }} />
            <Bar dataKey="noise" name="Noise dB" radius={[4, 4, 0, 0]}>
              {peakHours.map(h => (
                <Cell key={h.time} fill={h.noise >= 90 ? '#f87171' : h.noise >= 80 ? '#fb923c' : '#facc15'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>High Congestion Zones</h3>
          <span className="text-[10px] text-slate-600">Daily vehicle count · YoY trend</span>
        </div>
        <div className="space-y-3">
          {congestionZones.map((z, i) => (
            <motion.div key={z.name} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center gap-4 p-3.5 rounded-xl border border-white/[0.04] hover:bg-white/[0.03] transition-colors"
            >
              <div className="text-[10px] font-black text-slate-700 w-4">{i + 1}</div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-white">{z.name}</div>
                <div className="text-[10px] text-slate-600">{z.vehicles.toLocaleString()} vehicles/day</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-black" style={{ color: z.color, fontFamily: 'Space Grotesk, sans-serif' }}>{z.noise} dB</div>
                <div className="text-[10px]" style={{ color: z.trend.startsWith('+') ? '#f87171' : '#2dd4bf' }}>{z.trend}</div>
              </div>
              <div className="w-20 bg-white/[0.05] rounded-full h-1.5">
                <div className="h-1.5 rounded-full" style={{ width: `${(z.noise / 100) * 100}%`, background: z.color }} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}>
        <h3 className="text-base font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Traffic-Noise Correlation</h3>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={HOURLY_TREND}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 11, color: '#f8fafc' }} />
            <Line type="monotone" dataKey="avg" name="Noise (dB)" stroke="#ff1e56" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="traffic" name="Traffic Index" stroke="#22d3ee" strokeWidth={2} dot={false} strokeDasharray="4 2" />
          </LineChart>
        </ResponsiveContainer>
        <p className="text-[10px] text-slate-600 mt-3 text-center">Correlation coefficient: 0.94 — Traffic is the dominant noise driver</p>
      </div>
    </div>
  );
}

export default function IntelligenceDashboard() {
  const { isDemoRunning, intelTab: tab, setIntelTab: setTab } = useApp();

  const tabs: { id: IntelTab; label: string; icon: React.ElementType }[] = [
    { id: 'city', label: 'City Dashboard', icon: BarChart3 },
    { id: 'policy', label: 'Policy Insights', icon: Shield },
    { id: 'builder', label: 'Builder Mode', icon: Building2 },
    { id: 'traffic', label: 'Traffic Analyzer', icon: Car },
  ];

  return (
    <main className="flex-1 overflow-y-auto bg-[#060a14]/60 no-scrollbar flex flex-col">
      {/* Sticky header + tabs */}
      <div className="sticky top-0 z-30 border-b border-white/[0.06]" style={{ background: 'rgba(6,10,20,0.97)', backdropFilter: 'blur(24px)' }}>
        <div className="max-w-6xl mx-auto px-6 pt-6 pb-0">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="inline-flex items-center gap-2 bg-[#22d3ee]/10 border border-[#22d3ee]/20 px-3 py-1 rounded-full">
                  <Radio className="w-2.5 h-2.5 text-[#22d3ee] animate-pulse" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#22d3ee]">Intelligence Mode</span>
                </div>
                {isDemoRunning && (
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-1.5 bg-[#ff1e56]/10 border border-[#ff1e56]/20 px-2.5 py-1 rounded-full"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-[#ff1e56] animate-pulse" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#ff1e56]">Demo</span>
                  </motion.div>
                )}
              </div>
              <h1 className="text-2xl font-black tracking-tight leading-none" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Urban Intelligence{' '}
                <span style={{ background: 'linear-gradient(135deg,#22d3ee,#2dd4bf)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Command</span>
              </h1>
              <p className="text-xs text-slate-600 mt-1">Strategic noise analytics for cities, planners, and businesses</p>
            </div>
          </motion.div>

          {/* Tab bar */}
          <div className="flex gap-1 overflow-x-auto no-scrollbar">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn(
                  'relative flex items-center gap-2 px-5 py-3 text-sm font-bold whitespace-nowrap transition-all shrink-0 border-b-2 -mb-px',
                  tab === t.id
                    ? 'border-[#22d3ee] text-[#22d3ee]'
                    : 'border-transparent text-slate-500 hover:text-slate-300 hover:border-white/20'
                )}
              >
                <t.icon className={cn('w-4 h-4 transition-colors', tab === t.id ? 'text-[#22d3ee]' : 'text-slate-600')} />
                {t.label}
                {tab === t.id && (
                  <motion.div layoutId="intel-tab-indicator" className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-[#22d3ee] to-[#2dd4bf]"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable tab content */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {tab === 'city' && <CityDashboard isDemoRunning={isDemoRunning} />}
              {tab === 'policy' && <PolicyInsights isDemoRunning={isDemoRunning} />}
              {tab === 'builder' && <BuilderMode />}
              {tab === 'traffic' && <TrafficAnalyzer isDemoRunning={isDemoRunning} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
