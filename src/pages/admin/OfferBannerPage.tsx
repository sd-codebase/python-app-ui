import { useEffect, useState } from 'react';
import { Typography, Card, Form, Input, Switch, Select, Button, Space, Checkbox, Tag, Alert, Row, Col, message, Spin } from 'antd';
import { PlusOutlined, DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from '@components/layout';
import { offerBannerService } from '@services/offerBanner.service';
import { formatDateTime } from '@utils/helpers';
import type { OfferContent, OfferIcon } from '@app-types/index';

const { Title, Text } = Typography;

const LIMITS = { headline: 40, count: 14, countLabel: 30, solTitle: 40, solText: 90, itemTitle: 40, itemSub: 60, chip: 24, items: 5, chips: 6 };

const ICONS: { value: OfferIcon; label: string }[] = [
  { value: 'file', label: 'Document (tests)' },
  { value: 'layers', label: 'Layers (subject / chapter)' },
  { value: 'book', label: 'Book (previous years)' },
  { value: 'calendar', label: 'Calendar (daily)' },
  { value: 'clock', label: 'Clock (timer)' },
  { value: 'check', label: 'Tick (general)' },
];

interface FormValues {
  enabled: boolean;
  headline: string;
  count_text: string;
  count_label: string;
  solutions_title: string;
  solutions_text: string;
  items: { icon: OfferIcon; title: string; subtitle?: string }[];
  chips: string[];
  show_again: boolean;
}

const EMPTY: FormValues = {
  enabled: true,
  headline: '',
  count_text: '',
  count_label: 'practice questions',
  solutions_title: '',
  solutions_text: '',
  items: [{ icon: 'file', title: '', subtitle: '' }],
  chips: [],
  show_again: false,
};

export const AdminOfferBannerPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const live = Form.useWatch([], form) as FormValues | undefined;
  const [error, setError] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['offerBanner'], queryFn: () => offerBannerService.load() });
  const banner = q.data?.data;

  useEffect(() => {
    if (!banner) return;
    const c = banner.content;
    form.setFieldsValue(
      c
        ? { enabled: banner.enabled, ...c, items: c.items.map((i) => ({ ...i })), show_again: false }
        : { ...EMPTY, enabled: banner.enabled },
    );
  }, [banner, form]);

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      const content: OfferContent = {
        headline: v.headline,
        count_text: v.count_text ?? '',
        count_label: v.count_label ?? '',
        solutions_title: v.solutions_title ?? '',
        solutions_text: v.solutions_text ?? '',
        items: (v.items ?? []).map((i) => ({ icon: i.icon, title: i.title, subtitle: i.subtitle ?? '' })),
        chips: v.chips ?? [],
      };
      await offerBannerService.save(v.enabled, content);
      if (v.show_again) await offerBannerService.showAgain();
    },
    onSuccess: (_d, v) => {
      setError(null);
      message.success(v.show_again ? 'Saved. Everyone will see it again.' : 'Saved');
      queryClient.invalidateQueries({ queryKey: ['offerBanner'] });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { detail?: unknown } } };
      const d = err.response?.data?.detail;
      setError(typeof d === 'string' ? d : Array.isArray(d) ? d.map((x) => (x as { msg?: string }).msg).join('. ') : 'Could not save');
    },
  });

  return (
    <AppLayout>
      <Title level={3} style={{ marginBottom: 4 }}>Offer banner</Title>
      <Text type="secondary">
        The pop-up people see before they sign in, in the app and on the website. Everything shown there comes from this page,
        so a change needs no app update. Nothing shows until you save the text and turn it on.
      </Text>

      {q.isLoading ? (
        <div style={{ padding: 48, textAlign: 'center' }}><Spin /></div>
      ) : (
        <Row gutter={24} style={{ marginTop: 16 }}>
          <Col xs={24} lg={14}>
            <Card>
              <Space style={{ marginBottom: 12 }} wrap>
                <Tag color="blue">Version {banner?.version ?? 1}</Tag>
                {banner?.bumped_at && <Text type="secondary">Last shown again to everyone: {formatDateTime(banner.bumped_at)}</Text>}
                {banner?.updated_at && <Text type="secondary">Last saved: {formatDateTime(banner.updated_at)}</Text>}
              </Space>
              <Form form={form} layout="vertical" initialValues={EMPTY} onFinish={(v) => save.mutate(v)}>
                <Form.Item name="enabled" label="Show the banner" valuePropName="checked">
                  <Switch checkedChildren="On" unCheckedChildren="Off" />
                </Form.Item>
                <Form.Item name="headline" label="Headline" rules={[{ required: true, message: 'Enter a headline' }]}>
                  <Input maxLength={LIMITS.headline} showCount placeholder="What you get in NEET" />
                </Form.Item>
                <Row gutter={12}>
                  <Col span={10}>
                    <Form.Item name="count_text" label="Question count">
                      <Input maxLength={LIMITS.count} showCount placeholder="1,65,000" />
                    </Form.Item>
                  </Col>
                  <Col span={14}>
                    <Form.Item name="count_label" label="Text after the count">
                      <Input maxLength={LIMITS.countLabel} showCount placeholder="practice questions" />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item name="solutions_title" label="Solutions card: title">
                  <Input maxLength={LIMITS.solTitle} showCount placeholder="One clear format, on every question" />
                </Form.Item>
                <Form.Item name="solutions_text" label="Solutions card: text">
                  <Input.TextArea maxLength={LIMITS.solText} showCount rows={2} />
                </Form.Item>

                <Text strong>Lines (up to {LIMITS.items})</Text>
                <Form.List name="items">
                  {(fields, { add, remove, move }) => (
                    <div style={{ marginTop: 8 }}>
                      {fields.map((f, idx) => (
                        <Card key={f.key} size="small" style={{ marginBottom: 8 }}>
                          <Row gutter={8}>
                            <Col span={8}>
                              <Form.Item name={[f.name, 'icon']} label="Icon" style={{ marginBottom: 8 }}>
                                <Select options={ICONS} />
                              </Form.Item>
                            </Col>
                            <Col span={16}>
                              <Form.Item name={[f.name, 'title']} label="Title" rules={[{ required: true, message: 'Enter a title' }]} style={{ marginBottom: 8 }}>
                                <Input maxLength={LIMITS.itemTitle} showCount />
                              </Form.Item>
                            </Col>
                          </Row>
                          <Form.Item name={[f.name, 'subtitle']} label="Detail (optional)" style={{ marginBottom: 8 }}>
                            <Input maxLength={LIMITS.itemSub} showCount />
                          </Form.Item>
                          <Space>
                            <Button size="small" icon={<ArrowUpOutlined />} disabled={idx === 0} onClick={() => move(idx, idx - 1)} aria-label="Move up" />
                            <Button size="small" icon={<ArrowDownOutlined />} disabled={idx === fields.length - 1} onClick={() => move(idx, idx + 1)} aria-label="Move down" />
                            <Button size="small" danger icon={<DeleteOutlined />} disabled={fields.length <= 1} onClick={() => remove(f.name)}>Remove</Button>
                          </Space>
                        </Card>
                      ))}
                      <Button icon={<PlusOutlined />} disabled={fields.length >= LIMITS.items} onClick={() => add({ icon: 'check', title: '', subtitle: '' })}>
                        Add a line
                      </Button>
                    </div>
                  )}
                </Form.List>

                <Form.Item name="chips" label={`Small tags (up to ${LIMITS.chips}, ${LIMITS.chip} characters each)`} style={{ marginTop: 16 }}>
                  <Select
                    mode="tags"
                    tokenSeparators={[',']}
                    maxCount={LIMITS.chips}
                    open={false}
                    placeholder="Type a tag and press Enter"
                    onChange={(vals: string[]) => form.setFieldValue('chips', vals.map((v) => v.slice(0, LIMITS.chip)))}
                  />
                </Form.Item>

                <Card size="small" style={{ background: '#FFF8E1', marginBottom: 16 }}>
                  <Form.Item name="show_again" valuePropName="checked" style={{ marginBottom: 4 }}>
                    <Checkbox>Show again to everyone</Checkbox>
                  </Form.Item>
                  <Text type="secondary">
                    Tick this when there is something new. People who chose "Don't show this again" will see the banner once more.
                    Leave it unticked for small text fixes. Use it only for real news so people aren't annoyed.
                  </Text>
                </Card>

                {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}
                <Button type="primary" htmlType="submit" loading={save.isPending}>Save</Button>
              </Form>
            </Card>
          </Col>

          <Col xs={24} lg={10}>
            <Card title="Preview" size="small">
              <Preview v={live} />
            </Card>
          </Col>
        </Row>
      )}
    </AppLayout>
  );
};

