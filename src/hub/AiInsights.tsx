import { useState } from 'react';
import { Alert, AutoComplete, Button, Card, Col, Divider, Drawer, Form, Input, Popconfirm, Row, Select, Space, Spin, Statistic, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { Failed, Title, when } from './common';

type Status = 'none' | 'draft' | 'draft_newer' | 'published';
interface Row_ { user_id: string; name: string | null; whatsapp: string | null; realistic_mocks: number; status: Status; generated_at?: string; published_at?: string }
interface Overview { key_set: boolean; model: string; flag_on: boolean; needed: number; published: number; users: Row_[] }
interface Draft { summary: string; tips: string[]; language: string; model: string; based_on_tests: number; generated_at: string }
// The numbers come from the same code the student dashboard uses, so they are shown as received
/* eslint-disable @typescript-eslint/no-explicit-any */
interface Preview { user: { full_name?: string; whatsapp_number?: string }; numbers: any; web: any; draft?: Draft; published?: Draft; status: Status }

const STATUS: Record<Status, { color: string; label: string }> = {
  none: { color: 'default', label: 'No insights' },
  draft: { color: 'orange', label: 'Draft (not visible)' },
  draft_newer: { color: 'gold', label: 'Newer draft (old one live)' },
  published: { color: 'green', label: 'Published' },
};
const pct = (n?: number | null) => (n == null ? '-' : `${n}%`);
const secs = (n?: number | null) => (n == null ? '-' : n >= 60 ? `${Math.floor(n / 60)}m ${Math.round(n % 60)}s` : `${Math.round(n)}s`);

const PreviewBody = ({ p }: { p: Preview }) => {
  const n = p.numbers ?? {};
  const w = p.web ?? {};
  const o = n.overall ?? {};
  const ai = p.draft;
  return (
    <>
      <Card size="small" title="AI insights (draft)" style={{ marginBottom: 12 }}>
        {ai ? (
          <>
            <Typography.Paragraph strong>{ai.summary}</Typography.Paragraph>
            <ol>{ai.tips.map((t, i) => <li key={i}>{t}</li>)}</ol>
            <Typography.Text type="secondary">{ai.model} · {ai.language} · based on {ai.based_on_tests} tests · {when(ai.generated_at)}</Typography.Text>
          </>
        ) : <Typography.Text type="secondary">No draft yet. Press Generate on the list.</Typography.Text>}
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
        { title: 'By difficulty', dataIndex: 'by_difficulty', render: (d: any[]) => (d ?? []).map((x) => `L${x.level}: ${pct(x.accuracy)}`).join('  ') },
      ]} />
      <Divider orientation="left">Weakest chapters</Divider>
      <Table size="small" pagination={false} rowKey={(r: any) => r.name + r.subject} dataSource={(w.chapters ?? []).slice(0, 10)} columns={[
        { title: 'Chapter', dataIndex: 'name' }, { title: 'Subject', dataIndex: 'subject' },
        { title: 'Accuracy', dataIndex: 'accuracy', render: pct }, { title: 'Answered', dataIndex: 'attempted' }, { title: 'Avg time', dataIndex: 'avg_seconds', render: secs },
      ]} />
      <Divider orientation="left">Concepts</Divider>
      <Typography.Paragraph><b>Weakest: </b>{(n.weakest_concepts ?? []).map((c: any) => `${c.name} (${pct(c.accuracy)})`).join(', ') || '-'}</Typography.Paragraph>
      <Typography.Paragraph><b>Getting better: </b>{(w.improving_concepts ?? []).map((c: any) => `${c.name} (${c.earlier}% → ${c.recent}%)`).join(', ') || '-'}</Typography.Paragraph>
      <Typography.Paragraph><b>Slipping: </b>{(w.declining_concepts ?? []).map((c: any) => `${c.name} (${c.earlier}% → ${c.recent}%)`).join(', ') || '-'}</Typography.Paragraph>
      <Divider orientation="left">Time and guessing</Divider>
      <Typography.Paragraph>{(w.time_buckets ?? []).map((b: any) => `${b.label}: ${b.attempted} questions, ${pct(b.accuracy)}`).join('   ·   ')}</Typography.Paragraph>
      <Typography.Paragraph>Wrong answers in under 15 s: {w.guessing?.quick_wrong} ({pct(w.guessing?.share_of_wrong)} of wrong). Skipped after looking: {w.guessing?.skipped_after_time}.</Typography.Paragraph>
      <Divider orientation="left">Improvement plan (rules)</Divider>
      <ol>{(n.plan ?? []).map((s: any, i: number) => <li key={i}><b>{s.title}</b> {s.detail}</li>)}</ol>
    </>
  );
};

