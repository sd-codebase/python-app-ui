import { Card, Table, Tabs } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { CollectionTable } from './CollectionTable';
import { columns, Failed, Title } from './common';

type R = Record<string, unknown>;
type Props = { app: string; showPhones: boolean };

const useData = <T,>(app: string, path: string) => useQuery({ queryKey: [path, app], queryFn: () => api<T>(`/apps/${app}/${path}`) });
const plain = (rows: R[] | undefined, keys: (string | [string, string])[], loading?: boolean) => (
  <Table<R> size="small" scroll={{ x: true }} loading={loading} rowKey={(r) => JSON.stringify(r)} dataSource={rows} columns={columns(keys)} />
);
const tabs = (app: string, showPhones: boolean, list: [string, string, string[]][]) =>
  list.map(([label, name, keys]) => ({ key: name, label, children: <CollectionTable app={app} name={name} keys={keys} showPhones={showPhones} /> }));

export const Tests = ({ app, showPhones }: Props) => {
  const pool = useData<R[]>(app, 'test-pool');
  return (
    <>
      <Title>Tests</Title>
      <Failed error={pool.error} />
      <Tabs items={[
        ...tabs(app, showPhones, [
          ['Set test formats', 'set_tests', ['name', 'test_type', 'time_limit_minutes', 'is_active', 'updated_at']],
          ['Predefined tests', 'predefined_tests', ['name', 'test_type', 'reference_name', 'status', 'total_questions', 'created_at']],
          ['Generated tests', 'generated_tests', ['name', 'reference_name', 'generation_status', 'error_message', 'is_submitted', 'created_at']],
          ['Exam configs', 'exam_configs', ['exam_type', 'exam_name', 'year', 'updated_at']],
        ]),
        { key: 'pool', label: 'Test pool', children: plain(pool.data, ['format', 'test_type', 'reference', 'active', 'total'], pool.isFetching) },
      ]} />
    </>
  );
};

export const Pyq = ({ app }: Props) => {
  const q = useData<R[]>(app, 'pyq');
  return (
    <>
      <Title>Previous-year papers</Title>
      <Failed error={q.error} />
      {q.data && <p>{q.data.length} papers, {q.data.filter((p) => p.incomplete).length} incomplete</p>}
      {plain(q.data, ['title', 'year', 'status', ['questions_stored', 'Questions'], ['total_questions', 'Expected'], 'incomplete', 'attempts'], q.isFetching)}
    </>
  );
};

export const Dpp = ({ app }: Props) => {
  const q = useData<{ subjects: R[]; days: R[] }>(app, 'dpp');
  return (
    <>
      <Title>Daily practice</Title>
      <Failed error={q.error} />
      <Card title="Sets by subject">{plain(q.data?.subjects, ['subject', 'sets', 'calendar_days', 'missing_days', ['shortest', 'Fewest questions'], ['longest', 'Most questions']], q.isFetching)}</Card>
      <Card title="Use, last 30 days with attempts" style={{ marginTop: 16 }}>{plain(q.data?.days, ['date', 'started', 'submitted', 'users'], q.isFetching)}</Card>
    </>
  );
};

export const Support = ({ app, showPhones }: Props) => (
  <>
    <Title>Reports & support</Title>
    <Tabs items={tabs(app, showPhones, [
      ['Question reports', 'question_reports', ['reason', 'comment', 'status', 'test_name', 'question_id', 'created_at']],
      ['Support tickets', 'support_tickets', ['user_name', 'whatsapp_number', 'subject', 'status', 'app_version', 'created_at']],
      ['Support limits', 'support_limits', ['user_id']],
    ])} />
  </>
);

export const Settings = ({ app, showPhones }: Props) => (
  <>
    <Title>App settings</Title>
    <Tabs items={tabs(app, showPhones, [
      ['Courses', 'courses', ['name', 'is_active', 'updated_at']],
      ['Offer banner', 'offer_banner', ['enabled', 'version', 'updated_at']],
      ['Feature flags', 'feature_flags', ['_id']],
      ['Social links', 'social_links', ['_id']],
      ['Share messages', 'share_messages', ['_id']],
      ['Share config', 'share_config', ['_id']],
      ['Notifications', 'global_notifications', ['title', 'message', 'api_version']],
      ['Study materials', 'study_materials', ['title', 'chapter_id', 'order_num']],
      ['App metadata', 'app_metadata', ['_id']],
    ])} />
  </>
);
