/* One student's Pro: status, end date, trial, history; add Pro days or end Pro (written as an admin subscription row). */
import { useState } from 'react';
import { Button, Descriptions, Input, InputNumber, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { Failed } from './common';
import { day, money, planName, SOURCES } from './subs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows come straight from the API
type Row = Record<string, any>;
interface Pro { pro: boolean; pro_until: string | null; trial_used_at: string | null; offer_dismissed_at: string | null; history: Row[] }

export const ProPanel = ({ app, userId }: { app: string; userId: string }) => {
  const qc = useQueryClient();
  const key = ['pro', app, userId];
  const q = useQuery({ queryKey: key, queryFn: () => api<Pro>(`/apps/${app}/users/${userId}/pro`) });
  const [days, setDays] = useState<number | null>(30);
  const [reason, setReason] = useState('');
  const act = useMutation({
    mutationFn: ({ path, body }: { path: string; body?: unknown }) => api<Pro>(`/apps/${app}/users/${userId}/pro/${path}`, body ?? {}),
    onSuccess: (d) => { qc.setQueryData(key, d); setReason(''); message.success('Saved'); },
    onError: (e: Error) => message.error(e.message),
  });
  const p = q.data;
  const trial = p?.history.find((h) => h.plan_id === 'trial');
  const needReason = reason.trim().length < 3;
  return (
    <>
      <Failed error={q.error as Error | null} />
      {p && (
        <>
          <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }} items={[
            { key: 'p', label: 'Pro', children: p.pro ? <Tag color="green">Active</Tag> : <Tag>Not Pro</Tag> },
            { key: 'u', label: 'Pro until', children: day(p.pro_until) },
            { key: 't', label: 'Trial used', children: p.trial_used_at ? `Yes · ${day(p.trial_used_at)}${trial?.days ? ` · ${trial.days} days` : ''}` : 'No' },
            { key: 'o', label: 'Offer card', children: p.offer_dismissed_at ? (
              <Space>Dismissed {day(p.offer_dismissed_at)}
                <Popconfirm title="Show the launch-offer card again?" onConfirm={() => act.mutate({ path: 'offer-reset' })}><Button size="small" type="link">Show again</Button></Popconfirm>
              </Space>) : 'Not dismissed' },
          ]} />
          <Table<Row> size="small" rowKey={(r) => r.id || JSON.stringify(r)} dataSource={p.history} pagination={{ pageSize: 10 }} scroll={{ x: true }}
            locale={{ emptyText: 'No subscriptions yet' }}
            columns={[
              { title: 'Date', dataIndex: 'created_at', render: (v, r) => day(v || r.start) },
              { title: 'What', dataIndex: 'plan_id', render: (v, r) => (r.source === 'admin' ? (r.action === 'end' ? 'Pro ended' : `${r.days} days added`) : planName(v)) },
              { title: 'Source', dataIndex: 'source', render: (v) => SOURCES[v] || v },
              { title: 'Amount', dataIndex: 'amount', render: money },
              { title: 'Until', dataIndex: 'end', render: day },
              { title: 'Note', key: 'n', render: (_, r) => r.reason || r.code || r.txn_id || '-' },
            ]} />
          <Space wrap style={{ marginTop: 16 }}>
            <InputNumber min={1} max={3660} value={days} onChange={setDays} addonAfter="days" style={{ width: 150 }} aria-label="Days" />
            <Input placeholder="Reason (required)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} style={{ width: 260 }} />
            <Popconfirm title={`Add ${days ?? 0} Pro days?`} description="Counted from today, or from the current end date if Pro." disabled={needReason || !days}
              onConfirm={() => act.mutate({ path: 'add', body: { days, reason: reason.trim() } })}>
              <Button type="primary" disabled={needReason || !days} loading={act.isPending}>Add Pro days</Button>
            </Popconfirm>
            <Popconfirm title="End Pro now?" description="The student goes back to the free tier at once." disabled={needReason || !p.pro} okButtonProps={{ danger: true }}
              onConfirm={() => act.mutate({ path: 'end', body: { reason: reason.trim() } })}>
              <Button danger disabled={needReason || !p.pro} loading={act.isPending}>End Pro</Button>
            </Popconfirm>
          </Space>
          <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>Each change is saved in the history with your name and the reason.</Typography.Paragraph>
        </>
      )}
    </>
  );
};
