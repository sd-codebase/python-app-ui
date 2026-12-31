/* The partner program: partners and their codes, Premium seats, partner sales. Data lives in the partners portal database. */
import { useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { Failed, Title } from './common';
import { day, money, planName, type AppPlans } from './subs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows come straight from the API
type Row = Record<string, any>;
const PAGE_SIZE = 50;

const useAction = (invalidate: string[]) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, body, method }: { path: string; body?: unknown; method?: 'POST' | 'PUT' }) =>
      api<unknown>(path, body ?? {}, method ?? 'POST'),
    onSuccess: () => { message.success('Saved'); invalidate.forEach((k) => qc.invalidateQueries({ queryKey: [k] })); },
    onError: (e: Error) => message.error(e.message),
  });
};

const usePartners = (q = '', showPhones = false) =>
  useQuery({ queryKey: ['partners', q, showPhones], queryFn: () => api<{ items: Row[]; premium_requests: number }>(`/partners?show_phones=${showPhones}${q}`) });

const useApps = () => useQuery({ queryKey: ['sub-plans'], queryFn: () => api<AppPlans[]>('/subscriptions/plans') });

const typeTag = (r: Row) =>
  r.type === 'premium' ? <Tag color="gold">Premium</Tag>
    : r.premium_status === 'requested' ? <Tag color="orange">Premium requested</Tag> : <Tag>Partner</Tag>;
const onOff = (s?: string) => <Tag color={s === 'on' ? 'green' : 'default'}>{s === 'on' ? 'On' : 'Off'}</Tag>;

const Codes = ({ partnerId }: { partnerId: string }) => {
  const q = useQuery({ queryKey: ['partner-codes', partnerId], queryFn: () => api<Row[]>(`/partners/codes?partner_id=${partnerId}`) });
  const act = useAction(['partner-codes', 'partners']);
  return (
    <Table<Row> size="small" rowKey="code" loading={q.isFetching} dataSource={q.data} pagination={false} locale={{ emptyText: 'No codes yet' }}
      columns={[
        { title: 'Code', dataIndex: 'code', render: (v) => <Typography.Text code copyable>{v}</Typography.Text> },
        { title: 'Period', dataIndex: 'period', render: planName },
        { title: 'Status', dataIndex: 'status', render: (v: string, r) => (
          <Popconfirm title={`Switch code ${r.code} ${v === 'on' ? 'off' : 'on'}?`} description={v === 'on' ? 'Students can no longer use it on the join page.' : undefined}
            onConfirm={() => act.mutate({ path: `/partners/codes/${r.code}/status`, body: { status: v === 'on' ? 'off' : 'on' }, method: 'PUT' })}>
            <Space><Switch size="small" checked={v === 'on'} loading={act.isPending} />{v === 'on' ? 'On' : 'Off'}</Space>
          </Popconfirm>) },
        { title: 'Created', dataIndex: 'created_at', render: day },
      ]} />
  );
};

