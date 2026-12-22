/* The heavy performance dashboard. Every number comes from the student's own attempts (computed by the admin service);
   a chart with no data shows "Not enough data yet" instead of a made-up shape. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, type ReactNode } from 'react';
import ReactECharts from 'echarts-for-react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { Table, Tag } from 'antd';

const INK = '#1F2937';
const MUTE = '#5B6472';
const PH = '#B45309';
const CH = '#1D4ED8';
const BI = '#0F766E';
const RED = '#B91C1C';
const GRN = '#15803D';
const ACC = '#4338CA';
const GREY = '#9CA3AF';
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

const Card = ({ title, sub, span = 1, children }: { title: string; sub?: string; span?: number; children: ReactNode }) => (
  <motion.section
    initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.4 }}
    style={{ gridColumn: `span ${span}`, background: '#fff', border: '1px solid #E3E6EB', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}
  >
    <div>
      <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: INK }}>{title}</h3>
      {sub && <p style={{ margin: '2px 0 0', fontSize: 12, color: MUTE }}>{sub}</p>}
    </div>
    {children}
  </motion.section>
);

const Empty = () => <div style={{ padding: '28px 0', textAlign: 'center', fontSize: 12, color: MUTE }}>Not enough data yet</div>;
const Chart = ({ option, height = 230, show = true }: { option: any; height?: number; show?: boolean }) =>
  show ? <ReactECharts option={{ animationDuration: 900, textStyle: { fontFamily: 'Inter, system-ui, sans-serif' }, ...option }} style={{ height }} notMerge /> : <Empty />;

const grid = { left: 48, right: 20, top: 26, bottom: 52, containLabel: false };
const pctAxis = { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#EEF0F4' } } };

const Kpi = ({ label, value, unit, suffix, note }: { label: string; value: number | null; unit?: string; suffix?: string; note?: string }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#fff', border: '1px solid #E3E6EB', borderRadius: 12, padding: '12px 14px' }}>
    <div style={{ fontSize: 12, color: MUTE }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
      <span style={{ fontSize: 24, fontWeight: 700, color: INK }}>{value == null ? '-' : <Count value={value} suffix={suffix} />}</span>
      {unit && value != null && <span style={{ fontSize: 13, color: MUTE }}>{unit}</span>}
    </div>
    {note && <div style={{ fontSize: 12, color: MUTE }}>{note}</div>}
  </motion.div>
);

const tbl = (columns: any[], rows: any[], key: string | ((r: any) => string) = (r: any) => JSON.stringify(r)) => (
  <Table size="small" pagination={false} rowKey={key as any} dataSource={rows} columns={columns} scroll={{ x: true }} locale={{ emptyText: 'Not enough data yet' }} />
);

export const PerformanceDashboard = ({ numbers, web, draft }: { numbers: any; web: any; draft?: { summary: string; tips: string[]; model: string; language: string; generated_at: string } }) => {
  const o = numbers?.overall ?? {};
  const w = web ?? {};
  const f = w.full ?? {};
  const mocks: any[] = f.mocks ?? [];
  const subs: any[] = w.subjects_detail ?? [];
  const last = mocks[mocks.length - 1];
  const prev = mocks[mocks.length - 2];
  const mockNames = mocks.map((m, i) => `${m.name || `Mock ${i + 1}`}`);
  const subjectNames: string[] = Array.from(new Set(mocks.flatMap((m) => m.subjects.map((s: any) => s.name))));
  const rank = last?.rank;
  const quick = (f.guessing_by_subject ?? []).reduce((a: number, g: any) => a + g.quick_wrong, 0);
  const wrongAll = (f.guessing_by_subject ?? []).reduce((a: number, g: any) => a + g.wrong, 0);
  const quickShare = wrongAll ? Math.round((1000 * quick) / wrongAll) / 10 : null;
  const fastest = Math.min(...subs.map((s) => s.avg_seconds).filter((x: any) => typeof x === 'number'));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, background: '#F5F6F8', padding: 12, borderRadius: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
        <Kpi label="Latest mock score" value={last?.score ?? null} unit={last ? `/ ${last.max_score}` : ''} note={last && prev ? `${last.score - prev.score >= 0 ? '+' : ''}${last.score - prev.score} vs previous mock` : undefined} />
        <Kpi label="Overall accuracy" value={o.accuracy ?? null} suffix="%" note={`${o.tests ?? 0} tests`} />
        <Kpi label="Questions attempted" value={o.attempt_rate ?? null} suffix="%" />
        <Kpi label="Avg time per question" value={o.avg_seconds_per_question ?? null} unit="s" />
        <Kpi label="Negative marks lost" value={o.negative_marks_lost ?? null} unit="marks" />
        <Kpi label="Estimated percentile" value={rank?.percentile ?? null} note={rank ? 'from the latest mock' : 'no rank estimate stored'} />
        <Kpi label="Practice days" value={w.activity?.active_days ?? null} unit="days" />
        <Kpi label="Syllabus covered" value={f.coverage?.percent ?? null} suffix="%" note={f.coverage ? `${f.coverage.chapters_tried} of ${f.coverage.chapters_total} chapters` : undefined} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gridAutoFlow: 'dense', gap: 12 }}>
        <Card title="At a glance" sub="Accuracy per subject, attempt rate and syllabus coverage" span={4}>
          <Chart height={150} show={subs.length > 0} option={{
            series: [
              ...subs.map((s, i) => ({ type: 'gauge', center: [`${10 + i * 14}%`, '46%'], radius: '72%', startAngle: 90, endAngle: -270, pointer: { show: false }, progress: { show: true, width: 12, itemStyle: { color: SUBJECT_COLOR(s.name) } }, axisLine: { lineStyle: { width: 12, color: [[1, '#EEF0F4']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { formatter: '{value}%', fontSize: 16, fontWeight: 700, offsetCenter: [0, 0] }, title: { show: true, offsetCenter: [0, '115%'], fontSize: 11 }, data: [{ value: s.accuracy ?? 0, name: s.name }] })),
              { type: 'gauge', center: [`${10 + subs.length * 14}%`, '46%'], radius: '72%', startAngle: 90, endAngle: -270, pointer: { show: false }, progress: { show: true, width: 12, itemStyle: { color: ACC } }, axisLine: { lineStyle: { width: 12, color: [[1, '#EEF0F4']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { formatter: '{value}%', fontSize: 16, fontWeight: 700, offsetCenter: [0, 0] }, title: { show: true, offsetCenter: [0, '115%'], fontSize: 11 }, data: [{ value: o.attempt_rate ?? 0, name: 'Attempted' }] },
              { type: 'gauge', center: [`${24 + subs.length * 14}%`, '46%'], radius: '72%', startAngle: 90, endAngle: -270, pointer: { show: false }, progress: { show: true, width: 12, itemStyle: { color: '#0EA5E9' } }, axisLine: { lineStyle: { width: 12, color: [[1, '#EEF0F4']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { formatter: '{value}%', fontSize: 16, fontWeight: 700, offsetCenter: [0, 0] }, title: { show: true, offsetCenter: [0, '115%'], fontSize: 11 }, data: [{ value: f.coverage?.percent ?? 0, name: 'Syllabus' }] },
            ],
          }} />
        </Card>

        <Card title="Mock score trend" sub="Full mocks, percentage of the maximum" span={2}>
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: [{ type: 'line', smooth: true, symbolSize: 10, data: mocks.map((m) => m.percentage), areaStyle: { opacity: 0.12 }, lineStyle: { width: 3, color: ACC }, itemStyle: { color: ACC }, label: { show: true, formatter: '{c}%' } }] }} />
        </Card>
        <Card title="Where the questions went" sub="Right, wrong and skipped per mock">
          <Chart show={mocks.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value' }, series: [['Right', 'right', GRN], ['Wrong', 'wrong', RED], ['Skipped', 'skipped', GREY]].map(([n, k, c]) => ({ name: n, type: 'bar', stack: 'q', data: mocks.map((m) => m[k as string]), itemStyle: { color: c }, label: { show: true, color: '#fff', fontSize: 10 } })) }} />
        </Card>
        <Card title="Time used per mock" sub="Minutes against the time limit">
          <Chart show={mocks.length > 0} option={{ grid: { ...grid, left: 70 }, tooltip: {}, xAxis: { type: 'value', max: Math.max(...mocks.map((m) => m.limit_minutes || 0), 1) }, yAxis: { type: 'category', data: mockNames }, series: [{ type: 'bar', data: mocks.map((m) => m.time_minutes), itemStyle: { color: ACC }, label: { show: true, position: 'insideRight', color: '#fff', formatter: '{c} min' }, markLine: { symbol: 'none', lineStyle: { color: RED, type: 'dashed' }, label: { formatter: 'limit' }, data: [{ xAxis: mocks[0]?.limit_minutes ?? 0 }] } }] }} />
        </Card>

        <Card title="Subject strength radar" sub="Accuracy, attempt rate, hard-question accuracy, speed (against the fastest subject)">
          <Chart show={subs.length > 0} option={{ tooltip: {}, legend: { bottom: 0 }, radar: { radius: '62%', indicator: [{ name: 'Accuracy', max: 100 }, { name: 'Attempt rate', max: 100 }, { name: 'Hard questions', max: 100 }, { name: 'Speed', max: 100 }] }, series: [{ type: 'radar', data: subs.map((s) => ({ name: s.name, value: [s.accuracy ?? 0, 100 - (s.skip_rate ?? 0), (s.by_difficulty ?? []).slice(-1)[0]?.accuracy ?? 0, s.avg_seconds ? Math.min(100, Math.round((100 * fastest) / s.avg_seconds)) : 0], lineStyle: { color: SUBJECT_COLOR(s.name), width: 2 }, itemStyle: { color: SUBJECT_COLOR(s.name) }, areaStyle: { opacity: 0.12 } })) }] }} />
        </Card>
        <Card title="Accuracy by subject and difficulty" sub="Level 1 easy to level 3 hard" span={2}>
          <Chart show={subs.length > 0} option={{ grid, tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, xAxis: { type: 'category', data: subs.map((s) => s.name) }, yAxis: pctAxis, series: [1, 2, 3].map((lv) => ({ name: `Level ${lv}`, type: 'bar', data: subs.map((s) => (s.by_difficulty ?? []).find((d: any) => d.level === lv)?.accuracy ?? null), itemStyle: { color: ['#9CA3AF', '#6B7280', '#1F2937'][lv - 1] }, label: { show: true, fontSize: 10, formatter: '{c}' } })) }} />
        </Card>
        <Card title="Overall outcome" sub="All questions in every test">
          <Chart show={!!f.funnel?.questions} option={{ tooltip: {}, series: [{ type: 'pie', radius: ['52%', '78%'], label: { formatter: '{b}\n{d}%' }, data: [{ name: 'Right', value: f.funnel?.right, itemStyle: { color: GRN } }, { name: 'Wrong', value: f.funnel?.wrong, itemStyle: { color: RED } }, { name: 'Skipped', value: (f.funnel?.questions ?? 0) - (f.funnel?.attempted ?? 0), itemStyle: { color: GREY } }] }] }} />
        </Card>

        <Card title="How long each question took" sub="Bars: answers. Line: accuracy" span={2}>
          <Chart show={(f.time_buckets ?? []).some((b: any) => b.answers)} option={{ grid: { ...grid, right: 44 }, tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, xAxis: { type: 'category', data: (f.time_buckets ?? []).map((b: any) => b.label) }, yAxis: [{ type: 'value' }, { ...pctAxis, splitLine: { show: false } }], series: [{ name: 'Answers', type: 'bar', data: (f.time_buckets ?? []).map((b: any) => b.answers), itemStyle: { color: '#A5B4FC' }, label: { show: true } }, { name: 'Accuracy', type: 'line', yAxisIndex: 1, data: (f.time_buckets ?? []).map((b: any) => b.accuracy), itemStyle: { color: RED }, lineStyle: { width: 2.5 } }] }} />
        </Card>
        <Card title="Subject accuracy across mocks" sub="One line per subject" span={2}>
          <Chart show={mocks.length > 1} option={{ grid, tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, xAxis: { type: 'category', data: mockNames }, yAxis: pctAxis, series: subjectNames.map((n) => ({ name: n, type: 'line', symbolSize: 9, data: mocks.map((m) => m.subjects.find((s: any) => s.name === n)?.accuracy ?? null), lineStyle: { width: 3, color: SUBJECT_COLOR(n) }, itemStyle: { color: SUBJECT_COLOR(n) }, label: { show: true, formatter: '{c}%' } })) }} />
        </Card>
        <Card title="Question funnel" sub="From questions set to right answers">
          <Chart show={!!f.funnel?.questions} option={{ tooltip: {}, series: [{ type: 'funnel', left: '8%', width: '84%', label: { formatter: '{b}: {c}' }, data: [{ name: 'Questions set', value: f.funnel?.questions }, { name: 'Attempted', value: f.funnel?.attempted }, { name: 'Right', value: f.funnel?.right }] }] }} />
        </Card>
        <Card title="Syllabus treemap" sub="Area = questions answered. Colour = accuracy" span={2}>
          <Chart show={(f.chapters_all ?? []).length > 0} option={{ tooltip: { formatter: (p: any) => `${p.name}<br/>${p.value} answers · ${p.data.acc}%` }, series: [{ type: 'treemap', roam: false, breadcrumb: { show: false }, label: { formatter: (p: any) => `${p.name}\n${p.data.acc}%`, color: INK }, data: (f.chapters_all ?? []).map((c: any) => ({ name: c.chapter, value: c.answered, acc: c.accuracy ?? 0, itemStyle: { color: (c.accuracy ?? 0) < 35 ? '#FCA5A5' : (c.accuracy ?? 0) < 55 ? '#FDE68A' : (c.accuracy ?? 0) < 75 ? '#BBF7D0' : '#4ADE80', borderColor: '#fff', borderWidth: 2 } })) }] }} />
        </Card>
        <Card title="Time spread per subject" sub="Box: middle half. Line: median. Whiskers: fastest and slowest">
          <Chart show={(f.time_box ?? []).length > 0} option={{ grid, tooltip: {}, xAxis: { type: 'category', data: (f.time_box ?? []).map((b: any) => b.subject) }, yAxis: { type: 'value', axisLabel: { formatter: '{value}s' } }, series: [{ type: 'boxplot', data: (f.time_box ?? []).map((b: any) => [b.min, b.q1, b.median, b.q3, b.max]), itemStyle: { color: '#C7D2FE', borderColor: ACC } }] }} />
        </Card>

        <Card title="Where the latest mock's marks went" sub="From the maximum to the score" span={2}>
          <Chart show={!!f.latest_mock_waterfall} option={(() => {
            const wf = f.latest_mock_waterfall ?? {};
            const steps = [['Maximum', wf.maximum], ['Skipped', -wf.skipped_not_earned], ['Wrong (not earned)', -wf.wrong_not_earned], ['Negative marks', -wf.negative_marks], ['Score', wf.score]];
            let run = 0;
            const base: number[] = []; const vals: number[] = [];
            steps.forEach(([, v], i) => { const n = v as number; if (i === 0 || i === steps.length - 1) { base.push(0); vals.push(n); run = n; } else { run += n; base.push(run); vals.push(-n); } });
            return { grid, tooltip: {}, xAxis: { type: 'category', data: steps.map((s) => s[0]) }, yAxis: { type: 'value' }, series: [{ type: 'bar', stack: 'w', itemStyle: { color: 'transparent' }, data: base }, { type: 'bar', stack: 'w', label: { show: true, position: 'top' }, data: vals.map((v, i) => ({ value: v, itemStyle: { color: i === 0 ? '#6B7280' : i === steps.length - 1 ? ACC : i === 3 ? RED : '#FCA5A5' } })) }] };
          })()} />
        </Card>
        <Card title="Share of time by subject" sub="How each mock's time was split">
          <Chart show={mocks.length > 1 && mocks.every((m) => m.subjects.every((s: any) => s.time_share != null))} option={{ grid, tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, xAxis: { type: 'category', boundaryGap: false, data: mockNames }, yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } }, series: subjectNames.map((n) => ({ name: n, type: 'line', stack: 't', areaStyle: { opacity: 0.75 }, lineStyle: { width: 0 }, itemStyle: { color: SUBJECT_COLOR(n) }, data: mocks.map((m) => m.subjects.find((s: any) => s.name === n)?.time_share ?? 0) })) }} />
        </Card>
        <Card title="Marks earned per minute" sub="Net marks for each minute spent">
          <Chart show={(f.marks_per_minute ?? []).some((m: any) => m.per_minute != null)} option={{ grid: { ...grid, left: 80 }, tooltip: {}, xAxis: { type: 'value' }, yAxis: { type: 'category', data: (f.marks_per_minute ?? []).map((m: any) => m.subject) }, series: [{ type: 'bar', data: (f.marks_per_minute ?? []).map((m: any) => ({ value: m.per_minute, itemStyle: { color: SUBJECT_COLOR(m.subject) } })), label: { show: true, formatter: '{c} / min' } }] }} />
        </Card>

        <Card title="Chapter heatmap across mocks" sub="Accuracy per chapter and mock (chapters answered in 2 or more mocks)" span={2}>
          <Chart height={Math.max(180, (f.heatmap ?? []).length * 28 + 60)} show={(f.heatmap ?? []).length > 0} option={{ grid: { left: 190, right: 20, top: 10, bottom: 70 }, tooltip: {}, xAxis: { type: 'category', data: mockNames, splitArea: { show: true } }, yAxis: { type: 'category', data: (f.heatmap ?? []).map((h: any) => h.chapter) }, visualMap: { min: 0, max: 100, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, inRange: { color: ['#FCA5A5', '#FDE68A', '#4ADE80'] } }, series: [{ type: 'heatmap', label: { show: true, formatter: (p: any) => (p.value[2] == null ? '' : `${p.value[2]}%`) }, data: (f.heatmap ?? []).flatMap((h: any, yi: number) => h.values.map((v: number | null, xi: number) => [xi, yi, v]).filter((d: any) => d[2] != null)) }] }} />
        </Card>
        <Card title="Chapter progress: first mock to latest" sub="Each line is a chapter (slope chart)">
          <Chart show={(f.movement ?? []).length > 0} option={{ grid: { ...grid, right: 90 }, tooltip: { trigger: 'item' }, xAxis: { type: 'category', data: ['First mock', 'Latest mock'] }, yAxis: pctAxis, series: (f.movement ?? []).map((m: any) => ({ name: m.chapter, type: 'line', symbolSize: 8, data: [m.first, m.latest], endLabel: { show: true, formatter: '{a}', fontSize: 10 }, lineStyle: { color: m.latest >= m.first ? GRN : RED, width: 2 }, itemStyle: { color: m.latest >= m.first ? GRN : RED } })) }} />
        </Card>
        <Card title="Marks lost by chapter (Pareto)" sub="Bars: marks lost to wrong answers. Line: running share" span={2}>
          <Chart show={(f.pareto ?? []).length > 0} option={(() => {
            const tot = (f.pareto ?? []).reduce((a: number, p: any) => a + p.marks_lost, 0) || 1; let run = 0;
            return { grid: { ...grid, right: 44 }, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: (f.pareto ?? []).map((p: any) => p.chapter), axisLabel: { interval: 0, rotate: 20, fontSize: 10 } }, yAxis: [{ type: 'value' }, { type: 'value', max: 100, axisLabel: { formatter: '{value}%' }, splitLine: { show: false } }], series: [{ type: 'bar', data: (f.pareto ?? []).map((p: any) => p.marks_lost), itemStyle: { color: '#FCA5A5' } }, { type: 'line', yAxisIndex: 1, data: (f.pareto ?? []).map((p: any) => Math.round((100 * (run += p.marks_lost)) / tot)), itemStyle: { color: RED } }] };
          })()} />
        </Card>
        <Card title="Time sinks" sub="Average seconds per question by chapter (lollipop)">
          <Chart show={(f.time_sinks ?? []).length > 0} option={{ grid: { ...grid, left: 130 }, tooltip: {}, xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: '{value}s' } }, yAxis: { type: 'category', inverse: true, data: (f.time_sinks ?? []).map((c: any) => c.chapter) }, series: [{ type: 'bar', barWidth: 2, itemStyle: { color: '#A5B4FC' }, data: (f.time_sinks ?? []).map((c: any) => c.avg_seconds) }, { type: 'scatter', symbolSize: 12, itemStyle: { color: ACC }, data: (f.time_sinks ?? []).map((c: any) => c.avg_seconds), label: { show: true, position: 'right', formatter: '{c}s' } }] }} />
        </Card>
        <Card title="Speed against accuracy by chapter" sub="Bubble size = answers. Top-left is the ideal corner">
          <Chart show={(f.chapters_all ?? []).some((c: any) => c.avg_seconds != null)} option={{ grid, tooltip: { formatter: (p: any) => `${p.data[3]}<br/>${p.data[0]}s · ${p.data[1]}%` }, xAxis: { type: 'value', name: 'seconds per question', nameLocation: 'middle', nameGap: 24 }, yAxis: pctAxis, series: [{ type: 'scatter', symbolSize: (d: any) => 8 + Math.sqrt(d[2]) * 1.6, data: (f.chapters_all ?? []).filter((c: any) => c.avg_seconds != null && c.accuracy != null).map((c: any) => [c.avg_seconds, c.accuracy, c.answered, c.chapter]), itemStyle: { color: ACC, opacity: 0.5 } }] }} />
        </Card>

        <Card title="Answer flow (Sankey)" sub="How the questions turned into right and wrong answers" span={2}>
          <Chart show={!!f.funnel?.questions} option={{ tooltip: {}, series: [{ type: 'sankey', left: 10, right: 80, nodeWidth: 18, emphasis: { focus: 'adjacency' }, data: [{ name: 'Questions' }, { name: 'Attempted' }, { name: 'Skipped' }, { name: 'Right' }, { name: 'Wrong' }], links: [{ source: 'Questions', target: 'Attempted', value: f.funnel?.attempted }, { source: 'Questions', target: 'Skipped', value: (f.funnel?.questions ?? 0) - (f.funnel?.attempted ?? 0) }, { source: 'Attempted', target: 'Right', value: f.funnel?.right }, { source: 'Attempted', target: 'Wrong', value: f.funnel?.wrong }] }] }} />
        </Card>
        <Card title="Guessing and skipping" sub="Wrong answers given in under 15 seconds">
          <Chart show={quickShare != null} option={{ series: [{ type: 'gauge', radius: '90%', progress: { show: true, width: 14, itemStyle: { color: RED } }, axisLine: { lineStyle: { width: 14 } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, pointer: { show: false }, detail: { formatter: '{value}%', fontSize: 26, fontWeight: 700, offsetCenter: [0, '10%'] }, title: { offsetCenter: [0, '45%'], fontSize: 11 }, data: [{ value: quickShare, name: `${quick} of ${wrongAll} wrong answers were quick` }] }] }} />
        </Card>
        <Card title="Practice calendar" sub="Questions answered per day, last 12 weeks" span={2}>
          <Chart height={190} show={(f.calendar_84_days ?? []).some((d: any) => d.questions)} option={{ tooltip: { formatter: (p: any) => `${p.value[0]}: ${p.value[1]} questions` }, visualMap: { show: false, min: 0, max: Math.max(...(f.calendar_84_days ?? []).map((d: any) => d.questions), 1), inRange: { color: ['#EEF0F4', '#818CF8', '#4338CA'] } }, calendar: { range: [f.calendar_84_days?.[0]?.date, f.calendar_84_days?.slice(-1)[0]?.date], cellSize: ['auto', 20], top: 24, left: 40, right: 10, itemStyle: { borderWidth: 3, borderColor: '#fff' }, yearLabel: { show: false }, dayLabel: { firstDay: 1 }, splitLine: { show: false } }, series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: (f.calendar_84_days ?? []).map((d: any) => [d.date, d.questions]) }] }} />
        </Card>
        <Card title="Questions by weekday" sub="Average questions on days you practised">
          <Chart show={(f.weekday ?? []).some((d: any) => d.average_questions)} option={{ grid, tooltip: {}, xAxis: { type: 'category', data: (f.weekday ?? []).map((d: any) => d.day) }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: (f.weekday ?? []).map((d: any) => d.average_questions), itemStyle: { color: '#818CF8' }, label: { show: true } }] }} />
        </Card>
        <Card title="Predicted rank by mock" sub="Estimated when each mock was submitted">
          <Chart show={mocks.some((m) => m.rank)} option={{ grid: { ...grid, left: 60 }, tooltip: {}, xAxis: { type: 'category', data: mockNames }, yAxis: { type: 'value', inverse: true, axisLabel: { formatter: (v: number) => v.toLocaleString('en-IN') } }, series: [{ type: 'line', symbolSize: 10, itemStyle: { color: ACC }, data: mocks.map((m) => m.rank?.predicted_rank ?? null) }, { type: 'line', lineStyle: { type: 'dashed', color: GREY }, symbol: 'none', data: mocks.map((m) => m.rank?.rank_range?.lower ?? null) }, { type: 'line', lineStyle: { type: 'dashed', color: GREY }, symbol: 'none', data: mocks.map((m) => m.rank?.rank_range?.upper ?? null) }] }} />
        </Card>

        <Card title="AI insights and plan" sub="Written from the numbers above" span={2}>
          {draft ? (
            <div style={{ background: '#EEF2FF', borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: ACC, marginBottom: 6 }}>AI INSIGHTS</div>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: INK, fontWeight: 600 }}>{draft.summary}</p>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: INK }}>{draft.tips.map((t, i) => <li key={i}>{t}</li>)}</ol>
              <div style={{ fontSize: 11, color: MUTE, marginTop: 8 }}>{draft.model} · {draft.language}</div>
            </div>
          ) : <Empty />}
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>{(numbers?.plan ?? []).map((s: any, i: number) => <li key={i}><b>{s.title}</b> {s.detail}</li>)}</ol>
        </Card>
        <Card title="Concepts getting better" sub="First half against second half of attempts">
          {tbl([{ title: 'Concept', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Change', render: (_: any, r: any) => <Tag color="green">{r.earlier}% to {r.recent}%</Tag> }], w.improving_concepts ?? [])}
        </Card>
        <Card title="Concepts slipping" sub="Revise these first">
          {tbl([{ title: 'Concept', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Change', render: (_: any, r: any) => <Tag color="red">{r.earlier}% to {r.recent}%</Tag> }], w.declining_concepts ?? [])}
        </Card>

        <Card title="Subject summary" sub="All tests">
          {tbl([{ title: 'Subject', dataIndex: 'name' }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Skipped', dataIndex: 'skip_rate', render: pct }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], subs, 'subject_id')}
        </Card>
        <Card title="Difficulty table" sub="Accuracy by level">
          {tbl([{ title: 'Subject', dataIndex: 'name' }, ...[1, 2, 3].map((lv) => ({ title: `Level ${lv}`, render: (_: any, r: any) => pct((r.by_difficulty ?? []).find((d: any) => d.level === lv)?.accuracy) }))], subs, 'subject_id')}
        </Card>
        <Card title="Time buckets" sub="Answers and accuracy by time taken">
          {tbl([{ title: 'Time', dataIndex: 'label' }, { title: 'Answers', dataIndex: 'answers' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Wrong', dataIndex: 'wrong' }], f.time_buckets ?? [], 'label')}
        </Card>
        <Card title="Mock comparison" sub="Full mocks side by side">
          {tbl([{ title: 'Mock', dataIndex: 'name' }, { title: 'Score', dataIndex: 'score' }, { title: '%', dataIndex: 'percentage' }, { title: 'Right', dataIndex: 'right' }, { title: 'Wrong', dataIndex: 'wrong' }, { title: 'Skipped', dataIndex: 'skipped' }, { title: 'Time', render: (_: any, r: any) => `${r.time_minutes} / ${r.limit_minutes} min` }], mocks, 'date')}
        </Card>
        <Card title="Guessing report" sub="Fast wrong answers by subject">
          {tbl([{ title: 'Subject', dataIndex: 'subject' }, { title: 'Under 15 s', dataIndex: 'quick_wrong' }, { title: 'All wrong', dataIndex: 'wrong' }], f.guessing_by_subject ?? [], 'subject')}
        </Card>
        <Card title="Skipped after a long look" sub="Questions left blank after 45 seconds or more">
          {tbl([{ title: 'Subject', dataIndex: 'subject' }, { title: 'Count', dataIndex: 'count' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], f.skipped_after_look ?? [], 'subject')}
        </Card>
        <Card title="Weekly activity" sub="Last 8 active weeks" span={2}>
          {tbl([{ title: 'Week of', dataIndex: 'week_start', render: day }, { title: 'Tests', dataIndex: 'tests' }, { title: 'Questions', dataIndex: 'questions' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }], f.weekly ?? [], 'week_start')}
        </Card>
        <Card title="Rank prediction by mock" sub="Stored with each mock" span={2}>
          {tbl([{ title: 'Mock', dataIndex: 'name' }, { title: 'Percentile', render: (_: any, r: any) => r.rank?.percentile ?? '-' }, { title: 'Predicted rank', render: (_: any, r: any) => r.rank?.predicted_rank?.toLocaleString('en-IN') ?? '-' }, { title: 'Range', render: (_: any, r: any) => (r.rank?.rank_range ? `${r.rank.rank_range.lower.toLocaleString('en-IN')} to ${r.rank.rank_range.upper.toLocaleString('en-IN')}` : '-') }], mocks, 'date')}
        </Card>
        <Card title="Strongest chapters" sub="Where marks are safe">
          {tbl([{ title: 'Chapter', dataIndex: 'chapter' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'answered' }], f.strongest_chapters ?? [], 'chapter')}
        </Card>
        <Card title="Chapters to work on first" sub="Weakest first, 5 or more answers" span={2}>
          {tbl([{ title: 'Chapter', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs }], (w.chapters ?? []).slice(0, 10), (r: any) => r.name + r.subject)}
        </Card>
        <Card title="Test history" sub="Recent tests, newest last" span={4}>
          {tbl([{ title: 'Date', dataIndex: 'date', render: day }, { title: 'Test', dataIndex: 'name' }, { title: 'Type', dataIndex: 'type' }, { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Attempted', dataIndex: 'attempt_rate', render: pct }, { title: 'Score %', dataIndex: 'percentage', render: pct }], [...(w.test_trend ?? [])].reverse(), (r: any) => `${r.date}${r.name}`)}
        </Card>
      </div>
    </div>
  );
};
