import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Map, BarChart3, Heart, Home, Settings, Mic, MicOff, Bell,
  Search, ArrowRight, CheckCircle2, Trash2, Save, AlertTriangle,
  TrendingUp, MessageSquare, X, Send, Loader2, Activity, Zap,
  Radio, Volume2, VolumeX, User, LogOut, RefreshCw, Shield,
  Navigation2, Building2, Play, ChevronRight, Route, BellRing,
  TreePine, Clock,
} from 'lucide-react';
import { motion, AnimatePresence, useSpring, useMotionValue, useTransform } from 'motion/react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell, Area, AreaChart,
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import { MapContainer, TileLayer, CircleMarker, Popup, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getGeminiResponse } from './lib/gemini';
import { cn } from './lib/utils';
import { AppProvider, useApp, IntelTab } from './context/AppContext';
import AuthScreen from './components/AuthScreen';
import ProfileScreen from './components/ProfileScreen';
import SettingsScreen from './components/SettingsScreen';
import IntelligenceDashboard from './components/IntelligenceDashboard';

type Screen = 'home' | 'live-map' | 'analytics' | 'insights' | 'recording' | 'profile' | 'settings' | 'quiet-routes';

interface NoiseReading {
  id: number; lat: number; lng: number; db: number; zone: string; timestamp: string;
}
interface PredictResult {
  predicted: number; status: 'safe' | 'moderate' | 'dangerous'; forecast: { time: string; predicted: number }[];
}

const DEMO_NOISE_READINGS: NoiseReading[] = [
  { id: 9001, lat: 51.5099, lng: -0.1344, db: 91, zone: 'Central', timestamp: '' },
  { id: 9002, lat: 51.5152, lng: -0.1420, db: 94, zone: 'Central', timestamp: '' },
  { id: 9003, lat: 51.5074, lng: -0.1278, db: 89, zone: 'Central', timestamp: '' },
  { id: 9004, lat: 51.5137, lng: -0.1321, db: 87, zone: 'Central', timestamp: '' },
  { id: 9005, lat: 51.5119, lng: -0.1234, db: 86, zone: 'Central', timestamp: '' },
  { id: 9006, lat: 51.5034, lng: -0.1132, db: 80, zone: 'Central', timestamp: '' },
  { id: 9007, lat: 51.4952, lng: -0.1440, db: 79, zone: 'Central', timestamp: '' },
  { id: 9008, lat: 51.4990, lng: -0.1247, db: 82, zone: 'Central', timestamp: '' },
  { id: 9009, lat: 51.5154, lng: -0.1755, db: 78, zone: 'Central', timestamp: '' },
  { id: 9010, lat: 51.5308, lng: -0.1238, db: 82, zone: 'North', timestamp: '' },
  { id: 9011, lat: 51.5283, lng: -0.1330, db: 84, zone: 'North', timestamp: '' },
  { id: 9012, lat: 51.5390, lng: -0.1426, db: 75, zone: 'North', timestamp: '' },
  { id: 9013, lat: 51.5382, lng: -0.1027, db: 70, zone: 'North', timestamp: '' },
  { id: 9014, lat: 51.5229, lng: -0.0777, db: 78, zone: 'East', timestamp: '' },
  { id: 9015, lat: 51.5054, lng: -0.0235, db: 72, zone: 'East', timestamp: '' },
  { id: 9016, lat: 51.5079, lng: -0.0877, db: 81, zone: 'East', timestamp: '' },
  { id: 9017, lat: 51.5432, lng: -0.0554, db: 71, zone: 'East', timestamp: '' },
  { id: 9018, lat: 51.5418, lng:  0.0052, db: 76, zone: 'East', timestamp: '' },
  { id: 9019, lat: 51.5130, lng: -0.0889, db: 83, zone: 'East', timestamp: '' },
  { id: 9020, lat: 51.4816, lng: -0.1442, db: 68, zone: 'South', timestamp: '' },
  { id: 9021, lat: 51.4943, lng: -0.1003, db: 76, zone: 'South', timestamp: '' },
  { id: 9022, lat: 51.4613, lng: -0.1156, db: 74, zone: 'South', timestamp: '' },
  { id: 9023, lat: 51.5100, lng: -0.2010, db: 65, zone: 'West', timestamp: '' },
  { id: 9024, lat: 51.4475, lng: -0.2756, db: 42, zone: 'West', timestamp: '' },
  { id: 9025, lat: 51.4769, lng: -0.4612, db: 95, zone: 'West', timestamp: '' },
];

const HOURLY_DATA = [
  { time: '00:00', level: 52, forecast: 50 }, { time: '02:00', level: 48, forecast: 45 },
  { time: '04:00', level: 45, forecast: 43 }, { time: '06:00', level: 58, forecast: 60 },
  { time: '08:00', level: 78, forecast: 82 }, { time: '10:00', level: 72, forecast: 75 },
  { time: '12:00', level: 85, forecast: 88 }, { time: '14:00', level: 82, forecast: 80 },
  { time: '16:00', level: 79, forecast: 85 }, { time: '18:00', level: 88, forecast: 90 },
  { time: '20:00', level: 70, forecast: 72 }, { time: '22:00', level: 60, forecast: 58 },
];
const ZONE_DATA = [
  { zone: 'Central', level: 82 }, { zone: 'North', level: 65 },
  { zone: 'East', level: 74 }, { zone: 'West', level: 58 }, { zone: 'South', level: 69 },
];
const DISTRIBUTION_DATA = [
  { name: 'Safe', value: 45, color: '#2dd4bf' },
  { name: 'Moderate', value: 35, color: '#22d3ee' },
  { name: 'Dangerous', value: 20, color: '#f87171' },
];

async function fetchNoiseData() {
  const res = await fetch('/api/data');
  return res.json() as Promise<{ readings: NoiseReading[]; stats: { avg: number; max: number; min: number; hotspots: number }; count: number }>;
}
async function recordNoise(lat: number, lng: number, db: number, username?: string): Promise<NoiseReading> {
  const res = await fetch('/api/record', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, db, username }),
  });
  return (await res.json()).reading;
}
async function predictNoise(lat: number, lng: number): Promise<PredictResult> {
  const res = await fetch(`/api/predict?lat=${lat}&lng=${lng}`);
  return res.json();
}

function getRuleBasedResponse(input: string): string | null {
  const q = input.toLowerCase();
  if (q.includes('noisy') || q.includes('loud') || q.includes('noise level'))
    return 'Based on current sensor data, Central London and Piccadilly Circus are the noisiest zones right now (82–88 dB). West London tends to be quieter at around 58 dB.';
  if (q.includes('quiet') || q.includes('peaceful'))
    return 'The quietest zones right now are West London (~58 dB) and parts of North London (~65 dB). Early mornings (4–6 AM) record the lowest noise levels across the city.';
  if (q.includes('best time') || q.includes('when to go'))
    return 'The best times to visit busy areas are before 9 AM or after 9 PM. Peak noise hours are 8–10 AM and 5–7 PM. Weekends are 15% quieter than weekdays.';
  if (q.includes('health') || q.includes('safe') || q.includes('danger'))
    return 'WHO recommends keeping noise exposure below 65 dB for outdoor areas. Exposure above 85 dB for more than 8 hours causes hearing damage. Use earplugs in zones marked "Dangerous" (75+ dB).';
  if (q.includes('traffic') || q.includes('car') || q.includes('road'))
    return 'Traffic is the #1 noise source in our network (62% of readings). Current traffic noise peaks on A4, A1, and the M25 corridors. AI models predict traffic noise will ease after 8 PM tonight.';
  if (q.includes('predict') || q.includes('forecast'))
    return 'Our AI prediction model (98.2% accuracy) forecasts noise levels for the next 6 hours. Tonight noise levels are expected to drop to 48–55 dB after 11 PM city-wide.';
  if (q.includes('hello') || q.includes('hi') || q.includes('hey'))
    return "Hello! I'm the NoiseMap Sonic Assistant. I can help you understand urban noise levels, health impacts, best visiting times, and acoustic patterns across the city.";
  if (q.includes('thank')) return "You're welcome! Stay acoustic-aware and protect your hearing.";
  return null;
}

function getDbColor(db: number): string {
  if (db > 75) return '#f87171';
  if (db > 65) return '#fb923c';
  if (db > 55) return '#facc15';
  return '#2dd4bf';
}
function getDbGradient(db: number): string {
  if (db > 75) return 'from-red-500 to-red-600';
  if (db > 65) return 'from-orange-400 to-orange-500';
  if (db > 55) return 'from-yellow-400 to-yellow-500';
  return 'from-teal-400 to-teal-500';
}
function getDbStatus(db: number): string {
  if (db > 75) return 'Dangerous';
  if (db > 65) return 'Moderate';
  return 'Safe';
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { onMapClick(e.latlng.lat, e.latlng.lng); } });
  return null;
}

// Build a thermal LUT: maps intensity 0–255 → [r, g, b, a]
function buildThermalLUT(): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 4);
  // Color stops: [intensity 0-1, r, g, b, a 0-255]
  const stops: [number, number, number, number, number][] = [
    [0.00,   0,   0,  40,   0],   // transparent dark navy
    [0.20,   0,   0, 200,  80],   // blue
    [0.40,   0, 180, 230, 160],   // cyan
    [0.55,   0, 220,  80, 200],   // green
    [0.70, 200, 220,   0, 220],   // yellow-green
    [0.80, 255, 160,   0, 235],   // yellow-orange
    [0.90, 255,  60,   0, 245],   // orange-red
    [1.00, 255,   0,   0, 255],   // red
  ];
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0], s1 = stops[1];
    for (let j = 1; j < stops.length; j++) {
      if (t <= stops[j][0]) { s0 = stops[j - 1]; s1 = stops[j]; break; }
      s1 = stops[j]; s0 = stops[j];
    }
    const range = s1[0] - s0[0];
    const f = range > 0 ? Math.min(1, (t - s0[0]) / range) : 0;
    lut[i * 4 + 0] = Math.round(s0[1] + (s1[1] - s0[1]) * f);
    lut[i * 4 + 1] = Math.round(s0[2] + (s1[2] - s0[2]) * f);
    lut[i * 4 + 2] = Math.round(s0[3] + (s1[3] - s0[3]) * f);
    lut[i * 4 + 3] = Math.round(s0[4] + (s1[4] - s0[4]) * f);
  }
  return lut;
}

const THERMAL_LUT = buildThermalLUT();

