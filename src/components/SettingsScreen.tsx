import React from 'react';
import { motion } from 'motion/react';
import { Bell, Moon, Sun, MapPin, RefreshCw, Shield, LogOut, AlertTriangle, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  color?: string;
}

function Toggle({ checked, onChange, color = '#ff1e56' }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn('relative inline-flex w-11 h-6 rounded-full transition-all duration-300 focus:outline-none shrink-0')}
      style={{ backgroundColor: checked ? color : 'rgba(255,255,255,0.08)' }}
    >
      <motion.div
        animate={{ x: checked ? 20 : 2 }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg shadow-black/30"
      />
    </button>
  );
}

export default function SettingsScreen() {
  const { settings, updateSettings, theme, setTheme, logout } = useApp();

  const sections = [
    {
      title: 'Appearance',
      items: [
        {
          icon: theme === 'dark' ? Moon : Sun,
          label: 'Dark Mode',
          desc: 'Use dark theme throughout the app',
          color: '#22d3ee',
          control: (
            <Toggle checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} color="#22d3ee" />
          ),
        },
      ],
    },
    {
      title: 'Notifications',
      items: [
        {
          icon: Bell,
          label: 'Push Notifications',
          desc: 'Alerts when noise exceeds threshold',
          color: '#ff1e56',
          control: (
            <Toggle checked={settings.notifications} onChange={(v) => updateSettings({ notifications: v })} />
          ),
        },
      ],
    },
    {
      title: 'Map & Data',
      items: [
        {
          icon: RefreshCw,
          label: 'Auto Refresh Data',
          desc: 'Update sensor data every 8 seconds',
          color: '#2dd4bf',
          control: (
            <Toggle checked={settings.autoRefresh} onChange={(v) => updateSettings({ autoRefresh: v })} color="#2dd4bf" />
          ),
        },
        {
          icon: MapPin,
          label: 'Location Tracking',
          desc: 'Allow location for recording precision',
          color: '#a78bfa',
          control: (
            <Toggle checked={settings.locationPermission} onChange={(v) => updateSettings({ locationPermission: v })} color="#a78bfa" />
          ),
        },
      ],
    },
    {
      title: 'Alerts',
      items: [
        {
          icon: AlertTriangle,
          label: 'Alert Threshold',
          desc: `Warn when noise exceeds ${settings.alertThreshold} dB`,
          color: '#fb923c',
          control: null,
          slider: true,
        },
      ],
    },
    {
      title: 'Privacy & Account',
      items: [
        {
          icon: Shield,
          label: 'Data Privacy',
          desc: 'Manage your recording data and permissions',
          color: '#2dd4bf',
          control: <ChevronRight className="w-4 h-4 text-slate-600" />,
        },
      ],
    },
  ];

  return (
    <main className="flex-1 overflow-y-auto bg-[#060a14]/60 p-6 lg:p-8 no-scrollbar">
      <div className="max-w-2xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black tracking-tighter mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Settings</h1>
          <p className="text-sm text-slate-500">Customize your NoiseMap experience.</p>
        </motion.div>

        <div className="space-y-6">
          {sections.map((section, si) => (
            <motion.div key={section.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.08 }}>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 mb-3 px-1">{section.title}</p>
              <div className="rounded-2xl border border-white/[0.06] overflow-hidden divide-y divide-white/[0.04]" style={{ background: 'rgba(255,255,255,0.025)' }}>
                {section.items.map((item, ii) => {
                  const Icon = item.icon;
                  return (
                    <div key={ii} className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-xl shrink-0" style={{ backgroundColor: `${item.color}18` }}>
                          <Icon className="w-4 h-4" style={{ color: item.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white">{item.label}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                        </div>
                        {item.control && <div className="shrink-0">{item.control}</div>}
                      </div>
                      {item.slider && (
                        <div className="mt-5 pl-14">
                          <div className="flex justify-between items-center text-[10px] font-bold mb-2.5">
                            <span className="text-slate-600">50 dB</span>
                            <span className="text-[#fb923c]">{settings.alertThreshold} dB</span>
                            <span className="text-slate-600">100 dB</span>
                          </div>
                          <div className="relative">
                            <input
                              type="range"
                              min={50}
                              max={100}
                              value={settings.alertThreshold}
                              onChange={(e) => updateSettings({ alertThreshold: Number(e.target.value) })}
                              className="w-full h-2 rounded-full appearance-none cursor-pointer"
                              style={{ background: `linear-gradient(to right, #fb923c ${((settings.alertThreshold - 50) / 50) * 100}%, rgba(255,255,255,0.08) 0%)` }}
                            />
                          </div>
                          <div className="flex justify-between mt-2.5">
                            {[50, 60, 70, 80, 90, 100].map((val) => (
                              <button key={val} onClick={() => updateSettings({ alertThreshold: val })}
                                className={cn('text-[9px] font-bold transition-colors', settings.alertThreshold === val ? 'text-[#fb923c]' : 'text-slate-700 hover:text-slate-500')}
                              >{val}</button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}

          {/* Danger zone */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 mb-3 px-1">Account</p>
            <motion.button
              onClick={logout}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center gap-4 p-5 rounded-2xl border border-[#f87171]/15 bg-[#f87171]/05 hover:bg-[#f87171]/10 transition-all group"
            >
              <div className="p-2.5 rounded-xl bg-[#f87171]/15 shrink-0">
                <LogOut className="w-4 h-4 text-[#f87171]" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-[#f87171]">Sign Out</p>
                <p className="text-[11px] text-slate-600 mt-0.5">You'll need to log in again to access your data</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#f87171]/40 group-hover:text-[#f87171]/70 transition-colors" />
            </motion.button>
          </motion.div>

          {/* App info */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
            className="rounded-2xl border border-white/[0.04] p-5 text-center"
            style={{ background: 'rgba(255,255,255,0.015)' }}
          >
            <p className="text-xs font-bold text-white mb-0.5">NoiseMap — Sonic Intelligence Platform</p>
            <p className="text-[10px] text-slate-700">v2.0.0 · London, UK · Gemini AI · Real-time</p>
            <p className="text-[10px] text-slate-800 mt-1">All sensor data is anonymized and used to improve urban acoustics.</p>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
