import { useState } from 'react';
import { Typography, Card, Form, Input, Button, Space, Alert, message, Spin, Table, Tag, Select, Drawer, Popconfirm, Statistic, Row, Col, Divider } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AppLayout } from '@components/layout';
import { performanceAiService, type AiUserRow, type AiPreview, type AiStatus } from '@services/performanceAi.service';
import { ROUTES } from '@utils/constants';

const { Title, Text, Paragraph } = Typography;

const errText = (e: any, fallback: string) => (typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : fallback);
const pct = (n: number | null | undefined) => (n == null ? '-' : `${n}%`);
const secs = (n: number | null | undefined) => (n == null ? '-' : n >= 60 ? `${Math.floor(n / 60)}m ${Math.round(n % 60)}s` : `${Math.round(n)}s`);
const STATUS: Record<AiStatus, { color: string; label: string }> = {
  none: { color: 'default', label: 'No insights' },
  draft: { color: 'orange', label: 'Draft (not visible)' },
  draft_newer: { color: 'gold', label: 'Newer draft (old one live)' },
  published: { color: 'green', label: 'Published' },
};

/** What the student's dashboard shows, from the preview endpoint, followed by the draft AI insights. */
const PreviewBody: React.FC<{ p: AiPreview }> = ({ p }) => {
  const n = p.numbers ?? {};
  const w = p.web ?? {};
  const o = n.overall ?? {};
  const ai = p.draft;
  return (
    <>
      <Card size="small" title="AI insights (draft)" style={{ marginBottom: 12 }}>
        {ai ? (
          <>
            <Paragraph strong>{ai.summary}</Paragraph>
            <ol>{ai.tips.map((t, i) => <li key={i}>{t}</li>)}</ol>
            <Text type="secondary">{ai.model} · {ai.language} · based on {ai.based_on_tests} tests · {ai.generated_at?.slice(0, 16).replace('T', ' ')}</Text>
          </>
        ) : <Text type="secondary">No draft yet. Press Generate on the list.</Text>}
      </Card>
      <Row gutter={[12, 12]}>
        <Col span={6}><Statistic title="Tests" value={o.tests} /></Col>
        <Col span={6}><Statistic title="Accuracy" value={pct(o.accuracy)} /></Col>
        <Col span={6}><Statistic title="Attempted" value={pct(o.attempt_rate)} /></Col>
        <Col span={6}><Statistic title="Avg time / question" value={secs(o.avg_seconds_per_question)} /></Col>
        <Col span={6}><Statistic title="Negative marks lost" value={o.negative_marks_lost} /></Col>
        <Col span={6}><Statistic title="Mock best" value={pct(w.mock_summary?.best)} /></Col>
        <Col span={6}><Statistic title="Mock average" value={pct(w.mock_summary?.average)} /></Col>
        <Col span={6}><Statistic title="Active days" value={w.activity?.active_days} /></Col>
      </Row>
      <Divider orientation="left">Subjects</Divider>
      <Table size="small" pagination={false} rowKey="subject_id" dataSource={w.subjects_detail ?? []} columns={[
        { title: 'Subject', dataIndex: 'name' },
        { title: 'Accuracy', dataIndex: 'accuracy', render: pct },
        { title: 'Skipped', dataIndex: 'skip_rate', render: pct },
        { title: 'Avg time', dataIndex: 'avg_seconds', render: secs },
        { title: 'By difficulty', dataIndex: 'by_difficulty', render: (d: any[]) => d.map((x) => `L${x.level}: ${pct(x.accuracy)}`).join('  ') },
      ]} />
      <Divider orientation="left">Weakest chapters</Divider>
      <Table size="small" pagination={false} rowKey={(r: any) => r.name + r.subject} dataSource={(w.chapters ?? []).slice(0, 10)} columns={[
        { title: 'Chapter', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' },
        { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs },
      ]} />
      <Divider orientation="left">Concepts</Divider>
      <Paragraph><Text strong>Weakest: </Text>{(n.weakest_concepts ?? []).map((c: any) => `${c.name} (${pct(c.accuracy)})`).join(', ') || '-'}</Paragraph>
      <Paragraph><Text strong>Getting better: </Text>{(w.improving_concepts ?? []).map((c: any) => `${c.name} (${c.earlier}% → ${c.recent}%)`).join(', ') || '-'}</Paragraph>
      <Paragraph><Text strong>Slipping: </Text>{(w.declining_concepts ?? []).map((c: any) => `${c.name} (${c.earlier}% → ${c.recent}%)`).join(', ') || '-'}</Paragraph>
      <Divider orientation="left">Time and guessing</Divider>
      <Paragraph>
        {(w.time_buckets ?? []).map((b: any) => `${b.label}: ${b.attempted} questions, ${pct(b.accuracy)}`).join('   ·   ')}
      </Paragraph>
      <Paragraph>Wrong answers in under 15 s: {w.guessing?.quick_wrong} ({pct(w.guessing?.share_of_wrong)} of wrong). Skipped after looking: {w.guessing?.skipped_after_time}.</Paragraph>
      <Divider orientation="left">Improvement plan (rules)</Divider>
      <ol>{(n.plan ?? []).map((s: any, i: number) => <li key={i}><Text strong>{s.title}</Text> {s.detail}</li>)}</ol>
    </>
  );
};

export const AdminAiInsightsPage: React.FC = () => {
  const qc = useQueryClient();
  const [language, setLanguage] = useState('English');
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [open, setOpen] = useState<AiUserRow | null>(null);
  const [form] = Form.useForm<{ api_key?: string; model?: string }>();
  const q = useQuery({ queryKey: ['performanceAi'], queryFn: () => performanceAiService.overview() });
  const data = q.data?.data;
  const prev = useQuery({
    queryKey: ['performanceAiPreview', open?.user_id],
    queryFn: () => performanceAiService.preview(open!.user_id),
    enabled: !!open,
  });
  const preview = prev.data?.data;
  const refresh = () => { qc.invalidateQueries({ queryKey: ['performanceAi'] }); qc.invalidateQueries({ queryKey: ['performanceAiPreview'] }); };

  const saveConfig = useMutation({
    mutationFn: (v: { api_key?: string; model?: string }) => performanceAiService.saveConfig(v),
    onSuccess: () => { message.success('Saved'); form.setFieldValue('api_key', ''); refresh(); },
    onError: (e) => message.error(errText(e, 'Could not save')),
  });
  const removeKey = useMutation({
    mutationFn: () => performanceAiService.removeKey(),
    onSuccess: () => { message.success('Key removed'); refresh(); },
    onError: (e) => message.error(errText(e, 'Could not remove')),
  });
  const act = async (userId: string, fn: () => Promise<unknown>, done: string) => {
    setBusyUser(userId);
    try { await fn(); message.success(done); refresh(); } catch (e) { message.error(errText(e, 'Failed')); } finally { setBusyUser(null); }
  };

  const ready = !!data?.key_set && !!data?.flag_on;

  return (
    <AppLayout>
      <Title level={3}>AI insights (performance dashboard)</Title>
      <Alert
        style={{ marginBottom: 12 }}
        type="info"
        showIcon
        message={`Only students with at least ${data?.needed ?? 3} realistic full mocks are listed (most questions answered, a believable total time within the limit, no question left open for ages). Generate makes a DRAFT. Preview it, then Publish. Students see nothing until you publish; until then the web dashboard says 'We are building your AI insights'. Only anonymous numbers and topic names go to Google.`}
      />
      {q.isLoading ? (
        <Spin />
      ) : (
        <>
          <Card style={{ marginBottom: 16 }} title="Setup">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space wrap>
                <Text>Setting <Text code>performance_ai</Text>:</Text>
                {data?.flag_on ? <Tag color="green">ON</Tag> : <Tag color="red">OFF</Tag>}
                <Link to={ROUTES.ADMIN_APP_SETTINGS}>Open App settings</Link>
                <Text>Gemini key:</Text>
                {data?.key_set ? <Tag color="green">saved</Tag> : <Tag color="red">not set</Tag>}
                <Text>Model: <Text code>{data?.model}</Text></Text>
              </Space>
              {!data?.flag_on ? <Alert type="warning" showIcon message="Turn the performance_ai setting ON in App settings. Until then generating and publishing are blocked." /> : null}
              <Form form={form} layout="inline" onFinish={(v) => saveConfig.mutate(v)} style={{ rowGap: 8 }}>
                <Form.Item name="api_key" label="Gemini API key">
                  <Input.Password style={{ width: 320 }} placeholder={data?.key_set ? 'saved (type to replace)' : 'paste key'} autoComplete="off" />
                </Form.Item>
                <Form.Item name="model" label="Model">
                  <Input style={{ width: 200 }} placeholder={data?.model} />
                </Form.Item>
                <Button type="primary" htmlType="submit" loading={saveConfig.isPending}>Save</Button>
                {data?.key_set ? (
                  <Popconfirm title="Remove the saved key?" onConfirm={() => removeKey.mutate()}>
                    <Button danger>Remove key</Button>
                  </Popconfirm>
                ) : null}
              </Form>
              <Text type="secondary">The key is stored in the database and is never shown again.</Text>
            </Space>
          </Card>

          <Card
            title={`Students (${data?.users.length ?? 0}) · published: ${data?.published ?? 0}`}
            extra={
              <Space>
                <Text>Language</Text>
                <Select value={language} onChange={setLanguage} style={{ width: 120 }} options={['English', 'Marathi', 'Hindi'].map((l) => ({ value: l, label: l }))} />
              </Space>
            }
          >
            <Table<AiUserRow>
              rowKey="user_id"
              size="small"
              dataSource={data?.users ?? []}
              pagination={{ pageSize: 20 }}
              columns={[
                { title: 'Student', dataIndex: 'name', render: (v, r) => v || r.user_id.slice(0, 8) },
                { title: 'WhatsApp', dataIndex: 'whatsapp' },
                { title: 'Realistic mocks', dataIndex: 'realistic_mocks', width: 130 },
                { title: 'Status', dataIndex: 'status', width: 200, render: (s: AiStatus) => <Tag color={STATUS[s].color}>{STATUS[s].label}</Tag> },
                { title: 'Generated', dataIndex: 'generated_at', render: (v) => (v ? String(v).slice(0, 16).replace('T', ' ') : '') },
                { title: 'Published', dataIndex: 'published_at', render: (v) => (v ? String(v).slice(0, 16).replace('T', ' ') : '') },
                {
                  title: '',
                  key: 'actions',
                  render: (_, r) => (
                    <Space>
                      <Button size="small" type={r.status === 'none' ? 'primary' : 'default'} disabled={!ready} loading={busyUser === r.user_id}
                        onClick={() => act(r.user_id, () => performanceAiService.generate(r.user_id, language), 'Draft generated. Open Preview to check it.')}>
                        {r.status === 'none' ? 'Generate AI insights' : 'Regenerate'}
                      </Button>
                      <Button size="small" onClick={() => setOpen(r)}>Preview</Button>
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        width={820}
        title={`${open?.name || open?.user_id.slice(0, 8) || ''} ${open?.whatsapp ? '· ' + open.whatsapp : ''}`}
        extra={
          open && preview ? (
            <Space>
              <Tag color={STATUS[preview.status].color}>{STATUS[preview.status].label}</Tag>
              {preview.status === 'published' || preview.status === 'draft_newer' ? (
                <Popconfirm title="Hide the published insights from the student?" onConfirm={() => act(open.user_id, () => performanceAiService.unpublish(open.user_id), 'Unpublished')}>
                  <Button danger>Unpublish</Button>
                </Popconfirm>
              ) : null}
              <Popconfirm title="Show this draft to the student on their web dashboard?" disabled={!preview.draft || !data?.flag_on}
                onConfirm={() => act(open.user_id, () => performanceAiService.publish(open.user_id), 'Published. The student sees it now.')}>
                <Button type="primary" disabled={!preview.draft || preview.status === 'published' || !data?.flag_on}>Publish</Button>
              </Popconfirm>
            </Space>
          ) : null
        }
      >
        {prev.isLoading ? <Spin /> : preview ? <PreviewBody p={preview} /> : <Alert type="error" message="Could not load the preview" />}
      </Drawer>
    </AppLayout>
  );
};