function HeatmapCanvas({ readings }: { readings: NoiseReading[] }) {
  const map = useMap();
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;z-index:400;';
    map.getContainer().appendChild(canvas);

    const redraw = () => {
      const size = map.getSize();
      const W = size.x, H = size.y;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, W, H);

      // Pass 1: draw intensity (alpha-only) on offscreen canvas
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const octx = off.getContext('2d')!;
      octx.clearRect(0, 0, W, H);

      for (const r of readings) {
        const pt = map.latLngToContainerPoint([r.lat, r.lng]);
        // Intensity proportional to dB: louder = bigger, more opaque
        const intensity = Math.max(0, Math.min(1, (r.db - 40) / 60));
        const radius = Math.max(60, intensity * 160 + 40);
        const g = octx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        const peak = Math.min(0.9, intensity * 1.1);
        g.addColorStop(0,    `rgba(255,255,255,${peak})`);
        g.addColorStop(0.25, `rgba(255,255,255,${peak * 0.7})`);
        g.addColorStop(0.6,  `rgba(255,255,255,${peak * 0.3})`);
        g.addColorStop(1,    'rgba(255,255,255,0)');
        octx.beginPath();
        octx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        octx.fillStyle = g;
        octx.fill();
      }

      // Pass 2: colorize using thermal LUT
      const imgData = octx.getImageData(0, 0, W, H);
      const pixels = imgData.data;
      const out = ctx.createImageData(W, H);
      const outData = out.data;
      for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3]; // intensity stored in alpha channel
        if (alpha === 0) continue;
        const li = alpha * 4;
        outData[i]     = THERMAL_LUT[li];
        outData[i + 1] = THERMAL_LUT[li + 1];
        outData[i + 2] = THERMAL_LUT[li + 2];
        outData[i + 3] = THERMAL_LUT[li + 3];
      }
      ctx.putImageData(out, 0, 0);

      // Pass 3: draw small bright dot markers (like the reference image)
      for (const r of readings) {
        const pt = map.latLngToContainerPoint([r.lat, r.lng]);
        const intensity = Math.max(0, Math.min(1, (r.db - 40) / 60));
        const dotR = 2.5 + intensity * 1.5;
        const gDot = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, dotR * 3);
        gDot.addColorStop(0,   'rgba(255,255,180,0.95)');
        gDot.addColorStop(0.4, 'rgba(255,240,80,0.6)');
        gDot.addColorStop(1,   'rgba(255,200,0,0)');
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR * 3, 0, Math.PI * 2);
        ctx.fillStyle = gDot;
        ctx.fill();
        // Solid centre
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,200,0.98)';
        ctx.fill();
      }
    };

    map.on('moveend zoomend move zoom', redraw);
    redraw();
    return () => {
      map.off('moveend zoomend move zoom', redraw);
      try { map.getContainer().removeChild(canvas); } catch {}
    };
  }, [map, readings]);
  return null;
}

// ── Animated counter ──────────────────────────────────────────────────────────
function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const end = value;
    const duration = 800;
    const step = (end - start) / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setDisplay(end); clearInterval(timer); }
      else setDisplay(Math.round(start));
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <>{display}{suffix}</>;
}

// ── Mode Toggle ───────────────────────────────────────────────────────────────
const ModeToggle = ({ compact = false }: { compact?: boolean }) => {
  const { platformMode, setPlatformMode } = useApp();
  const isIntel = platformMode === 'intelligence';
  return (
    <motion.div
      onClick={() => setPlatformMode(isIntel ? 'user' : 'intelligence')}
      whileTap={{ scale: 0.96 }}
      className={cn('cursor-pointer select-none rounded-2xl border transition-all duration-300 overflow-hidden', compact ? 'p-1' : 'p-1',
        isIntel ? 'border-[#22d3ee]/30 bg-[#22d3ee]/8' : 'border-[#ff1e56]/25 bg-[#ff1e56]/6'
      )}
      title={isIntel ? 'Switch to User Mode' : 'Switch to Intelligence Mode'}
    >
      <div className={cn('flex items-center rounded-xl', compact ? 'gap-0' : 'gap-0')}>
        <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-l-lg text-[10px] font-black uppercase tracking-wide transition-all',
          !isIntel ? 'bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white shadow-sm' : 'text-slate-600 hover:text-slate-400'
        )}>
          <User className="w-3 h-3" />
          {!compact && <span>User</span>}
        </div>
        <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-r-lg text-[10px] font-black uppercase tracking-wide transition-all',
          isIntel ? 'bg-gradient-to-r from-[#22d3ee] to-[#2dd4bf] text-white shadow-sm' : 'text-slate-600 hover:text-slate-400'
        )}>
          <Building2 className="w-3 h-3" />
          {!compact && <span>Intel</span>}
        </div>
      </div>
    </motion.div>
  );
};