export const Partners = ({ showPhones }: { showPhones: boolean }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string | undefined>();
  const query = `&search=${encodeURIComponent(search)}${filter === 'requested' ? '&premium_status=requested' : filter ? `&type=${filter}` : ''}`;
  const q = usePartners(query, showPhones);
  const act = useAction(['partners']);
  const n = q.data?.premium_requests ?? 0;
  return (
    <>
      <Title>Partners</Title>
      <Failed error={q.error as Error | null} />
      {n > 0 && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={`${n} Premium request${n > 1 ? 's' : ''}`}
        action={<Button size="small" onClick={() => setFilter('requested')}>Show</Button>} />}
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search placeholder="Name, phone or email" allowClear style={{ width: 300 }} onSearch={setSearch} />
        <Select allowClear placeholder="All partners" style={{ width: 200 }} value={filter} onChange={setFilter}
          options={[{ value: 'partner', label: 'Partners' }, { value: 'premium', label: 'Premium partners' }, { value: 'requested', label: 'Premium requested' }]} />
      </Space>
      <Table<Row> rowKey="id" loading={q.isFetching} dataSource={q.data?.items} scroll={{ x: true }} pagination={{ pageSize: PAGE_SIZE }}
        expandable={{ expandedRowRender: (r) => <Codes partnerId={r.id} />, rowExpandable: (r) => r.codes > 0 }}
        columns={[
          { title: 'Partner', dataIndex: 'name', render: (v, r) => <Space direction="vertical" size={0}><b>{v}</b><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.email}</Typography.Text></Space> },
          { title: 'Phone', dataIndex: 'phone' },
          { title: 'Type', key: 'type', render: (_, r) => typeTag(r) },
          { title: 'Codes', dataIndex: 'codes' },
          { title: 'Sales', dataIndex: 'sales' },
          { title: 'Earned', dataIndex: 'earned', render: money },
          { title: 'Not settled', dataIndex: 'not_settled', render: money },
          { title: 'Status', dataIndex: 'status', render: onOff },
          { title: 'Joined', dataIndex: 'created_at', render: day },
          { title: 'Actions', key: 'act', render: (_, r) => (
            <Space wrap>
              {r.type === 'premium'
                ? <Popconfirm title={`Remove Premium from ${r.name}?`} description="Unused seats stay; the partner can no longer register students."
                    onConfirm={() => act.mutate({ path: `/partners/${r.id}/premium`, body: { approve: false } })}><Button size="small">Remove Premium</Button></Popconfirm>
                : <Popconfirm title={`Approve ${r.name} as a Premium partner?`} description="They can then get prepaid seats."
                    onConfirm={() => act.mutate({ path: `/partners/${r.id}/premium`, body: { approve: true } })}><Button size="small" type={r.premium_status === 'requested' ? 'primary' : 'default'}>Approve Premium</Button></Popconfirm>}
              <Popconfirm title={`Switch ${r.name} ${r.status === 'on' ? 'off' : 'on'}?`} description={r.status === 'on' ? 'They can no longer sign in to the portal.' : undefined}
                onConfirm={() => act.mutate({ path: `/partners/${r.id}/status`, body: { status: r.status === 'on' ? 'off' : 'on' }, method: 'PUT' })}>
                <Button size="small" danger={r.status === 'on'}>{r.status === 'on' ? 'Switch off' : 'Switch on'}</Button>
              </Popconfirm>
            </Space>) },
        ]} />
    </>
  );
};

interface BatchForm { partner_id: string; app: string; plan_id: string; count: number; amount: number; payment_ref: string }

