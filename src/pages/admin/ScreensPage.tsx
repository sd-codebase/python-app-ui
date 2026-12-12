import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, Row, Space, Spin, Switch, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from '@components/layout';
import { uiConfigService, UiSettings } from '@services/uiConfig.service';

const { Title, Text, Paragraph } = Typography;

// The same as the screen built into the apps (mobile/src/config/defaultHome.ts).
const BUILT_IN = {
  blocks: [
    { type: 'notices' },
    {
      type: 'practice', title: 'Practice zone', layout: 'rows',
      items: [
        { id: 'daily', icon: 'calendar-check', title: 'Daily Practice', subtitle: 'NEW EVERY DAY', subtitle_from: 'daily', chip_from: 'daily', action: { type: 'daily' } },
        { id: 'papers', icon: 'file-text', title: 'Previous Year Papers', subtitle: 'REAL PAPERS', subtitle_from: 'papers', action: { type: 'papers' } },
        { id: 'full', icon: 'layers', title: 'Full Mock Test', subtitle: 'REAL EXAM FEEL', action: { type: 'practice', mode: 'full' } },
        { id: 'subject', icon: 'book', title: 'Subject Test', subtitle: 'FULL SUBJECT', action: { type: 'practice', mode: 'subject' } },
        { id: 'chapter', icon: 'list', title: 'Chapter Test', subtitle: 'UNIT MASTERY', action: { type: 'practice', mode: 'chapter' } },
      ],
    },
    { type: 'recent_activities', title: 'Recent Activities', action_label: 'See All' },
  ],
};

const pretty = (v: unknown) => JSON.stringify(v, null, 2);

interface FormValues {
  custom: boolean;
  home: string;
  banners: string;
  app: UiSettings;
}

const errorText = (e: unknown): string => {
  const detail = (e as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d: { loc?: unknown[]; msg?: string }) => `${(d.loc ?? []).slice(1).join('.')}: ${d.msg}`).join('\n');
  }
  return typeof detail === 'string' ? detail : (e as Error).message || 'Could not save';
};

