/* SHARED FILE: this exact file is also used by the student web app (mobile repo: src/components/performance/PerformanceDashboard.web.tsx).
   Edit it here, copy it there unchanged (mobile/scripts/sync-dashboard.sh does it), and keep it free of admin-only libraries (no antd).
   The heavy performance dashboard. Every number comes from the student's own attempts (computed by the admin service);
   a chart with no data shows "Not enough data yet" instead of a made-up shape. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import ReactECharts from 'echarts-for-react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

const INK = '#0F172A';
const MUTE = '#64748B';
const PH = '#EA580C';
const CH = '#1D4ED8';
const BI = '#0D9488';
const RED = '#DC2626';
const GRN = '#16A34A';
let ACC = '#5B21B6';
let ACC2 = '#7C3AED'; // lighter shade of the accent
let ACC_D = '#4C1D95'; // darker shade
let ACC_DD = '#2E1065'; // darkest, for the hero banner
const hex2 = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h: string, to: string, t: number) => { const a = hex2(h), b = hex2(to); return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
/** The dashboard takes the app's primary colour as its accent; the rest of the palette stays strong and fixed. */
const applyAccent = (hex?: string) => {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex ?? '') ? (hex as string) : '#5B21B6';
  ACC = h; ACC2 = mix(h, '#FFFFFF', 0.18); ACC_D = mix(h, '#000000', 0.3); ACC_DD = mix(h, '#000000', 0.6);
};
const GREY = '#94A3B8';
/** Design canvas look (Performance dashboard v2): Plus Jakarta Sans, pale green ground, bordered cards. */
const FONT = "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const GROUND = '#F4F7F4';
const LINE = '#DDE5DD';
const LABEL: Record<string, { bg: string; ink: string }> = { Weak: { bg: '#FDECEA', ink: '#B3261E' }, Average: { bg: '#FFF4E0', ink: '#8A5300' }, Strong: { bg: '#E8F5E9', ink: '#1B5E20' } };
const TIER: Record<string, string> = { often: 'Asked often in past papers', sometimes: 'Asked sometimes', rarely: 'Asked rarely' };
const useFontLink = () => useEffect(() => {
  if (typeof document === 'undefined' || document.getElementById('perf-font-jakarta')) return;
  const l = document.createElement('link');
  l.id = 'perf-font-jakarta'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
  document.head.appendChild(l);
}, []);
const SUBJECT_COLOR = (name: string) => (/phys/i.test(name) ? PH : /chem/i.test(name) ? CH : /bio|zoo|bot/i.test(name) ? BI : ACC);

const pct = (n?: number | null) => (n == null ? '-' : `${n}%`);
const secs = (n?: number | null) => (n == null ? '-' : n >= 60 ? `${Math.floor(n / 60)}m ${Math.round(n % 60)}s` : `${Math.round(n)}s`);
const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '-');

const Count = ({ value, suffix = '' }: { value: number; suffix?: string }) => {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => (Number.isInteger(value) ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('en-IN') + suffix);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.9, ease: 'easeOut' });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span>{text}</motion.span>;
};

/** Number of grid columns for the current width: 6 on desktop, 4 on tablets, 2 on phones. */
const ColsCtx = createContext(6);

const Card = ({ title, sub, span = 1, children }: { title: string; sub?: string; span?: number; children: ReactNode }) => {
  const cols = useContext(ColsCtx);
  const units = cols === 6 ? span * 2 : cols === 4 ? Math.min(4, span * 2) : 2;
  return (
  <motion.section
    initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.4 }}
    style={{ gridColumn: `span ${units}`, background: '#fff', borderRadius: 20, padding: cols === 2 ? 16 : 22, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, border: `1px solid ${LINE}` }}
  >
    <div>
      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: INK, letterSpacing: -0.3 }}>{title}</h3>
      {sub && <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTE }}>{sub}</p>}
    </div>
    {children}
  </motion.section>
  );
};

const Empty = () => <div style={{ padding: '28px 0', textAlign: 'center', fontSize: 12, color: MUTE }}>Not enough data yet</div>;
const polish = (option: any) => {
  const series = (option.series ?? []).map((sr: any) => {
    if (sr.type === 'bar') return { ...sr, barMaxWidth: 46, itemStyle: { borderRadius: [8, 8, 0, 0], ...sr.itemStyle } };
    if (sr.type === 'line') return { ...sr, smooth: sr.smooth ?? 0.25, lineStyle: { width: 3, ...sr.lineStyle }, symbolSize: sr.symbolSize ?? 8, labelLayout: { hideOverlap: true } };
    return sr;
  });
  return {
    animationDuration: 1100, animationEasing: 'cubicOut',
    textStyle: { fontFamily: FONT, color: MUTE },
    tooltip: { backgroundColor: '#fff', borderWidth: 0, textStyle: { color: INK }, extraCssText: 'box-shadow:0 8px 24px rgba(15,23,42,.18);border-radius:10px;padding:10px 14px;' },
    ...option,
    legend: option.legend ? { top: 0, icon: 'circle', itemGap: 18, textStyle: { color: MUTE, fontSize: 13 }, ...option.legend } : undefined,
    series,
  };
};
const Chart = ({ option, height = 320, show = true }: { option: any; height?: number; show?: boolean }) =>
  show ? <ReactECharts option={polish(option)} style={{ height }} notMerge /> : <Empty />;

const grid = { left: 12, right: 28, top: 52, bottom: 12, containLabel: true };
const pctAxis = { type: 'value', min: 0, max: 100, splitLine: { lineStyle: { color: '#E2E8F0' } }, axisLabel: { formatter: '{value}%', color: MUTE, fontSize: 12 } };

const Kpi = ({ label, value, unit, suffix, note, spark }: { label: string; value: number | null; unit?: string; suffix?: string; note?: string; spark?: (number | null)[] }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#fff', borderRadius: 20, padding: '18px 20px', border: `1px solid ${LINE}` }}>
    <div style={{ fontSize: 13, color: MUTE, marginBottom: 4 }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
      <span style={{ fontSize: 32, fontWeight: 800, color: INK, letterSpacing: -1 }}>{value == null ? '-' : <Count value={value} suffix={suffix} />}</span>
      {unit && value != null && <span style={{ fontSize: 13, color: MUTE }}>{unit}</span>}
    </div>
    {note && <div style={{ fontSize: 12, color: MUTE }}>{note}</div>}
    {spark && spark.filter((v) => v != null).length > 1 && <ReactECharts style={{ height: 44, marginTop: 4 }} notMerge option={{ animationDuration: 900, grid: { left: 2, right: 2, top: 6, bottom: 2 }, xAxis: { type: 'category', show: false, boundaryGap: false }, yAxis: { type: 'value', show: false, scale: true }, series: [{ type: 'line', smooth: 0.3, symbol: 'none', data: spark, lineStyle: { width: 2.5, color: ACC }, areaStyle: { color: ACC, opacity: 0.15 } }] }} />}
  </motion.div>
);

const Tag = ({ good, children }: { good?: boolean; children: ReactNode }) => (
  <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: '#fff', background: good ? GRN : RED }}>{children}</span>
);

