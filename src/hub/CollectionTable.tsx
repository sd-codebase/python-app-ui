import { useState } from 'react';
import { Table } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, PAGE } from './common';

type Row = Record<string, unknown> & { _id: string };

/** Newest documents of one collection with chosen columns; a row opens to show everything stored. */
export const CollectionTable = ({ app, name, keys, showPhones }: { app: string; name: string; keys: string[]; showPhones: boolean }) => {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['collection', app, name, page, showPhones],
    queryFn: () => api<{ total: number; items: Row[] }>(`/apps/${app}/collections/${name}?page=${page}&size=${PAGE}&slim=true&show_phones=${showPhones}`),
  });
  // a collection an app does not have yet is shown as empty
  const missing = q.error?.message === 'Unknown collection';
  return (
    <>
      <Failed error={missing ? null : q.error} />
      <Table<Row> rowKey="_id" size="small" loading={q.isFetching} dataSource={q.data?.items} scroll={{ x: true }} columns={columns(keys)}
        expandable={{ expandedRowRender: (d) => <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{JSON.stringify(d, null, 2)}</pre> }}
        pagination={{ current: page, pageSize: PAGE, total: q.data?.total, showSizeChanger: false, onChange: setPage }} />
    </>
  );
};
