import { createContext, useContext, useEffect, useState } from 'react';
import { api, setToken } from './api.js';

const C = createContext();
export const useAuth = () => useContext(C);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false);
  useEffect(() => { api('/auth/me').then(setUser).catch(() => setToken(null)).finally(() => setReady(true)); }, []);
  const enter = async (path, body) => { const d = await api(path, { method: 'POST', body }); setToken(d.token); setUser(d.user); return d; };
  const logout = () => { setToken(null); setUser(null); };
  return <C.Provider value={{ user, ready, logout, login: b => enter('/auth/login', b), register: b => enter('/auth/register', b) }}>{children}</C.Provider>;
}
