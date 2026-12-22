import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { api, saveSession, type Session } from './api';

export const SignIn = ({ onDone }: { onDone: () => void }) => {
  const [phone, setPhone] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await work(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#001529', padding: 24 }}>
      <Card style={{ width: '100%', maxWidth: 380 }}>
        <Typography.Title level={3}>Admin sign in</Typography.Title>
        {error && <Alert type="error" message={error} style={{ marginBottom: 16 }} />}
        {!phone ? (
          <Form layout="vertical" key="password" onFinish={(v) => run(async () => {
            await api('/admin-auth/send-otp', v, 'POST');
            setPhone(v.phone);
          })}>
            <Form.Item name="phone" label="WhatsApp number" rules={[{ required: true, pattern: /^[6-9]\d{9}$/, message: 'Enter the 10-digit number' }]}>
              <Input size="large" inputMode="numeric" maxLength={10} autoFocus />
            </Form.Item>
            <Form.Item name="password" label="Password" rules={[{ required: true }]}>
              <Input.Password size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={busy}>Send OTP on WhatsApp</Button>
          </Form>
        ) : (
          <Form layout="vertical" key="otp" onFinish={(v) => run(async () => {
            saveSession(await api<Session>('/admin-auth/verify-otp', { phone, otp: v.otp }));
            onDone();
          })}>
            <p>A 6-digit OTP was sent to your WhatsApp. It works for 10 minutes.</p>
            <Form.Item name="otp" label="OTP" rules={[{ required: true, pattern: /^\d{6}$/, message: 'Enter the 6 digits' }]}>
              <Input size="large" inputMode="numeric" maxLength={6} autoFocus />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={busy}>Sign in</Button>
            <Button type="link" block onClick={() => { setPhone(null); setError(''); }}>Back</Button>
          </Form>
        )}
        <Typography.Paragraph type="secondary" style={{ marginTop: 16, marginBottom: 0 }}>You stay signed in until 12:00 AM.</Typography.Paragraph>
      </Card>
    </div>
  );
};
