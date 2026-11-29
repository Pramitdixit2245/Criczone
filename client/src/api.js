import { useState, useEffect } from 'react';

let token = localStorage.getItem('cz_token');
export const setToken = t => { token = t; t ? localStorage.setItem('cz_token', t) : localStorage.removeItem('cz_token'); };

export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || 'Request failed.');
  return d;
}

// GET helper with optional polling (ms). Pass null as path to skip the request.
export function useFetch(path, every = 0) {
  const [d, setD] = useState(null), [e, setE] = useState('');
  const load = () => path && api(path).then(x => { setD(x); setE(''); }).catch(x => setE(x.message));
  useEffect(() => {
    setD(null);
    if (!path) return;
    load();
    if (!every) return;
    const t = setInterval(load, every);
    return () => clearInterval(t);
  }, [path]);
  return [d, e, load];
}
