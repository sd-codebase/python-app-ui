/* Payments and credits for one app: totals, every purchase, every step of every payment, a student's wallet and ledger, and the packs. */
import { useState } from 'react';
import { Alert, Button, Card, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Statistic, Switch, Table, Tabs, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, PAGE, Title, when } from './common';

type Row = Record<string, any>;
interface Totals { count: number; rupees: number; credits: number }
interface Summary { last_30_days: Record<string, Totals>; all_time: Record<string, Totals>; wallets: { users: number; balance: number }; problems_30_days: number; flags: { credits: boolean; payments: boolean } }
interface Pack { id: string; price: number; credits: { ios: number; android: number; web: number } }
interface Wallet { balance: number | null; ledger: Row[]; purchases: Row[]; events: Row[] }

const PROVIDERS: Record<string, string> = { google: 'Google Play', apple: 'App Store', phonepe: 'Web (PhonePe)', razorpay: 'Web (Razorpay)' };
const STAGES = ['request_received', 'store_verified', 'recorded', 'repeat_request', 'granted', 'consumed', 'consume_failed', 'refused', 'error', 'order_created', 'status_checked', 'webhook_received', 'webhook_bad_signature', 'webhook_other_event', 'webhook_ignored'];
const BAD = new Set(['refused', 'error', 'consume_failed', 'webhook_bad_signature', 'webhook_ignored']);
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const provider = (v: string) => PROVIDERS[v] || v;
const who = (r: Row) => (r.user_name || '(no name)') + (r.whatsapp_number ? ` · ${r.whatsapp_number}` : '');

const useWallet = (app: string, userId: string | null, showPhones: boolean) =>
  useQuery({ queryKey: ['wallet', app, userId, showPhones], enabled: !!userId, queryFn: () => api<Wallet>(`/apps/${app}/payments/users/${userId}/wallet?show_phones=${showPhones}`) });

/** One student's credits: balance, adjust, ledger (newest first), purchases and payment steps. */
export const WalletPanel = ({ app, userId, showPhones }: { app: string; userId: string; showPhones: boolean }) => {
  const qc = useQueryClient();
  const w = useWallet(app, userId, showPhones);
  const [form] = Form.useForm<{ amount: number; reason: string }>();
  const adjust = useMutation({
    mutationFn: (v: { amount: number; reason: string }) => api<{ balance: number }>(`/apps/${app}/payments/users/${userId}/adjust`, v),
    onSuccess: (d) => { message.success(`Done. Balance is now ${d.balance}`); form.resetFields(); qc.invalidateQueries({ queryKey: ['wallet', app, userId] }); },
    onError: (e: Error) => message.error(e.message),
  });
  const d = w.data;
  return (
    <>
      <Failed error={w.error as Error | null} />
      <Space size={32} align="start" wrap style={{ marginBottom: 16 }}>
        <Statistic title="Balance" value={d?.balance ?? 0} loading={w.isFetching} />
        <Form form={form} layout="inline" onFinish={(v) => adjust.mutate(v)}>
          <Form.Item name="amount" rules={[{ required: true, message: 'Amount' }]} extra="Plus adds, minus takes away"><InputNumber placeholder="Amount" style={{ width: 120 }} /></Form.Item>
          <Form.Item name="reason" rules={[{ required: true, min: 3, message: 'Give a reason' }]}><Input placeholder="Reason (required)" style={{ width: 260 }} maxLength={200} /></Form.Item>
          <Popconfirm title="Change this student's credits?" description="It is saved in the ledger with your name and the reason." onConfirm={() => form.submit()} okText="Yes, change">
            <Button type="primary" loading={adjust.isPending}>Add or take credits</Button>
          </Popconfirm>
        </Form>
      </Space>
      <Tabs items={[
        { key: 'l', label: `Ledger (${d?.ledger.length ?? 0})`, children: (
          <Table<Row> size="small" rowKey="id" scroll={{ x: true }} pagination={{ pageSize: 15 }} dataSource={d?.ledger} columns={[
            { title: 'When', dataIndex: 'at', render: (v) => when(v) },
            { title: 'Change', dataIndex: 'delta', render: (v: number) => <Tag color={v >= 0 ? 'green' : 'red'}>{v > 0 ? `+${v}` : v}</Tag> },
            { title: 'Balance after', dataIndex: 'balance_after' },
            ...columns(['type', 'reason']),
            { title: 'By', dataIndex: 'by_name', render: (v: string, r: Row) => v || (r.by ? String(r.by) : 'System') },
          ]} />) },
        { key: 'p', label: `Purchases (${d?.purchases.length ?? 0})`, children: (
          <Table<Row> size="small" rowKey="id" scroll={{ x: true }} dataSource={d?.purchases} columns={[
            { title: 'When', dataIndex: 'at', render: (v) => when(v) }, { title: 'Where', dataIndex: 'provider', render: provider },
            { title: 'Pack', dataIndex: 'pack_id' }, { title: 'Paid', dataIndex: 'price', render: money }, { title: 'Credits', dataIndex: 'credits' }, { title: 'Reference', dataIndex: 'txn_id' }]} />) },
        { key: 'e', label: `Payment steps (${d?.events.length ?? 0})`, children: <EventsTable rows={d?.events} /> },
      ]} />
    </>
  );
};

