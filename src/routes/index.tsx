import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from '@utils/constants';

import { PublicRoute } from './PublicRoute';
import { AdminRoute } from './AdminRoute';

import {
  LoginPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from '@pages/auth';
import { AdminDashboardPage, AdminUsersPage, AdminSettingsPage, AdminPredefinedTestsPage, SetTestPage, AdminActivityLogsPage, AdminSupportPage, AdminOfferBannerPage, AdminSocialPostsPage, AdminAppSettingsPage, AdminAppUpdatesPage } from '@pages/admin';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path={ROUTES.FORGOT_PASSWORD}
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />
      <Route
        path={ROUTES.RESET_PASSWORD}
        element={
          <PublicRoute>
            <ResetPasswordPage />
          </PublicRoute>
        }
      />

      {/* Local only: the social post tool, its own page (social.html) inside the dashboard */}
      {import.meta.env.DEV ? (
        <Route
          path={ROUTES.ADMIN_SOCIAL_POSTS}
          element={
            <AdminRoute>
              <AdminSocialPostsPage />
            </AdminRoute>
          }
        />
      ) : null}

      {/* Admin Routes */}
      <Route
        path={ROUTES.ADMIN_DASHBOARD}
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.SET_TEST}
        element={
          <AdminRoute>
            <SetTestPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_PREDEFINED_TESTS}
        element={
          <AdminRoute>
            <AdminPredefinedTestsPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_USERS}
        element={
          <AdminRoute>
            <AdminUsersPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_ACTIVITY_LOGS}
        element={
          <AdminRoute>
            <AdminActivityLogsPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_SUPPORT}
        element={
          <AdminRoute>
            <AdminSupportPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_APP_UPDATES}
        element={
          <AdminRoute>
            <AdminAppUpdatesPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_APP_SETTINGS}
        element={
          <AdminRoute>
            <AdminAppSettingsPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_OFFER_BANNER}
        element={
          <AdminRoute>
            <AdminOfferBannerPage />
          </AdminRoute>
        }
      />
      <Route
        path={ROUTES.ADMIN_SETTINGS}
        element={
          <AdminRoute>
            <AdminSettingsPage />
          </AdminRoute>
        }
      />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />
      <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  );
};

export * from './PublicRoute';
export * from './AdminRoute';
