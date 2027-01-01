import { useEffect, useState } from 'react';
import { Button, Layout, Menu, Select, Space, Switch, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api, endSession } from './api';
import { AllApps } from './AllApps';
import { Overview } from './Overview';
import { Questions } from './Questions';
import { Explorer } from './Explorer';
import { Manage, MANAGE_PAGES, type ManagePage } from './Manage';
import { Reports } from './Reports';
import { Users } from './Users';
import { Attempts } from './Attempts';
import { Activity } from './Activity';
import { AiInsights } from './AiInsights';
import { Dpp, Pyq, Settings, Support, Tests } from './Content';
import { Payments } from './Payments';
import { Switches } from './Switches';
import { PartnerSales, Partners, Seats } from './Partners';
import { Plans } from './Plans';

export interface AppInfo { key: string; name: string; render_app: string; school?: boolean }

const PAGES = [['all', 'All apps'], ['switches', 'Switches'], ['overview', 'Overview'], ['questions', 'Questions'], ['users', 'Users'], ['attempts', 'Attempts'], ['activity', 'Activity'], ['pyq', 'PYQ'], ['dpp', 'DPP'], ['tests', 'Tests'], ['support', 'Reports & support'], ['settings', 'App settings'], ['payments', 'Payments & credits'], ['ai', 'AI insights'], ['explorer', 'Data explorer']];
// Pro and the partner program; Partners, seats and sales cover every app (partners portal database)
const PRO_PAGES = [['partners', 'Partners'], ['seats', 'Premium seats'], ['partner-sales', 'Partner sales'], ['plans', 'Plans and prices']];

const SCHOOL_KEYS = ['std4', 'std7', 'std18'];

const readUrl = () => {
  const p = new URLSearchParams(window.location.search);
  return { app: p.get('app') || 'jeemain', page: p.get('page') || 'overview' };
};

export const Shell = () => {
  const [where, setWhere] = useState(readUrl);
  const [showPhones, setShowPhones] = useState(false);
  // The school apps (Std 4, Std 7, Std 1-8) appear only on Payments, for their Pro orders and refunds
  const withSchool = where.page === 'payments';
  const { data: apps = [] } = useQuery({ queryKey: ['apps', withSchool], queryFn: () => api<AppInfo[]>(`/apps${withSchool ? '?with_school=true' : ''}`) });

  useEffect(() => {
    const back = () => setWhere(readUrl());
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const go = (next: Partial<ReturnType<typeof readUrl>>) => {
    const value = { ...where, ...next };
    if (value.page !== 'payments' && SCHOOL_KEYS.includes(value.app)) value.app = 'jeemain';
    window.history.pushState(null, '', `?app=${value.app}&page=${value.page}`);
    setWhere(value);
  };
  const current = apps.find((a) => a.key === where.app);
  const signOut = () => api('/admin-auth/logout', undefined, 'POST').catch(() => {}).finally(endSession);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider breakpoint="md" collapsedWidth={0} width={200}>
        <div style={{ color: '#fff', fontSize: 18, fontWeight: 700, padding: 20 }}>Admin</div>
        <Menu
          theme="dark" mode="inline" selectedKeys={[where.page]}
          onClick={({ key }) => go({ page: key })}
          items={[
            ...PAGES.map(([key, label]) => ({ key, label })),
            { type: 'group' as const, label: 'Pro and partners', children: PRO_PAGES.map(([key, label]) => ({ key, label })) },
            { type: 'group' as const, label: 'Make changes', children: [
              { key: 'reports', label: 'Question reports' },
              ...Object.entries(MANAGE_PAGES).map(([key, [label]]) => ({ key, label })),
            ] },
          ]}
        />
      </Layout.Sider>
      <Layout>
        <Layout.Header style={{ background: '#fff', display: 'flex', gap: 16, alignItems: 'center', padding: '0 24px', borderBottom: '1px solid #e8e8e8' }}>
          <Typography.Text strong>App</Typography.Text>
          <Select style={{ minWidth: 220 }} size="large" value={where.app} aria-label="App"
            options={apps.map((a) => ({ value: a.key, label: a.name }))} onChange={(app) => go({ app })} />
          <Space style={{ marginLeft: 'auto' }}>
            <Switch checked={showPhones} onChange={setShowPhones} aria-label="Show phone numbers" />
            <Typography.Text type="secondary">Show phone numbers</Typography.Text>
            <Button type="link" onClick={signOut}>Sign out</Button>
          </Space>
        </Layout.Header>
        <Layout.Content style={{ padding: 24 }}>
          {where.page === 'all' && <AllApps open={(app) => go({ app, page: 'overview' })} />}
          {where.page === 'switches' && <Switches />}
          {where.page === 'overview' && <Overview key={where.app} app={where.app} name={current?.name} showPhones={showPhones} openQuestions={() => go({ page: 'questions' })} />}
          {where.page === 'questions' && current && <Questions key={where.app} app={current} />}
          {where.page === 'users' && <Users key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'attempts' && <Attempts key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'activity' && <Activity key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'pyq' && <Pyq key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'dpp' && <Dpp key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'tests' && <Tests key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'support' && <Support key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'settings' && <Settings key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'payments' && <Payments key={where.app} app={where.app} showPhones={showPhones} proOnly={SCHOOL_KEYS.includes(where.app)} />}
          {where.page === 'ai' && <AiInsights key={where.app} app={where.app} showPhones={showPhones} />}
          {where.page === 'reports' && current && <Reports key={where.app} app={where.app} renderApp={current.render_app} />}
          {where.page in MANAGE_PAGES && current && <Manage key={where.app + where.page} app={where.app} appName={current.name} page={where.page as ManagePage} />}
          {where.page === 'partners' && <Partners showPhones={showPhones} />}
          {where.page === 'seats' && <Seats showPhones={showPhones} />}
          {where.page === 'partner-sales' && <PartnerSales />}
          {where.page === 'plans' && <Plans app={where.app} />}
          {where.page === 'explorer' && <Explorer key={where.app} app={where.app} showPhones={showPhones} />}
        </Layout.Content>
      </Layout>
    </Layout>
  );
};