const EventsTable = ({ rows, withUser = false, pagination = { pageSize: 15 } as any }: { rows?: Row[]; withUser?: boolean; pagination?: any }) => (
  <Table<Row> size="small" rowKey="id" scroll={{ x: true }} dataSource={rows} pagination={pagination} columns={[
    { title: 'When', dataIndex: 'at', render: (v) => when(v) },
    ...(withUser ? [{ title: 'Student', dataIndex: 'user_name', render: (_: unknown, r: Row) => (r.user_id ? who(r) : '-') }] : []),
    { title: 'Where', dataIndex: 'provider', render: provider },
    { title: 'Step', dataIndex: 'stage', render: (v: string) => <Tag color={BAD.has(v) ? 'red' : v === 'granted' ? 'green' : 'blue'}>{v.replace(/_/g, ' ')}</Tag> },
    { title: 'Pack', dataIndex: 'product_id', render: (v: string) => v || '-' }, { title: 'Reference', dataIndex: 'txn_id', render: (v: string) => v || '-' }, { title: 'Detail', dataIndex: 'detail', render: (v: string) => v || '-' }]} />
);

const Totals = ({ title, t }: { title: string; t: Record<string, Totals> }) => {
  const all = Object.values(t);
  return (
    <Card title={title} style={{ flex: 1, minWidth: 320 }}>
      <Space size={32} wrap>
        <Statistic title="Money received" value={money(all.reduce((s, x) => s + x.rupees, 0))} />
        <Statistic title="Purchases" value={all.reduce((s, x) => s + x.count, 0)} />
        <Statistic title="Credits sold" value={all.reduce((s, x) => s + x.credits, 0)} />
      </Space>
      <div style={{ marginTop: 16 }}>
        {Object.keys(PROVIDERS).map((p) => <div key={p}>{PROVIDERS[p]}: {t[p] ? `${t[p].count} purchases, ${money(t[p].rupees)}` : 'none'}</div>)}
      </div>
    </Card>
  );
};

