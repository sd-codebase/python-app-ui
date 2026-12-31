/* Pro plans and prices per app: the 4 plans, trial days and the early-bird end date. Saved as app settings, used at once. */
import { useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { Failed, Title } from './common';
import { day, money, planName, type AppPlans, type Plan } from './subs';

const CODE_PLANS = new Set(['m6', 'y1']);
type Num = 'days' | 'show' | 'sell' | 'code' | 'premium' | 'earn';

const Editor = ({ row }: { row: AppPlans }) => {
  const qc = useQueryClient();
  const [plans, setPlans] = useState<Plan[]>(row.plans);
  const [early, setEarly] = useState(row.trial_days_early);
  const [trial, setTrial] = useState(row.trial_days);
  const [until, setUntil] = useState(row.early_bird_until);
  const save = useMutation({
    mutationFn: () => api<AppPlans>(`/subscriptions/plans/${row.app}`, { plans, trial_days_early: early, trial_days: trial, early_bird_until: until.trim() }, 'PUT'),
    onSuccess: () => { message.success(`Saved for ${row.name}. The app uses it at once.`); qc.invalidateQueries({ queryKey: ['sub-plans'] }); },
    onError: (e: Error) => message.error(e.message),
  });
  const set = (i: number, k: Num, v: number | null) => setPlans(plans.map((p, j) => (j === i ? { ...p, [k]: v ?? 0 } : p)));
  const cell = (k: Num, codeOnly = false) => (v: number | undefined, p: Plan, i: number) =>
    codeOnly && !CODE_PLANS.has(p.id) ? <Typography.Text type="secondary">—</Typography.Text>
      : <InputNumber min={k === 'earn' ? 0 : 1} value={v} onChange={(x) => set(i, k, x)} style={{ width: 100 }} aria-label={`${planName(p.id)} ${k}`} />;
  const changed = JSON.stringify([plans, early, trial, until]) !== JSON.stringify([row.plans, row.trial_days_early, row.trial_days, row.early_bird_until]);
  return (
    <Card title={<Space>{row.name}<Tag>Tier {row.tier}</Tag>{row.is_default.plans && <Tag color="blue">standard prices</Tag>}</Space>}>
      <Table<Plan> rowKey="id" size="small" pagination={false} dataSource={plans} scroll={{ x: true }}
        columns={[
          { title: 'Plan', dataIndex: 'id', render: planName },
          { title: 'Days', dataIndex: 'days', render: cell('days') },
          { title: 'Show ₹ (crossed out)', dataIndex: 'show', render: cell('show') },
          { title: 'Sell ₹ (web, Play)', dataIndex: 'sell', render: cell('sell') },
          { title: 'Partner code ₹', dataIndex: 'code', render: cell('code', true) },
          { title: 'Premium pays ₹', dataIndex: 'premium', render: cell('premium', true) },
          { title: 'Partner earns ₹', dataIndex: 'earn', render: cell('earn', true) },
        ]} />
      <Form layout="vertical" style={{ marginTop: 16 }}>
        <Space wrap align="start" size={24}>
          <Form.Item label="Early-bird end date" extra={until ? `Yearly plan sells at the code price (${money(plans.find((p) => p.id === 'y1')?.code)}) until 00:00 IST on ${day(until)}` : 'Empty = no early bird'}>
            <Input type="date" value={until.slice(0, 10)} onChange={(e) => setUntil(e.target.value)} style={{ width: 200 }} allowClear />
          </Form.Item>
          <Form.Item label="Trial in early bird (days)"><InputNumber min={0} max={365} value={early} onChange={(v) => setEarly(v ?? 0)} /></Form.Item>
          <Form.Item label="Trial after early bird (days)"><InputNumber min={0} max={365} value={trial} onChange={(v) => setTrial(v ?? 0)} /></Form.Item>
        </Space>
      </Form>
      <Space>
        <Popconfirm title={`Save plans and prices for ${row.name}?`} description="New purchases use them at once, no release needed." onConfirm={() => save.mutate()}>
          <Button type="primary" loading={save.isPending} disabled={!changed && !row.is_default.plans}>Save settings</Button>
        </Popconfirm>
        {changed && <Button onClick={() => { setPlans(row.plans); setEarly(row.trial_days_early); setTrial(row.trial_days); setUntil(row.early_bird_until); }}>Discard changes</Button>}
      </Space>
    </Card>
  );
};

export const Plans = ({ app }: { app: string }) => {
  const q = useQuery({ queryKey: ['sub-plans'], queryFn: () => api<AppPlans[]>('/subscriptions/plans') });
  const [picked, setPicked] = useState(app);
  const rows = q.data ?? [];
  const row = rows.find((r) => r.app === picked) ?? rows[0];
  const y1 = (r: AppPlans) => r.plans?.find((p) => p.id === 'y1');
  return (
    <>
      <Title>Plans and prices</Title>
      <Typography.Paragraph type="secondary">Admin settings, applied without a release. Partner code, Premium and earning prices apply to 6 months and 1 year only.</Typography.Paragraph>
      <Failed error={q.error as Error | null} />
      <Table<AppPlans> rowKey="app" size="small" loading={q.isFetching} dataSource={rows} pagination={false} scroll={{ x: true }} style={{ marginBottom: 24 }}
        onRow={(r) => ({ onClick: () => setPicked(r.app), style: { cursor: 'pointer', background: r.app === row?.app ? '#e6f4ff' : undefined } })}
        columns={[
          { title: 'App', dataIndex: 'name', render: (n, r) => (r.error ? <Space>{n}<Tag color="red">not reachable</Tag></Space> : n) },
          { title: 'Tier', dataIndex: 'tier' },
          ...['m1', 'm3', 'm6', 'y1'].map((id) => ({ title: planName(id), key: id, render: (_: unknown, r: AppPlans) => {
            const p = r.plans?.find((x) => x.id === id);
            return p ? <span><s style={{ color: '#8c8c8c' }}>{money(p.show)}</s> {money(p.sell)}</span> : '-';
          } })),
          { title: 'Code / Premium / earns (1 year)', key: 'c', render: (_, r) => { const p = y1(r); return p ? `${money(p.code)} / ${money(p.premium)} / ${money(p.earn)}` : '-'; } },
          { title: 'Early bird until', dataIndex: 'early_bird_until', render: (v: string) => (v ? day(v) : '-') },
          { title: 'Trial', key: 't', render: (_, r) => (r.error ? '-' : `${r.trial_days_early} / ${r.trial_days} days`) },
        ]} />
      {row && !row.error && <Editor key={row.app + JSON.stringify(row)} row={row} />}
      {row?.error && <Alert type="error" message={`${row.name} is not reachable right now`} />}
    </>
  );
};
