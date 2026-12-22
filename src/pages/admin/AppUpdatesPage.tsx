import { useEffect } from 'react';
import { Typography, Card, Form, Input, Button, Space, Alert, message, Spin } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from '@components/layout';
import { featureFlagsService, type AppSetting } from '@services/featureFlags.service';

const { Title, Text } = Typography;
const VERSION_RE = /^\d+(\.\d+){0,3}$/;

interface FormValues {
  latest_version?: string;
  min_supported_version?: string;
  update_cutoff_date?: string;
  title?: string;
  items: string[];
  android_url?: string;
  ios_url?: string;
}

const valueOf = (rows: AppSetting[], key: string) => rows.find((r) => r.key === key)?.value;

export const AdminAppUpdatesPage: React.FC = () => {
  const qc = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const list = useQuery({ queryKey: ['appSettings'], queryFn: () => featureFlagsService.list() });

  useEffect(() => {
    const rows = list.data?.data;
    if (!rows) return;
    const news = (valueOf(rows, 'update_whats_new') ?? {}) as { title?: string; items?: string[] };
    const urls = (valueOf(rows, 'update_store_url') ?? {}) as { android?: string; ios?: string };
    form.setFieldsValue({
      latest_version: (valueOf(rows, 'latest_version') as string) ?? '',
      min_supported_version: (valueOf(rows, 'min_supported_version') as string) ?? '',
      update_cutoff_date: (valueOf(rows, 'update_cutoff_date') as string) ?? '',
      title: news.title ?? "What's new",
      items: news.items?.length ? news.items : [''],
      android_url: urls.android ?? '',
      ios_url: urls.ios ?? '',
    });
  }, [list.data, form]);

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      const put = (key: string, type: 'string' | 'json', value: unknown) => featureFlagsService.save(key, { type, value, overrides: [] } as never);
      // a version left empty is stored as "" which the server treats as no version
      await put('latest_version', 'string', (v.latest_version ?? '').trim());
      await put('min_supported_version', 'string', (v.min_supported_version ?? '').trim());
      await put('update_cutoff_date', 'string', (v.update_cutoff_date ?? '').trim());
      await put('update_whats_new', 'json', { title: (v.title ?? '').trim(), items: (v.items ?? []).map((i) => i.trim()).filter(Boolean) });
      const store: Record<string, string> = {};
      if (v.android_url?.trim()) store.android = v.android_url.trim();
      if (v.ios_url?.trim()) store.ios = v.ios_url.trim();
      await put('update_store_url', 'json', store);
    },
    onSuccess: () => {
      message.success('Saved. Apps show it within about a minute.');
      qc.invalidateQueries({ queryKey: ['appSettings'] });
    },
    onError: (e: any) => message.error(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not save'),
  });

  return (
    <AppLayout>
      <Title level={3}>App updates</Title>
      <Alert
        style={{ marginBottom: 12 }}
        type="info"
        showIcon
        message="Set the newest version and the oldest version still allowed. Builds older than the newest see an Update / Skip dialog with the text below. Builds older than the oldest allowed version see a blocking screen with no Skip. Only builds that already contain the update check (from the next release) can be blocked; older builds get the banner instead."
      />
      {list.isLoading ? (
        <Spin />
      ) : (
        <Card>
          <Form<FormValues> form={form} layout="vertical" onFinish={(v) => save.mutate(v)} style={{ maxWidth: 560 }}>
            <Space size="large" align="start">
              <Form.Item name="latest_version" label="Newest version" rules={[{ pattern: VERSION_RE, message: 'Like 1.4.0' }]}>
                <Input placeholder="1.4.0" />
              </Form.Item>
              <Form.Item name="min_supported_version" label="Oldest allowed version (blocks older)" rules={[{ pattern: VERSION_RE, message: 'Like 1.3.0' }]}>
                <Input placeholder="1.3.0" />
              </Form.Item>
            </Space>
            <Form.Item name="update_cutoff_date" label="Date older versions stop working (shown in the dialog, optional)">
              <Input placeholder="15 Jan 2027" />
            </Form.Item>
            <Form.Item name="title" label="What's new: heading">
              <Input maxLength={60} />
            </Form.Item>
            <Form.List name="items">
              {(fields, { add, remove }) => (
                <>
                  <Text>What's new: points</Text>
                  {fields.map((f) => (
                    <Space key={f.key} style={{ display: 'flex', marginTop: 8 }} align="baseline">
                      <Form.Item name={f.name} noStyle>
                        <Input style={{ width: 460 }} maxLength={90} placeholder="Faster test generation" />
                      </Form.Item>
                      <MinusCircleOutlined onClick={() => remove(f.name)} />
                    </Space>
                  ))}
                  <div style={{ margin: '8px 0 16px' }}>
                    <Button icon={<PlusOutlined />} onClick={() => add('')} disabled={fields.length >= 6}>Add point</Button>
                  </div>
                </>
              )}
            </Form.List>
            <Form.Item name="android_url" label="Google Play link"><Input placeholder="https://play.google.com/store/apps/details?id=..." /></Form.Item>
            <Form.Item name="ios_url" label="App Store link"><Input placeholder="https://apps.apple.com/app/id..." /></Form.Item>
            <Button type="primary" htmlType="submit" loading={save.isPending}>Save</Button>
          </Form>
        </Card>
      )}
    </AppLayout>
  );
};