const tbl = (columns: any[], rows: any[], key: string | ((r: any) => string) = (r: any) => JSON.stringify(r), empty = 'Not enough data yet') => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
      <thead>
        <tr>{columns.map((c: any, i: number) => <th key={i} style={{ textAlign: 'left', padding: '10px 12px', background: '#F1F5F9', color: INK, fontWeight: 650, whiteSpace: 'nowrap' }}>{c.title}</th>)}</tr>
      </thead>
      <tbody>
        {rows.length === 0 && <tr><td colSpan={columns.length} style={{ padding: '24px 12px', textAlign: 'center', color: MUTE }}>{empty}</td></tr>}
        {rows.map((r: any, ri: number) => (
          <tr key={typeof key === 'function' ? key(r) + ri : String(r[key]) + ri} style={{ background: ri % 2 ? '#F8FAFC' : '#fff' }}>
            {columns.map((c: any, ci: number) => <td key={ci} style={{ padding: '10px 12px', color: INK, borderBottom: '1px solid #E2E8F0' }}>{c.render ? c.render(r[c.dataIndex], r) : r[c.dataIndex]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);


const KIND: Record<string, { label: string; color: string; bg: string }> = {
  concept: { label: 'Concept', color: ACC, bg: ACC }, subject: { label: 'Subject', color: '#1D4ED8', bg: '#1D4ED8' },
  basics: { label: 'Basics', color: '#0D9488', bg: '#0D9488' }, attempt: { label: 'Attempts', color: '#EA580C', bg: '#EA580C' },
  guess: { label: 'Guessing', color: '#DC2626', bg: '#DC2626' }, speed: { label: 'Speed', color: '#0891B2', bg: '#0891B2' }, mock: { label: 'Mocks', color: ACC, bg: ACC },
};
const InsightsAndPlan = ({ draft, plan }: { draft?: { summary: string; tips: string[] }; plan: any[] }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
    {draft ? (
      <>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, padding: '28px 32px', color: '#fff', background: `linear-gradient(135deg,${ACC_DD} 0%,${ACC_D} 55%,${ACC} 100%)` }}>
          <div style={{ position: 'absolute', right: -40, top: -40, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, letterSpacing: 1.2, background: 'rgba(255,255,255,.16)', borderRadius: 999, padding: '5px 12px' }}>✦ AI INSIGHTS</div>
          <p style={{ margin: '14px 0 0', fontSize: 20, lineHeight: 1.5, fontWeight: 600, maxWidth: 980, position: 'relative' }}>{draft.summary}</p>
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 650, color: INK, marginBottom: 12 }}>What to focus on</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16 }}>
            {draft.tips.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                style={{ display: 'flex', gap: 14, background: '#F8FAFC', borderRadius: 16, padding: 18, borderLeft: `4px solid ${[ACC, CH, BI, PH, RED][i % 5]}` }}>
                <div style={{ flex: '0 0 34px', height: 34, borderRadius: 12, background: [ACC, CH, BI, PH, RED][i % 5], color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{i + 1}</div>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: INK }}>{t}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </>
    ) : <Empty />}
    {plan.length > 0 && (
      <div>
        <div style={{ fontSize: 15, fontWeight: 650, color: INK, marginBottom: 14 }}>Step-by-step plan</div>
        <div style={{ position: 'relative', paddingLeft: 8 }}>
          <div style={{ position: 'absolute', left: 25, top: 12, bottom: 12, width: 2, background: `linear-gradient(${ACC2},#E2E8F0)` }} />
          {plan.map((st, i) => {
            const k = KIND[st.kind] ?? KIND.mock;
            return (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} style={{ display: 'flex', gap: 18, marginBottom: 16, position: 'relative' }}>
                <div style={{ flex: '0 0 34px', height: 34, borderRadius: '50%', background: '#fff', border: `3px solid ${k.color}`, color: k.color, display: 'grid', placeItems: 'center', fontWeight: 700, zIndex: 1 }}>{i + 1}</div>
                <div style={{ flex: 1, background: '#fff', borderRadius: 16, padding: '14px 18px', boxShadow: '0 1px 2px rgba(15,23,42,.05), 0 4px 14px rgba(15,23,42,.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 15, fontWeight: 650, color: INK }}>{st.title}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', background: k.color, borderRadius: 999, padding: '3px 10px' }}>{k.label}</span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.55, color: MUTE }}>{st.detail}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    )}
  </div>
);

type Tab = 'plan' | 'map' | 'progress' | 'all';
// ---- v2 tabs (design: Performance dashboard v2 canvas) ------------------------------------------------------------------
const TABS: { key: Tab; label: string }[] = [{ key: 'plan', label: 'Plan' }, { key: 'map', label: 'Map' }, { key: 'progress', label: 'Progress' }, { key: 'all', label: 'All charts' }];
const Tabs = ({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) => (
  <div role="tablist" style={{ display: 'flex', gap: 6, padding: 5, borderRadius: 999, background: '#E6ECE6', alignSelf: 'flex-start', maxWidth: '100%', overflowX: 'auto' }}>
    {TABS.map((t) => (
      <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
        style={{ border: 0, cursor: 'pointer', fontFamily: FONT, fontSize: 14, fontWeight: 700, padding: '9px 20px', borderRadius: 999, whiteSpace: 'nowrap', background: tab === t.key ? ACC : 'transparent', color: tab === t.key ? '#fff' : MUTE }}>
        {t.label}
      </button>
    ))}
  </div>
);
const Pill = ({ label, early }: { label?: string | null; early?: boolean }) => {
  if (!label) return null;
  const c = early ? { bg: '#EEF1F4', ink: MUTE } : LABEL[label] ?? { bg: '#EEF1F4', ink: MUTE };
  return <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: c.bg, color: c.ink, whiteSpace: 'nowrap' }}>{early ? `Early read: ${label}` : label}</span>;
};
const Btn = ({ label, onClick, ghost, light }: { label: string; onClick: () => void; ghost?: boolean; light?: boolean }) => (
  <button onClick={onClick} style={{ fontFamily: FONT, cursor: 'pointer', fontSize: 15, fontWeight: 800, padding: '12px 22px', borderRadius: 14, border: ghost ? `1.5px solid ${light ? '#fff' : ACC}` : 0, background: ghost ? 'transparent' : light ? '#fff' : ACC, color: ghost ? (light ? '#fff' : ACC) : light ? ACC : '#fff' }}>{label}</button>
);
const Box = ({ children, style }: { children: ReactNode; style?: any }) => <div style={{ background: '#fff', borderRadius: 20, border: `1px solid ${LINE}`, padding: 22, ...style }}>{children}</div>;
const H = ({ title, sub }: { title: string; sub?: string }) => (
  <div style={{ marginBottom: 12 }}>
    <div style={{ fontSize: 19, fontWeight: 800, color: INK, letterSpacing: -0.3 }}>{title}</div>
    {sub && <div style={{ fontSize: 13, color: MUTE, marginTop: 2 }}>{sub}</div>}
  </div>
);
const ChapterLine = ({ c, first }: { c: any; first?: boolean }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: first ? 0 : `1px solid ${LINE}` }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
      <div style={{ fontSize: 12.5, color: MUTE, marginTop: 2 }}>{c.subject ? `${c.subject} · ` : ''}{c.answered} answers · {Math.round(c.marks_lost)} marks lost{c.tier ? ` · ${TIER[c.tier]}` : ''}</div>
    </div>
    <div style={{ fontSize: 16, fontWeight: 800, color: INK }}>{pct(c.accuracy == null ? null : Math.round(c.accuracy))}</div>
    <div style={{ width: 120, textAlign: 'right' }}><Pill label={c.label} early={c.early_read} /></div>
  </div>
);

