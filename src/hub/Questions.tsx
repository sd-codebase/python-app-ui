import { useState } from 'react';
import { Alert, Button, Card, Col, Drawer, Popconfirm, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { AppInfo } from './Shell';

interface Node { id: string; name: string; total: number; inactive: number; no_solution: number; faulty: number; children: Node[] | null }
interface Snapshot { counted_at: string; totals: { all: number; active: number; inactive: number; with_problem: number; problems: Record<string, number> }; tree: Node[] }
interface Summary { labels: Record<string, string>; snapshot: Snapshot | null }
interface Item { id: string; text: string; answer: string; subject: string; chapter: string; active: boolean }

const PAGE = 20;

export const Questions = ({ app }: { app: AppInfo }) => {
  const client = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const summary = useQuery({ queryKey: ['summary', app.key], queryFn: () => api<Summary>(`/apps/${app.key}/questions/summary`) });
  const refresh = useMutation({
    mutationFn: () => api<Summary>(`/apps/${app.key}/questions/refresh`, undefined, 'POST'),
    onSuccess: (data) => { client.setQueryData(['summary', app.key], data); client.removeQueries({ queryKey: ['questions', app.key] }); },
  });
  const list = useQuery({
    queryKey: ['questions', app.key, problem, page], enabled: !!problem,
    queryFn: () => api<Item[]>(`/apps/${app.key}/questions?problem=${problem}&page=${page}&size=${PAGE}`),
  });
  const detail = useQuery({
    queryKey: ['question', app.key, open], enabled: !!open,
    queryFn: () => api<{ question: Record<string, unknown>; reports: unknown[] }>(`/apps/${app.key}/questions/${open}`),
  });
  const setActive = useMutation({
    mutationFn: (active: boolean) => api(`/apps/${app.key}/questions/${open}/active?active=${active}`, undefined, 'POST'),
    onSuccess: () => { detail.refetch(); client.invalidateQueries({ queryKey: ['questions', app.key] }); },
  });
  const isActive = detail.data?.question.is_active !== false;
  const snapshot = summary.data?.snapshot;
  const labels = summary.data?.labels ?? {};
  const error = summary.error || refresh.error || list.error || detail.error || setActive.error;

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography.Title level={2} style={{ margin: 0 }}>{app.name} questions</Typography.Title>
        <Typography.Text type="secondary">{snapshot ? `Counted ${new Date(snapshot.counted_at).toLocaleString('en-IN')}` : 'Not counted yet'}</Typography.Text>
        <Button type={snapshot ? 'default' : 'primary'} loading={refresh.isPending} onClick={() => refresh.mutate()}>
          {snapshot ? 'Refresh counts' : 'Count now'}
        </Button>
      </div>
      {error && <Alert type="error" message={error.message} style={{ marginTop: 16 }} />}
      {snapshot && (
        <>
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            {([['All questions', snapshot.totals.all], ['Active', snapshot.totals.active], ['Inactive', snapshot.totals.inactive], ['With a problem', snapshot.totals.with_problem]] as const).map(([title, value]) => (
              <Col xs={12} lg={6} key={title}><Card><Statistic title={title} value={value.toLocaleString('en-IN')} /></Card></Col>
            ))}
          </Row>
          <Card title="Problems" style={{ marginTop: 16 }}>
            <Space wrap>
              {Object.entries(labels).map(([key, label]) => (
                <Button key={key} shape="round" type={problem === key ? 'primary' : 'default'} aria-pressed={problem === key}
                  onClick={() => { setProblem(key); setPage(1); }}>
                  {label} {(snapshot.totals.problems[key] ?? 0).toLocaleString('en-IN')}
                </Button>
              ))}
            </Space>
            {problem && (
              <Table<Item> style={{ marginTop: 16 }} rowKey="id" loading={list.isFetching} dataSource={list.data} scroll={{ x: true }}
                pagination={{ current: page, pageSize: PAGE, total: snapshot.totals.problems[problem], showSizeChanger: false, onChange: setPage }}
                columns={[
                  { title: 'Question', dataIndex: 'text', render: (text, row) => <Button type="link" style={{ padding: 0, whiteSpace: 'normal', textAlign: 'left', height: 'auto' }} onClick={() => setOpen(row.id)}>{text || '(no text)'}</Button> },
                  { title: 'Subject · Chapter', render: (_, r) => `${r.subject} · ${r.chapter}` },
                  { title: 'Answer', dataIndex: 'answer' },
                  { title: 'Status', render: (_, r) => <Tag color={r.active ? 'green' : 'red'}>{r.active ? 'Active' : 'Inactive'}</Tag> },
                ]} />
            )}
          </Card>
          <Card title="By subject, chapter and topic" style={{ marginTop: 16 }}>
            <Table<Node> rowKey="id" size="small" pagination={false} dataSource={snapshot.tree} scroll={{ x: true }}
              columns={[
                { title: 'Name', dataIndex: 'name' },
                { title: 'Questions', dataIndex: 'total', align: 'right' },
                { title: 'Active', align: 'right', render: (_, n) => n.total - n.inactive },
                { title: 'Inactive', dataIndex: 'inactive', align: 'right' },
                { title: 'No solution', dataIndex: 'no_solution', align: 'right' },
                { title: 'With a problem', dataIndex: 'faulty', align: 'right' },
              ]} />
          </Card>
        </>
      )}
      <Drawer open={!!open} onClose={() => setOpen(null)} width={720} title="Question" loading={detail.isFetching}>
        {open && (
          <>
            <iframe title="Question as the student sees it" style={{ width: '100%', height: 480, border: '1px solid #e8e8e8', borderRadius: 8 }}
              sandbox="allow-scripts allow-same-origin" src={`/entranceexampracticezone/render/test/${open}/light/${app.render_app}/yes`} />
            {detail.data && (
              <Popconfirm title={isActive ? 'Take this question out of new tests?' : 'Put this question back into tests?'} onConfirm={() => setActive.mutate(!isActive)}>
                <Button danger={isActive} loading={setActive.isPending} style={{ marginTop: 12 }}>{isActive ? 'Deactivate question' : 'Activate question'}</Button>
              </Popconfirm>
            )}
            <Typography.Title level={5}>Stored fields</Typography.Title>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{JSON.stringify(detail.data?.question, null, 2)}</pre>
            <Typography.Title level={5}>Reports ({detail.data?.reports.length ?? 0})</Typography.Title>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(detail.data?.reports, null, 2)}</pre>
          </>
        )}
      </Drawer>
    </>
  );
};
