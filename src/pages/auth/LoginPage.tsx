import { AuthLayout } from '@components/layout';
import { LoginForm } from '@components/auth';
import { AppSwitcher } from '@components/layout/AppSwitcher';

export const LoginPage: React.FC = () => {
  return (
    <AuthLayout title="Welcome Back" subtitle="Sign in to your account">
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <AppSwitcher />
      </div>
      <LoginForm />
    </AuthLayout>
  );
};
