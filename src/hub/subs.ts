/* Shared bits of the Pro / partner pages. */
export interface Plan { id: string; days: number; show: number; sell: number; code?: number; premium?: number; earn?: number }
export interface AppPlans {
  app: string; name: string; app_for: string; tier: string; error?: string;
  plans: Plan[]; trial_days_early: number; trial_days: number; early_bird_until: string;
  is_default: Record<string, boolean>;
}

export const PLAN_NAMES: Record<string, string> = { m1: '1 month', m3: '3 months', m6: '6 months', y1: '1 year', trial: 'Free Pro trial', seat: 'Prepaid seat', admin: 'Admin' };
export const SOURCES: Record<string, string> = { play: 'Google Play', web: 'Website', seat: 'Prepaid seat', trial: 'Launch offer', admin: 'Admin' };
export const money = (n?: number | null) => (n === null || n === undefined ? '-' : `₹${n.toLocaleString('en-IN')}`);
export const day = (t?: string | null) => (t ? new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const planName = (id?: string) => (id ? PLAN_NAMES[id] || id : '-');