// ── Sidebar ───────────────────────────────────────────────────────────────────
const Sidebar = ({ currentScreen, setScreen }: { currentScreen: Screen; setScreen: (s: Screen) => void }) => {
  const { user, logout, platformMode, intelTab, setIntelTab } = useApp();

  const userNavItems: { id: Screen; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'live-map', label: 'Live Heatmap', icon: Map, badge: 'Live' },
    { id: 'quiet-routes', label: 'Quiet Routes', icon: Route },
    { id: 'analytics', label: 'Acoustic Trends', icon: BarChart3 },
    { id: 'insights', label: 'Smart Insights', icon: Heart },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const intelNavItems: { id: IntelTab; label: string; icon: React.ElementType; desc: string }[] = [
    { id: 'city', label: 'City Dashboard', icon: BarChart3, desc: '24h trends & zones' },
    { id: 'policy', label: 'Policy Insights', icon: Shield, desc: 'AI recommendations' },
    { id: 'builder', label: 'Builder Mode', icon: Building2, desc: 'Noise assessment' },
    { id: 'traffic', label: 'Traffic Analysis', icon: Navigation2, desc: 'Congestion & peaks' },
  ];

  const userActiveColor = '#ff1e56';
  const intelActiveColor = '#22d3ee';

  return (
    <aside className="hidden lg:flex flex-col h-full w-60 shrink-0 z-40 border-r border-white/[0.05]" style={{ background: 'linear-gradient(180deg,#0e1623 0%,#0a0f1c 100%)' }}>
      {/* Mode badge */}
      <div className="px-4 pt-6 pb-3">
        {platformMode === 'user' ? (
          <div className="flex items-center gap-2 bg-[#ff1e56]/8 border border-[#ff1e56]/20 px-3 py-1.5 rounded-full w-fit mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-[#ff1e56] animate-pulse" />
            <span className="text-[10px] font-bold text-[#ff1e56] uppercase tracking-widest">User Mode</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[#22d3ee]/8 border border-[#22d3ee]/20 px-3 py-1.5 rounded-full w-fit mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-[#22d3ee] animate-pulse" />
            <span className="text-[10px] font-bold text-[#22d3ee] uppercase tracking-widest">Intelligence Mode</span>
          </div>
        )}

        {platformMode === 'user' && (
          <p className="text-[10px] text-slate-600 font-medium px-1">Personal noise tracking & routing</p>
        )}
        {platformMode === 'intelligence' && (
          <p className="text-[10px] text-slate-600 font-medium px-1">B2B urban data & policy analytics</p>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {platformMode === 'user' && userNavItems.map((item) => {
          const active = currentScreen === item.id;
          return (
            <motion.button
              key={item.id}
              onClick={() => setScreen(item.id)}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.97 }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 group relative',
                active ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              )}
            >
              {active && (
                <motion.div
                  layoutId="sidebar-user-active"
                  className="absolute inset-0 rounded-xl border"
                  style={{ background: `${userActiveColor}10`, borderColor: `${userActiveColor}25` }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <item.icon className="w-4 h-4 relative z-10" style={{ color: active ? userActiveColor : undefined }} />
              <span className="relative z-10 flex-1 text-left">{item.label}</span>
              {item.badge && (
                <span className="relative z-10 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#2dd4bf]/15 text-[#2dd4bf]">{item.badge}</span>
              )}
              {active && <div className="absolute right-3 w-1.5 h-1.5 rounded-full z-10" style={{ background: userActiveColor }} />}
            </motion.button>
          );
        })}

        {platformMode === 'intelligence' && (
          <div className="space-y-1 pt-1">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-4 py-2">Sections</p>
            {intelNavItems.map((item) => {
              const active = intelTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  onClick={() => setIntelTab(item.id)}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.97 }}
                  className={cn(
                    'w-full flex items-start gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative',
                    active ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  )}
                >
                  {active && (
                    <motion.div
                      layoutId="sidebar-intel-active"
                      className="absolute inset-0 rounded-xl border"
                      style={{ background: `${intelActiveColor}10`, borderColor: `${intelActiveColor}28` }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <item.icon className="w-4 h-4 relative z-10 shrink-0 mt-0.5" style={{ color: active ? intelActiveColor : undefined }} />
                  <div className="relative z-10 text-left">
                    <div className="text-sm font-medium leading-none mb-0.5">{item.label}</div>
                    <div className="text-[10px] text-slate-600">{item.desc}</div>
                  </div>
                  {active && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full z-10" style={{ background: intelActiveColor }} />}
                </motion.button>
              );
            })}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="px-3 pb-5 space-y-2">
        {user && (
          <div className="flex items-center gap-3 bg-white/[0.04] border border-white/[0.06] rounded-2xl p-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.username}</p>
              <p className="text-[10px] text-slate-600 truncate">{user.recordings} recordings</p>
            </div>
            <button onClick={logout} className="text-slate-700 hover:text-[#f87171] transition-colors p-1">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 bg-white/[0.02] rounded-xl px-3 py-2 border border-white/[0.04]">
          <div className="w-1.5 h-1.5 rounded-full bg-[#ff1e56] animate-pulse shrink-0" />
          <span className="text-[10px] text-slate-600">AI Prediction Active</span>
        </div>
      </div>
    </aside>
  );
};

// ── Header ────────────────────────────────────────────────────────────────────
const Header = ({ onStartRecording, screen, setScreen, runDemo }: {
  onStartRecording: () => void;
  screen: Screen;
  setScreen: (s: Screen) => void;
  runDemo: () => void;
}) => {
  const { user, platformMode, setPlatformMode, isDemoRunning } = useApp();
  const isIntel = platformMode === 'intelligence';

  const navItems: { label: string; icon: React.ElementType; action: () => void; active: boolean; special?: boolean }[] = [
    {
      label: 'Home',
      icon: Home,
      action: () => { setPlatformMode('user'); setScreen('home'); },
      active: !isIntel && screen === 'home',
    },
    {
      label: 'User Mode',
      icon: Map,
      action: () => { setPlatformMode('user'); setScreen('live-map'); },
      active: !isIntel && screen !== 'home' && screen !== 'analytics' && screen !== 'insights',
    },
    {
      label: 'City Intelligence',
      icon: Building2,
      action: () => setPlatformMode('intelligence'),
      active: isIntel,
      special: true,
    },
    {
      label: 'Analytics',
      icon: BarChart3,
      action: () => { setPlatformMode('user'); setScreen('analytics'); },
      active: !isIntel && screen === 'analytics',
    },
    {
      label: 'Demo Mode',
      icon: Play,
      action: runDemo,
      active: isDemoRunning,
      special: true,
    },
  ];

  return (
    <header className="fixed top-0 z-50 w-full border-b border-white/[0.05]" style={{ background: 'rgba(6,10,20,0.92)', backdropFilter: 'blur(24px)' }}>
      <div className="flex justify-between items-center px-5 py-2.5 gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shadow-lg shadow-[#ff1e56]/30">
            <Volume2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-lg font-black tracking-tight text-white leading-none" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Noise<span className="text-[#ff1e56]">Map</span>
            </div>
            <div className="text-[8px] uppercase tracking-[0.2em] text-slate-600 font-bold hidden sm:block">Sonic Intel</div>
          </div>
        </div>

        {/* Main navigation */}
        <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {navItems.map((item) => (
            <motion.button
              key={item.label}
              onClick={item.action}
              disabled={isDemoRunning && item.label === 'Demo Mode'}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all border',
                item.label === 'Demo Mode'
                  ? isDemoRunning
                    ? 'bg-[#facc15]/15 border-[#facc15]/40 text-[#facc15] cursor-default'
                    : 'bg-[#facc15]/8 border-[#facc15]/20 text-[#facc15]/80 hover:bg-[#facc15]/15 hover:text-[#facc15]'
                  : item.label === 'City Intelligence'
                    ? item.active
                      ? 'bg-gradient-to-r from-[#22d3ee]/20 to-[#2dd4bf]/10 border-[#22d3ee]/40 text-[#22d3ee]'
                      : 'bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-[#22d3ee] hover:border-[#22d3ee]/25'
                    : item.active
                      ? 'bg-[#ff1e56]/12 border-[#ff1e56]/30 text-white'
                      : 'bg-transparent border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] hover:border-white/[0.08]'
              )}
            >
              <item.icon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">
                {item.label === 'Demo Mode' && isDemoRunning
                  ? <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#facc15] animate-pulse inline-block" />Demo Running</span>
                  : item.label
                }
              </span>
            </motion.button>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 bg-[#2dd4bf]/8 border border-[#2dd4bf]/15 px-2.5 py-1.5 rounded-full">
            <Radio className="w-2.5 h-2.5 text-[#2dd4bf] animate-pulse" />
            <span className="text-[9px] font-bold text-[#2dd4bf] uppercase tracking-widest">Live AI</span>
          </div>
          <Bell className="w-4.5 h-4.5 text-slate-600 hover:text-white cursor-pointer transition-colors" />
          {user && (
            <button onClick={() => setScreen('profile')}
              className="hidden sm:flex items-center gap-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-1.5 rounded-xl transition-all"
            >
              <div className="w-5 h-5 rounded-lg bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center">
                <User className="w-3 h-3 text-white" />
              </div>
              <span className="text-xs font-bold text-slate-300 hidden md:block">{user.username}</span>
            </button>
          )}
          {!isIntel && (
            <motion.button onClick={onStartRecording} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white px-4 py-2 rounded-xl font-bold text-sm shadow-lg shadow-[#ff1e56]/25 flex items-center gap-2"
            >
              <Mic className="w-3.5 h-3.5" /><span className="hidden sm:inline">Measure</span>
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
};

// ── Chatbot ───────────────────────────────────────────────────────────────────
const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg = input;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);
    try {
      const ruleResponse = getRuleBasedResponse(userMsg);
      if (ruleResponse) {
        await new Promise((r) => setTimeout(r, 400));
        setMessages((prev) => [...prev, { role: 'model', content: ruleResponse }]);
      } else {
        const response = await getGeminiResponse(userMsg, messages);
        setMessages((prev) => [...prev, { role: 'model', content: response }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'model', content: "I'm in offline mode. Central London is noisiest (82 dB), West is quietest (58 dB). Visit busy areas before 9 AM or after 9 PM." }]);
    } finally { setIsLoading(false); }
  };

  const quickPrompts = ['Is this area noisy?', 'Best time to visit?', 'Health risks?'];

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="w-80 md:w-96 h-[520px] rounded-3xl mb-4 overflow-hidden flex flex-col border border-white/[0.08]"
            style={{ background: 'linear-gradient(180deg,#111827 0%,#0d1520 100%)', boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)' }}
          >
            <div className="px-5 py-4 border-b border-white/[0.06] flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-white" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#2dd4bf] rounded-full border-2 border-[#111827]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Sonic Assistant</p>
                  <p className="text-[10px] text-[#2dd4bf]">Online · AI-Powered</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
              {messages.length === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 mt-4">
                  <p className="text-center text-slate-500 text-xs">Ask me about urban noise, health impacts, or quiet zones.</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {quickPrompts.map((p) => (
                      <button key={p} onClick={() => setInput(p)}
                        className="text-[11px] bg-[#ff1e56]/10 border border-[#ff1e56]/20 text-[#ff1e56] px-3 py-1.5 rounded-full hover:bg-[#ff1e56]/20 transition-colors font-medium"
                      >{p}</button>
                    ))}
                  </div>
                </motion.div>
              )}
              <AnimatePresence initial={false}>
                {messages.map((msg, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[84%] px-4 py-3 rounded-2xl text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-[#ff1e56] to-[#ff506b] text-white rounded-tr-sm shadow-lg shadow-[#ff1e56]/20'
                        : 'bg-white/[0.06] border border-white/[0.08] text-slate-200 rounded-tl-sm'
                    )}>
                      <div className="prose prose-invert prose-sm max-w-none prose-p:my-0"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white/[0.06] border border-white/[0.08] px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5">
                    {[0,1,2].map((i) => <motion.div key={i} animate={{ y: [0,-5,0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} className="w-1.5 h-1.5 rounded-full bg-[#ff1e56]" />)}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/[0.06] flex gap-2">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about noise levels..."
                className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:ring-1 focus:ring-[#ff1e56]/40 focus:outline-none"
              />
              <motion.button onClick={handleSend} disabled={isLoading || !input.trim()} whileTap={{ scale: 0.92 }}
                className="bg-gradient-to-br from-[#ff1e56] to-[#ff506b] w-10 h-10 rounded-xl flex items-center justify-center text-white disabled:opacity-40 shadow-lg shadow-[#ff1e56]/25"
              >
                <Send className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl shadow-[#ff1e56]/40"
        style={{ background: 'linear-gradient(135deg, #ff1e56, #ff506b)' }}
      >
        <AnimatePresence mode="wait">
          <motion.div key={isOpen ? 'x' : 'chat'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}>
            {isOpen ? <X className="w-6 h-6 text-white" /> : <MessageSquare className="w-6 h-6 text-white" />}
          </motion.div>
        </AnimatePresence>
      </motion.button>
    </div>
  );
};

// ── Live Map ──────────────────────────────────────────────────────────────────
const LiveMapScreen = () => {
  const [readings, setReadings] = useState<NoiseReading[]>([]);
  const [stats, setStats] = useState({ avg: 0, max: 0, min: 0, hotspots: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [prediction, setPrediction] = useState<(PredictResult & { lat: number; lng: number }) | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [totalReadings, setTotalReadings] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [demoReadingsLoaded, setDemoReadingsLoaded] = useState(false);
  const { settings, isDemoRunning } = useApp();

  const displayReadings = isDemoRunning ? [...readings, ...DEMO_NOISE_READINGS] : readings;
  const displayStats = isDemoRunning
    ? { avg: 78, max: 95, min: 42, hotspots: 12 }
    : stats;
  const displayTotal = isDemoRunning ? totalReadings + DEMO_NOISE_READINGS.length : totalReadings;

  useEffect(() => {
    if (isDemoRunning && !demoReadingsLoaded) { setDemoReadingsLoaded(true); setMapLoading(false); }
  }, [isDemoRunning, demoReadingsLoaded]);

  const loadData = useCallback(() => {
    fetchNoiseData().then((data) => {
      setReadings(data.readings); setStats(data.stats); setTotalReadings(data.count);
    }).catch(() => {
      const fb: NoiseReading[] = [
        { id: 1, lat: 51.5103, lng: -0.1277, db: 82, zone: 'Central', timestamp: new Date().toISOString() },
        { id: 2, lat: 51.5250, lng: -0.0900, db: 65, zone: 'North', timestamp: new Date().toISOString() },
        { id: 3, lat: 51.5000, lng: -0.0500, db: 74, zone: 'East', timestamp: new Date().toISOString() },
        { id: 4, lat: 51.5000, lng: -0.1800, db: 58, zone: 'West', timestamp: new Date().toISOString() },
        { id: 5, lat: 51.4800, lng: -0.1277, db: 69, zone: 'South', timestamp: new Date().toISOString() },
      ];
      setReadings(fb);
      const avg = Math.round(fb.reduce((a, b) => a + b.db, 0) / fb.length);
      setStats({ avg, max: Math.max(...fb.map(r => r.db)), min: Math.min(...fb.map(r => r.db)), hotspots: fb.filter(r => r.db > 70).length });
      setTotalReadings(fb.length);
    });
  }, []);

  useEffect(() => { loadData(); setTimeout(() => setMapLoading(false), 900); }, [loadData]);
  useEffect(() => {
    if (!settings.autoRefresh) return;
    const interval = setInterval(() => {
      setReadings((prev) => prev.map((r) => ({ ...r, db: Math.min(100, Math.max(40, r.db + (Math.random() - 0.5) * 3)) })));
    }, 7000);
    return () => clearInterval(interval);
  }, [settings.autoRefresh]);

  const handleMapClick = async (lat: number, lng: number) => {
    setIsPredicting(true);
    try {
      const result = await predictNoise(lat, lng);
      setPrediction({ ...result, lat, lng });
    } catch {
      const predicted = Math.floor(45 + Math.random() * 45);
      setPrediction({ lat, lng, predicted, status: predicted > 75 ? 'dangerous' : predicted > 60 ? 'moderate' : 'safe', forecast: Array.from({ length: 6 }, (_, i) => ({ time: `${String((new Date().getHours() + i + 1) % 24).padStart(2, '0')}:00`, predicted: Math.floor(45 + Math.random() * 45) })) });
    } finally { setIsPredicting(false); }
  };

  const noisyZone = displayReadings.reduce((a, b) => (a.db > b.db ? a : b), displayReadings[0] || { zone: 'N/A', db: 0 });
  const quietZone = displayReadings.reduce((a, b) => (a.db < b.db ? a : b), displayReadings[0] || { zone: 'N/A', db: 0 });

  return (
    <div className="flex-1 relative overflow-hidden">
      <AnimatePresence>
        {mapLoading && (
          <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }} className="absolute inset-0 z-[200] bg-[#060a14] flex flex-col items-center justify-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 rounded-full border-4 border-[#ff1e56]/15 border-t-[#ff1e56] animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full border-4 border-[#22d3ee]/15 border-b-[#22d3ee] animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-white animate-pulse">Loading Acoustic Map</p>
              <p className="text-[10px] text-slate-600 uppercase tracking-widest mt-1.5">Fetching live sensor data...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!mapLoading && (
        <div className="absolute inset-0 z-0">
          <MapContainer center={[51.505, -0.09]} zoom={12} style={{ width: '100%', height: '100%', background: '#060a14' }} zoomControl={false}>
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              subdomains="abcd"
            />
            <MapClickHandler onMapClick={handleMapClick} />
            {showHeatmap && <HeatmapCanvas readings={displayReadings} />}
            {!showHeatmap && displayReadings.map((r) => (
              <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={7}
                pathOptions={{ color: '#0b0f19', fillColor: getDbColor(r.db), fillOpacity: 0.9, weight: 1.5 }}
              >
                <Popup>
                  <div className="text-center py-1 px-2">
                    <div className="text-xl font-black" style={{ color: getDbColor(r.db) }}>{r.db.toFixed(0)} dB</div>
                    <div className="text-xs font-bold" style={{ color: getDbColor(r.db) }}>{getDbStatus(r.db)}</div>
                    <div className="text-gray-500 text-xs mt-1">{r.zone} Zone</div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}

      {/* Demo mode scanning ring animation */}
      <AnimatePresence>
        {isDemoRunning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[5] pointer-events-none"
          >
            <div className="absolute inset-0 border-4 border-[#ff1e56]/30 animate-pulse rounded-none" />
            <div className="absolute top-2 right-2 flex items-center gap-2 bg-[#ff1e56]/15 border border-[#ff1e56]/40 backdrop-blur-xl px-3 py-1.5 rounded-full">
              <div className="w-2 h-2 rounded-full bg-[#ff1e56] animate-pulse" />
              <span className="text-[10px] font-black text-[#ff1e56] uppercase tracking-widest">Demo · Live Scanning</span>
            </div>
            <motion.div
              animate={{ scale: [1, 2.5], opacity: [0.4, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut' }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border-2 border-[#ff1e56]/50"
            />
            <motion.div
              animate={{ scale: [1, 3.5], opacity: [0.3, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut', delay: 0.8 }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border-2 border-[#22d3ee]/40"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top bar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        <div className="bg-[#060a14]/95 backdrop-blur-xl px-4 py-1.5 rounded-full border border-[#2dd4bf]/25 flex items-center gap-2 shadow-xl">
          <div className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf] animate-pulse" />
          <span className="text-[10px] font-bold text-[#2dd4bf] uppercase tracking-widest">AI Prediction Active</span>
        </div>
        <AnimatePresence>
          {isPredicting && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
              className="bg-[#060a14]/95 backdrop-blur-xl px-3 py-1.5 rounded-full border border-[#ff1e56]/25 flex items-center gap-2"
            >
              <Loader2 className="w-3 h-3 text-[#ff1e56] animate-spin" />
              <span className="text-[10px] font-bold text-[#ff1e56] uppercase">Predicting...</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Search */}
      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 w-full max-w-md px-4">
        <div className="relative">
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={async (e) => { if (e.key === 'Enter') { setIsSearching(true); await new Promise(r => setTimeout(r, 800)); setIsSearching(false); }}}
            placeholder="Search zones (e.g. 'Quiet parks')"
            className="w-full bg-[#060a14]/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl px-5 py-3 pr-12 text-sm shadow-2xl focus:ring-1 focus:ring-[#ff1e56]/30 focus:outline-none placeholder-slate-600"
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600">
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {/* Left panel */}
      <div className="absolute top-28 left-4 z-10 w-52 space-y-3 pointer-events-none">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-[#060a14]/95 backdrop-blur-xl p-4 rounded-2xl border border-white/[0.07] shadow-2xl pointer-events-auto"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-[#ff1e56]">Live Stats</h3>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#ff1e56] animate-pulse" />
              <button onClick={loadData} className="text-slate-600 hover:text-white transition-colors"><RefreshCw className="w-3 h-3" /></button>
            </div>
          </div>
          <div className="space-y-2">
            {[
              { label: 'Readings', value: displayTotal, color: 'text-white' },
              { label: 'Avg Noise', value: `${displayStats.avg.toFixed(0)} dB`, color: 'text-[#22d3ee]' },
              { label: 'Hotspots', value: displayStats.hotspots, color: 'text-[#f87171]' },
              { label: 'Noisiest', value: noisyZone?.zone ?? '—', color: 'text-[#f87171]' },
              { label: 'Quietest', value: quietZone?.zone ?? '—', color: 'text-[#2dd4bf]' },
            ].map((s) => (
              <div key={s.label} className="flex justify-between items-center text-xs">
                <span className="text-slate-600">{s.label}</span>
                <span className={cn('font-bold', s.color)}>{s.value}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}
          className="bg-[#060a14]/95 backdrop-blur-xl p-3 rounded-2xl border border-white/[0.07] shadow-2xl pointer-events-auto"
        >
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Heatmap</p>
            <button onClick={() => setShowHeatmap(!showHeatmap)}
              className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-lg transition-colors', showHeatmap ? 'bg-[#ff1e56]/20 text-[#ff1e56]' : 'bg-white/5 text-slate-600')}
            >{showHeatmap ? 'ON' : 'OFF'}</button>
          </div>
          {[
            ['rgb(0,0,200)','Low (< 50 dB)'],
            ['rgb(0,200,180)','Moderate (50–65)'],
            ['rgb(180,220,0)','Elevated (65–75)'],
            ['rgb(255,100,0)','High (75–85)'],
            ['rgb(255,0,0)','Dangerous (85+ dB)'],
          ].map(([c, l]) => (
            <div key={l} className="flex items-center gap-2 text-[10px] text-slate-400 mb-1.5">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c }} />{l}
            </div>
          ))}
          <p className="text-[9px] text-slate-700 mt-2">Click map for AI prediction</p>
        </motion.div>
      </div>

      {/* Prediction panel */}
      <AnimatePresence>
        {prediction && (
          <motion.div initial={{ opacity: 0, x: 30, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 30, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="absolute top-28 right-4 z-10 w-64"
          >
            <div className="bg-[#060a14]/98 backdrop-blur-xl p-5 rounded-2xl border border-[#ff1e56]/20 shadow-2xl shadow-black/60">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Point Prediction</p>
                  <div className="text-4xl font-black" style={{ color: getDbColor(prediction.predicted) }}>{prediction.predicted}<span className="text-xl ml-1">dB</span></div>
                  <div className="text-xs font-bold uppercase mt-1 flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getDbColor(prediction.predicted) }} />
                    <span style={{ color: getDbColor(prediction.predicted) }}>{getDbStatus(prediction.predicted)}</span>
                  </div>
                </div>
                <button onClick={() => setPrediction(null)} className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-500 hover:text-white transition-all">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] font-bold text-slate-600 uppercase mb-2">6-Hour Forecast</p>
              <div className="flex items-end gap-1 h-14">
                {prediction.forecast.map((f, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(8, ((f.predicted - 30) / 70) * 100)}%` }} transition={{ delay: i * 0.06 }}
                      className="w-full rounded-t-sm" style={{ backgroundColor: getDbColor(f.predicted), opacity: 0.75 }}
                    />
                    <span className="text-[8px] text-slate-600">{f.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Analytics ─────────────────────────────────────────────────────────────────
const AnalyticsScreen = () => {
  const [apiStats, setApiStats] = useState<{ avg: number; max: number; min: number; hotspots: number } | null>(null);
  const [liveData, setLiveData] = useState(HOURLY_DATA);

  useEffect(() => {
    fetchNoiseData().then((d) => setApiStats(d.stats)).catch(() => setApiStats({ avg: 72, max: 88, min: 45, hotspots: 3 }));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveData((prev) => prev.map((d) => ({ ...d, level: Math.max(40, Math.min(95, d.level + (Math.random() - 0.48) * 2.5)) })));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const peakHour = liveData.reduce((a, b) => (a.level > b.level ? a : b));
  const quietHour = liveData.reduce((a, b) => (a.level < b.level ? a : b));

  const statCards = [
    { label: 'Avg Noise', value: apiStats?.avg ?? 72, suffix: ' dB', icon: Volume2, color: '#22d3ee', bg: 'rgba(34,211,238,0.08)', border: 'rgba(34,211,238,0.15)' },
    { label: 'Peak Time', value: null, display: peakHour.time, icon: TrendingUp, color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.15)' },
    { label: 'Hotspots', value: apiStats?.hotspots ?? 3, suffix: '', icon: AlertTriangle, color: '#fb923c', bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.15)' },
    { label: 'Quiet Hour', value: null, display: quietHour.time, icon: VolumeX, color: '#2dd4bf', bg: 'rgba(45,212,191,0.08)', border: 'rgba(45,212,191,0.15)' },
  ];

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-[#060a14]/60 no-scrollbar">
      <div className="max-w-6xl mx-auto space-y-7">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black tracking-tighter mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Acoustic Trends</h1>
          <p className="text-sm text-slate-500">Real-time noise analysis across all monitored zones.</p>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, i) => (
            <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              whileHover={{ y: -2, scale: 1.01 }}
              className="rounded-2xl p-5 flex flex-col gap-3 border transition-all duration-200"
              style={{ background: card.bg, borderColor: card.border }}
            >
              <card.icon className="w-4.5 h-4.5" style={{ color: card.color }} />
              <div>
                <div className="text-2xl font-black" style={{ color: card.color, fontFamily: 'Space Grotesk, sans-serif' }}>
                  {card.value !== null ? <AnimatedNumber value={card.value} suffix={card.suffix} /> : card.display}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-slate-600 font-bold mt-1">{card.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}
        >
          <div className="flex justify-between items-start mb-5">
            <div>
              <h2 className="text-lg font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Noise Over 24 Hours</h2>
              <p className="text-xs text-slate-500 mt-0.5">Live actual vs AI Forecast</p>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3 h-0.5 bg-[#22d3ee] inline-block rounded" />Actual</span>
              <span className="flex items-center gap-1.5 text-slate-500"><span className="w-3 h-0.5 bg-[#2dd4bf] inline-block rounded border-dashed" />Forecast</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={liveData}>
              <defs>
                <linearGradient id="gLevel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} domain={[40, 95]} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12, color: '#f8fafc' }} />
              <Area type="monotone" dataKey="level" stroke="#22d3ee" strokeWidth={2.5} fill="url(#gLevel)" name="Actual" dot={false} />
              <Line type="monotone" dataKey="forecast" stroke="#2dd4bf" strokeWidth={1.5} strokeDasharray="5 5" dot={false} name="Forecast" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}
          >
            <h2 className="text-lg font-bold mb-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Zone Comparison</h2>
            <p className="text-xs text-slate-500 mb-5">Average dB by district</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={ZONE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="zone" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10 }} domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12, color: '#f8fafc' }} />
                <Bar dataKey="level" radius={[6, 6, 0, 0]}>
                  {ZONE_DATA.map((entry, i) => <Cell key={i} fill={getDbColor(entry.level)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42 }}
            className="rounded-3xl border border-white/[0.05] p-6" style={{ background: 'rgba(255,255,255,0.025)' }}
          >
            <h2 className="text-lg font-bold mb-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Safety Distribution</h2>
            <p className="text-xs text-slate-500 mb-5">% of zones by risk level</p>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="55%" height={180}>
                <PieChart>
                  <Pie data={DISTRIBUTION_DATA} cx="50%" cy="50%" innerRadius={48} outerRadius={78} dataKey="value" paddingAngle={3}>
                    {DISTRIBUTION_DATA.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12, color: '#f8fafc' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {DISTRIBUTION_DATA.map((d) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                    <span className="text-slate-400 text-xs">{d.name}</span>
                    <span className="font-bold text-xs ml-auto">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
};

// ── Smart Insights ─────────────────────────────────────────────────────────────
const SmartInsightsScreen = () => {
  const insights = [
    { type: 'warning', title: 'Traffic Congestion Spike', desc: 'AI models detected a 12% spike in road traffic noise during evening rush hours. Central and East zones are most affected.', rec: 'Avoid Central zone between 5–7 PM' },
    { type: 'info', title: 'Evenings Peak Noise Period', desc: 'Noise levels peak at 88 dB between 5–7 PM daily. This pattern correlates with traffic volume and construction activity.', rec: 'Best visits: before 9 AM or after 9 PM' },
    { type: 'success', title: 'West London: Quietest Zone', desc: 'West London consistently records the lowest noise (avg 58 dB). Green spaces and low traffic density are contributing factors.', rec: 'Ideal for noise-sensitive activities' },
    { type: 'neutral', title: 'Tuesday Morning Pattern', desc: 'Neural network identified a consistent 4 dB increase every Tuesday morning, correlated with local waste management schedules.', rec: 'Plan accordingly on Tuesday mornings' },
    { type: 'warning', title: 'Piccadilly Construction Zone', desc: 'Ongoing construction near Piccadilly Circus is raising local dB levels to 82+ dB. Expected to persist for 3 more weeks.', rec: 'Use alternate routes through Covent Garden' },
    { type: 'success', title: 'Early Morning: Peak Quiet', desc: 'Between 4–6 AM, city-wide noise drops to 43–50 dB. This is the most acoustically healthy time to commute.', rec: 'Early morning exercise recommended' },
  ];

  const typeConfig: Record<string, { color: string; bg: string; border: string; icon: React.ElementType; glow: string }> = {
    warning: { color: '#f87171', bg: 'rgba(248,113,113,0.05)', border: 'rgba(248,113,113,0.2)', icon: AlertTriangle, glow: 'rgba(248,113,113,0.12)' },
    info:    { color: '#22d3ee', bg: 'rgba(34,211,238,0.05)',  border: 'rgba(34,211,238,0.2)',  icon: Activity,       glow: 'rgba(34,211,238,0.12)' },
    success: { color: '#2dd4bf', bg: 'rgba(45,212,191,0.05)',  border: 'rgba(45,212,191,0.2)',  icon: CheckCircle2,   glow: 'rgba(45,212,191,0.12)' },
    neutral: { color: '#a78bfa', bg: 'rgba(167,139,250,0.05)', border: 'rgba(167,139,250,0.2)', icon: Zap,            glow: 'rgba(167,139,250,0.12)' },
  };

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-[#060a14]/60 no-scrollbar">
      <div className="max-w-5xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black tracking-tighter mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Smart Insights</h1>
          <p className="text-sm text-slate-500">AI-powered pattern detection for your urban environment.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {insights.map((insight, i) => {
            const cfg = typeConfig[insight.type];
            const Icon = cfg.icon;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 260, damping: 22 }}
                whileHover={{ y: -3, scale: 1.01 }}
                className="p-6 rounded-3xl border flex flex-col gap-4 transition-all duration-300 cursor-default"
                style={{ background: cfg.bg, borderColor: cfg.border }}
              >
                <div className="flex justify-between items-start">
                  <div className="p-2.5 rounded-xl" style={{ backgroundColor: cfg.glow }}>
                    <Icon className="w-4.5 h-4.5" style={{ color: cfg.color }} />
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-600 bg-white/5 px-2.5 py-1 rounded-full">AI Detected</span>
                </div>
                <div>
                  <h3 className="text-base font-bold mb-1.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{insight.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{insight.desc}</p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]" style={{ color: cfg.color }}>
                  <ArrowRight className="w-3 h-3" />{insight.rec}
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
          className="p-8 rounded-[2rem] border border-white/[0.05] relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, rgba(255,30,86,0.05) 0%, rgba(255,255,255,0.02) 100%)' }}
        >
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full blur-[80px] -mr-20 -mt-20" style={{ background: 'rgba(255,30,86,0.06)' }} />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#ff1e56]/10 border border-[#ff1e56]/20 text-[10px] font-black uppercase tracking-widest text-[#ff1e56]">
                <Zap className="w-3 h-3" />Advanced Pattern Detection
              </div>
              <h2 className="text-2xl font-black tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Weekly Sonic Footprint</h2>
              <p className="text-slate-400 text-sm leading-relaxed">Neural network identified a consistent 4 dB increase every Tuesday morning, correlated with local waste management and market activity.</p>
              <div className="flex gap-3">
                {[['Confidence','94.2%','text-white'],['Impact','High','text-[#f87171]']].map(([label, val, color]) => (
                  <div key={label} className="bg-white/[0.04] border border-white/[0.06] p-4 rounded-2xl flex-1">
                    <span className="text-[10px] font-bold text-slate-600 uppercase block mb-1">{label}</span>
                    <span className={cn('text-xl font-black', color)}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-black/20 border border-white/[0.05] p-5 rounded-2xl">
              <div className="flex items-end justify-between gap-2 h-24">
                {[40,80,50,60,45,55,42].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <motion.div initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 200 }}
                      className="w-full rounded-t-lg"
                      style={{ background: i === 1 ? '#f87171' : 'rgba(255,30,86,0.35)' }}
                    />
                    <span className="text-[9px] font-bold text-slate-600">{['M','T','W','T','F','S','S'][i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
};

// ── Recording ─────────────────────────────────────────────────────────────────
const RecordingScreen = ({ onFinish }: { onFinish: () => void }) => {
  const { user } = useApp();
  const [db, setDb] = useState<number>(0);
  const [isListening, setIsListening] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [peak, setPeak] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [saved, setSaved] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const startMic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      setIsListening(true);
      const update = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const scaled = Math.min(110, Math.max(20, 20 + avg * 0.7));
        setDb(Math.round(scaled * 10) / 10);
        setPeak((p) => Math.max(p, Math.round(scaled * 10) / 10));
        setHistory((h) => [...h.slice(-19), Math.round(scaled)]);
        animFrameRef.current = requestAnimationFrame(update);
      };
      update();
    } catch { setPermissionDenied(true); }
  }, []);

  const stopMic = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    audioContextRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setIsListening(false);
  }, []);

  useEffect(() => { startMic(); return () => stopMic(); }, [startMic, stopMic]);

  const handleSave = async () => {
    try {
      const saveReading = async (lat: number, lng: number) => {
        await recordNoise(lat, lng, Math.round(db), user?.username);
      };
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => saveReading(pos.coords.latitude, pos.coords.longitude),
          () => saveReading(51.505, -0.09)
        );
      } else { await saveReading(51.505, -0.09); }
      setSaved(true);
      setTimeout(() => onFinish(), 1500);
    } catch { onFinish(); }
  };

  const dbColor = getDbColor(db);
  const isSafe = db <= 65;

  return (
    <section className="flex-1 overflow-y-auto flex flex-col items-center justify-center p-6 bg-[#060a14]/70 relative no-scrollbar">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/3 w-80 h-80 rounded-full blur-[100px]" style={{ background: `${dbColor}08` }} />
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 rounded-full blur-[100px]" style={{ background: `${dbColor}06` }} />
      </div>

      <div className="z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col items-center space-y-6">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center">
            {/* Outer ring pulse */}
            {isListening && (
              <motion.div className="absolute inset-0 rounded-full" animate={{ scale: [1, 1.12, 1], opacity: [0.15, 0, 0.15] }} transition={{ duration: 2, repeat: Infinity }}
                style={{ backgroundColor: dbColor }}
              />
            )}
            <div className="absolute inset-3 rounded-full border-2 border-dashed border-white/8 animate-[spin_25s_linear_infinite]" />
            <div className="relative w-full h-full rounded-full border-[10px] flex flex-col items-center justify-center shadow-2xl overflow-hidden"
              style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'linear-gradient(135deg,#0e1623,#060a14)' }}
            >
              {/* Waveform bars */}
              <div className="absolute inset-0 flex items-center justify-center gap-0.5 px-5 opacity-25">
                {history.length > 0
                  ? history.map((h, i) => <motion.div key={i} animate={{ height: `${Math.max(4, (h / 110) * 100)}%` }} transition={{ duration: 0.1 }} className="flex-1 rounded-full" style={{ backgroundColor: getDbColor(h) }} />)
                  : Array.from({ length: 20 }).map((_, i) => <motion.div key={i} animate={{ height: ['15%', '55%', '15%'] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.06 }} className="flex-1 rounded-full bg-[#ff1e56]" />)
                }
              </div>
              <div className="text-center z-10 space-y-1.5">
                <div className="text-[10px] font-bold tracking-[0.2em] uppercase" style={{ color: isListening ? dbColor : '#475569' }}>{isListening ? 'Live Monitoring' : 'Mic Off'}</div>
                <motion.div className="text-7xl md:text-8xl font-black tracking-tighter leading-none" style={{ color: isListening ? dbColor : '#334155', fontFamily: 'Space Grotesk, sans-serif' }}
                  key={Math.round(db / 5)}
                  animate={{ scale: [1.04, 1] }}
                  transition={{ duration: 0.1 }}
                >
                  {isListening ? db.toFixed(0) : '--'}
                </motion.div>
                <div className="text-sm font-medium text-slate-500">decibels (dB)</div>
                <AnimatePresence mode="wait">
                  <motion.div key={isSafe ? 'safe' : 'danger'} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border"
                    style={{ background: `${dbColor}18`, borderColor: `${dbColor}35`, color: dbColor }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: dbColor }} />
                    {isListening ? (isSafe ? 'Safe Noise Level' : 'Health Risk') : 'Waiting...'}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {permissionDenied && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-5 py-3 rounded-2xl text-center max-w-xs">
              Microphone access denied. Allow mic access in your browser and refresh.
            </div>
          )}

          <motion.button onClick={isListening ? stopMic : startMic} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}
            className={cn('flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm border transition-all',
              isListening ? 'bg-[#f87171]/10 text-[#f87171] border-[#f87171]/25 hover:bg-[#f87171]/20' : 'bg-[#ff1e56]/10 text-[#ff1e56] border-[#ff1e56]/25 hover:bg-[#ff1e56]/20'
            )}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {isListening ? 'Stop' : 'Start'} Microphone
          </motion.button>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <AnimatePresence>
            {db > 65 && isListening && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                className="rounded-2xl p-4 border-l-4 border-[#f87171] flex items-start gap-3"
                style={{ background: 'rgba(248,113,113,0.06)', borderColor: '#f87171' }}
              >
                <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#f87171] text-xs">65 dB Limit Exceeded</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">Prolonged exposure above 65 dB is linked to sleep disruption and long-term hypertension. Move to a quieter area.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Current', value: isListening ? `${db.toFixed(1)} dB` : '—', color: dbColor },
              { label: 'Peak', value: peak > 0 ? `${peak.toFixed(1)} dB` : '—', color: getDbColor(peak) },
            ].map((s) => (
              <div key={s.label} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4">
                <span className="text-[10px] font-bold text-slate-600 uppercase block mb-1">{s.label}</span>
                <span className="text-xl font-black" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>{s.value}</span>
              </div>
            ))}
          </div>

          <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4 space-y-2">
            <p className="text-[10px] font-bold text-slate-600 uppercase mb-3">Noise Reference</p>
            {[
              { range: '< 55 dB', label: 'Safe', color: '#2dd4bf' },
              { range: '55–65 dB', label: 'Moderate', color: '#facc15' },
              { range: '65–75 dB', label: 'Elevated', color: '#fb923c' },
              { range: '75+ dB', label: 'Dangerous', color: '#f87171' },
            ].map((g) => (
              <div key={g.range} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                <span className="text-slate-600 w-20 shrink-0">{g.range}</span>
                <span className="text-slate-400">{g.label}</span>
              </div>
            ))}
          </div>

          {user && <p className="text-xs text-slate-600 text-center">Recording as <span className="text-[#ff1e56] font-bold">{user.username}</span></p>}

          <div className="flex flex-col gap-2.5">
            {saved
              ? <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/25 text-[#2dd4bf] font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4" />Saved & Pinned to Map
                </motion.div>
              : <motion.button onClick={handleSave} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className="w-full bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-[#ff1e56]/20 flex items-center justify-center gap-2 text-sm"
                >
                  <Save className="w-4 h-4" />Save & Pin to Map
                </motion.button>
            }
            <motion.button onClick={onFinish} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
              className="w-full bg-white/[0.03] border border-white/[0.08] text-slate-400 hover:text-white font-bold py-3.5 rounded-2xl transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <Trash2 className="w-4 h-4" />Discard
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
};

// ── Quiet Route Planner ───────────────────────────────────────────────────────
const QuietRoutePlannerScreen = () => {
  const ROUTES = [
    {
      name: 'Victoria Embankment Route',
      from: 'Waterloo Station',
      to: 'Blackfriars',
      avgDb: 54,
      distance: '1.2 km',
      time: '15 min',
      savings: '22 dB quieter than A-road',
      highlights: ['Riverside path', 'No traffic', 'Open air'],
      color: '#2dd4bf',
      status: 'Quiet',
    },
    {
      name: 'Hyde Park Diagonal',
      from: 'Marble Arch',
      to: 'Knightsbridge',
      avgDb: 48,
      distance: '1.8 km',
      time: '22 min',
      savings: '34 dB quieter than Bayswater Rd',
      highlights: ['Park path', 'Green canopy', 'Minimal traffic'],
      color: '#2dd4bf',
      status: 'Very Quiet',
    },
    {
      name: 'Barbican Arts Quarter',
      from: 'Moorgate',
      to: 'St Paul\'s',
      avgDb: 62,
      distance: '0.9 km',
      time: '11 min',
      savings: '16 dB quieter than Cheapside',
      highlights: ['Pedestrian zone', 'Arts district', 'Calm streets'],
      color: '#facc15',
      status: 'Moderate',
    },
    {
      name: 'Regent\'s Canal Towpath',
      from: 'King\'s Cross',
      to: 'Angel',
      avgDb: 51,
      distance: '2.1 km',
      time: '26 min',
      savings: '28 dB quieter than City Road',
      highlights: ['Canalside path', 'Wildlife', 'No vehicles'],
      color: '#2dd4bf',
      status: 'Quiet',
    },
  ];

  const ALERTS = [
    { zone: 'Oxford Circus', db: 88, msg: 'Peak noise detected — avoid between 12–2 PM', color: '#f87171', time: '5 min ago' },
    { zone: 'London Bridge', db: 82, msg: 'Construction site adding 15 dB above baseline', color: '#fb923c', time: '12 min ago' },
    { zone: 'Canary Wharf', db: 79, msg: 'Evening rush building — elevated noise expected', color: '#fb923c', time: '20 min ago' },
    { zone: 'Soho', db: 74, msg: 'Street event: temporary noise increase until 8 PM', color: '#facc15', time: '35 min ago' },
  ];

  const AI_SUGGESTIONS = [
    { icon: Clock, tip: 'Visit Oxford Street before 9 AM', reason: 'Noise drops 32% compared to midday', color: '#2dd4bf' },
    { icon: Route, tip: 'Avoid Euston Road 5–7 PM', reason: 'Peak congestion raises noise to 87 dB', color: '#f87171' },
    { icon: TreePine, tip: 'Use Hyde Park diagonal today', reason: 'Wind speeds low — acoustically ideal', color: '#2dd4bf' },
    { icon: Navigation2, tip: 'Canary Wharf quietest after 9 PM', reason: 'Office workers gone, 40 dB avg tonight', color: '#22d3ee' },
  ];

  return (
    <main className="flex-1 overflow-y-auto bg-[#060a14]/60 p-6 lg:p-8 no-scrollbar">
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="inline-flex items-center gap-2 bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 px-3 py-1.5 rounded-full">
              <Route className="w-3 h-3 text-[#2dd4bf]" />
              <span className="text-[9px] font-black uppercase tracking-widest text-[#2dd4bf]">Quiet Route Planner</span>
            </div>
          </div>
          <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Find Your <span style={{ background: 'linear-gradient(135deg,#2dd4bf,#22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Quiet Path</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">AI-recommended acoustic routes for your daily commute</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Recommended Quiet Routes</h2>
            {ROUTES.map((route, i) => (
              <motion.div key={route.name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                whileHover={{ x: 3 }}
                className="rounded-2xl border p-5 cursor-pointer transition-all hover:border-white/[0.15]"
                style={{ background: `${route.color}06`, borderColor: `${route.color}20` }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-white">{route.name}</span>
                      <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full" style={{ background: `${route.color}20`, color: route.color }}>{route.status}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <Navigation2 className="w-3 h-3" />
                      <span>{route.from}</span>
                      <ChevronRight className="w-3 h-3" />
                      <span>{route.to}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black" style={{ color: route.color, fontFamily: 'Space Grotesk, sans-serif' }}>{route.avgDb}<span className="text-xs ml-0.5">dB</span></div>
                    <div className="text-[9px] text-slate-600">avg noise</div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-[10px] text-slate-500 mb-3">
                  <span className="flex items-center gap-1"><Route className="w-3 h-3" />{route.distance}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{route.time} walk</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {route.highlights.map(h => (
                    <span key={h} className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/[0.05] text-slate-500 border border-white/[0.06]">{h}</span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold" style={{ color: route.color }}>
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>{route.savings}</span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Live Zone Alerts</h2>
              <div className="space-y-3">
                {ALERTS.map((alert, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                    className="rounded-xl border p-3.5" style={{ background: `${alert.color}06`, borderColor: `${alert.color}25` }}
                  >
                    <div className="flex items-start gap-2.5">
                      <BellRing className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: alert.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-white">{alert.zone}</span>
                          <span className="text-[9px] font-black" style={{ color: alert.color }}>{alert.db} dB</span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed">{alert.msg}</p>
                        <p className="text-[9px] text-slate-700 mt-1">{alert.time}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">AI Suggestions</h2>
              <div className="rounded-2xl border border-white/[0.05] p-4 space-y-3" style={{ background: 'rgba(255,255,255,0.02)' }}>
                {AI_SUGGESTIONS.map((s, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }}
                    className="flex items-start gap-3"
                  >
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${s.color}18` }}>
                      <s.icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{s.tip}</p>
                      <p className="text-[10px] text-slate-600 mt-0.5 leading-relaxed">{s.reason}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

// ── User Mode Sub-Nav ─────────────────────────────────────────────────────────
const UserModeSubNav = ({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) => {
  const { platformMode } = useApp();
  if (platformMode !== 'user') return null;

  const tabs: { id: Screen; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'live-map', label: 'Live Map', icon: Map, badge: 'Live' },
    { id: 'quiet-routes', label: 'Alerts & Routes', icon: Route },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'insights', label: 'Insights', icon: Heart },
  ];

  if (screen === 'home' || screen === 'recording' || screen === 'profile' || screen === 'settings') return null;

  return (
    <div className="fixed top-[52px] left-0 right-0 z-40 border-b border-white/[0.05] lg:hidden" style={{ background: 'rgba(10,15,28,0.97)', backdropFilter: 'blur(20px)' }}>
      <div className="flex items-center gap-1 px-4 py-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const active = screen === tab.id;
          return (
            <motion.button
              key={tab.id}
              onClick={() => setScreen(tab.id)}
              whileTap={{ scale: 0.96 }}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border shrink-0',
                active
                  ? 'bg-[#ff1e56]/15 border-[#ff1e56]/35 text-white'
                  : 'bg-transparent border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'
              )}
            >
              <tab.icon className="w-3.5 h-3.5" style={{ color: active ? '#ff1e56' : undefined }} />
              {tab.label}
              {tab.badge && <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#2dd4bf]/15 text-[#2dd4bf]">{tab.badge}</span>}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

// ── Demo Start Overlay ────────────────────────────────────────────────────────
const DemoStartOverlay = ({ visible }: { visible: boolean }) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[300] flex flex-col items-center justify-center"
        style={{ background: 'rgba(6,10,20,0.95)', backdropFilter: 'blur(32px)' }}
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="flex flex-col items-center gap-6"
        >
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.35, 1], opacity: [0.4, 0, 0.4] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="absolute inset-0 rounded-full bg-[#facc15]/30"
            />
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#facc15] to-[#fb923c] flex items-center justify-center shadow-2xl shadow-[#facc15]/40 relative z-10">
              <Play className="w-9 h-9 text-white ml-1" />
            </div>
          </div>
          <div className="text-center">
            <motion.p
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="text-[11px] font-black uppercase tracking-[0.4em] text-[#facc15] mb-3"
            >Initialising Demo</motion.p>
            <h2 className="text-4xl font-black tracking-tight text-white" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Demo Mode</h2>
            <p className="text-slate-500 text-sm mt-2">Loading London acoustic data…</p>
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                animate={{ scale: [1, 1.4, 1], backgroundColor: ['rgba(250,204,21,0.3)', 'rgba(250,204,21,1)', 'rgba(250,204,21,0.3)'] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                className="w-2 h-2 rounded-full bg-[#facc15]/30"
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

// ── Demo Floating Alerts ──────────────────────────────────────────────────────
const DemoFloatingAlerts = ({ screen }: { screen: Screen }) => {
  const { isDemoRunning } = useApp();
  const [visibleAlerts, setVisibleAlerts] = useState<number[]>([]);

  const alerts = [
    { id: 0, zone: 'Oxford Circus', db: 89, msg: '🔴 Critical noise threshold exceeded', color: '#f87171', delay: 800 },
    { id: 1, zone: 'London Bridge', db: 82, msg: '🟠 Construction +15 dB above baseline', color: '#fb923c', delay: 2200 },
    { id: 2, zone: 'Canary Wharf', db: 79, msg: '🟡 Evening rush building — AI alert', color: '#facc15', delay: 3800 },
    { id: 3, zone: 'Hyde Park', db: 48, msg: '🟢 Quiet zone confirmed — safe route', color: '#2dd4bf', delay: 5200 },
  ];

  useEffect(() => {
    if (!isDemoRunning || screen !== 'live-map') { setVisibleAlerts([]); return; }
    setVisibleAlerts([]);
    const timers = alerts.map((a) => setTimeout(() => setVisibleAlerts((prev) => [...prev, a.id]), a.delay));
    return () => timers.forEach(clearTimeout);
  }, [isDemoRunning, screen]);

  if (!isDemoRunning || screen !== 'live-map') return null;

  return (
    <div className="fixed top-24 right-4 z-[150] w-72 space-y-2 pointer-events-none">
      <AnimatePresence>
        {alerts.filter((a) => visibleAlerts.includes(a.id)).map((alert) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: 40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="rounded-2xl border p-3.5 backdrop-blur-xl shadow-2xl"
            style={{ background: `rgba(6,10,20,0.97)`, borderColor: `${alert.color}35` }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse shrink-0" style={{ background: alert.color }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-xs font-black text-white truncate">{alert.zone}</span>
                  <span className="text-[10px] font-black shrink-0" style={{ color: alert.color }}>{alert.db} dB</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">{alert.msg}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ── Demo Prediction Banner ────────────────────────────────────────────────────
const DemoPredictionBanner = ({ screen }: { screen: Screen }) => {
  const { isDemoRunning } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!isDemoRunning || screen !== 'live-map') { setShow(false); return; }
    const t = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(t);
  }, [isDemoRunning, screen]);

  if (!show) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-[130px] left-1/2 -translate-x-1/2 z-[150] pointer-events-none"
        >
          <div className="flex items-center gap-3 bg-[#060a14]/97 border border-[#22d3ee]/30 backdrop-blur-xl px-5 py-2.5 rounded-full shadow-2xl">
            <Zap className="w-3.5 h-3.5 text-[#22d3ee] animate-pulse" />
            <span className="text-[11px] font-black text-white uppercase tracking-wide">AI Prediction Active</span>
            <span className="text-[11px] font-bold text-[#22d3ee]">78 dB forecast at 18:00</span>
            <div className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf] animate-pulse" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ── Demo Overlay ──────────────────────────────────────────────────────────────
const DemoOverlay = () => {
  const { isDemoRunning } = useApp();

  // Steps aligned with actual navigation: live-map(0s) → analytics(3.5s) → intel city(7s) → intel policy(10.5s) → quiet-routes(13.5s) → done(15.5s)
  const steps: { time: number; label: string; screen: string; color: string }[] = [
    { time: 0,     label: 'Live Heatmap active — 50 acoustic sensors across London', screen: 'Live Map', color: '#ff1e56' },
    { time: 3500,  label: 'Acoustic Trends — 24-hour city noise analysis loaded', screen: 'Analytics', color: '#fb923c' },
    { time: 7000,  label: 'City Intelligence — B2B command dashboard', screen: 'City Intelligence', color: '#22d3ee' },
    { time: 10500, label: 'Policy Insights — AI-generated priority recommendations', screen: 'Policy Insights', color: '#a78bfa' },
    { time: 13500, label: 'Quiet Routes — AI-recommended paths across London', screen: 'Quiet Routes', color: '#2dd4bf' },
    { time: 15500, label: 'Demo complete! Every section is now accessible.', screen: 'Done', color: '#facc15' },
  ];

  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isDemoRunning) { setStep(0); return; }
    setStep(0);
    const timers = steps.map((s, i) => setTimeout(() => setStep(i), s.time + 100));
    return () => timers.forEach(clearTimeout);
  }, [isDemoRunning]);

  return (
    <AnimatePresence>
      {isDemoRunning && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-full max-w-lg px-4"
        >
          <div className="rounded-2xl border p-5 shadow-2xl"
            style={{ background: 'rgba(6,10,20,0.97)', backdropFilter: 'blur(28px)', borderColor: steps[step]?.color + '40' }}
          >
            {/* Header row */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ backgroundColor: steps[step]?.color }} />
                <span className="text-xs font-black uppercase tracking-widest" style={{ color: steps[step]?.color }}>Demo Running</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full border" style={{ color: steps[step]?.color, borderColor: steps[step]?.color + '40', background: steps[step]?.color + '12' }}>
                  {steps[step]?.screen}
                </span>
                <span className="text-[10px] text-slate-600">{step + 1}/{steps.length}</span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-white/[0.05] rounded-full h-1.5 mb-4 overflow-hidden">
              <motion.div className="h-full rounded-full"
                animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                style={{ background: `linear-gradient(90deg, ${steps[step]?.color}cc, ${steps[step]?.color})` }}
              />
            </div>

            {/* Step description */}
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}>
                <p className="text-sm text-slate-300 leading-relaxed">{steps[step]?.label}</p>
              </motion.div>
            </AnimatePresence>

            {/* Step dots */}
            <div className="flex items-center gap-1.5 mt-4">
              {steps.map((s, i) => (
                <div key={i} className="h-1 rounded-full transition-all duration-300"
                  style={{ width: i === step ? 20 : 6, backgroundColor: i <= step ? s.color : 'rgba(255,255,255,0.1)' }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ── Home ──────────────────────────────────────────────────────────────────────
const HomeScreen = ({ setScreen, runDemo }: { setScreen: (s: Screen) => void; runDemo: () => void }) => {
  const { user, setPlatformMode, isDemoRunning } = useApp();
  const [stats, setStats] = useState({ avg: 72, hotspots: 3, totalReadings: 8 });

  useEffect(() => {
    fetchNoiseData().then((d) => setStats({ avg: d.stats.avg, hotspots: d.stats.hotspots, totalReadings: d.count })).catch(() => {});
  }, []);

  const cards = [
    { icon: Activity, label: 'Live Data', desc: 'Sensor network feeds data every 30 seconds', color: '#2dd4bf', bg: 'rgba(45,212,191,0.07)', border: 'rgba(45,212,191,0.14)' },
    { icon: Zap, label: 'AI Prediction', desc: '98.2% accuracy model predicting 6 hours ahead', color: '#ff1e56', bg: 'rgba(255,30,86,0.07)', border: 'rgba(255,30,86,0.14)' },
    { icon: Navigation2, label: '1.2k nodes/sec', desc: 'Distributed acoustic intelligence network', color: '#22d3ee', bg: 'rgba(34,211,238,0.07)', border: 'rgba(34,211,238,0.14)' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#060a14] relative no-scrollbar">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/3 w-[600px] h-[600px] rounded-full blur-[160px]" style={{ background: 'rgba(255,30,86,0.055)' }} />
        <div className="absolute bottom-0 right-1/3 w-[500px] h-[500px] rounded-full blur-[140px]" style={{ background: 'rgba(45,212,191,0.045)' }} />
      </div>

      <div className="max-w-6xl mx-auto px-6 py-16 space-y-16 relative z-10">
        {/* Mode switch cards */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div whileHover={{ y: -3, scale: 1.01 }} onClick={() => setPlatformMode('user')}
            className="rounded-2xl border border-[#ff1e56]/20 p-5 cursor-pointer transition-all hover:border-[#ff1e56]/40 flex items-start gap-4"
            style={{ background: 'rgba(255,30,86,0.06)' }}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff1e56] to-[#ff506b] flex items-center justify-center shrink-0 shadow-lg shadow-[#ff1e56]/25">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-black text-white">User Mode</span>
                <span className="text-[9px] bg-[#ff1e56]/20 text-[#ff1e56] px-2 py-0.5 rounded-full font-bold uppercase">B2C</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">Live heatmap · Quiet routes · AI suggestions · Personal noise tracking</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-600 shrink-0 mt-1" />
          </motion.div>

          <motion.div whileHover={{ y: -3, scale: 1.01 }} onClick={() => setPlatformMode('intelligence')}
            className="rounded-2xl border border-[#22d3ee]/20 p-5 cursor-pointer transition-all hover:border-[#22d3ee]/40 flex items-start gap-4"
            style={{ background: 'rgba(34,211,238,0.06)' }}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#22d3ee] to-[#2dd4bf] flex items-center justify-center shrink-0 shadow-lg shadow-[#22d3ee]/25">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-black text-white">Intelligence Mode</span>
                <span className="text-[9px] bg-[#22d3ee]/20 text-[#22d3ee] px-2 py-0.5 rounded-full font-bold uppercase">B2B</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">City analytics · Policy insights · Builder assessment · Traffic analysis</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-600 shrink-0 mt-1" />
          </motion.div>
        </motion.div>

        {/* Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center min-h-[60vh]">
          <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}>
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="inline-flex items-center gap-2 bg-[#ff1e56]/10 border border-[#ff1e56]/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-[#ff1e56] mb-7"
            >
              <Radio className="w-2.5 h-2.5 animate-pulse" />
              {user ? `Welcome back, ${user.username}` : 'Live Data Updating Now'}
            </motion.div>

            <h1 className="text-7xl md:text-8xl font-black tracking-tighter mb-5 leading-[0.88]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Live.<br />
              <span className="relative inline-block">
                <span style={{ background: 'linear-gradient(135deg,#ff1e56,#ff506b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Predictive.</span>
                <span className="absolute inset-0 blur-2xl opacity-30" style={{ background: 'linear-gradient(135deg,#ff1e56,#ff506b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Predictive.</span>
              </span><br />
              Scalable.
            </h1>

            <p className="text-sm font-bold text-slate-500 uppercase tracking-[0.35em] mb-5">"Predicting noise before you hear it."</p>
            <p className="text-base text-slate-400 leading-relaxed mb-8 max-w-md">NoiseMap is a real-time urban acoustic intelligence platform — serving individuals and cities alike with predictive AI, live heatmaps, and actionable noise data.</p>

            <div className="flex flex-wrap gap-3 mb-10">
              <motion.button onClick={() => setScreen('live-map')} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="bg-gradient-to-r from-[#ff1e56] to-[#ff506b] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-xl shadow-[#ff1e56]/20 flex items-center gap-2"
              >
                <Map className="w-4 h-4" />Open Live Map
              </motion.button>
              <motion.button onClick={() => setScreen('quiet-routes')} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="bg-white/[0.05] border border-white/[0.08] text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-white/[0.08] transition-all flex items-center gap-2"
              >
                <Route className="w-4 h-4" />Quiet Routes
              </motion.button>
              <motion.button
                onClick={runDemo}
                disabled={isDemoRunning}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className={cn('flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border transition-all',
                  isDemoRunning
                    ? 'bg-[#ff1e56]/10 border-[#ff1e56]/30 text-[#ff1e56]'
                    : 'bg-[#facc15]/10 border-[#facc15]/25 text-[#facc15] hover:bg-[#facc15]/15'
                )}
              >
                {isDemoRunning ? <><div className="w-2 h-2 rounded-full bg-[#ff1e56] animate-pulse" />Demo Running</> : <><Play className="w-4 h-4" />Run Full Demo</>}
              </motion.button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { value: stats.totalReadings, suffix: '', label: 'Live Readings', color: '#ff1e56' },
                { value: stats.avg, suffix: ' dB', label: 'City Average', color: '#2dd4bf' },
                { value: stats.hotspots, suffix: '', label: 'Hotspots', color: '#f87171' },
              ].map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.08 }} whileHover={{ scale: 1.03, y: -2 }}
                  className="bg-white/[0.03] border border-white/[0.06] p-4 rounded-2xl text-center cursor-default hover:border-white/[0.12] transition-all"
                >
                  <div className="text-2xl font-black mb-1" style={{ color: s.color, fontFamily: 'Space Grotesk, sans-serif' }}>
                    <AnimatedNumber value={s.value} suffix={s.suffix} />
                  </div>
                  <div className="text-[9px] uppercase tracking-widest text-slate-600 font-bold">{s.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }}
            className="rounded-[2.5rem] border border-white/[0.07] p-10 relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg,rgba(255,255,255,0.04) 0%,rgba(255,255,255,0.01) 100%)', boxShadow: '0 40px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)' }}
          >
            <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full blur-3xl" style={{ background: 'rgba(255,30,86,0.07)' }} />
            <h3 className="text-xl font-bold mb-8" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Built for everyone</h3>
            <ul className="space-y-6">
              {[
                { title: 'Daily Commuters', desc: 'Find quietest routes and protect your hearing during peak hours.', color: '#ff1e56', icon: User },
                { title: 'City Planners & Gov', desc: 'Data-driven insights for acoustic barriers, traffic regulation, and compliance.', color: '#22d3ee', icon: Building2 },
                { title: 'Developers & Builders', desc: 'Instant noise score and suitability assessment for any London location.', color: '#2dd4bf', icon: Shield },
                { title: 'Health-Conscious Citizens', desc: 'Monitor exposure and understand long-term health impacts of urban noise.', color: '#a78bfa', icon: Activity },
              ].map((item, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.08 }} className="flex items-start gap-4 group">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:rotate-6" style={{ background: `${item.color}18` }}>
                    <item.icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <div>
                    <p className="font-bold text-white mb-0.5 text-sm">{item.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* Feature cards */}
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cards.map((c) => (
            <motion.div key={c.label} whileHover={{ y: -3, scale: 1.01 }} transition={{ type: 'spring', stiffness: 300 }}
              className="rounded-2xl border p-5 flex gap-4 cursor-default"
              style={{ background: c.bg, borderColor: c.border }}
            >
              <div className="p-2.5 rounded-xl bg-white/[0.05] h-fit">
                <c.icon className="w-4 h-4" style={{ color: c.color }} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: c.color }} />
                  <h4 className="text-xs font-bold" style={{ color: c.color }}>{c.label}</h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{c.desc}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

// ── Shell ─────────────────────────────────────────────────────────────────────
function AppShell() {
  const { user, platformMode, setPlatformMode, setIsDemoRunning, setIntelTab, isDemoRunning, intelTab } = useApp();
  const [screen, setScreen] = useState<Screen>('home');
  const [demoStarting, setDemoStarting] = useState(false);
  const isIntel = platformMode === 'intelligence';

  const runDemo = useCallback(() => {
    if (isDemoRunning || demoStarting) return;
    setDemoStarting(true);
    setTimeout(() => {
      setDemoStarting(false);
      setIsDemoRunning(true);
      setPlatformMode('user');
      setScreen('live-map');
      const t1 = setTimeout(() => setScreen('analytics'), 3500);
      const t2 = setTimeout(() => { setPlatformMode('intelligence'); setIntelTab('city'); }, 7000);
      const t3 = setTimeout(() => setIntelTab('policy'), 10500);
      const t4 = setTimeout(() => { setPlatformMode('user'); setScreen('quiet-routes'); }, 13500);
      const t5 = setTimeout(() => { setIsDemoRunning(false); setScreen('live-map'); }, 16000);
      return () => [t1, t2, t3, t4, t5].forEach(clearTimeout);
    }, 2000);
  }, [isDemoRunning, demoStarting, setIsDemoRunning, setPlatformMode, setIntelTab]);

  if (!user) return <AuthScreen />;

  const hasSubNav = platformMode === 'user' && !['home', 'recording', 'profile', 'settings'].includes(screen);
  const contentPaddingTop = hasSubNav ? 'pt-[100px] lg:pt-[60px]' : 'pt-[60px]';

  return (
    <div className="bg-[#060a14] text-white selection:bg-[#ff1e56]/30 min-h-screen flex flex-col overflow-hidden">
      <Header onStartRecording={() => setScreen('recording')} screen={screen} setScreen={setScreen} runDemo={runDemo} />
      <UserModeSubNav screen={screen} setScreen={setScreen} />
      <div className={`flex flex-1 ${contentPaddingTop} overflow-hidden h-screen`}>
        <Sidebar currentScreen={screen} setScreen={setScreen} />
        <AnimatePresence mode="wait">
          <motion.div key={isIntel ? 'intelligence' : screen}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            className="flex-1 flex overflow-hidden"
          >
            {isIntel ? (
              <IntelligenceDashboard />
            ) : (
              <>
                {screen === 'home' && <HomeScreen setScreen={setScreen} runDemo={runDemo} />}
                {screen === 'live-map' && <LiveMapScreen />}
                {screen === 'quiet-routes' && <QuietRoutePlannerScreen />}
                {screen === 'analytics' && <AnalyticsScreen />}
                {screen === 'insights' && <SmartInsightsScreen />}
                {screen === 'recording' && <RecordingScreen onFinish={() => setScreen('live-map')} />}
                {screen === 'profile' && <ProfileScreen />}
                {screen === 'settings' && <SettingsScreen />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <Chatbot />
      <DemoOverlay />
      <DemoStartOverlay visible={demoStarting} />
      <DemoFloatingAlerts screen={screen} />
      <DemoPredictionBanner screen={screen} />

      {/* Mobile nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-white/[0.06] z-50" style={{ background: 'rgba(6,10,20,0.97)', backdropFilter: 'blur(20px)' }}>
        {isIntel ? (
          <div className="flex items-center justify-around px-2 py-3">
            <button onClick={() => { setPlatformMode('user'); setScreen('home'); }}
              className="flex flex-col items-center gap-1 text-slate-600 hover:text-[#ff1e56] transition-colors px-2"
            >
              <User className="w-4.5 h-4.5" />
              <span className="text-[8px] font-bold uppercase">User</span>
            </button>
            {([['city', BarChart3, 'City'], ['policy', Shield, 'Policy'], ['builder', Building2, 'Build'], ['traffic', Navigation2, 'Traffic']] as [IntelTab, React.ElementType, string][]).map(([t, Icon, label]) => (
              <button key={t} onClick={() => setIntelTab(t)}
                className={cn('flex flex-col items-center gap-1 transition-colors px-2', intelTab === t ? 'text-[#22d3ee]' : 'text-slate-600 hover:text-[#22d3ee]')}
              >
                <Icon className="w-4.5 h-4.5" />
                <span className="text-[8px] font-bold uppercase">{label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-around px-2 py-3">
            {([['home', Home, 'Home'], ['live-map', Map, 'Map'], ['analytics', BarChart3, 'Stats'], ['quiet-routes', Route, 'Routes']] as [Screen, React.ElementType, string][]).map(([s, Icon, label]) => (
              <button key={s} onClick={() => setScreen(s as Screen)}
                className={cn('flex flex-col items-center gap-1 transition-colors px-2', screen === s ? 'text-[#ff1e56]' : 'text-slate-600 hover:text-slate-400')}
              >
                <Icon className="w-4.5 h-4.5" />
                <span className="text-[8px] font-bold uppercase">{label}</span>
              </button>
            ))}
            <button onClick={() => setPlatformMode('intelligence')}
              className="flex flex-col items-center gap-1 text-slate-600 hover:text-[#22d3ee] transition-colors px-2"
            >
              <Building2 className="w-4.5 h-4.5" />
              <span className="text-[8px] font-bold uppercase">B2B</span>
            </button>
            <button
              onClick={runDemo}
              disabled={isDemoRunning || demoStarting}
              className={cn('flex flex-col items-center gap-1 transition-colors px-2', isDemoRunning || demoStarting ? 'text-[#facc15]' : 'text-slate-600 hover:text-[#facc15]')}
            >
              {isDemoRunning || demoStarting ? <Activity className="w-4.5 h-4.5 animate-pulse" /> : <Play className="w-4.5 h-4.5" />}
              <span className="text-[8px] font-bold uppercase">{isDemoRunning ? 'Live' : 'Demo'}</span>
            </button>
          </div>
        )}
      </nav>
    </div>
  );
}

export default function App() {
  return <AppProvider><AppShell /></AppProvider>;
}