const Overview = ({ app }: { app: string }) => {
  const qc = useQueryClient();
  const s = useQuery({ queryKey: ['pay-summary', app], queryFn: () => api<Summary>(`/apps/${app}/payments/summary`) });
  const flag = useMutation({
    mutationFn: (v: { key: string; enabled: boolean }) => api(`/apps/${app}/payments/flags`, v, 'PUT'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pay-summary', app] }), onError: (e: Error) => message.error(e.message),
  });
  const d = s.data;
  return (
    <>
      <Failed error={s.error as Error | null} />
      {d && (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Space size={32} wrap>
              <span><Switch checked={d.flags.credits} loading={flag.isPending} onChange={(enabled) => flag.mutate({ key: 'credits', enabled })} /> &nbsp;Credits (wallet and charges)</span>
              <span><Switch checked={d.flags.payments} disabled={!d.flags.credits} loading={flag.isPending} onChange={(enabled) => flag.mutate({ key: 'payments', enabled })} /> &nbsp;Payments (buying credits)</span>
              <Statistic title="Students with a wallet" value={d.wallets.users} />
              <Statistic title="Credits held by students" value={d.wallets.balance} />
              <Statistic title="Problems, last 30 days" value={d.problems_30_days} valueStyle={{ color: d.problems_30_days ? '#cf1322' : undefined }} />
            </Space>
            <Alert style={{ marginTop: 12 }} type="info" showIcon message="Switches apply to everyone in this app. Targeting a few users or versions is done in App settings." />
          </Card>
          <Space align="start" wrap style={{ width: '100%' }}><Totals title="Last 30 days" t={d.last_30_days} /><Totals title="All time" t={d.all_time} /></Space>
        </>
      )}
    </>
  );
};

const Purchases = ({ app, showPhones, openUser }: { app: string; showPhones: boolean; openUser: (id: string) => void }) => {
  const [page, setPage] = useState(1);
  const [prov, setProv] = useState<string | undefined>();
  const q = useQuery({ queryKey: ['purchases', app, page, prov, showPhones], queryFn: () => api<{ total: number; items: Row[] }>(`/apps/${app}/payments/purchases?page=${page}&size=${PAGE}&show_phones=${showPhones}${prov ? `&provider=${prov}` : ''}`) });
  return (
    <>
      <Failed error={q.error as Error | null} />
      <Select allowClear placeholder="All sources" style={{ width: 200, marginBottom: 16 }} value={prov} onChange={(v) => { setProv(v); setPage(1); }} options={Object.entries(PROVIDERS).map(([value, label]) => ({ value, label }))} />
      <Table<Row> rowKey="id" size="small" loading={q.isFetching} dataSource={q.data?.items} scroll={{ x: true }} pagination={{ current: page, pageSize: PAGE, total: q.data?.total, showSizeChanger: false, onChange: setPage }} columns={[
        { title: 'When', dataIndex: 'at', render: (v) => when(v) },
        { title: 'Student', dataIndex: 'user_name', render: (_: unknown, r: Row) => <Button type="link" style={{ padding: 0 }} onClick={() => openUser(r.user_id)}>{who(r)}</Button> },
        { title: 'Where', dataIndex: 'provider', render: provider }, { title: 'Pack', dataIndex: 'pack_id' },
        { title: 'Paid', dataIndex: 'price', render: money }, { title: 'Credits', dataIndex: 'credits' }, { title: 'Reference', dataIndex: 'txn_id' }]} />
    </>
  );
};

const Log = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [page, setPage] = useState(1);
  const [stage, setStage] = useState<string | undefined>();
  const [prov, setProv] = useState<string | undefined>();
  const q = useQuery({ queryKey: ['pay-events', app, page, stage, prov, showPhones], queryFn: () => api<{ total: number; items: Row[] }>(`/apps/${app}/payments/events?page=${page}&size=${PAGE}&show_phones=${showPhones}${stage ? `&stage=${stage}` : ''}${prov ? `&provider=${prov}` : ''}`) });
  return (
    <>
      <Failed error={q.error as Error | null} />
      <Space style={{ marginBottom: 16 }} wrap>
        <Select allowClear placeholder="All steps" style={{ width: 240 }} value={stage} onChange={(v) => { setStage(v); setPage(1); }} options={STAGES.map((value) => ({ value, label: value.replace(/_/g, ' ') }))} />
        <Select allowClear placeholder="All sources" style={{ width: 200 }} value={prov} onChange={(v) => { setProv(v); setPage(1); }} options={Object.entries(PROVIDERS).map(([value, label]) => ({ value, label }))} />
      </Space>
      <EventsTable rows={q.data?.items} withUser pagination={{ current: page, pageSize: PAGE, total: q.data?.total, showSizeChanger: false, onChange: setPage }} />
    </>
  );
};

