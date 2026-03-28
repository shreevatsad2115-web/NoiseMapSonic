import React, { createContext, useContext, useState, useEffect } from 'react';

export interface User {
  id: number;
  username: string;
  email: string;
  createdAt: string;
  recordings: number;
  avgNoise: number;
}

export interface AppSettings {
  notifications: boolean;
  alertThreshold: number;
  locationPermission: boolean;
  autoRefresh: boolean;
}

export type PlatformMode = 'user' | 'intelligence';
export type IntelTab = 'city' | 'policy' | 'builder' | 'traffic';

export interface AppContextType {
  user: User | null;
  setUser: (u: User | null) => void;
  token: string | null;
  setToken: (t: string | null) => void;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
  logout: () => void;
  platformMode: PlatformMode;
  setPlatformMode: (m: PlatformMode) => void;
  isDemoRunning: boolean;
  setIsDemoRunning: (v: boolean) => void;
  intelTab: IntelTab;
  setIntelTab: (t: IntelTab) => void;
}

const defaultSettings: AppSettings = {
  notifications: true,
  alertThreshold: 75,
  locationPermission: true,
  autoRefresh: true,
};

const AppContext = createContext<AppContextType>({} as AppContextType);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUserState] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem('nm_user') ?? 'null'); } catch { return null; }
  });
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem('nm_token'));
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => (localStorage.getItem('nm_theme') as 'dark' | 'light') ?? 'dark');
  const [settings, setSettings] = useState<AppSettings>(() => {
    try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem('nm_settings') ?? '{}') }; } catch { return defaultSettings; }
  });
  const [platformMode, setPlatformModeState] = useState<PlatformMode>('user');
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [intelTab, setIntelTab] = useState<IntelTab>('city');

  const setUser = (u: User | null) => {
    setUserState(u);
    if (u) localStorage.setItem('nm_user', JSON.stringify(u));
    else localStorage.removeItem('nm_user');
  };

  const setToken = (t: string | null) => {
    setTokenState(t);
    if (t) localStorage.setItem('nm_token', t);
    else localStorage.removeItem('nm_token');
  };

  const setTheme = (t: 'dark' | 'light') => {
    setThemeState(t);
    localStorage.setItem('nm_theme', t);
  };

  const updateSettings = (s: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...s };
      localStorage.setItem('nm_settings', JSON.stringify(next));
      return next;
    });
  };

  const setPlatformMode = (m: PlatformMode) => {
    setPlatformModeState(m);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('nm_user');
    localStorage.removeItem('nm_token');
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-mode');
    } else {
      root.classList.remove('light-mode');
    }
  }, [theme]);

  return (
    <AppContext.Provider value={{ user, setUser, token, setToken, theme, setTheme, settings, updateSettings, logout, platformMode, setPlatformMode, isDemoRunning, setIsDemoRunning, intelTab, setIntelTab }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
