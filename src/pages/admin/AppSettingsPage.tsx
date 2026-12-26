import { useState } from 'react';
import { Typography, Card, Table, Tag, Button, Space, Drawer, Form, Input, InputNumber, Switch, Select, Modal, Alert, message } from 'antd';
import { PlusOutlined, HistoryOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from '@components/layout';
import { featureFlagsService, type AppSetting, type SettingType } from '@services/featureFlags.service';

const { Title, Text } = Typography;

const PLATFORMS = [{ value: 'android', label: 'Android' }, { value: 'ios', label: 'iOS' }];
const TYPES: { value: SettingType; label: string }[] = [
  { value: 'bool', label: 'On / off flag' },
  { value: 'int', label: 'Whole number' },
  { value: 'float', label: 'Number' },
  { value: 'string', label: 'Text' },
  { value: 'json', label: 'JSON' },
];

// Keys the apps and backend already know; shown as a hint when adding.
const KNOWN: Record<string, string> = {
  sms_otp: 'On/off: ON also sends the login OTP by SMS (Fast2SMS) next to WhatsApp. One SMS per number per minute. Use "Always ON for" to test on one number first',
  server_fast2sms_api_key: 'Text: Fast2SMS API key (Fast2SMS > Dev API). Server only, never sent to the app',
  server_fast2sms_sender_id: 'Text: DLT sender id for SMS OTP (TSTEXA). Server only',
  server_fast2sms_message_id: 'Text: Fast2SMS DLT message id of the OTP template (240265). Server only',
  social_links: 'On/off: show "Follow us on" in the app',
  ads_disabled: 'On/off: ON = no ads for the matching users/versions',
  ads_cooling_period_minutes: 'Number: minutes between rewarded ads',
  exam_year: 'Number: exam year shown in the app',
  offer_banner_enabled: 'On/off: sign-in offer banner',
  max_unfinished_tests: 'Number: unfinished tests allowed (default 5)',
  hide_ready_made_tests: 'On/off: only for older app builds (newer builds have no Ready-made tab). ON hides the tab there',
  dpt_reattempt: 'On/off: ON lets users try a submitted Daily Practice set again the same day (until 11:59 pm India time)',
  hide_test_delete: 'On/off: ON removes the delete option for tests in the app',
  credits: 'On/off: turn the credits system on (charges, balance on Home). Use targeting to pilot it',
  credit_free_grant: 'Number: free credits given to every new wallet (default 500)',
  credit_ad_reward: 'Number: credits for watching one ad (default 5). 0 hides the Get free credits card',
  credit_ad_daily_cap: 'Number: ads that count per user per day (default 20, 0 = no limit)',
  credit_admin_max_adjust: 'Number: largest manual credit adjustment allowed (default 5000)',
  review_gate: 'On/off: ON (with credits on) hides correct answers and solutions until the review is paid. Older builds without the pay step are not affected unless you set a minimum version',
  ad_reward_ssv: 'On/off: ON pays an ad reward only after Google confirms the ad was watched (server-side verification)',
  credit_ad_device_daily_cap: 'Number: ads that count per device per day (0 = same as the per-user cap). Stops one phone farming many accounts',
  unfinished_expire_days: 'Number: unfinished generated tests older than this many days stop counting toward the limit (0 = never)',
  performance_dashboard: 'On/off: turn on the Performance dashboard (Beta) in the app',
  performance_ai: 'On/off: master switch for AI insights on the web dashboard. OFF = the admin cannot generate or publish and students see nothing. Manage them on the AI insights page',
  performance_unlock_mocks: 'Number: full mock tests a student must finish before the dashboard shows results (default 3)',
  credit_costs: 'JSON: {"chapter":{"generate":3,"review":2},"subject":{"generate":7,"review":3},"mock":{"generate":15,"review":10},"pyq":{"generate":15,"review":10}}',
};

interface FormValues {
  key: string;
  type: SettingType;
  enabled: boolean;
  platforms: string[];
  min_app_version?: string;
  max_app_version?: string;
  rollout_percent?: number | null;
  allow_users: string[];
  deny_users: string[];
  valueText: string;
  overrides: { valueText: string; users: string[]; platforms: string[]; min_app_version?: string; max_app_version?: string }[];
}

const asText = (v: unknown, type: SettingType | undefined) => (type === 'json' ? JSON.stringify(v ?? {}, null, 2) : v === undefined || v === null ? '' : String(v));

const parseValue = (type: SettingType, text: string): unknown => {
  if (type === 'int' || type === 'float') {
    if (text.trim() === '' || Number.isNaN(Number(text))) throw new Error('Enter a number');
    return Number(text);
  }
  if (type === 'json') return JSON.parse(text);
  return text;
};

const toForm = (s?: AppSetting): FormValues => {
  const type = (s?.type ?? 'bool') as SettingType;
  return {
    key: s?.key ?? '',
    type,
    enabled: !!s?.enabled,
    platforms: s?.platforms ?? [],
    min_app_version: s?.min_app_version ?? undefined,
    max_app_version: s?.max_app_version ?? undefined,
    rollout_percent: s?.rollout_percent ?? null,
    allow_users: s?.allow_users ?? [],
    deny_users: s?.deny_users ?? [],
    valueText: asText(s?.value, type),
    overrides: (s?.overrides ?? []).map((o) => ({
      valueText: asText(o.value, type),
      users: o.users ?? [],
      platforms: o.platforms ?? [],
      min_app_version: o.min_app_version ?? undefined,
      max_app_version: o.max_app_version ?? undefined,
    })),
  };
};

const summary = (s: AppSetting) => {
  const type = s.type ?? 'bool';
  const parts: string[] = [];
  if (type === 'bool') {
    if (s.platforms?.length) parts.push(s.platforms.join('/'));
    if (s.min_app_version || s.max_app_version) parts.push(`v${s.min_app_version ?? '*'} to ${s.max_app_version ?? '*'}`);
    if (s.rollout_percent != null && s.rollout_percent < 100) parts.push(`${s.rollout_percent}% of users`);
    if (s.allow_users?.length) parts.push(`${s.allow_users.length} allowed`);
    if (s.deny_users?.length) parts.push(`${s.deny_users.length} blocked`);
  } else if (s.overrides?.length) {
    parts.push(`${s.overrides.length} override(s)`);
  }
  return parts.join(' · ') || 'everyone';
};

export const AdminAppSettingsPage: React.FC = () => {
  const qc = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const [editing, setEditing] = useState<AppSetting | 'new' | null>(null);
  const [auditKey, setAuditKey] = useState<string | null>(null);
  const type = Form.useWatch('type', form) as SettingType | undefined;

  const list = useQuery({ queryKey: ['appSettings'], queryFn: () => featureFlagsService.list() });
  const audit = useQuery({ queryKey: ['appSettingsAudit', auditKey], queryFn: () => featureFlagsService.audit(auditKey as string), enabled: !!auditKey });

  const save = useMutation({
    mutationFn: ({ key, body }: { key: string; body: Parameters<typeof featureFlagsService.save>[1] }) => featureFlagsService.save(key, body),
    onSuccess: () => {
      message.success('Saved. Apps pick it up within about a minute.');
      qc.invalidateQueries({ queryKey: ['appSettings'] });
      setEditing(null);
    },
    onError: (e: any) => message.error(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not save'),
  });

  const open = (s: AppSetting | 'new') => {
    setEditing(s);
    form.resetFields();
    form.setFieldsValue(toForm(s === 'new' ? undefined : s));
  };

  const onSubmit = (v: FormValues) => {
    try {
      const body: Parameters<typeof featureFlagsService.save>[1] = {
        type: v.type,
        enabled: v.type === 'bool' ? v.enabled : false,
        platforms: v.platforms ?? [],
        min_app_version: v.min_app_version?.trim() || null,
        max_app_version: v.max_app_version?.trim() || null,
        rollout_percent: v.rollout_percent ?? null,
        allow_users: v.allow_users ?? [],
        deny_users: v.deny_users ?? [],
      };
      if (v.type !== 'bool') {
        body.value = parseValue(v.type, v.valueText ?? '');
        body.overrides = (v.overrides ?? []).map((o) => ({
          value: parseValue(v.type, o.valueText ?? ''),
          users: o.users ?? [],
          platforms: o.platforms ?? [],
          min_app_version: o.min_app_version?.trim() || null,
          max_app_version: o.max_app_version?.trim() || null,
        }));
      }
      save.mutate({ key: v.key.trim(), body });
    } catch (e: any) {
      message.error(e?.message === 'Enter a number' ? 'Enter a number' : 'The value is not valid JSON');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <AppLayout>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }}>
        <Title level={3} style={{ margin: 0 }}>App settings and feature flags</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>Add</Button>
      </Space>
      <Alert
        style={{ marginBottom: 12 }}
        type="info"
        showIcon
        message="This list belongs to the app you are signed in to. Changes apply to running apps within about a minute, with no release. An allowed user is on even if the flag is off; a blocked user is always off. Old app versions never match a version rule."
      />
      <Card>
        <Table<AppSetting>
          rowKey="key"
          loading={list.isLoading}
          dataSource={rows}
          pagination={false}
          columns={[
            { title: 'Key', dataIndex: 'key', render: (k: string) => <><Text code>{k}</Text>{KNOWN[k] && <div><Text type="secondary" style={{ fontSize: 12 }}>{KNOWN[k]}</Text></div>}</> },
            { title: 'Type', render: (_, s) => <Tag>{s.type ?? 'bool'}</Tag> },
            {
              title: 'Now',
              render: (_, s) =>
                (s.type ?? 'bool') === 'bool' ? <Tag color={s.enabled ? 'green' : 'default'}>{s.enabled ? 'ON' : 'OFF'}</Tag> : <Text code>{typeof s.value === 'object' ? JSON.stringify(s.value).slice(0, 40) : String(s.value)}</Text>,
            },
            { title: 'Who', render: (_, s) => summary(s) },
            { title: 'Changed', render: (_, s) => (s.updated_at ? new Date(s.updated_at).toLocaleString() : '') },
            {
              title: '',
              render: (_, s) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(s)}>Edit</Button>
                  <Button size="small" icon={<HistoryOutlined />} onClick={() => setAuditKey(s.key)}>History</Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        title={editing === 'new' ? 'Add a setting' : `Edit ${(editing as AppSetting | null)?.key ?? ''}`}
        open={!!editing}
        width={560}
        onClose={() => setEditing(null)}
        extra={<Button type="primary" loading={save.isPending} onClick={() => form.submit()}>Save</Button>}
      >
        <Form<FormValues> form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item name="key" label="Key" rules={[{ required: true, pattern: /^[a-z][a-z0-9_]{1,48}$/, message: 'Lower-case letters, digits and _, starting with a letter' }]}>
            <Input disabled={editing !== 'new'} placeholder="credits" />
          </Form.Item>
          <Form.Item name="type" label="Type">
            <Select options={TYPES} disabled={editing !== 'new'} />
          </Form.Item>

          {type === 'bool' ? (
            <>
              <Form.Item name="enabled" label="Switch (master)" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item name="platforms" label="Only on platforms (empty = all)"><Select mode="multiple" options={PLATFORMS} /></Form.Item>
              <Space>
                <Form.Item name="min_app_version" label="From version"><Input placeholder="1.4.0" /></Form.Item>
                <Form.Item name="max_app_version" label="Up to version"><Input placeholder="(none)" /></Form.Item>
              </Space>
              <Form.Item name="rollout_percent" label="Percent of users (empty = everyone)"><InputNumber min={0} max={100} /></Form.Item>
              <Form.Item name="allow_users" label="Always ON for (WhatsApp numbers or user ids)"><Select mode="tags" tokenSeparators={[',', ' ']} /></Form.Item>
              <Form.Item name="deny_users" label="Always OFF for"><Select mode="tags" tokenSeparators={[',', ' ']} /></Form.Item>
            </>
          ) : (
            <>
              <Form.Item name="valueText" label="Default value" rules={[{ required: true }]}>
                {type === 'json' ? <Input.TextArea rows={6} /> : <Input />}
              </Form.Item>
              <Form.List name="overrides">
                {(fields, { add, remove }) => (
                  <>
                    <Text strong>Overrides (first match wins)</Text>
                    {fields.map((f) => (
                      <Card key={f.key} size="small" style={{ margin: '8px 0' }} extra={<Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} />}>
                        <Form.Item name={[f.name, 'valueText']} label="Value" rules={[{ required: true }]}>
                          {type === 'json' ? <Input.TextArea rows={3} /> : <Input />}
                        </Form.Item>
                        <Form.Item name={[f.name, 'platforms']} label="Platforms"><Select mode="multiple" options={PLATFORMS} /></Form.Item>
                        <Space>
                          <Form.Item name={[f.name, 'min_app_version']} label="From version"><Input /></Form.Item>
                          <Form.Item name={[f.name, 'max_app_version']} label="Up to version"><Input /></Form.Item>
                        </Space>
                        <Form.Item name={[f.name, 'users']} label="Only for users"><Select mode="tags" tokenSeparators={[',', ' ']} /></Form.Item>
                      </Card>
                    ))}
                    <Button icon={<PlusOutlined />} onClick={() => add({ valueText: '', users: [], platforms: [] })}>Add override</Button>
                  </>
                )}
              </Form.List>
            </>
          )}
        </Form>
      </Drawer>

      <Modal title={`History: ${auditKey ?? ''}`} open={!!auditKey} footer={null} width={720} onCancel={() => setAuditKey(null)}>
        <Table
          size="small"
          rowKey={(r) => String(r.at)}
          loading={audit.isLoading}
          dataSource={audit.data?.data ?? []}
          pagination={{ pageSize: 8 }}
          columns={[
            { title: 'When', dataIndex: 'at', render: (a: string) => new Date(a).toLocaleString() },
            { title: 'By', dataIndex: 'by', render: (b: string) => <Text code>{b.slice(0, 8)}</Text> },
            { title: 'Was', render: (_, r) => <Text style={{ fontSize: 12 }}>{r.before ? JSON.stringify(r.before) : 'new'}</Text> },
            { title: 'Now', render: (_, r) => <Text style={{ fontSize: 12 }}>{JSON.stringify(r.after)}</Text> },
          ]}
        />
      </Modal>
    </AppLayout>
  );
};