const PlanTab = ({ v2, plan, draft, cols, actions, kpis }: { v2: any; plan: any[]; draft?: { summary: string; tips: string[] }; cols: number; actions?: DashboardActions; kpis: ReactNode }) => {
  const fix = v2.next_fix;
  const next = (v2.chapters ?? []).filter((c: any) => (c.label === 'Weak' || c.label === 'Average') && !c.early_read && c.chapter_id !== fix?.chapter_id).slice(0, 3);
  const two = cols === 6;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'grid', gridTemplateColumns: two ? '1.3fr 1fr' : '1fr', gap: 22 }}>
        {fix ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: '28px 30px', color: '#fff', background: `linear-gradient(135deg,${ACC_D} 0%,${ACC} 100%)` }}>
            <div style={{ position: 'absolute', right: -50, top: -50, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', opacity: 0.85 }}>Your next fix</div>
            <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: -0.8, marginTop: 6 }}>{fix.name}</div>
            <div style={{ fontSize: 15, opacity: 0.92, marginTop: 6, lineHeight: 1.5 }}>{fix.subject} · {Math.round(fix.accuracy ?? 0)}% right over {fix.answered} answers · {Math.round(fix.marks_lost)} marks lost{fix.tier ? ` · ${TIER[fix.tier]}` : ''}</div>
            {actions?.practice && (
              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
                <Btn light ghost label="Warm-up · 5 easy" onClick={() => actions.practice!('warmup', fix.chapter_id)} />
                <Btn light label="Practise · 10" onClick={() => actions.practice!('practice', fix.chapter_id)} />
              </div>
            )}
          </motion.div>
        ) : (
          <Box><H title="No weak chapter right now" sub="Keep taking tests. The next fix needs a chapter with 5 or more answers." /></Box>
        )}
        <Box style={{ display: 'flex', flexDirection: 'column' }}>
          <H title="After that" sub="Most marks to win back, weighted by past papers" />
          {next.length ? next.map((c: any, i: number) => <ChapterLine key={c.chapter_id} c={c} first={i === 0} />) : <Empty />}
        </Box>
      </div>
      {kpis}
      <div style={{ display: 'grid', gridTemplateColumns: two ? '1.3fr 1fr' : '1fr', gap: 22, alignItems: 'start' }}>
        <Box><H title="Your improvement plan" sub={draft ? 'With notes written for you' : undefined} /><InsightsAndPlan draft={draft} plan={plan} /></Box>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <Box>
            <H title="Mistake notebook" sub="Retry after 3 days, then 7. Two right in a row and it leaves." />
            <div style={{ display: 'flex', gap: 24, alignItems: 'baseline' }}>
              <div><div style={{ fontSize: 34, fontWeight: 800, color: INK }}>{v2.mistakes?.due ?? 0}</div><div style={{ fontSize: 13, color: MUTE }}>ready today</div></div>
              <div><div style={{ fontSize: 34, fontWeight: 800, color: INK }}>{v2.mistakes?.open ?? 0}</div><div style={{ fontSize: 13, color: MUTE }}>in the notebook</div></div>
            </div>
            {(actions?.notebook || actions?.practice) && (
              <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                {actions.notebook && <Btn ghost label="Open notebook" onClick={actions.notebook} />}
                {actions.practice && (v2.mistakes?.due ?? 0) > 0 && <Btn label={`Retry ${Math.min(10, v2.mistakes.due)}`} onClick={() => actions.practice!('retry')} />}
              </div>
            )}
          </Box>
          {(v2.wins ?? []).length > 0 && (
            <Box style={{ background: '#E8F5E9', borderColor: 'transparent' }}>
              <H title="Wins" sub="Your later answers beat your earlier ones" />
              {v2.wins.map((w: any, i: number) => (
                <div key={w.chapter_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderTop: i ? '1px solid #CFE6D1' : 0, fontSize: 15 }}>
                  <span style={{ fontWeight: 700, color: INK }}>{w.name}</span><span style={{ fontWeight: 800, color: '#1B5E20' }}>{w.before}% → {w.after}%</span>
                </div>
              ))}
            </Box>
          )}
        </div>
      </div>
    </div>
  );
};

