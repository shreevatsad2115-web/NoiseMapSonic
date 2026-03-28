import type { User } from '../context/AppContext';

const DEMO_EMAIL = 'demo@noisemap.io';
const DEMO_PASSWORD = 'demo1234';
const DEMO_USER: User = {
  id: 1,
  username: 'Demo_User',
  email: DEMO_EMAIL,
  createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  recordings: 12,
  avgNoise: 68,
};
const DEMO_TOKEN = 'demo-session-token-noisemap-2024';

function isDemoCredentials(email: string, password: string) {
  return email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD;
}

export async function apiSignup(username: string, email: string, password: string): Promise<{ token: string; user: User }> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    });
    if (!res.ok && res.status === 404) throw new Error('Server not available');
    const json = await res.json();
    if (!json.success) throw new Error(json.error ?? 'Signup failed');
    return json;
  } catch (err) {
    if (err instanceof TypeError || (err instanceof Error && err.message === 'Server not available')) {
      throw new Error('Account creation is only available in development. Please use the Demo Account to explore the app.');
    }
    throw err;
  }
}

export async function apiLogin(email: string, password: string): Promise<{ token: string; user: User }> {
  if (isDemoCredentials(email, password)) {
    await new Promise(r => setTimeout(r, 600));
    return { token: DEMO_TOKEN, user: { ...DEMO_USER } };
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok && res.status === 404) {
      throw new Error('Invalid email or password');
    }
    const json = await res.json();
    if (!json.success) throw new Error(json.error ?? 'Login failed');
    return json;
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error('Invalid email or password');
    }
    throw err;
  }
}

export async function apiGetMe(token: string): Promise<User> {
  if (token === DEMO_TOKEN) {
    return { ...DEMO_USER };
  }

  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok && res.status === 404) {
      throw new Error('Session expired');
    }
    const json = await res.json();
    if (!json.success) throw new Error('Session expired');
    return json.user;
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error('Session expired');
    }
    throw err;
  }
}
