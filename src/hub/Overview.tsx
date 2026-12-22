import { Alert, Button, Card, Col, Row, Spin, Statistic, Table, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';

interface Data {
  users: number; new_today: number; active_today: number; tests_today: number; failed_tests_today: number;
  attempts_today: number; open_reports: number; open_tickets: number;
  chart: { day: string; users: number }[];
  events: { name: string; user: string; screen: string | null; client_ts: string }[];
  attention: { no_answer: number | null; errors_last_hour: number };
}

export const Overview = ({ app, name, showPhones, openQuestions }: { app: string; name?: string; showPhones: boolean; openQuestions: () => void }) => {
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['overview', app, showPhones],
    queryFn: () => api<Data>(`/apps/${app}/overview?show_phones=${showPhones}`),
  });
  if (error) return <Alert type="error" message={error.message} />;
  if (!data) return <Spin size="large" />;

  const stats: [string, number, string?][] = [
    ['Users', data.users, `+${data.new_today} today`],
    ['Active today', data.active_today],
    ['Tests generated today', data.tests_today, `${data.failed_tests_today} failed`],
    ['Attempts today', data.attempts_today],
    ['Open reports', data.open_reports],
    ['Open tickets', data.open_tickets],
  ];
  const max = Math.max(1, ...data.chart.map((d) => d.users));

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography.Title level={2} style={{ margin: 0 }}>{name} overview</Typography.Title>
        <Button onClick={() => refetch()} loading={isFetching}>Reload</Button>
      </div>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {stats.map(([title, value, note]) => (
          <Col xs={12} md={8} xl={4} key={title}>
            <Card style={{ height: '100%' }}><Statistic title={title} value={value} />{note && <Typography.Text type="secondary">{note}</Typography.Text>}</Card>
          </Col>
        ))}
        <Col xs={24} lg={16}>
          <Card title="Active users, last 7 days">
            <div style={{ display: 'flex', gap: 12, height: 220, alignItems: 'flex-end' }}>
              {data.chart.map((d) => (
                <div key={d.day} style={{ flex: 1, textAlign: 'center' }}>
                  <div>{d.users}</div>
                  <div style={{ height: (d.users / max) * 170, background: '#1677ff', borderRadius: '4px 4px 0 0' }} />
                  <Typography.Text type="secondary">{d.day}</Typography.Text>
                </div>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Needs attention" style={{ height: '100%' }}>
            <p><Button type="link" onClick={openQuestions} style={{ padding: 0 }}>
              {data.attention.no_answer === null ? 'Questions not counted yet' : `${data.attention.no_answer} questions have no answer`}
            </Button></p>
            <p>{data.open_reports} questions reported by students</p>
            <p>{data.attention.errors_last_hour} errors in the last hour</p>
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Latest events">
            <Table size="small" pagination={false} scroll={{ x: true }} dataSource={data.events} rowKey={(e) => e.client_ts + e.name + e.user}
              columns={[
                { title: 'Event', dataIndex: 'name' },
                { title: 'User', dataIndex: 'user' },
                { title: 'Screen', dataIndex: 'screen' },
                { title: 'Time', dataIndex: 'client_ts', render: (t: string) => new Date(t).toLocaleString('en-IN') },
              ]} />
          </Card>
        </Col>
      </Row>
    </>
  );
};
