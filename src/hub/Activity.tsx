import { useState } from 'react';
import { Card, Col, Row, Segmented, Statistic, Table } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { columns, Failed, Title } from './common';

type R = Record<string, unknown>;
interface Data { screens: R[]; errors: R[]; versions: R[]; platforms: R[]; devices: number; devices_never_signed_in: number; feed: R[] }

export const Activity = ({ app, showPhones }: { app: string; showPhones: boolean }) => {
  const [days, setDays] = useState(7);
  const q = useQuery({ queryKey: ['activity', app, days, showPhones], queryFn: () => api<Data>(`/apps/${app}/activity?days=${days}&show_phones=${showPhones}`) });
  const d = q.data;
  const box = (title: string, rows?: R[]) => (
    <Col xs={24} lg={12} key={title}>
      <Card title={title}><Table<R> size="small" pagination={false} rowKey={(r) => String(r.name)} dataSource={rows} columns={columns(['name', 'events', 'users'])} /></Card>
    </Col>
  );
  return (
    <>
      <Title>Activity</Title>
      <Failed error={q.error} />
      <Segmented value={days} onChange={(v) => setDays(Number(v))} options={[{ label: 'Today and yesterday', value: 1 }, { label: '7 days', value: 7 }, { label: '30 days', value: 30 }]} />
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={12} lg={6}><Card loading={q.isFetching}><Statistic title="Devices seen" value={d?.devices ?? 0} /></Card></Col>
        <Col xs={12} lg={6}><Card loading={q.isFetching}><Statistic title="Never signed in" value={d?.devices_never_signed_in ?? 0} /></Card></Col>
        <Col span={24} />
        {box('Screens', d?.screens)}{box('Errors', d?.errors)}{box('App versions', d?.versions)}{box('Platforms', d?.platforms)}
        <Col span={24}>
          <Card title="Latest events">
            <Table<R> size="small" scroll={{ x: true }} loading={q.isFetching} rowKey={(r) => JSON.stringify(r)} dataSource={d?.feed}
              columns={columns([['client_ts', 'When'], 'user', 'name', 'category', 'screen', ['app_version', 'Version'], 'platform', ['props', 'Details']])} />
          </Card>
        </Col>
      </Row>
    </>
  );
};
