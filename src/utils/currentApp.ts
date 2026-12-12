// One backend serves every exam; the panel works on one of them at a time.
// Each exam has its own admin account, so each keeps its own login.
export const APPS = [
  { key: 'jeemains', name: 'JEE Main' },
  { key: 'neet', name: 'NEET' },
  { key: 'jeeadvanced', name: 'JEE Advanced' },
  { key: 'mhtcetpcm', name: 'MHT-CET Engineering' },
  { key: 'mhtcetpcb', name: 'MHT-CET Medical' },
  { key: 'mpscgs', name: 'MPSC' },
  { key: 'policebharti', name: 'पोलीस भरती' },
] as const;

const KEY = 'admin_app';

export function currentApp(): string {
  const saved = localStorage.getItem(KEY);
  return APPS.some((a) => a.key === saved) ? (saved as string) : APPS[0].key;
}

/** Reloads so no screen keeps another exam's data. */
export function switchApp(key: string): void {
  localStorage.setItem(KEY, key);
  window.location.assign('/');
}