const NewBatch = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const qc = useQueryClient();
  const [form] = Form.useForm<BatchForm>();
  const partners = usePartners('&type=premium');
  const apps = useApps();
  const [made, setMade] = useState<Row | null>(null);
  const v = Form.useWatch([], form) as Partial<BatchForm> | undefined;
  const plan = apps.data?.find((a) => a.app === v?.app)?.plans.find((p) => p.id === v?.plan_id);
  const save = useMutation({
    mutationFn: (b: BatchForm) => api<Row>('/partners/seat-batches', b),
    onSuccess: (d) => { setMade(d); form.resetFields(); qc.invalidateQueries({ queryKey: ['seats'] }); qc.invalidateQueries({ queryKey: ['seat-batches'] }); },
    onError: (e: Error) => message.error(e.message),
  });
  const close = () => { setMade(null); onClose(); };
  return (
    <Modal open={open} onCancel={close} footer={null} title={made ? 'Seats created' : 'New seat batch'} destroyOnClose width={560}>
      {made ? (
        <>
          <Alert type="success" showIcon style={{ marginBottom: 12 }}
            message={`${made.count} ${planName(made.plan_id)} seats for ${made.app_name} added to ${made.partner_name}`} />
          <Typography.Paragraph copyable={{ text: (made.seat_ids as string[]).join('\n') }}>Seat ids (copy all)</Typography.Paragraph>
          <div style={{ maxHeight: 260, overflow: 'auto', fontFamily: 'monospace', background: '#fafafa', padding: 8, border: '1px solid #eee' }}>
            {(made.seat_ids as string[]).map((s) => <div key={s}>{s}</div>)}
          </div>
          <Button type="primary" style={{ marginTop: 12 }} onClick={close}>Done</Button>
        </>
      ) : (
        <Form form={form} layout="vertical" initialValues={{ plan_id: 'y1', count: 10 }} onFinish={(b) => save.mutate(b)}>
          <Typography.Paragraph type="secondary">After the Premium partner pays offline.</Typography.Paragraph>
          <Form.Item name="partner_id" label="Premium partner" rules={[{ required: true, message: 'Pick a Premium partner' }]}>
            <Select showSearch optionFilterProp="label" loading={partners.isFetching} placeholder="Premium partner"
              options={(partners.data?.items ?? []).map((p) => ({ value: p.id, label: p.name }))}
              notFoundContent="No Premium partners yet. Approve one on the Partners page." />
          </Form.Item>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="app" label="Course" rules={[{ required: true, message: 'Pick a course' }]} style={{ minWidth: 240 }}>
              <Select placeholder="Course" options={(apps.data ?? []).map((a) => ({ value: a.app, label: a.name }))} />
            </Form.Item>
            <Form.Item name="plan_id" label="Plan" rules={[{ required: true }]} style={{ minWidth: 160 }}>
              <Select options={[{ value: 'y1', label: '1 year' }, { value: 'm6', label: '6 months' }]} />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="count" label="Number of seats" rules={[{ required: true, message: 'How many' }]}><InputNumber min={1} max={500} style={{ width: 160 }} /></Form.Item>
            <Form.Item name="amount" label="Amount received ₹" rules={[{ required: true, message: 'Amount' }]}><InputNumber min={0} style={{ width: 200 }} /></Form.Item>
          </Space>
          <Form.Item name="payment_ref" label="Payment reference" rules={[{ required: true, min: 2, message: 'UPI / bank reference' }]}>
            <Input maxLength={120} placeholder="UPI 401234567890" />
          </Form.Item>
          {plan?.premium && v?.count ? (
            <Typography.Paragraph type="secondary">
              {v.count} × {money(plan.premium)} = {money(v.count * plan.premium)}
              {v.amount !== undefined && v.amount !== null && v.amount !== v.count * plan.premium ? ` (amount entered: ${money(v.amount)})` : ''}. Seats never expire.
            </Typography.Paragraph>
          ) : null}
          <Button type="primary" htmlType="submit" loading={save.isPending} block>Create {v?.count || ''} seats</Button>
        </Form>
      )}
    </Modal>
  );
};

const SEAT_STATUS: Record<string, [string, string]> = { used: ['green', 'Used'], unused: ['blue', 'Unused'], pending: ['orange', 'Registering now'], cancelled: ['default', 'Cancelled'] };
const seatStatus = (s: string) => <Tag color={(SEAT_STATUS[s] || ['default', s])[0]}>{(SEAT_STATUS[s] || ['default', s])[1]}</Tag>;

