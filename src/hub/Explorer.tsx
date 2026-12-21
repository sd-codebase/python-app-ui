import { useState } from 'react';
import { Alert, Button, Card, Col, Input, Menu, Row, Space, Table, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';

type Doc = Record<string, unknown> & { _id: string };
const PAGE = 20;

const cell = (v: unknown) => {
  const text = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
};

export const Explorer = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [name, setName] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [field, setField] = useState('');
  const [value, setValue] = useState('');
  const [filter, setFilter] = useState('');
  const collections = useQuery({ queryKey: ['collections', app], queryFn: () => api<{ name: string; count: number }[]>(`/apps/${app}/collections`) });
  const docs = useQuery({
    queryKey: ['documents', app, name, page, filter, showPhones], enabled: !!name,
    queryFn: () => api<{ total: number; items: Doc[] }>(`/apps/${app}/collections/${name}?page=${page}&size=${PAGE}&show_phones=${showPhones}${filter}`),
  });
  const keys = Array.from(new Set((docs.data?.items ?? []).flatMap((d) => Object.keys(d)))).filter((k) => k !== '_id').slice(0, 8);
  const error = collections.error || docs.error;
  const apply = () => { setPage(1); setFilter(field && value ? `&field=${encodeURIComponent(field)}&value=${encodeURIComponent(value)}` : ''); };

  return (
    <>
      <Typography.Title level={2}>Data explorer</Typography.Title>
      {error && <Alert type="error" message={error.message} style={{ marginBottom: 16 }} />}
      <Row gutter={16}>
        <Col xs={24} md={7} lg={5}>
          <Menu selectedKeys={name ? [name] : []} onClick={({ key }) => { setName(key); setPage(1); setFilter(''); setField(''); setValue(''); }}
            items={(collections.data ?? []).map((c) => ({ key: c.name, label: `${c.name} (${c.count.toLocaleString('en-IN')})` }))} />
        </Col>
        <Col xs={24} md={17} lg={19}>
          {!name ? <Card>Pick a collection.</Card> : (
            <Card title={name}>
              <Space wrap style={{ marginBottom: 16 }}>
                <Input placeholder="Field, e.g. status" value={field} onChange={(e) => setField(e.target.value)} />
                <Input placeholder="Equals" value={value} onChange={(e) => setValue(e.target.value)} onPressEnter={apply} />
                <Button onClick={apply}>Filter</Button>
              </Space>
              <Table<Doc> rowKey="_id" size="small" loading={docs.isFetching} dataSource={docs.data?.items} scroll={{ x: true }}
                expandable={{ expandedRowRender: (d) => <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{JSON.stringify(d, null, 2)}</pre> }}
                columns={keys.map((k) => ({ title: k, dataIndex: k, render: cell }))}
                pagination={{ current: page, pageSize: PAGE, total: docs.data?.total, showSizeChanger: false, onChange: setPage }} />
            </Card>
          )}
        </Col>
      </Row>
    </>
  );
};
