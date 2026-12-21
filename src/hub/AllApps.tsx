import { Alert, Button, Table, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';

type Row = Record<string, string | number | null> & { key: string; name: string };

const COLUMNS: [string, string][] = [['users', 'Users'], ['new_today', 'New today'], ['active_today', 'Active today'],
  ['attempts_today', 'Attempts today'], ['open_reports', 'Open reports'], ['open_tickets', 'Open tickets'],
  ['questions', 'Questions'], ['question_problems', 'With a problem']];

export const AllApps = ({ open }: { open: (app: string) => void }) => {
  const { data, error, isFetching } = useQuery({ queryKey: ['all-apps'], queryFn: () => api<Row[]>('/all-apps') });
  return (
    <>
      <Typography.Title level={2}>All apps</Typography.Title>
      {error && <Alert type="error" message={error.message} style={{ marginBottom: 16 }} />}
      <Table<Row>
        rowKey="key" loading={isFetching} dataSource={data} pagination={false} scroll={{ x: true }}
        columns={[
          { title: 'App', dataIndex: 'name', render: (name, row) => <Button type="link" onClick={() => open(row.key)}>{name}</Button> },
          ...COLUMNS.map(([dataIndex, title]) => ({
            title, dataIndex, align: 'right' as const,
            render: (v: number | null) => (v === null ? 'Not counted' : v.toLocaleString('en-IN')),
          })),
        ]}
      />
    </>
  );
};
