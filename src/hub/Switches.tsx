import { useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Input, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip, Typography, message,
} from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

interface Rule { platforms: string[]; users: string[]; min_app_version: string | null; max_app_version: string | null }
interface SwitchState {
  exists: boolean; enabled: boolean; test_users: number; blocked_users: number; rollout_percent: number | null; platforms: string[];
  min_app_version?: string | null; max_app_version?: string | null; rules: Rule[];
  updated_by?: string | null; updated_at?: string | null; ready: boolean; missing: string[];
}
interface AppRow { app: string; name: string; switches?: Record<string, SwitchState>; error?: string }
interface SwitchInfo { key: string; label: string; help: string }
interface History {
  at: string; action: string; admin?: string; app_name: string;
  detail: { app: string; key: string; old: boolean | Rule[]; new: boolean | Rule[] };
}
interface Row extends SwitchInfo { st: SwitchState }

const PLATFORMS = [{ value: 'android', label: 'Android' }, { value: 'ios', label: 'iOS' }, { value: 'web', label: 'Web' }];
const when = (iso?: string | null) => (iso ? new Date(iso.endsWith('Z') ? iso : `${iso}Z`).toLocaleString('en-IN') : '');
const platformName = (p: string) => PLATFORMS.find((x) => x.value === p)?.label ?? p;

/** One rule in words, e.g. "Android · 2 users · from v1.4.2". Blank parts mean "any". */
const ruleText = (r: Rule) => {
  const parts = [r.platforms.length ? r.platforms.map(platformName).join(' + ') : 'any platform'];
  parts.push(r.users.length ? `${r.users.length} user${r.users.length > 1 ? 's' : ''}` : 'any user');
  if (r.min_app_version && r.max_app_version) parts.push(`v${r.min_app_version} to ${r.max_app_version}`);
  else if (r.min_app_version) parts.push(`from v${r.min_app_version}`);
  else if (r.max_app_version) parts.push(`up to v${r.max_app_version}`);
  else parts.push('any version');
  return parts.join(' · ');
};

const emptyRule = (): Rule => ({ platforms: [], users: [], min_app_version: null, max_app_version: null });

