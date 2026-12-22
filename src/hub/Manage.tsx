import { useMemo } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import apiClient from '@config/axios';
import { EmbeddedPage } from '@components/layout/embedded';
import { SetTestPage } from '@pages/admin/SetTestPage';
import { AdminPredefinedTestsPage } from '@pages/admin/PredefinedTestsPage';
import { AdminUsersPage } from '@pages/admin/UsersPage';
import { AdminSupportPage } from '@pages/admin/SupportPage';
import { AdminOfferBannerPage } from '@pages/admin/OfferBannerPage';
import { AdminActivityLogsPage } from '@pages/admin/ActivityLogsPage';
import { API_BASE, endSession, readSession } from './api';

export const MANAGE_PAGES = {
  'manage-formats': ['Set test formats', SetTestPage],
  'manage-predefined': ['Predefined tests', AdminPredefinedTestsPage],
  'manage-users': ['Edit users', AdminUsersPage],
  'manage-support': ['Support replies', AdminSupportPage],
  'manage-banner': ['Offer banner', AdminOfferBannerPage],
  'manage-logs': ['Activity logs', AdminActivityLogsPage],
} as const;

export type ManagePage = keyof typeof MANAGE_PAGES;

// The existing pages call /api/... through one client; here it is pointed at the picked app on the admin API
let currentApp = '';
apiClient.interceptors.request.use((config) => {
  config.baseURL = `${API_BASE}/manage/${currentApp}`;
  const session = readSession();
  if (session) config.headers.Authorization = `Bearer ${session.access_token}`;
  return config;
});
apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) endSession();
  return Promise.reject(error);
});

export const Manage = ({ app, appName, page }: { app: string; appName?: string; page: ManagePage }) => {
  currentApp = app;
  // a new cache for each app and page, so one app's data is never shown under another
  const client = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }), [app, page]);
  const Page = MANAGE_PAGES[page][1];
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <EmbeddedPage.Provider value={true}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 8 }}>
            <p><strong>Changes here are saved to {appName}'s live database.</strong></p>
            <Page />
          </div>
        </EmbeddedPage.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};