const MapTab = ({ v2, cols }: { v2: any; cols: number }) => {
  const [filter, setFilter] = useState<'all' | 'Weak' | 'Average' | 'Strong'>('all');
  const rated = (v2.chapters ?? []).filter((c: any) => c.label);
  const counts = rated.reduce((a: any, c: any) => ({ ...a, [c.label]: (a[c.label] || 0) + 1 }), {});
  const by: Record<string, any[]> = {};
  rated.filter((c: any) => filter === 'all' || c.label === filter).forEach((c: any) => { (by[c.subject || 'Other'] ||= []).push(c); });
  Object.values(by).forEach((l) => l.sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0)));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {(['all', 'Weak', 'Average', 'Strong'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} style={{ fontFamily: FONT, cursor: 'pointer', fontSize: 14, fontWeight: 700, padding: '8px 16px', borderRadius: 999, border: `1px solid ${filter === f ? INK : LINE}`, background: filter === f ? INK : '#fff', color: filter === f ? '#fff' : INK }}>
            {f === 'all' ? 'All' : `${f} ${counts[f] ?? 0}`}
          </button>
        ))}
        <span style={{ fontSize: 13, color: MUTE, marginLeft: 6 }}>Weak under 40%, Average 40 to 70%, Strong over 70%. Needs 5 answers.</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols === 6 ? 3 : cols === 4 ? 2 : 1}, minmax(0,1fr))`, gap: 22, alignItems: 'start' }}>
        {Object.entries(by).map(([subject, list]) => (
          <Box key={subject}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 5, background: SUBJECT_COLOR(subject) }} />
              <span style={{ fontSize: 18, fontWeight: 800, color: INK }}>{subject}</span>
            </div>
            {list.map((c, i) => <ChapterLine key={c.chapter_id} c={{ ...c, subject: '' }} first={i === 0} />)}
          </Box>
        ))}
      </div>
      {Object.keys(by).length === 0 && <Box><Empty /></Box>}
    </div>
  );
};

const ProgressTab = ({ v2, mocks, mockNames, subjectNames, progress, cols }: { v2: any; mocks: any[]; mockNames: string[]; subjectNames: string[]; progress?: any; cols: number }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: cols === 2 ? 14 : 22 }}>
    <Card title="Full mock scores" sub="Percentage of the maximum, oldest to newest" span={2}>
      <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: [{ type: 'bar', data: mocks.map((m) => m.percentage), itemStyle: { color: ACC }, label: { show: true, position: 'top', formatter: '{c}%', fontWeight: 700, color: INK } }] }} />
    </Card>
    <Card title="Which mocks counted" sub="30 minutes and 40% answered; the same mock counts once">
      {tbl([{ title: 'Mock', dataIndex: 'name' }, { title: 'Minutes', dataIndex: 'minutes' }, { title: 'Counted', render: (_: any, r: any) => (r.counted ? <Tag good>Counted</Tag> : <span style={{ color: MUTE, fontSize: 13 }}>{r.reason}</span>) }], progress?.mocks ?? [], (r: any) => `${r.date}${r.name}`)}
    </Card>
    <Card title="Subject accuracy across mocks" sub="One line per subject" span={2}>
      <Chart show={mocks.length > 1} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: subjectNames.map((n) => ({ name: n, type: 'line', symbolSize: 9, data: mocks.map((m) => m.subjects.find((x: any) => x.name === n)?.accuracy ?? null), lineStyle: { width: 3, color: SUBJECT_COLOR(n) }, itemStyle: { color: SUBJECT_COLOR(n) } })) }} />
    </Card>
    <Card title="Wins" sub="Chapters where later answers beat earlier ones">
      {tbl([{ title: 'Chapter', dataIndex: 'name' }, { title: 'Change', render: (_: any, r: any) => <Tag good>{r.before}% to {r.after}%</Tag> }], v2.wins ?? [], 'chapter_id', 'No chapter has improved by 15 points yet')}
    </Card>
    <Card title="Mastery by chapter" sub="Starting · Getting there · Solid · Mastered" span={3}>
      {tbl([{ title: 'Chapter', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Accuracy', dataIndex: 'accuracy', render: (v: any) => pct(v == null ? null : Math.round(v)) }, { title: 'Answers', dataIndex: 'answered' }, { title: 'Label', render: (_: any, r: any) => <Pill label={r.label} early={r.early_read} /> }, { title: 'Mastery', dataIndex: 'mastery' }], (v2.chapters ?? []).filter((c: any) => c.label).sort((a: any, b: any) => (a.accuracy ?? 0) - (b.accuracy ?? 0)), 'chapter_id')}
    </Card>
  </div>
);

/** Optional actions: the student web app passes them; the admin preview does not, so its buttons stay hidden. */
export type DashboardActions = { practice?: (kind: 'warmup' | 'practice' | 'retry', chapterId?: string) => void; notebook?: () => void };
export const PerformanceDashboard = ({ numbers, web, draft, accent, actions }: { numbers: any; web: any; draft?: { summary: string; tips: string[] }; accent?: string; actions?: DashboardActions }) => {
  applyAccent(accent);
  useFontLink();
  const v2 = numbers?.v2;
  const [tab, setTab] = useState<Tab>(v2 ? 'plan' : 'all');
  const o = numbers?.overall ?? {};
  const w = web ?? {};
  const f = w.full ?? {};
  const mocks: any[] = f.mocks ?? [];
  const subs: any[] = w.subjects_detail ?? [];
  const trend: any[] = w.test_trend ?? [];
  const last = mocks[mocks.length - 1];
  const prev = mocks[mocks.length - 2];
  const mockNames = mocks.map((m, i) => `${m.name || `Mock ${i + 1}`}`);
  const subjectNames: string[] = Array.from(new Set(mocks.flatMap((m) => m.subjects.map((s: any) => s.name))));
  const rank = last?.rank;
  const quick = (f.guessing_by_subject ?? []).reduce((a: number, g: any) => a + g.quick_wrong, 0);
  const wrongAll = (f.guessing_by_subject ?? []).reduce((a: number, g: any) => a + g.wrong, 0);
  const quickShare = wrongAll ? Math.round((1000 * quick) / wrongAll) / 10 : null;
  const fastest = Math.min(...subs.map((s) => s.avg_seconds).filter((x: any) => typeof x === 'number'));

  const rootRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width); // measured before the first paint, so charts start at the right size
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cols = width === 0 ? 6 : width >= 1000 ? 6 : width >= 640 ? 4 : 2;

  const kpis = (
      <div key={`k${cols}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols === 6 ? 4 : 2}, minmax(0, 1fr))`, gap: cols === 2 ? 10 : 16 }}>
        <Kpi spark={mocks.map((m) => m.score)} label="Latest mock score" value={last?.score ?? null} unit={last ? `/ ${last.max_score}` : ''} note={last && prev ? `${last.score - prev.score >= 0 ? '+' : ''}${last.score - prev.score} vs previous mock` : undefined} />
        <Kpi spark={trend.map((t: any) => t.accuracy)} label="Overall accuracy" value={o.accuracy ?? null} suffix="%" note={`${o.tests ?? 0} tests`} />
        <Kpi spark={trend.map((t: any) => t.attempt_rate)} label="Questions attempted" value={o.attempt_rate ?? null} suffix="%" />
        <Kpi label="Avg time per question" value={o.avg_seconds_per_question ?? null} unit="s" />
        <Kpi spark={mocks.map((m) => m.negative_marks)} label="Negative marks lost" value={o.negative_marks_lost ?? null} unit="marks" />
        <Kpi label="Estimated percentile" value={rank?.percentile ?? null} note={rank ? 'from the latest mock' : 'no rank estimate stored'} />
        <Kpi spark={(f.weekly ?? []).map((x: any) => x.questions)} label="Practice days" value={w.activity?.active_days ?? null} unit="days" />
        <Kpi label="Syllabus covered" value={f.coverage?.percent ?? null} suffix="%" note={f.coverage ? `${f.coverage.chapters_tried} of ${f.coverage.chapters_total} chapters` : undefined} />
      </div>
  );

  return (
    <ColsCtx.Provider value={cols}>
    <div ref={rootRef} style={{ fontFamily: FONT, display: 'flex', flexDirection: 'column', gap: cols === 2 ? 14 : 22, background: GROUND, padding: cols === 2 ? 12 : 24, borderRadius: cols === 2 ? 0 : 20 }}>
      {v2 && <Tabs tab={tab} setTab={setTab} />}
      {v2 && v2.basis && <div style={{ fontSize: 13, color: MUTE, marginTop: -6 }}>Based on {v2.basis.mocks} full mocks and {v2.basis.tests} tests.</div>}
      {tab === 'plan' && v2 && <PlanTab v2={v2} plan={numbers?.plan ?? []} draft={draft} cols={cols} actions={actions} kpis={kpis} />}
      {tab === 'map' && v2 && <MapTab v2={v2} cols={cols} />}
      {tab === 'progress' && v2 && <ProgressTab v2={v2} mocks={mocks} mockNames={mockNames} subjectNames={subjectNames} progress={numbers?.progress} cols={cols} />}
      {tab === 'all' && <>
      {kpis}

      <div key={`g${cols}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoFlow: 'dense', gap: cols === 2 ? 14 : 22 }}>
        <Card title="At a glance" sub="Accuracy per subject, attempt rate and syllabus coverage" span={3}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols === 2 ? 2 : subs.length + 2}, minmax(0, 1fr))`, gap: 8 }}>
            {[...subs.map((sb) => ({ name: sb.name, value: sb.accuracy ?? 0, color: SUBJECT_COLOR(sb.name) })), { name: 'Attempted', value: o.attempt_rate ?? 0, color: ACC }, { name: 'Syllabus', value: f.coverage?.percent ?? 0, color: '#0891B2' }].map((g) => (
              <ReactECharts key={g.name} notMerge style={{ height: 200 }} option={{ animationDuration: 1100, series: [{ type: 'gauge', radius: '78%', center: ['50%', '42%'], startAngle: 90, endAngle: -270, pointer: { show: false }, progress: { show: true, width: 12, roundCap: true, itemStyle: { color: g.color } }, axisLine: { lineStyle: { width: 12, color: [[1, '#DCE3EC']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { formatter: '{value}%', fontSize: 18, fontWeight: 700, color: INK, offsetCenter: [0, 0] }, title: { show: true, offsetCenter: [0, '118%'], fontSize: 13, color: MUTE }, data: [{ value: g.value, name: g.name }] }] }} />
            ))}
          </div>
        </Card>

        <Card title="Mock score trend" sub="Full mocks, percentage of the maximum" span={2}>
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: [{ type: 'line', smooth: 0.3, symbolSize: 12, data: mocks.map((m) => m.percentage), areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: ACC + '88' }, { offset: 1, color: ACC + '00' }] } }, lineStyle: { width: 4, color: ACC }, itemStyle: { color: '#fff', borderColor: ACC, borderWidth: 3 }, label: { show: true, formatter: '{c}%', fontWeight: 700, color: INK } }] }} />
        </Card>
        <Card title="Where the questions went" sub="Right, wrong and skipped per mock">
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value' }, series: [['Right', 'right', GRN], ['Wrong', 'wrong', RED], ['Skipped', 'skipped', GREY]].map(([n, k, c]) => ({ name: n, type: 'bar', stack: 'q', data: mocks.map((m) => m[k as string]), itemStyle: { color: c }, label: { show: true, color: '#fff', fontSize: 10 } })) }} />
        </Card>
        <Card title="Time used per mock" sub="Minutes against the time limit">
          <Chart show={mocks.length > 0} option={{ grid: { ...grid, right: 40 }, tooltip: {}, xAxis: { type: 'value', max: Math.max(...mocks.map((m) => m.limit_minutes || 0), 1) }, yAxis: { type: 'category', data: mockNames }, series: [{ type: 'bar', data: mocks.map((m) => m.time_minutes), itemStyle: { color: ACC }, label: { show: true, position: 'insideRight', color: '#fff', formatter: '{c} min' }, markLine: { symbol: 'none', lineStyle: { color: RED, type: 'dashed' }, label: { formatter: 'limit' }, data: [{ xAxis: mocks[0]?.limit_minutes ?? 0 }] } }] }} />
        </Card>

        <Card title="Subject strength radar" sub="Accuracy, attempt rate, hard-question accuracy, speed (against the fastest subject)">
          <Chart height={340} show={subs.length > 0} option={{ tooltip: {}, legend: { bottom: 0 }, radar: { radius: '62%', indicator: [{ name: 'Accuracy', max: 100 }, { name: 'Attempt rate', max: 100 }, { name: 'Hard questions', max: 100 }, { name: 'Speed', max: 100 }] }, series: [{ type: 'radar', data: subs.map((sb) => ({ name: sb.name, value: [sb.accuracy ?? 0, 100 - (sb.skip_rate ?? 0), (sb.by_difficulty ?? []).slice(-1)[0]?.accuracy ?? 0, sb.avg_seconds ? Math.min(100, Math.round((100 * fastest) / sb.avg_seconds)) : 0], lineStyle: { color: SUBJECT_COLOR(sb.name), width: 3 }, itemStyle: { color: SUBJECT_COLOR(sb.name) }, areaStyle: { opacity: 0.2 } })) }] }} />
        </Card>
        <Card title="Accuracy by subject and difficulty" sub="Level 1 easy to level 3 hard" span={2}>
          <Chart show={subs.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: subs.map((s) => s.name) }, yAxis: pctAxis, series: [1, 2, 3].map((lv) => ({ name: `Level ${lv}`, type: 'bar', data: subs.map((s) => (s.by_difficulty ?? []).find((d: any) => d.level === lv)?.accuracy ?? null), itemStyle: { color: ['#9CA3AF', '#475569', '#1F2937'][lv - 1] }, label: { show: true, fontSize: 10, formatter: '{c}' } })) }} />
        </Card>
        <Card title="Overall outcome" sub="All questions in every test">
          <Chart height={340} show={!!f.funnel?.questions} option={{ tooltip: { trigger: 'item' }, legend: { top: 0 }, series: [{ type: 'pie', radius: ['50%', '72%'], center: ['50%', '56%'], itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 8 }, label: { show: false }, data: [{ name: 'Right', value: f.funnel?.right, itemStyle: { color: GRN } }, { name: 'Wrong', value: f.funnel?.wrong, itemStyle: { color: RED } }, { name: 'Skipped', value: (f.funnel?.questions ?? 0) - (f.funnel?.attempted ?? 0), itemStyle: { color: GREY } }] }] }} />
        </Card>

        <Card title="How long each question took" sub="Bars: answers. Line: accuracy" span={2}>
          <Chart show={(f.time_buckets ?? []).some((b: any) => b.answers)} option={{ grid: { ...grid, right: 44 }, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: (f.time_buckets ?? []).map((b: any) => b.label) }, yAxis: [{ type: 'value' }, { ...pctAxis, splitLine: { show: false } }], series: [{ name: 'Answers', type: 'bar', data: (f.time_buckets ?? []).map((b: any) => b.answers), itemStyle: { color: ACC2 }, label: { show: true, position: 'insideBottom', color: INK } }, { name: 'Accuracy', type: 'line', yAxisIndex: 1, data: (f.time_buckets ?? []).map((b: any) => b.accuracy), itemStyle: { color: RED }, lineStyle: { width: 2.5 } }] }} />
        </Card>
        <Card title="Subject accuracy across mocks" sub="One line per subject" span={2}>
          <Chart show={mocks.length > 1} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: subjectNames.map((n) => ({ name: n, type: 'line', symbolSize: 9, data: mocks.map((m) => m.subjects.find((s: any) => s.name === n)?.accuracy ?? null), lineStyle: { width: 3, color: SUBJECT_COLOR(n) }, itemStyle: { color: SUBJECT_COLOR(n) }, label: { show: true, formatter: '{c}%' } })) }} />
        </Card>
        <Card title="Question funnel" sub="From questions set to right answers">
          <Chart show={!!f.funnel?.questions} option={{ tooltip: {}, series: [{ type: 'funnel', left: '8%', width: '84%', gap: 4, label: { position: 'inside', color: '#fff', fontSize: 13, formatter: '{b}\n{c}' }, data: [{ name: 'Questions set', value: f.funnel?.questions }, { name: 'Attempted', value: f.funnel?.attempted }, { name: 'Right', value: f.funnel?.right }] }] }} />
        </Card>
        <Card title="Syllabus treemap" sub="Area = questions answered. Colour = accuracy" span={2}>
          <Chart show={(f.chapters_all ?? []).length > 0} option={{ tooltip: { formatter: (p: any) => `${p.name}<br/>${p.value} answers · ${p.data.acc}%` }, series: [{ type: 'treemap', roam: false, breadcrumb: { show: false }, label: { formatter: (p: any) => `${p.name}\n${p.data.acc}%`, color: '#fff', fontWeight: 600 }, data: (f.chapters_all ?? []).map((c: any) => ({ name: c.chapter, value: c.answered, acc: c.accuracy ?? 0, itemStyle: { color: (c.accuracy ?? 0) < 35 ? '#DC2626' : (c.accuracy ?? 0) < 55 ? '#F59E0B' : (c.accuracy ?? 0) < 75 ? '#34D399' : '#16A34A', borderColor: '#fff', borderWidth: 2 } })) }] }} />
        </Card>
        <Card title="Time spread per subject" sub="Box: middle half. Line: median. Whiskers: fastest and slowest">
          <Chart show={(f.time_box ?? []).length > 0} option={{ grid, tooltip: {}, xAxis: { type: 'category', data: (f.time_box ?? []).map((b: any) => b.subject) }, yAxis: { type: 'value', axisLabel: { formatter: '{value}s' } }, series: [{ type: 'boxplot', data: (f.time_box ?? []).map((b: any) => [b.min, b.q1, b.median, b.q3, b.max]), itemStyle: { color: ACC2, borderColor: ACC } }] }} />
        </Card>

        <Card title="Where the latest mock's marks went" sub="From the maximum to the score" span={2}>
          <Chart show={!!f.latest_mock_waterfall} option={(() => {
            const wf = f.latest_mock_waterfall ?? {};
            const steps = [['Maximum', wf.maximum], ['Skipped', -wf.skipped_not_earned], ['Wrong (not earned)', -wf.wrong_not_earned], ['Negative marks', -wf.negative_marks], ['Score', wf.score]];
            let run = 0;
            const base: number[] = []; const vals: number[] = [];
            steps.forEach(([, v], i) => { const n = v as number; if (i === 0 || i === steps.length - 1) { base.push(0); vals.push(n); run = n; } else { run += n; base.push(run); vals.push(-n); } });
            return { grid, tooltip: {}, xAxis: { type: 'category', data: steps.map((s) => s[0]) }, yAxis: { type: 'value' }, series: [{ type: 'bar', stack: 'w', itemStyle: { color: 'transparent' }, data: base }, { type: 'bar', stack: 'w', label: { show: true, position: 'top' }, data: vals.map((v, i) => ({ value: v, itemStyle: { color: i === 0 ? '#475569' : i === steps.length - 1 ? ACC : i === 3 ? RED : '#EF4444' } })) }] };
          })()} />
        </Card>
        <Card title="Share of time by subject" sub="How each mock's time was split">
          <Chart show={mocks.length > 1 && mocks.every((m) => m.subjects.every((s: any) => s.time_share != null))} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', boundaryGap: false, axisLabel: { padding: [0, 24, 0, 24] }, data: mockNames }, yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } }, series: subjectNames.map((n) => ({ name: n, type: 'line', stack: 't', areaStyle: { opacity: 0.75 }, lineStyle: { width: 0 }, itemStyle: { color: SUBJECT_COLOR(n) }, data: mocks.map((m) => m.subjects.find((s: any) => s.name === n)?.time_share ?? 0) })) }} />
        </Card>
        <Card title="Marks earned per minute" sub="Net marks for each minute spent">
          <Chart show={(f.marks_per_minute ?? []).some((m: any) => m.per_minute != null)} option={{ grid: { ...grid, right: 80 }, tooltip: {}, xAxis: { type: 'value' }, yAxis: { type: 'category', data: (f.marks_per_minute ?? []).map((m: any) => m.subject) }, series: [{ type: 'bar', data: (f.marks_per_minute ?? []).map((m: any) => ({ value: m.per_minute, itemStyle: { color: SUBJECT_COLOR(m.subject) } })), label: { show: true, position: 'right', color: INK, formatter: '{c} / min' } }] }} />
        </Card>

        <Card title="Chapter heatmap across mocks" sub="Accuracy per chapter and mock (chapters answered in 2 or more mocks)" span={2}>
          <Chart height={Math.max(240, (f.heatmap ?? []).length * 40 + 110)} show={(f.heatmap ?? []).length > 0} option={{ grid: { left: 12, right: 24, top: 10, bottom: 70, containLabel: true }, tooltip: {}, xAxis: { type: 'category', data: mockNames, splitArea: { show: true } }, yAxis: { type: 'category', data: (f.heatmap ?? []).map((h: any) => h.chapter) }, visualMap: { min: 0, max: 100, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, inRange: { color: ['#DC2626', '#FACC15', '#16A34A'] } }, series: [{ type: 'heatmap', label: { show: true, formatter: (p: any) => (p.value[2] == null ? '' : `${p.value[2]}%`) }, data: (f.heatmap ?? []).flatMap((h: any, yi: number) => h.values.map((v: number | null, xi: number) => [xi, yi, v]).filter((d: any) => d[2] != null)) }] }} />
        </Card>
        <Card title="Chapter progress: first mock to latest" sub="Each line is a chapter (slope chart)">
          <Chart show={(f.movement ?? []).length > 0} option={{ grid: { ...grid, right: 170 }, tooltip: { trigger: 'item' }, xAxis: { type: 'category', data: ['First mock', 'Latest mock'] }, yAxis: pctAxis, series: (f.movement ?? []).map((m: any) => ({ name: m.chapter, type: 'line', symbolSize: 8, data: [m.first, m.latest], endLabel: { show: true, formatter: '{a}', fontSize: 10 }, lineStyle: { color: m.latest >= m.first ? GRN : RED, width: 2 }, itemStyle: { color: m.latest >= m.first ? GRN : RED } })) }} />
        </Card>
        <Card title="Marks lost by chapter (Pareto)" sub="Bars: marks lost to wrong answers. Line: running share" span={2}>
          <Chart show={(f.pareto ?? []).length > 0} option={(() => {
            const tot = (f.pareto ?? []).reduce((a: number, p: any) => a + p.marks_lost, 0) || 1; let run = 0;
            return { grid: { ...grid, right: 44 }, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: (f.pareto ?? []).map((p: any) => p.chapter), axisLabel: { interval: 0, rotate: 20, fontSize: 10 } }, yAxis: [{ type: 'value' }, { type: 'value', max: 100, axisLabel: { formatter: '{value}%' }, splitLine: { show: false } }], series: [{ type: 'bar', data: (f.pareto ?? []).map((p: any) => p.marks_lost), itemStyle: { color: '#EF4444' } }, { type: 'line', yAxisIndex: 1, data: (f.pareto ?? []).map((p: any) => Math.round((100 * (run += p.marks_lost)) / tot)), itemStyle: { color: RED } }] };
          })()} />
        </Card>
        <Card title="Time sinks" sub="Average seconds per question by chapter (lollipop)">
          <Chart show={(f.time_sinks ?? []).length > 0} option={{ grid: { ...grid, right: 50 }, tooltip: {}, xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: '{value}s' } }, yAxis: { type: 'category', inverse: true, data: (f.time_sinks ?? []).map((c: any) => c.chapter) }, series: [{ type: 'bar', barWidth: 2, itemStyle: { color: ACC2 }, data: (f.time_sinks ?? []).map((c: any) => c.avg_seconds) }, { type: 'scatter', symbolSize: 12, itemStyle: { color: ACC }, data: (f.time_sinks ?? []).map((c: any) => c.avg_seconds), label: { show: true, position: 'right', formatter: '{c}s' } }] }} />
        </Card>
        <Card title="Speed against accuracy by chapter" sub="Bubble size = answers. Top-left is the ideal corner">
          <Chart show={(f.chapters_all ?? []).some((c: any) => c.avg_seconds != null)} option={{ grid, tooltip: { formatter: (p: any) => `${p.data[3]}<br/>${p.data[0]}s · ${p.data[1]}%` }, xAxis: { type: 'value', name: 'seconds per question', nameLocation: 'middle', nameGap: 24 }, yAxis: pctAxis, series: [{ type: 'scatter', symbolSize: (d: any) => 8 + Math.sqrt(d[2]) * 1.6, data: (f.chapters_all ?? []).filter((c: any) => c.avg_seconds != null && c.accuracy != null).map((c: any) => [c.avg_seconds, c.accuracy, c.answered, c.chapter]), itemStyle: { color: ACC, opacity: 0.5 } }] }} />
        </Card>

        <Card title="Answer flow (Sankey)" sub="How the questions turned into right and wrong answers" span={2}>
          <Chart height={340} show={!!f.funnel?.questions} option={{ tooltip: {}, series: [{ type: 'sankey', left: 10, right: 90, nodeWidth: 18, nodeGap: 18, emphasis: { focus: 'adjacency' }, lineStyle: { opacity: 0.45 }, label: { fontWeight: 600, color: INK }, data: [{ name: 'Questions', itemStyle: { color: ACC } }, { name: 'Attempted', itemStyle: { color: CH } }, { name: 'Skipped', itemStyle: { color: GREY } }, { name: 'Right', itemStyle: { color: GRN } }, { name: 'Wrong', itemStyle: { color: RED } }], links: [{ source: 'Questions', target: 'Attempted', value: f.funnel?.attempted }, { source: 'Questions', target: 'Skipped', value: (f.funnel?.questions ?? 0) - (f.funnel?.attempted ?? 0) }, { source: 'Attempted', target: 'Right', value: f.funnel?.right }, { source: 'Attempted', target: 'Wrong', value: f.funnel?.wrong }] }] }} />
        </Card>
        <Card title="Guessing and skipping" sub="Wrong answers given in under 15 seconds">
          <Chart show={quickShare != null} option={{ series: [{ type: 'gauge', radius: '90%', progress: { show: true, width: 14, itemStyle: { color: RED } }, axisLine: { lineStyle: { width: 14 } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, pointer: { show: false }, detail: { formatter: '{value}%', fontSize: 26, fontWeight: 700, offsetCenter: [0, '10%'] }, title: { offsetCenter: [0, '45%'], fontSize: 11 }, data: [{ value: quickShare, name: `${quick} of ${wrongAll} wrong answers were quick` }] }] }} />
        </Card>
        <Card title="Practice calendar" sub="Questions answered per day, last 12 weeks" span={2}>
          <Chart height={240} show={(f.calendar_84_days ?? []).some((d: any) => d.questions)} option={{ tooltip: { formatter: (p: any) => `${p.value[0]}: ${p.value[1]} questions` }, visualMap: { show: false, min: 0, max: Math.max(...(f.calendar_84_days ?? []).map((d: any) => d.questions), 1), inRange: { color: ['#DCE3EC', ACC_D, '#4338CA'] } }, calendar: { range: [f.calendar_84_days?.[0]?.date, f.calendar_84_days?.slice(-1)[0]?.date], cellSize: ['auto', 20], top: 24, left: 40, right: 10, itemStyle: { borderWidth: 3, borderColor: '#fff' }, yearLabel: { show: false }, dayLabel: { firstDay: 1 }, splitLine: { show: false } }, series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: (f.calendar_84_days ?? []).map((d: any) => [d.date, d.questions]) }] }} />
        </Card>
        <Card title="Questions by weekday" sub="Average questions on days you practised">
          <Chart show={(f.weekday ?? []).some((d: any) => d.average_questions)} option={{ grid, tooltip: {}, xAxis: { type: 'category', data: (f.weekday ?? []).map((d: any) => d.day) }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: (f.weekday ?? []).map((d: any) => d.average_questions), itemStyle: { color: ACC_D }, label: { show: true } }] }} />
        </Card>
        <Card title="Predicted rank by mock" sub="Estimated when each mock was submitted">
          <Chart show={mocks.some((m) => m.rank)} option={{ grid: { ...grid }, tooltip: {}, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value', inverse: true, axisLabel: { formatter: (v: number) => v.toLocaleString('en-IN') } }, series: [{ type: 'line', symbolSize: 10, itemStyle: { color: ACC }, data: mocks.map((m) => m.rank?.predicted_rank ?? null) }, { type: 'line', lineStyle: { type: 'dashed', color: GREY }, symbol: 'none', data: mocks.map((m) => m.rank?.rank_range?.lower ?? null) }, { type: 'line', lineStyle: { type: 'dashed', color: GREY }, symbol: 'none', data: mocks.map((m) => m.rank?.rank_range?.upper ?? null) }] }} />
        </Card>


        <Card title="Weekly activity" sub="Bars: questions per week. Line: accuracy" span={2}>
          <Chart show={(f.weekly ?? []).length > 0} option={{ grid: { ...grid, right: 44 }, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: (f.weekly ?? []).map((x: any) => day(x.week_start)) }, yAxis: [{ type: 'value' }, { ...pctAxis, splitLine: { show: false } }], series: [{ name: 'Questions', type: 'bar', data: (f.weekly ?? []).map((x: any) => x.questions), itemStyle: { color: ACC }, label: { show: true, position: 'top' } }, { name: 'Accuracy', type: 'line', yAxisIndex: 1, data: (f.weekly ?? []).map((x: any) => x.accuracy), itemStyle: { color: PH }, lineStyle: { color: PH } }] }} />
        </Card>
        <Card title="Questions practised, running total" sub="Adds up week by week">
          <Chart show={(f.weekly ?? []).length > 1} option={(() => { let t = 0; return { grid, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', boundaryGap: false, data: (f.weekly ?? []).map((x: any) => day(x.week_start)) }, yAxis: { type: 'value' }, series: [{ type: 'line', data: (f.weekly ?? []).map((x: any) => (t += x.questions)), areaStyle: { color: ACC, opacity: 0.3 }, lineStyle: { color: ACC }, itemStyle: { color: ACC } }] }; })()} />
        </Card>
        <Card title="Net marks by subject, per mock" sub="Marks earned minus negative marks">
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value' }, series: subjectNames.map((n) => ({ name: n, type: 'bar', data: mocks.map((m) => m.subjects.find((x: any) => x.name === n)?.net_marks ?? 0), itemStyle: { color: SUBJECT_COLOR(n) }, label: { show: true, position: 'top', fontSize: 11 } })) }} />
        </Card>
        <Card title="Marks lost per mock" sub="Skipped, wrong answers and negative marking" span={2}>
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value' }, series: [['Skipped questions', 'marks_not_earned_skipped', GREY], ['Wrong answers', 'marks_not_earned_wrong', PH], ['Negative marks', 'negative_marks', RED]].map(([n, k, c]) => ({ name: n, type: 'bar', stack: 'lost', data: mocks.map((m) => m[k as string]), itemStyle: { color: c }, label: { show: true, color: '#fff', fontSize: 11 } })) }} />
        </Card>
        <Card title="Latest mock by subject" sub="Right, wrong and skipped (100% bars)">
          <Chart show={!!last} option={{ grid: { ...grid, right: 20 }, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } }, yAxis: { type: 'category', data: (last?.subjects ?? []).map((x: any) => x.name) }, series: [['Right', 'right', GRN], ['Wrong', 'wrong', RED], ['Skipped', 'skipped', GREY]].map(([n, k, c]) => ({ name: n, type: 'bar', stack: 'p', data: (last?.subjects ?? []).map((x: any) => { const t = x.right + x.wrong + x.skipped; return t ? Math.round((1000 * x[k as string]) / t) / 10 : 0; }), itemStyle: { color: c }, label: { show: true, color: '#fff', formatter: '{c}%' } })) }} />
        </Card>
        <Card title="Mock score against time used" sub="Each dot is a mock. Bigger dot = later">
          <Chart show={mocks.length > 1} option={{ grid, tooltip: { formatter: (p: any) => `${p.data[2]}<br/>${p.data[0]} min · ${p.data[1]} marks` }, xAxis: { type: 'value', name: 'minutes used', nameLocation: 'middle', nameGap: 28, scale: true }, yAxis: { type: 'value', name: 'score', scale: true }, series: [{ type: 'scatter', symbolSize: (d: any) => 14 + d[3] * 6, data: mocks.map((m, i) => [m.time_minutes, m.score, m.name, i]), itemStyle: { color: ACC } }] }} />
        </Card>
        <Card title="Concept movers" sub="Change in accuracy, earlier attempts against recent ones" span={2}>
          <Chart show={(w.improving_concepts ?? []).length + (w.declining_concepts ?? []).length > 0} option={(() => {
            const rows = [...(w.improving_concepts ?? []), ...(w.declining_concepts ?? [])].map((c: any) => ({ name: c.name, d: Math.round((c.recent - c.earlier) * 10) / 10 })).sort((a, b) => a.d - b.d);
            return { grid: { ...grid, right: 40 }, tooltip: {}, xAxis: { type: 'value', axisLabel: { formatter: '{value} pts' } }, yAxis: { type: 'category', data: rows.map((x) => x.name), axisLabel: { width: 200, overflow: 'truncate' } }, series: [{ type: 'bar', data: rows.map((x) => ({ value: x.d, itemStyle: { color: x.d >= 0 ? GRN : RED, borderRadius: x.d >= 0 ? [0, 8, 8, 0] : [8, 0, 0, 8] } })), label: { show: true, position: 'right', formatter: '{c} pts' } }] };
          })()} />
        </Card>
        <Card title="Weakest chapters" sub="Accuracy, lowest first (5 or more answers)">
          <Chart height={Math.max(300, Math.min(8, (f.chapters_all ?? []).length) * 44 + 40)} show={(f.chapters_all ?? []).length > 0} option={(() => {
            const rows = [...(f.chapters_all ?? [])].filter((c: any) => c.accuracy != null).sort((a: any, b: any) => a.accuracy - b.accuracy).slice(0, 8).reverse();
            return { grid: { ...grid, right: 50 }, tooltip: {}, xAxis: pctAxis, yAxis: { type: 'category', data: rows.map((c: any) => c.chapter), axisLabel: { width: 150, overflow: 'truncate' } }, series: [{ type: 'bar', data: rows.map((c: any) => ({ value: c.accuracy, itemStyle: { color: SUBJECT_COLOR(c.subject), borderRadius: [0, 8, 8, 0] } })), label: { show: true, position: 'right', formatter: '{c}%' } }] };
          })()} />
        </Card>
        <Card title="Quick guesses and skipped-after-look" sub="Wrong in under 15 s, and left blank after 45 s or more" span={2}>
          <Chart show={(f.guessing_by_subject ?? []).length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: {}, xAxis: { type: 'category', data: (f.guessing_by_subject ?? []).map((g: any) => g.subject) }, yAxis: { type: 'value' }, series: [{ name: 'Wrong in under 15 s', type: 'bar', data: (f.guessing_by_subject ?? []).map((g: any) => g.quick_wrong), itemStyle: { color: RED }, label: { show: true, position: 'top' } }, { name: 'Skipped after 45 s+', type: 'bar', data: (f.guessing_by_subject ?? []).map((g: any) => (f.skipped_after_look ?? []).find((k: any) => k.subject === g.subject)?.count ?? 0), itemStyle: { color: PH }, label: { show: true, position: 'top' } }] }} />
        </Card>
        <Card title="Practice by weekday" sub="Questions on the days you practise (rose chart)">
          <Chart show={(f.weekday ?? []).some((d: any) => d.average_questions)} option={{ tooltip: {}, series: [{ type: 'pie', roseType: 'radius', radius: ['18%', '72%'], itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, label: { formatter: '{b}', color: INK }, data: (f.weekday ?? []).filter((d: any) => d.average_questions).map((d: any, i: number) => ({ name: d.day, value: d.average_questions, itemStyle: { color: [ACC, CH, BI, PH, RED, '#0891B2', '#475569'][i % 7] } })) }] }} />
        </Card>
        <Card title="What you practise" sub="Tests taken by type">
          <Chart show={Object.keys(w.activity?.by_type ?? {}).length > 0} option={{ tooltip: { trigger: 'item' }, legend: { top: 0 }, series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '56%'], itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 8 }, label: { show: true, formatter: '{c}', color: INK }, data: Object.entries(w.activity?.by_type ?? {}).map(([k, v], i) => ({ name: k, value: v, itemStyle: { color: [ACC, CH, BI, PH, RED][i % 5] } })) }] }} />
        </Card>
        <Card title="Every test, over time" sub="Score of each test taken. Big dots are full mocks" span={2}>
          <Chart show={trend.length > 1} option={{ grid: { ...grid, right: 30 }, tooltip: { formatter: (p: any) => `${p.data[2]}<br/>${p.data[1]}%` }, xAxis: { type: 'time' }, yAxis: pctAxis, series: [{ type: 'scatter', symbolSize: (d: any) => (d[3] === 'course' ? 18 : 10), data: trend.map((t: any) => [t.date, t.percentage, t.name, t.type]), itemStyle: { color: (p: any) => (p.data[3] === 'course' ? ACC : p.data[3] === 'chapter' ? BI : PH), opacity: 0.85 } }] }} />
        </Card>
        <Card title="AI insights and improvement plan" sub="Written from this student's numbers" span={3}>
          <InsightsAndPlan draft={draft} plan={numbers?.plan ?? []} />
        </Card>
        <Card title="Concepts getting better" sub="First half against second half of attempts">
          {tbl([{ title: 'Concept', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Change', render: (_: any, r: any) => <Tag good>{r.earlier}% to {r.recent}%</Tag> }], [...(w.improving_concepts ?? [])].sort((a: any, b: any) => (b.recent - b.earlier) - (a.recent - a.earlier)))}
        </Card>
        <Card title="Concepts slipping" sub="Revise these first">
          {tbl([{ title: 'Concept', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Change', render: (_: any, r: any) => <Tag>{r.earlier}% to {r.recent}%</Tag> }], [...(w.declining_concepts ?? [])].sort((a: any, b: any) => (b.earlier - b.recent) - (a.earlier - a.recent)), (r: any) => r.name, 'No concept has dropped by 15 points or more (needs 6+ answers on a concept)')}
        </Card>

        <Card title="Subject summary" sub="All tests">
          {tbl([{ title: 'Subject', dataIndex: 'name' }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Skipped', dataIndex: 'skip_rate', render: pct }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], [...subs].sort((a, b) => b.attempted - a.attempted), 'subject_id')}
        </Card>
        <Card title="Difficulty table" sub="Accuracy by level">
          {tbl([{ title: 'Subject', dataIndex: 'name' }, ...[1, 2, 3].map((lv) => ({ title: `Level ${lv}`, render: (_: any, r: any) => pct((r.by_difficulty ?? []).find((d: any) => d.level === lv)?.accuracy) }))], [...subs].sort((a, b) => b.attempted - a.attempted), 'subject_id')}
        </Card>
        <Card title="Time buckets" sub="Answers and accuracy by time taken">
          {tbl([{ title: 'Time', dataIndex: 'label' }, { title: 'Answers', dataIndex: 'answers' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Wrong', dataIndex: 'wrong' }], [...(f.time_buckets ?? [])].sort((a: any, b: any) => b.answers - a.answers), 'label')}
        </Card>
        <Card title="Mock comparison" sub="Full mocks side by side, newest first" span={2}>
          {tbl([{ title: 'Mock', dataIndex: 'name' }, { title: 'Score', dataIndex: 'score' }, { title: '%', dataIndex: 'percentage' }, { title: 'Right', dataIndex: 'right' }, { title: 'Wrong', dataIndex: 'wrong' }, { title: 'Skipped', dataIndex: 'skipped' }, { title: 'Time', render: (_: any, r: any) => `${r.time_minutes} / ${r.limit_minutes} min` }], [...mocks].reverse(), 'date')}
        </Card>
        <Card title="Guessing report" sub="Fast wrong answers by subject">
          {tbl([{ title: 'Subject', dataIndex: 'subject' }, { title: 'Under 15 s', dataIndex: 'quick_wrong' }, { title: 'All wrong', dataIndex: 'wrong' }], [...(f.guessing_by_subject ?? [])].sort((a: any, b: any) => b.quick_wrong - a.quick_wrong), 'subject')}
        </Card>
        <Card title="Skipped after a long look" sub="Questions left blank after 45 seconds or more">
          {tbl([{ title: 'Subject', dataIndex: 'subject' }, { title: 'Count', dataIndex: 'count' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], [...(f.skipped_after_look ?? [])].sort((a: any, b: any) => b.count - a.count), 'subject')}
        </Card>
        <Card title="Weekly activity" sub="Last 8 active weeks" span={2}>
          {tbl([{ title: 'Week of', dataIndex: 'week_start', render: day }, { title: 'Tests', dataIndex: 'tests' }, { title: 'Questions', dataIndex: 'questions' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }], [...(f.weekly ?? [])].reverse(), 'week_start')}
        </Card>
        <Card title="Rank prediction by mock" sub="Stored with each mock" span={2}>
          {tbl([{ title: 'Mock', dataIndex: 'name' }, { title: 'Percentile', render: (_: any, r: any) => r.rank?.percentile ?? '-' }, { title: 'Predicted rank', render: (_: any, r: any) => r.rank?.predicted_rank?.toLocaleString('en-IN') ?? '-' }, { title: 'Range', render: (_: any, r: any) => (r.rank?.rank_range ? `${r.rank.rank_range.lower.toLocaleString('en-IN')} to ${r.rank.rank_range.upper.toLocaleString('en-IN')}` : '-') }], [...mocks].reverse(), 'date')}
        </Card>
        <Card title="Strongest chapters" sub="Where marks are safe">
          {tbl([{ title: 'Chapter', dataIndex: 'chapter' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'answered' }], f.strongest_chapters ?? [], 'chapter')}
        </Card>
        <Card title="Chapters to work on first" sub="Most answered first, 5 or more answers" span={2}>
          {tbl([{ title: 'Chapter', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], [...(w.chapters ?? [])].sort((a: any, b: any) => b.attempted - a.attempted).slice(0, 12), (r: any) => r.name + r.subject)}
        </Card>
        <Card title="Test history" sub="Newest first" span={3}>
          {tbl([{ title: 'Date', dataIndex: 'date', render: day }, { title: 'Test', dataIndex: 'name' }, { title: 'Type', dataIndex: 'type' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Attempted', dataIndex: 'attempt_rate', render: pct }, { title: 'Score %', dataIndex: 'percentage', render: pct }], [...(w.test_trend ?? [])].sort((a: any, b: any) => String(b.date).localeCompare(String(a.date))), (r: any) => `${r.date}${r.name}`)}
        </Card>
      </div>
      </>}
    </div>
    </ColsCtx.Provider>
  );
};
