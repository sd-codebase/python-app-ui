import { useState } from 'react';
import { Button, Descriptions, Drawer, Input, Table, Tabs } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, PAGE, Title, when } from './common';
import { WalletPanel } from './Payments';
import { ProPanel } from './ProPanel';

type Row = Record<string, unknown> & { id: string };
interface Profile { user: Row; attempts: Row[]; events: Row[]; devices: Row[]; reports: Row[]; tickets: Row[]; tests_generated: number; dpp_days: number }

const list = (rows: Row[], keys: (string | [string, string])[]) => (
  <Table<Row> size="small" scroll={{ x: true }} rowKey={(r) => JSON.stringify(r)} dataSource={rows} columns={columns(keys)} />
);

export const Users = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const users = useQuery({
    queryKey: ['users', app, search, page, showPhones],
    queryFn: () => api<{ total: number; items: Row[] }>(`/apps/${app}/users?search=${encodeURIComponent(search)}&page=${page}&size=${PAGE}&show_phones=${showPhones}`),
  });
  const profile = useQuery({
    queryKey: ['profile', app, open, showPhones], enabled: !!open,
    queryFn: () => api<Profile>(`/apps/${app}/users/${open}/profile?show_phones=${showPhones}`),
  });
  const p = profile.data;

  return (
    <>
      <Title>Users</Title>
      <Failed error={users.error || profile.error} />
      <Input.Search placeholder="Name, number or email" allowClear style={{ maxWidth: 360, marginBottom: 16 }} onSearch={(v) => { setSearch(v); setPage(1); }} />
      <Table<Row> rowKey="id" loading={users.isFetching} dataSource={users.data?.items} scroll={{ x: true }}
        pagination={{ current: page, pageSize: PAGE, total: users.data?.total, showSizeChanger: false, onChange: setPage }}
        columns={[
          { title: 'Name', dataIndex: 'full_name', render: (v, r) => <Button type="link" style={{ padding: 0 }} onClick={() => setOpen(r.id)}>{String(v || '(no name)')}</Button> },
          ...columns([['whatsapp_number', 'WhatsApp'], 'plan', 'role', ['is_active', 'Active'], ['is_verified', 'Verified'], ['created_at', 'Joined']]),
        ]} />
      <Drawer open={!!open} onClose={() => setOpen(null)} width={860} title="User" loading={profile.isFetching}>
        {p && (
          <>
            <Descriptions column={2} size="small" bordered items={[
              ['Name', p.user.full_name], ['WhatsApp', p.user.whatsapp_number], ['Plan', p.user.plan], ['Active', p.user.is_active ? 'Yes' : 'No'],
              ['Joined', when(p.user.created_at as string)], ['Tests generated', p.tests_generated], ['Daily practice days', p.dpp_days], ['Id', p.user.id],
            ].map(([label, value]) => ({ key: String(label), label: String(label), children: String(value ?? '-') }))} />
            <Tabs items={[
              { key: 'pro', label: 'Pro', children: <ProPanel app={app} userId={p.user.id} /> },
              { key: 'a', label: `Attempts (${p.attempts.length})`, children: list(p.attempts, ['kind', 'name', 'status', 'score', ['max_score', 'Out of'], ['at', 'When']]) },
              { key: 'e', label: `Activity (${p.events.length})`, children: list(p.events, [['client_ts', 'When'], 'name', 'screen', ['app_version', 'Version'], 'platform']) },
              { key: 'd', label: `Devices (${p.devices.length})`, children: list(p.devices, ['device_id', 'info', 'first_seen', 'last_seen']) },
              { key: 'r', label: `Reports (${p.reports.length})`, children: list(p.reports, ['reason', 'comment', 'status', 'test_name', 'created_at']) },
              { key: 'c', label: 'Credits', children: <WalletPanel app={app} userId={p.user.id} showPhones={showPhones} /> },
              { key: 't', label: `Tickets (${p.tickets.length})`, children: list(p.tickets, ['subject', 'message', 'status', 'created_at']) },
            ]} />
          </>
        )}
      </Drawer>
    </>
  );
};