const RulesEditor = ({ app, appName, row, onClose }: { app: string; appName: string; row: Row; onClose: () => void }) => {
  const qc = useQueryClient();
  const [rules, setRules] = useState<Rule[]>(row.st.rules.map((r) => ({ ...r })));
  const [usersText, setUsersText] = useState<string[]>(row.st.rules.map((r) => r.users.join('\n')));
  const save = useMutation({
    mutationFn: () => api<SwitchState>(`/switches/${app}/${row.key}/rules`, {
      rules: rules.map((r, i) => ({ ...r, users: usersText[i].split(/[\s,]+/).filter(Boolean) })),
    }, 'PUT'),
    onSuccess: () => {
      message.success('Rules saved: works at once in the app, no deploy needed');
      qc.invalidateQueries({ queryKey: ['switches'] });
      qc.invalidateQueries({ queryKey: ['switches-history'] });
      onClose();
    },
    onError: (e: Error) => message.error(e.message),
  });
  const set = (i: number, patch: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const remove = (i: number) => {
    setRules((rs) => rs.filter((_, j) => j !== i));
    setUsersText((us) => us.filter((_, j) => j !== i));
  };
  return (
    <Modal open width={720} title={`${row.label} rules · ${appName}`} onCancel={onClose} okText="Save rules"
      onOk={() => save.mutate()} confirmLoading={save.isPending}>
      <Typography.Paragraph type="secondary">
        A rule turns {row.label} ON for the requests it matches, even while the switch is OFF. Every part is optional: a blank
        part means any. Inside one rule every filled part must match. Example: Android + the demo user id + from 1.4.2.
      </Typography.Paragraph>
      {rules.length === 0 && <Alert type="info" message="No rules. Only the ON/OFF switch (and any old test list) decides." style={{ marginBottom: 12 }} />}
      <Space direction="vertical" style={{ width: '100%' }}>
        {rules.map((r, i) => (
          <Card key={i} size="small" title={`Rule ${i + 1}`} extra={<Button danger size="small" onClick={() => remove(i)}>Remove</Button>}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space>
                <Typography.Text>Platforms</Typography.Text>
                <Checkbox.Group options={PLATFORMS} value={r.platforms} onChange={(v) => set(i, { platforms: v as string[] })} />
              </Space>
              <Space>
                <Typography.Text>Version from</Typography.Text>
                <Input style={{ width: 110 }} placeholder="any" value={r.min_app_version ?? ''}
                  onChange={(e) => set(i, { min_app_version: e.target.value.trim() || null })} />
                <Typography.Text>to</Typography.Text>
                <Input style={{ width: 110 }} placeholder="any" value={r.max_app_version ?? ''}
                  onChange={(e) => set(i, { max_app_version: e.target.value.trim() || null })} />
              </Space>
              <div>
                <Typography.Text>User ids (one per line; blank = any user)</Typography.Text>
                <Input.TextArea rows={2} value={usersText[i]} placeholder="any user"
                  onChange={(e) => setUsersText((us) => us.map((u, j) => (j === i ? e.target.value : u)))} />
              </div>
            </Space>
          </Card>
        ))}
        <Button onClick={() => { setRules((rs) => [...rs, emptyRule()]); setUsersText((us) => [...us, '']); }}>Add rule</Button>
      </Space>
    </Modal>
  );
};

export const Switches = () => {
  const qc = useQueryClient();
  const [app, setApp] = useState('neet');
  const [editing, setEditing] = useState<Row | null>(null);
  const { data, error, isFetching } = useQuery({
    queryKey: ['switches'], queryFn: () => api<{ switches: SwitchInfo[]; apps: AppRow[] }>('/switches'),
  });
  const { data: history = [] } = useQuery({ queryKey: ['switches-history'], queryFn: () => api<History[]>('/switches/history') });
  const change = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) => api<SwitchState>(`/switches/${app}/${key}`, { enabled }, 'PUT'),
    onSuccess: (_d, v) => {
      message.success(`${v.enabled ? 'ON' : 'OFF'}: works at once in the app, no deploy needed`);
      qc.invalidateQueries({ queryKey: ['switches'] });
      qc.invalidateQueries({ queryKey: ['switches-history'] });
    },
    onError: (e: Error) => message.error(e.message),
  });

  const current = data?.apps.find((a) => a.app === app);
  const rows: Row[] = (data?.switches ?? [])
    .filter((s) => current?.switches?.[s.key])
    .map((s) => ({ ...s, st: current!.switches![s.key] }));
  const label = (key: string) => data?.switches.find((s) => s.key === key)?.label ?? key;
  const whenOn = (st: SwitchState) => [
    st.platforms.map(platformName).join(' + '),
    st.min_app_version || st.max_app_version ? `v${st.min_app_version ?? '*'} to ${st.max_app_version ?? '*'}` : '',
    st.rollout_percent != null && st.rollout_percent < 100 ? `${st.rollout_percent}% of users` : '',
  ].filter(Boolean).join(' · ');

  return (
    <>
      <Typography.Title level={2}>Switches</Typography.Title>
      <Typography.Paragraph type="secondary">
        Turn a feature on or off for one app: for everyone (ON/OFF), or only for some requests with rules (platform, user ids,
        version). Changes work at once; no deploy or restart.
      </Typography.Paragraph>
      <Space style={{ marginBottom: 16 }}>
        <Typography.Text>App</Typography.Text>
        <Select style={{ width: 240 }} value={app} onChange={setApp} loading={isFetching}
          options={(data?.apps ?? []).map((a) => ({ value: a.app, label: a.name }))} />
      </Space>
      {error && <Alert type="error" message={error.message} style={{ marginBottom: 16 }} />}
      {current?.error && <Alert type="error" message={`${current.name} is not reachable (${current.error})`} style={{ marginBottom: 16 }} />}
      <Table<Row>
        rowKey="key" loading={isFetching} dataSource={rows} pagination={false} scroll={{ x: true }}
        columns={[
          {
            title: 'Switch', key: 'label',
            render: (_, r) => (
              <Space direction="vertical" size={0}>
                <Typography.Text strong>{r.label}</Typography.Text>
                {r.help && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.help}</Typography.Text>}
              </Space>
            ),
          },
          {
            title: 'For everyone', key: 'enabled',
            render: (_, r) => {
              const turnOn = !r.st.enabled;
              const blocked = turnOn && !r.st.ready;
              return (
                <Space>
                  <Popconfirm title={`Turn ${r.label} ${turnOn ? 'ON' : 'OFF'} for every user of ${current?.name}?`}
                    okText={turnOn ? 'Turn ON' : 'Turn OFF'} disabled={blocked}
                    onConfirm={() => change.mutate({ key: r.key, enabled: turnOn })}>
                    <Tooltip title={blocked ? `Fill first: ${r.st.missing.join(', ')}` : ''}>
                      <Switch checked={r.st.enabled} disabled={blocked} aria-label={`${r.label} for ${current?.name}`}
                        loading={change.isPending && change.variables?.key === r.key} />
                    </Tooltip>
                  </Popconfirm>
                  <Typography.Text strong>{r.st.enabled ? 'ON' : 'OFF'}</Typography.Text>
                  {!r.st.ready && <Tag color="orange">key missing</Tag>}
                </Space>
              );
            },
          },
          {
            title: 'Rules', key: 'rules',
            render: (_, r) => (
              <Space direction="vertical" size={2}>
                {r.st.rules.length === 0 && <Typography.Text type="secondary">none</Typography.Text>}
                {r.st.rules.map((x, i) => <Tag key={i} color="blue">{ruleText(x)}</Tag>)}
                {r.st.test_users > 0 && <Tag>old test list: {r.st.test_users} user{r.st.test_users > 1 ? 's' : ''}, any platform</Tag>}
                {r.st.blocked_users > 0 && <Tag color="red">blocked: {r.st.blocked_users}</Tag>}
                {whenOn(r.st) && <Typography.Text type="secondary" style={{ fontSize: 12 }}>When ON: {whenOn(r.st)}</Typography.Text>}
              </Space>
            ),
          },
          { title: '', key: 'edit', render: (_, r) => <Button onClick={() => setEditing(r)}>Edit rules</Button> },
          {
            title: 'Last change', key: 'updated',
            render: (_, r) => (r.st.updated_at ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.st.updated_by} · {when(r.st.updated_at)}</Typography.Text> : null),
          },
        ]}
      />
      {editing && current && <RulesEditor key={`${app}-${editing.key}`} app={app} appName={current.name} row={editing} onClose={() => setEditing(null)} />}
      <Typography.Title level={4} style={{ marginTop: 32 }}>Recent changes</Typography.Title>
      <Table<History>
        rowKey={(r) => r.at + r.detail.app + r.detail.key} dataSource={history} pagination={{ pageSize: 10 }} size="small"
        locale={{ emptyText: 'No changes from the dashboard yet' }}
        columns={[
          { title: 'When', dataIndex: 'at', render: when },
          { title: 'App', dataIndex: 'app_name' },
          { title: 'Switch', render: (_, r) => label(r.detail.key) },
          {
            title: 'Change',
            render: (_, r) => (r.action === 'switch_rules_changed'
              ? `Rules: ${((r.detail.new as Rule[]) || []).map(ruleText).join('; ') || 'none'}`
              : `${r.detail.old ? 'ON' : 'OFF'} → ${r.detail.new ? 'ON' : 'OFF'}`),
          },
          { title: 'By', dataIndex: 'admin' },
        ]}
      />
    </>
  );
};