export const AiInsights = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const qc = useQueryClient();
  const [language, setLanguage] = useState('English');
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<Row_ | null>(null);
  const [form] = Form.useForm<{ api_key?: string; model?: string }>();
  const base = `/apps/${app}/ai-insights`;
  const overview = useQuery({ queryKey: ['ai', app, showPhones], queryFn: () => api<Overview>(`${base}?show_phones=${showPhones}`) });
  const preview = useQuery({ queryKey: ['ai-preview', app, open?.user_id, showPhones], enabled: !!open, queryFn: () => api<Preview>(`${base}/${open!.user_id}/preview?show_phones=${showPhones}`) });
  const data = overview.data;
  const models = useQuery({ queryKey: ['ai-models', app, data?.key_set], enabled: !!data?.key_set, retry: false, queryFn: () => api<string[]>(`${base}/models`) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['ai'] }).then(() => qc.invalidateQueries({ queryKey: ['ai-preview'] }));

  const save = useMutation({
    mutationFn: (v: { api_key?: string; model?: string }) => api(`${base}/config`, v, 'PUT'),
    onSuccess: () => { message.success('Saved'); form.setFieldValue('api_key', ''); refresh(); },
    onError: (e: Error) => message.error(e.message),
  });
  const act = async (userId: string, path: string, body: unknown, done: string) => {
    setBusy(userId);
    try { await api(`${base}/${userId}/${path}`, body ?? {}); message.success(done); await refresh(); } catch (e) { message.error((e as Error).message); } finally { setBusy(null); }
  };
  const ready = !!data?.key_set && !!data?.flag_on;
  const p = preview.data;

  return (
    <>
      <Title>AI insights</Title>
      <Failed error={overview.error} />
      <Alert style={{ marginBottom: 12 }} type="info" showIcon
        message={`Only students with at least ${data?.needed ?? 3} realistic full mocks are listed (most questions answered, a believable total time within the limit, no question left open for ages). Generate makes a DRAFT. Preview it, then Publish. Students see nothing until you publish; until then their web dashboard says 'We are building your AI insights'. Only anonymous numbers and topic names go to Google.`} />
      {overview.isLoading ? <Spin /> : (
        <>
          <Card style={{ marginBottom: 16 }} title="Setup">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space wrap>
                <span>Setting <Typography.Text code>performance_ai</Typography.Text>:</span>
                {data?.flag_on ? <Tag color="green">ON</Tag> : <Tag color="red">OFF</Tag>}
                <span>Gemini key:</span>
                {data?.key_set ? <Tag color="green">saved</Tag> : <Tag color="red">not set</Tag>}
                <span>Model: <Typography.Text code>{data?.model}</Typography.Text></span>
              </Space>
              {!data?.flag_on && <Alert type="warning" showIcon message="The performance_ai setting is OFF for this app. Until it is ON, generating and publishing are blocked." />}
              <Form form={form} layout="inline" onFinish={(v) => save.mutate(v)} style={{ rowGap: 8 }}>
                <Form.Item name="api_key" label="Gemini API key"><Input.Password style={{ width: 320 }} autoComplete="off" placeholder={data?.key_set ? 'saved (type to replace)' : 'paste key'} /></Form.Item>
                <Form.Item name="model" label="Model"><AutoComplete style={{ width: 240 }} placeholder={data?.model} options={(models.data ?? []).map((m) => ({ value: m }))} filterOption={(v, o) => !!o?.value.toString().includes(v)} /></Form.Item>
                <Button type="primary" htmlType="submit" loading={save.isPending}>Save</Button>
                {data?.key_set && (
                  <Popconfirm title="Remove the saved key?" onConfirm={() => api(`${base}/config/key`, {}, 'DELETE').then(refresh).catch((e: Error) => message.error(e.message))}>
                    <Button danger>Remove key</Button>
                  </Popconfirm>
                )}
              </Form>
              {data?.key_set && models.error && <Alert type="warning" showIcon message={`Could not load the model list: ${models.error.message}`} />}
              {data?.key_set && models.data && <Typography.Text type="secondary">{models.data.length} models available for this key. Pick one in the Model box and press Save.</Typography.Text>}
              <Typography.Text type="secondary">The key is stored in the admin database, works for all apps, and is never shown again.</Typography.Text>
            </Space>
          </Card>
          <Card title={`Students (${data?.users.length ?? 0}) · published: ${data?.published ?? 0}`}
            extra={<Space><span>Language</span><Select value={language} onChange={setLanguage} style={{ width: 120 }} options={['English', 'Marathi', 'Hindi'].map((l) => ({ value: l, label: l }))} /></Space>}>
            <Table<Row_> rowKey="user_id" size="small" dataSource={data?.users ?? []} pagination={{ pageSize: 20 }} scroll={{ x: true }} columns={[
              { title: 'Student', dataIndex: 'name', render: (v, r) => v || r.user_id.slice(0, 8) },
              { title: 'WhatsApp', dataIndex: 'whatsapp' },
              { title: 'Realistic mocks', dataIndex: 'realistic_mocks' },
              { title: 'Status', dataIndex: 'status', render: (s: Status) => <Tag color={STATUS[s].color}>{STATUS[s].label}</Tag> },
              { title: 'Generated', dataIndex: 'generated_at', render: when },
              { title: 'Published', dataIndex: 'published_at', render: when },
              { title: '', key: 'a', render: (_, r) => (
                <Space>
                  <Popconfirm title="Send this student's anonymous numbers to Google Gemini and create a draft?" disabled={!ready}
                    onConfirm={() => act(r.user_id, 'generate', { language }, 'Draft generated. Open Preview to check it.')}>
                    <Button size="small" type={r.status === 'none' ? 'primary' : 'default'} disabled={!ready} loading={busy === r.user_id}>{r.status === 'none' ? 'Generate AI insights' : 'Regenerate'}</Button>
                  </Popconfirm>
                  <Button size="small" onClick={() => setOpen(r)}>Preview</Button>
                </Space>
              ) },
            ]} />
          </Card>
        </>
      )}
      <Drawer open={!!open} onClose={() => setOpen(null)} width={820} title={`${open?.name || open?.user_id.slice(0, 8) || ''} ${open?.whatsapp ? '· ' + open.whatsapp : ''}`}
        extra={open && p ? (
          <Space>
            <Tag color={STATUS[p.status].color}>{STATUS[p.status].label}</Tag>
            {(p.status === 'published' || p.status === 'draft_newer') && (
              <Popconfirm title="Hide the published insights from the student?" onConfirm={() => act(open.user_id, 'unpublish', {}, 'Unpublished')}><Button danger>Unpublish</Button></Popconfirm>
            )}
            <Popconfirm title="Show this draft to the student on their web dashboard?" disabled={!p.draft || !data?.flag_on} onConfirm={() => act(open.user_id, 'publish', {}, 'Published. The student sees it now.')}>
              <Button type="primary" disabled={!p.draft || p.status === 'published' || !data?.flag_on}>Publish</Button>
            </Popconfirm>
          </Space>
        ) : null}>
        {preview.isLoading ? <Spin /> : p ? <PreviewBody p={p} /> : <Alert type="error" message={preview.error?.message || 'Could not load the preview'} />}
      </Drawer>
    </>
  );
};
