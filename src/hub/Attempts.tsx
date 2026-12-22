import { useState } from 'react';
import { Segmented, Table } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, PAGE, Title } from './common';

type Row = Record<string, unknown> & { id: string; kind: string };

export const Attempts = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['attempts', app, kind, page, showPhones],
    queryFn: () => api<{ total: number; items: Row[] }>(`/apps/${app}/attempts?page=${page}&size=${PAGE}&show_phones=${showPhones}${kind ? `&kind=${kind}` : ''}`),
  });
  return (
    <>
      <Title>Attempts</Title>
      <Failed error={q.error} />
      <Segmented value={kind} onChange={(v) => { setKind(String(v)); setPage(1); }} style={{ marginBottom: 16 }}
        options={[{ label: 'All', value: '' }, { label: 'Tests', value: 'test' }, { label: 'PYQ', value: 'pyq' }, { label: 'Daily practice', value: 'dpp' }]} />
      <Table<Row> rowKey={(r) => `${r.kind}-${r.id}`} loading={q.isFetching} dataSource={q.data?.items} scroll={{ x: true }}
        columns={columns(['user', 'kind', 'name', 'status', 'score', ['max_score', 'Out of'], 'questions', 'seconds', ['at', 'When']])}
        pagination={{ current: page, pageSize: PAGE, total: q.data?.total, showSizeChanger: false, onChange: setPage }} />
    </>
  );
};