export const Seats = ({ showPhones }: { showPhones: boolean }) => {
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState<{ partner_id?: string; app?: string; status?: string; batch_id?: string; search: string }>({ search: '' });
  const [page, setPage] = useState(1);
  const partners = usePartners('&type=premium');
  const apps = useApps();
  const params = Object.entries({ ...f, page, size: PAGE_SIZE, show_phones: showPhones }).filter(([, x]) => x !== undefined && x !== '').map(([k, x]) => `${k}=${encodeURIComponent(String(x))}`).join('&');
  const seats = useQuery({ queryKey: ['seats', params], queryFn: () => api<{ total: number; items: Row[] }>(`/partners/seats?${params}`) });
  const batches = useQuery({ queryKey: ['seat-batches', f.partner_id, f.app], queryFn: () => api<Row[]>(`/partners/seat-batches?${f.partner_id ? `partner_id=${f.partner_id}&` : ''}${f.app ? `app=${f.app}` : ''}`) });
  const act = useAction(['seats', 'seat-batches']);
  const set = (next: Partial<typeof f>) => { setF({ ...f, ...next }); setPage(1); };
  return (
    <>
      <Space style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Title>Premium seats</Title>
        <Button type="primary" onClick={() => setCreating(true)}>New seat batch</Button>
      </Space>
      <Failed error={(seats.error || batches.error) as Error | null} />
      <Space wrap style={{ marginBottom: 16 }}>
        <Select allowClear placeholder="All partners" style={{ width: 200 }} value={f.partner_id} onChange={(v) => set({ partner_id: v, batch_id: undefined })}
          options={(partners.data?.items ?? []).map((p) => ({ value: p.id, label: p.name }))} />
        <Select allowClear placeholder="All courses" style={{ width: 200 }} value={f.app} onChange={(v) => set({ app: v, batch_id: undefined })}
          options={(apps.data ?? []).map((a) => ({ value: a.app, label: a.name }))} />
        <Select allowClear placeholder="Any status" style={{ width: 150 }} value={f.status} onChange={(v) => set({ status: v })}
          options={[{ value: 'unused', label: 'Unused' }, { value: 'used', label: 'Used' }, { value: 'cancelled', label: 'Cancelled' }]} />
        <Input.Search placeholder="Seat id or student" allowClear style={{ width: 240 }} onSearch={(v) => set({ search: v })} />
        {f.batch_id && <Tag closable onClose={() => set({ batch_id: undefined })}>One batch</Tag>}
      </Space>
      <Table<Row> rowKey="id" size="small" loading={seats.isFetching} dataSource={seats.data?.items} scroll={{ x: true }}
        pagination={{ current: page, pageSize: PAGE_SIZE, total: seats.data?.total, showSizeChanger: false, onChange: setPage }}
        columns={[
          { title: 'Seat ID', dataIndex: 'id', render: (v) => <Typography.Text code copyable>{v}</Typography.Text> },
          { title: 'Partner', dataIndex: 'partner_name' },
          { title: 'Course', dataIndex: 'app_name' },
          { title: 'Plan', dataIndex: 'plan_id', render: planName },
          { title: 'Status', dataIndex: 'status', render: seatStatus },
          { title: 'Used by', key: 'used', render: (_, r) => (r.status === 'used' ? `${r.student_name || '-'}${r.student_phone ? ` (${r.student_phone})` : ''} · ${day(r.used_at)}` : '—') },
          { title: 'Action', key: 'act', render: (_, r) => (r.status === 'unused' ? (
            <Popconfirm title={`Cancel seat ${r.id}?`} description="It can no longer be used. This cannot be undone." okText="Cancel seat" cancelText="Keep"
              onConfirm={() => act.mutate({ path: `/partners/seats/${r.id}/cancel` })}><Button size="small" danger>Cancel</Button></Popconfirm>) : null) },
        ]} />
      <Card title="Batches" size="small" style={{ marginTop: 24 }}>
        <Table<Row> rowKey="id" size="small" loading={batches.isFetching} dataSource={batches.data} pagination={{ pageSize: 20 }} scroll={{ x: true }}
          locale={{ emptyText: 'No seat batches yet' }}
          columns={[
            { title: 'Date', dataIndex: 'created_at', render: day },
            { title: 'Partner', dataIndex: 'partner_name' },
            { title: 'Course', dataIndex: 'app_name' },
            { title: 'Plan', dataIndex: 'plan_id', render: planName },
            { title: 'Seats', dataIndex: 'count' },
            { title: 'Unused / used / cancelled', dataIndex: 'counts', render: (c: Row) => `${c?.unused ?? 0} / ${c?.used ?? 0} / ${c?.cancelled ?? 0}` },
            { title: 'Amount', dataIndex: 'amount', render: money },
            { title: 'Payment reference', dataIndex: 'payment_ref' },
            { title: '', key: 'open', render: (_, r) => <Button size="small" type="link" onClick={() => set({ batch_id: r.id })}>Show seats</Button> },
          ]} />
      </Card>
      <NewBatch open={creating} onClose={() => setCreating(false)} />
    </>
  );
};