const Preview: React.FC<{ v?: FormValues }> = ({ v }) => {
  const color = '#1565C0';
  return (
    <div style={{ border: '1px solid #D5DCE4', borderRadius: 16, overflow: 'hidden', background: '#fff', maxWidth: 340 }}>
      <div style={{ background: color, color: '#fff', padding: '16px 18px' }}>
        <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>{v?.headline || 'Headline'}</div>
        <div style={{ fontSize: 32, fontWeight: 800, lineHeight: '38px' }}>{v?.count_text || '0'}</div>
        <div style={{ fontSize: 15, fontWeight: 600 }}>{v?.count_label}</div>
      </div>
      {(v?.solutions_title || v?.solutions_text) && (
        <div style={{ margin: 12, padding: 10, borderRadius: 12, border: `1.5px solid ${color}`, background: '#E3F2FD' }}>
          <div style={{ fontWeight: 700 }}>{v?.solutions_title}</div>
          <div style={{ fontSize: 12.5 }}>{v?.solutions_text}</div>
        </div>
      )}
      <div style={{ padding: '4px 14px' }}>
        {(v?.items ?? []).map((i, n) => (
          <div key={n} style={{ padding: '6px 0' }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{i?.title || 'Title'}</div>
            {i?.subtitle && <div style={{ fontSize: 12.5, color: '#4A5666' }}>{i.subtitle}</div>}
          </div>
        ))}
      </div>
      <div style={{ padding: '4px 14px 14px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(v?.chips ?? []).map((c, n) => <Tag key={n} color="blue">{c}</Tag>)}
      </div>
      <div style={{ padding: '0 14px 14px' }}>
        <Checkbox disabled>Don't show this again</Checkbox>
        <div style={{ marginTop: 8, height: 40, borderRadius: 20, background: color, color: '#fff', textAlign: 'center', lineHeight: '40px', fontWeight: 700 }}>Continue</div>
      </div>
    </div>
  );
};