export const AdminScreensPage: React.FC = () => {
  const client = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const custom = Form.useWatch('custom', form);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['uiConfig'], queryFn: uiConfigService.load });

  useEffect(() => {
    if (!q.data) return;
    const ads = { banner_enabled: true, rewarded_enabled: true, ...q.data.app.ads };
    form.setFieldsValue({ custom: !!q.data.home, home: pretty(q.data.home ?? BUILT_IN), app: { ...q.data.app, ads }, banners: q.data.banners ? pretty(q.data.banners) : '' });
  }, [q.data, form]);

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      let home: unknown = null;
      if (v.custom) {
        try {
          home = JSON.parse(v.home);
        } catch (e) {
          throw new Error(`The home screen text is not valid JSON: ${(e as Error).message}`);
        }
      }
      let banners: unknown = null;
      if (v.banners?.trim()) {
        try {
          banners = JSON.parse(v.banners);
        } catch (e) {
          throw new Error(`The banners text is not valid JSON: ${(e as Error).message}`);
        }
      }
      // empty boxes mean "not set"
      const clean = (o?: object) =>
        Object.fromEntries(Object.entries(o ?? {}).filter(([, value]) => value));
      return uiConfigService.save(
        {
          min_version: clean(v.app?.min_version),
          store_url: clean(v.app?.store_url),
          ...(v.app?.update_message ? { update_message: v.app.update_message } : {}),
          ads: {
            banner_enabled: v.app?.ads?.banner_enabled ?? true,
            rewarded_enabled: v.app?.ads?.rewarded_enabled ?? true,
            android: clean(v.app?.ads?.android),
            ios: clean(v.app?.ads?.ios),
          },
        },
        home,
        banners,
      );
    },
    onSuccess: () => {
      setError(null);
      message.success('Saved. Apps pick it up the next time the home screen opens.');
      client.invalidateQueries({ queryKey: ['uiConfig'] });
    },
    onError: (e) => setError(errorText(e)),
  });

  return (
    <AppLayout>
      <Title level={3} style={{ marginBottom: 4 }}>App screens</Title>
      <Paragraph type="secondary">
        What the home screen of this app shows, and the oldest version still allowed. Changes need no store release.
      </Paragraph>
      {q.isLoading ? <Spin /> : (
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Space style={{ marginBottom: 12 }}>
            <Tag color="blue">Version {q.data?.version ?? 0}</Tag>
            {q.data?.updated_at && <Text type="secondary">Last saved {new Date(q.data.updated_at + 'Z').toLocaleString()}</Text>}
          </Space>
          <Row gutter={24}>
            <Col xs={24} lg={14}>
              <Card title="Home screen" size="small">
                <Form.Item name="custom" valuePropName="checked" label="Use a custom home screen">
                  <Switch checkedChildren="Custom" unCheckedChildren="Built in" />
                </Form.Item>
                <Form.Item name="home" extra="Block types: notices, practice, recent_activities, banner.">
                  <Input.TextArea aria-label="Home screen JSON" rows={22} disabled={!custom} style={{ fontFamily: 'monospace' }} />
                </Form.Item>
                <Button disabled={!custom} onClick={() => form.setFieldValue('home', pretty(BUILT_IN))}>Start from the built-in screen</Button>
              </Card>
            </Col>
            <Col xs={24} lg={10}>
              <Card title="Oldest allowed version" size="small">
                <Paragraph type="secondary">
                  Installed apps older than this are asked to update. Leave empty to allow all. The website is not affected.
                </Paragraph>
                <Form.Item name={['app', 'min_version', 'android']} label="Android"><Input placeholder="e.g. 1.4.0" /></Form.Item>
                <Form.Item name={['app', 'min_version', 'ios']} label="iOS"><Input placeholder="e.g. 1.4.0" /></Form.Item>
                <Form.Item name={['app', 'update_message']} label="Message"><Input maxLength={200} /></Form.Item>
                <Form.Item name={['app', 'store_url', 'ios']} label="App Store link"><Input placeholder="https://apps.apple.com/…" /></Form.Item>
              </Card>
            </Col>
          </Row>
          <Card title="Announcements on other screens" size="small" style={{ marginTop: 16 }}>
            <Form.Item name="banners" extra='Leave empty for none. Example: {"papers": [{"type": "banner", "text": "New 2026 papers added"}]}. Screens: papers, daily, result.'>
              <Input.TextArea aria-label="Banners JSON" rows={6} style={{ fontFamily: 'monospace' }} />
            </Form.Item>
          </Card>
          <Card title="Ads in the installed apps" size="small" style={{ marginTop: 16 }}>
            <Paragraph type="secondary">Leave a unit ID empty to keep the one built into the app. The website is not affected.</Paragraph>
            <Space size="large">
              <Form.Item name={['app', 'ads', 'banner_enabled']} valuePropName="checked" label="Banner ads"><Switch /></Form.Item>
              <Form.Item name={['app', 'ads', 'rewarded_enabled']} valuePropName="checked" label="Rewarded ads"><Switch /></Form.Item>
            </Space>
            <Row gutter={16}>
              {(['android', 'ios'] as const).map((os) => (
                <Col xs={24} lg={12} key={os}>
                  {(['banner', 'rewarded'] as const).map((kind) => (
                    <Form.Item key={kind} name={['app', 'ads', os, kind]} label={`${os === 'ios' ? 'iOS' : 'Android'} ${kind} unit ID`}>
                      <Input placeholder="ca-app-pub-…/…" />
                    </Form.Item>
                  ))}
                </Col>
              ))}
            </Row>
          </Card>
          {error && <Alert type="error" showIcon message={<pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{error}</pre>} style={{ margin: '12px 0' }} />}
          <Button type="primary" htmlType="submit" loading={save.isPending} style={{ marginTop: 12 }}>Save</Button>
        </Form>
      )}
    </AppLayout>
  );
};