export const PartnerSales = () => {
  const [partner, setPartner] = useState<string | undefined>();
  const [settled, setSettled] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const totals = useQuery({ queryKey: ['partner-sales', 'totals'], queryFn: () => api<Row[]>('/partners/sales/totals') });
  const qs = `page=${page}&size=${PAGE_SIZE}${partner ? `&partner_id=${partner}` : ''}${settled ? `&settled=${settled}` : ''}`;
  const sales = useQuery({ queryKey: ['partner-sales', qs], queryFn: () => api<{ total: number; items: Row[] }>(`/partners/sales?${qs}`) });
  const act = useAction(['partner-sales', 'partners']);
  return (
    <>
      <Title>Partner sales</Title>
      <Typography.Paragraph type="secondary">Settle with partners outside the system, then mark settled.</Typography.Paragraph>
      <Failed error={(totals.error || sales.error) as Error | null} />
      <Table<Row> rowKey="partner_id" size="small" loading={totals.isFetching} dataSource={totals.data} pagination={false} scroll={{ x: true }}
        locale={{ emptyText: 'No partner sales yet' }} style={{ marginBottom: 24 }}
        columns={[
          { title: 'Partner', dataIndex: 'partner_name', render: (v, r) => <Button type="link" style={{ padding: 0 }} onClick={() => { setPartner(r.partner_id); setPage(1); }}>{v}</Button> },
          { title: 'Sales', dataIndex: 'sales' },
          { title: 'Paid by students', dataIndex: 'paid', render: money },
          { title: 'Earned', dataIndex: 'earned', render: money },
          { title: 'Not settled', dataIndex: 'not_settled', render: (v: number) => <b style={{ color: v ? '#cf1322' : undefined }}>{money(v)}</b> },
          { title: 'Action', key: 'act', render: (_, r) => (r.not_settled > 0 ? (
            <Popconfirm title={`Mark all sales of ${r.partner_name} settled?`} description={`${money(r.not_settled)} paid to the partner outside the system.`}
              onConfirm={() => act.mutate({ path: `/partners/${r.partner_id}/sales/settle-all` })}><Button size="small" type="primary">Mark all settled</Button></Popconfirm>
          ) : <Tag color="green">Settled</Tag>) },
        ]} />
      <Space wrap style={{ marginBottom: 16 }}>
        <Select allowClear placeholder="All partners" style={{ width: 220 }} value={partner} onChange={(v) => { setPartner(v); setPage(1); }}
          options={(totals.data ?? []).map((t) => ({ value: t.partner_id, label: t.partner_name }))} />
        <Select allowClear placeholder="Settled or not" style={{ width: 180 }} value={settled} onChange={(v) => { setSettled(v); setPage(1); }}
          options={[{ value: 'false', label: 'Not settled' }, { value: 'true', label: 'Settled' }]} />
      </Space>
      <Table<Row> rowKey="payment_id" size="small" loading={sales.isFetching} dataSource={sales.data?.items} scroll={{ x: true }}
        pagination={{ current: page, pageSize: PAGE_SIZE, total: sales.data?.total, showSizeChanger: false, onChange: setPage }}
        columns={[
          { title: 'Date', dataIndex: 'created_at', render: day },
          { title: 'Partner', dataIndex: 'partner_name' },
          { title: 'Course', dataIndex: 'app_name' },
          { title: 'Plan', dataIndex: 'plan_id', render: planName },
          { title: 'Code', dataIndex: 'code' },
          { title: 'Paid', dataIndex: 'price', render: money },
          { title: 'Earned', dataIndex: 'earn', render: money },
          { title: 'Razorpay id', dataIndex: 'payment_id' },
          { title: 'Settled', key: 'settled', render: (_, r) => (r.settled ? <Tag color="green">Settled {day(r.settled_at)}</Tag> : (
            <Popconfirm title="Mark this sale settled?" onConfirm={() => act.mutate({ path: `/partners/sales/${r.payment_id}/settle` })}>
              <Button size="small">Mark settled</Button>
            </Popconfirm>)) },
        ]} />
    </>
  );
};
