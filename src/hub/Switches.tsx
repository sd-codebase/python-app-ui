import { Alert, Popconfirm, Space, Switch, Table, Tag, Tooltip, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

interface SwitchState {
  exists: boolean; enabled: boolean; test_users: number; rollout_percent: number | null; platforms: string[];
  updated_by?: string | null; updated_at?: string | null; ready: boolean; missing: string[];
}
interface AppRow { app: string; name: string; switches?: Record<string, SwitchState>; error?: string }
interface SwitchInfo { key: string; label: string; help: string }
interface History { at: string; admin?: string; app_name: string; detail: { app: string; key: string; old: boolean; new: boolean } }

const when = (iso?: string | null) => (iso ? new Date(iso.endsWith('Z') ? iso : `${iso}Z`).toLocaleString('en-IN') : '');

export const Switches = () => {
  const qc = useQueryClient();
  const { data, error, isFetching } = useQuery({
    queryKey: ['switches'], queryFn: () => api<{ switches: SwitchInfo[]; apps: AppRow[] }>('/switches'),
  });
  const { data: history = [] } = useQuery({ queryKey: ['switches-history'], queryFn: () => api<History[]>('/switches/history') });
  const change = useMutation({
    mutationFn: ({ app, key, enabled }: { app: string; key: string; enabled: boolean }) =>
      api<SwitchState>(`/switches/${app}/${key}`, { enabled }, 'PUT'),
    onSuccess: (_d, v) => {
      message.success(`${v.enabled ? 'ON' : 'OFF'}: works at once in the app, no deploy needed`);
      qc.invalidateQueries({ queryKey: ['switches'] });
      qc.invalidateQueries({ queryKey: ['switches-history'] });
    },
    onError: (e: Error) => message.error(e.message),
  });

  const switches = data?.switches ?? [];
  return (
    <>
      <Typography.Title level={2}>Switches</Typography.Title>
      <Typography.Paragraph type="secondary">
        Turn a feature on or off for one app. It changes at once for every user of that app; no deploy or restart.
      </Typography.Paragraph>
      {switches.map((s) => <Alert key={s.key} type="info" showIcon style={{ marginBottom: 12 }} message={s.label} description={s.help} />)}
      {error && <Alert type="error" message={error.message} style={{ marginBottom: 16 }} />}
      <Table<AppRow>
        rowKey="app" loading={isFetching} dataSource={data?.apps} pagination={false} scroll={{ x: true }}
        columns={[
          { title: 'App', dataIndex: 'name', render: (n, r) => (r.error ? <Space>{n}<Tag color="red">not reachable</Tag></Space> : n) },
          ...switches.map((s) => ({
            title: s.label, key: s.key,
            render: (_: unknown, r: AppRow) => {
              const st = r.switches?.[s.key];
              if (!st) return null;
              const turnOn = !st.enabled;
              const blocked = turnOn && !st.ready;
              return (
                <Space direction="vertical" size={2}>
                  <Space>
                    <Popconfirm
                      title={`Turn ${s.label} ${turnOn ? 'ON' : 'OFF'} for ${r.name}?`}
                      description={turnOn ? 'Every login in this app will also get an SMS (about Rs 0.25 each).' : 'Logins go back to WhatsApp only.'}
                      okText={turnOn ? 'Turn ON' : 'Turn OFF'} disabled={blocked}
                      onConfirm={() => change.mutate({ app: r.app, key: s.key, enabled: turnOn })}
                    >
                      <Tooltip title={blocked ? `Fill first: ${st.missing.join(', ')}` : ''}>
                        <Switch checked={st.enabled} disabled={blocked} loading={change.isPending && change.variables?.app === r.app}
                          aria-label={`${s.label} for ${r.name}`} />
                      </Tooltip>
                    </Popconfirm>
                    <Typography.Text strong>{st.enabled ? 'ON' : 'OFF'}</Typography.Text>
                    {!st.ready && <Tag color="orange">key missing</Tag>}
                    {!st.enabled && st.test_users > 0 && <Tag color="blue">ON for {st.test_users} test user{st.test_users > 1 ? 's' : ''}</Tag>}
                  </Space>
                  {st.updated_at && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{st.updated_by} · {when(st.updated_at)}</Typography.Text>}
                </Space>
              );
            },
          })),
        ]}
      />
      <Typography.Title level={4} style={{ marginTop: 32 }}>Recent changes</Typography.Title>
      <Table<History>
        rowKey={(r) => r.at + r.detail.app + r.detail.key} dataSource={history} pagination={{ pageSize: 10 }} size="small"
        locale={{ emptyText: 'No changes from the dashboard yet' }}
        columns={[
          { title: 'When', dataIndex: 'at', render: when },
          { title: 'App', dataIndex: 'app_name' },
          { title: 'Switch', render: (_, r) => switches.find((s) => s.key === r.detail.key)?.label ?? r.detail.key },
          { title: 'Change', render: (_, r) => `${r.detail.old ? 'ON' : 'OFF'} → ${r.detail.new ? 'ON' : 'OFF'}` },
          { title: 'By', dataIndex: 'admin' },
        ]}
      />
    </>
  );
};
