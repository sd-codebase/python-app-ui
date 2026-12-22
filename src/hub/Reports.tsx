import { useState } from 'react';
import { App as AntApp, Button, Input, Popconfirm, Segmented, Space, Table, Tag } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, Title, when } from './common';

interface Report { id: string; user_name?: string; reason: string; comment?: string; user_answer?: string; created_at: string }
interface Group { question_id: string; status: string; report_count: number; reason_counts: Record<string, number>; correct_answer?: string; admin_note?: string; last_reported_at: string; reports: Report[] }

export const Reports = ({ app, renderApp }: { app: string; renderApp: string }) => {
  const { message } = AntApp.useApp();
  const client = useQueryClient();
  const [status, setStatus] = useState('open');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const q = useQuery({ queryKey: ['reports', app, status], queryFn: () => api<Group[]>(`/manage/${app}/api/admin/question-reports?status=${status}`) });
  const change = useMutation({
    mutationFn: (v: { id: string; status: string }) => api(`/manage/${app}/api/admin/question-reports/${v.id}`, { status: v.status, admin_note: notes[v.id] || null }, 'PATCH'),
    onSuccess: () => { message.success('Saved'); client.invalidateQueries({ queryKey: ['reports', app] }); },
  });
  return (
    <>
      <Title>Question reports</Title>
      <Failed error={q.error || change.error} />
      <Segmented value={status} onChange={(v) => setStatus(String(v))} style={{ marginBottom: 16 }}
        options={[{ label: 'Open', value: 'open' }, { label: 'Resolved', value: 'resolved' }, { label: 'Dismissed', value: 'dismissed' }]} />
      <Table<Group> rowKey="question_id" loading={q.isFetching} dataSource={q.data} scroll={{ x: true }}
        expandable={{
          expandedRowRender: (g) => (
            <>
              <Table<Report> size="small" pagination={false} rowKey="id" dataSource={g.reports}
                columns={columns([['user_name', 'Student'], 'reason', 'comment', ['user_answer', 'Their answer'], ['created_at', 'When']])} />
              <iframe title="Question as the student sees it" sandbox="allow-scripts allow-same-origin" style={{ width: '100%', height: 420, border: '1px solid #e8e8e8', borderRadius: 8, marginTop: 12 }}
                src={`/entranceexampracticezone/render/test/${g.question_id}/light/${renderApp}/yes`} />
            </>
          ),
        }}
        columns={[
          { title: 'Reports', dataIndex: 'report_count' },
          { title: 'Reasons', render: (_, g) => Object.entries(g.reason_counts).map(([r, n]) => <Tag key={r}>{r.replace(/_/g, ' ')} {n}</Tag>) },
          { title: 'Answer key', dataIndex: 'correct_answer' },
          { title: 'Last reported', render: (_, g) => when(g.last_reported_at) },
          { title: 'Note', render: (_, g) => <Input placeholder="Note" defaultValue={g.admin_note ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [g.question_id]: e.target.value }))} /> },
          { title: 'Action', render: (_, g) => (
            <Space>
              {['resolved', 'dismissed', 'open'].filter((s) => s !== status).map((s) => (
                <Popconfirm key={s} title={`Mark as ${s}?`} onConfirm={() => change.mutate({ id: g.question_id, status: s })}>
                  <Button>{s === 'open' ? 'Reopen' : s === 'resolved' ? 'Resolve' : 'Dismiss'}</Button>
                </Popconfirm>
              ))}
            </Space>
          ) },
        ]} />
    </>
  );
};