/** Switch each web payment gateway on or off. Both on: the student chooses at checkout. One on: the app uses it. */
const Gateways = ({ app }: { app: string }) => {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['gateways', app], queryFn: () => api<{ phonepe: boolean; razorpay: boolean }>(`/apps/${app}/payments/gateways`) });
  const save = useMutation({
    mutationFn: (v: { phonepe: boolean; razorpay: boolean }) => api(`/apps/${app}/payments/gateways`, v, 'PUT'),
    onSuccess: () => { message.success('Saved. The web app uses it straight away.'); qc.invalidateQueries({ queryKey: ['gateways', app] }); }, onError: (e: Error) => message.error(e.message),
  });
  const g = q.data;
  const set = (k: 'phonepe' | 'razorpay', v: boolean) => g && save.mutate({ ...g, [k]: v });
  return (
    <Card title="Web payment gateways" style={{ marginBottom: 16 }}>
      <Failed error={q.error as Error | null} />
      <Space size={32} wrap>
        <span><Switch checked={g?.phonepe ?? false} loading={save.isPending || q.isLoading} onChange={(v) => set('phonepe', v)} /> &nbsp;PhonePe</span>
        <span><Switch checked={g?.razorpay ?? false} loading={save.isPending || q.isLoading} onChange={(v) => set('razorpay', v)} /> &nbsp;Razorpay</span>
      </Space>
      <Alert style={{ marginTop: 12 }} type="info" showIcon
        message={g && g.phonepe && g.razorpay ? 'Both are on: students choose PhonePe or Razorpay when they pay on the web.' : g && (g.phonepe || g.razorpay) ? `Only ${g.phonepe ? 'PhonePe' : 'Razorpay'} is on: web payments go straight to it.` : 'Both are off: students cannot buy credits on the web.'} />
    </Card>
  );
};

const Packs = ({ app }: { app: string }) => {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['packs', app], queryFn: () => api<{ packs: Pack[]; is_default: boolean }>(`/apps/${app}/payments/packs`) });
  const [draft, setDraft] = useState<Pack[] | null>(null);
  const packs = draft ?? q.data?.packs ?? [];
  const save = useMutation({
    mutationFn: () => api(`/apps/${app}/payments/packs`, { packs }, 'PUT'),
    onSuccess: () => { message.success('Saved. The apps use it straight away.'); setDraft(null); qc.invalidateQueries({ queryKey: ['packs', app] }); }, onError: (e: Error) => message.error(e.message),
  });
  const set = (i: number, f: (p: Pack) => Pack) => setDraft(packs.map((p, j) => (j === i ? f(p) : p)));
  const num = (v: number | null) => v ?? 0;
  return (
    <>
      <Gateways app={app} />
      <Failed error={q.error as Error | null} />
      {q.data?.is_default && <Alert type="info" showIcon style={{ marginBottom: 16 }} message="These are the standard packs. Save to make them this app's own." />}
      <Table<Pack> rowKey="id" size="small" pagination={false} dataSource={packs} scroll={{ x: true }} columns={[
        { title: 'Pack id (store product id)', dataIndex: 'id' },
        { title: 'Price ₹', dataIndex: 'price', render: (v: number, _r, i) => <InputNumber min={1} value={v} onChange={(x) => set(i, (p) => ({ ...p, price: num(x) }))} /> },
        ...(['ios', 'android', 'web'] as const).map((k) => ({ title: `Credits on ${k === 'ios' ? 'iPhone' : k === 'android' ? 'Android' : 'web'}`, key: k, render: (_: unknown, r: Pack, i: number) => <InputNumber min={1} value={r.credits[k]} onChange={(x) => set(i, (p) => ({ ...p, credits: { ...p.credits, [k]: num(x) } }))} /> })),
      ]} />
      <Space style={{ marginTop: 16 }}>
        <Popconfirm title="Save these packs?" description="Prices and credits change for new purchases at once." onConfirm={() => save.mutate()}><Button type="primary" loading={save.isPending}>Save packs</Button></Popconfirm>
        {draft && <Button onClick={() => setDraft(null)}>Discard changes</Button>}
      </Space>
    </>
  );
};

export const Payments = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [user, setUser] = useState<string | null>(null);
  return (
    <>
      <Title>Payments and credits</Title>
      <Tabs items={[
        { key: 'o', label: 'Overview', children: <Overview app={app} /> },
        { key: 'p', label: 'Purchases', children: <Purchases app={app} showPhones={showPhones} openUser={setUser} /> },
        { key: 'l', label: 'Payment log', children: <Log app={app} showPhones={showPhones} /> },
        { key: 'k', label: 'Packs, prices and gateways', children: <Packs app={app} /> },
      ]} />
      <Drawer open={!!user} onClose={() => setUser(null)} width={900} title="Credits" destroyOnClose>
        {user && <WalletPanel app={app} userId={user} showPhones={showPhones} />}
      </Drawer>
    </>
  );
};
