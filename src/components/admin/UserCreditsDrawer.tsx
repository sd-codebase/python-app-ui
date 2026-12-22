import { useState } from 'react';
import { Drawer, Typography, Space, Form, InputNumber, Input, Button, Table, Tag, message, Alert } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { creditsService, type LedgerRow } from '@services/credits.service';
import { formatDateTime } from '@utils/helpers';

const { Text, Title } = Typography;

const LABELS: Record<string, string> = {
  free_grant: 'Free credits',
  admin_credit: 'Admin credit',
  admin_debit: 'Admin debit',
  ad_reward: 'Watched an ad',
  test_generate: 'Test generated',
  test_review: 'Test review',
  refund: 'Refund',
  purchase: 'Purchase',
};

interface Props {
  user: { id: string; full_name: string } | null;
  onClose: () => void;
}

/** Balance, manual adjustment (with a reason) and the full credit history of one user. Admin only. */
export const UserCreditsDrawer: React.FC<Props> = ({ user, onClose }) => {
  const qc = useQueryClient();
  const [form] = Form.useForm<{ amount: number; reason: string }>();
  const [sign, setSign] = useState<1 | -1>(1);
  const wallet = useQuery({
    queryKey: ['wallet', user?.id],
    queryFn: () => creditsService.wallet(user!.id),
    enabled: !!user,
  });
  const adjust = useMutation({
    mutationFn: (v: { amount: number; reason: string }) => creditsService.adjust(user!.id, sign * v.amount, v.reason),
    onSuccess: () => {
      message.success('Saved');
      form.resetFields();
      qc.invalidateQueries({ queryKey: ['wallet', user?.id] });
    },
    onError: (e: any) => message.error(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not save'),
  });
  const data = wallet.data?.data;

  return (
    <Drawer open={!!user} onClose={onClose} width={620} title={user ? `Credits: ${user.full_name}` : ''}>
      {data && data.balance === null ? (
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message="No wallet yet. It is created (with the free credits) when the user first opens the app with credits on." />
      ) : null}
      <Title level={2} style={{ margin: 0 }}>{data?.balance ?? 0}</Title>
      <Text type="secondary">current balance</Text>

      <Form form={form} layout="vertical" onFinish={(v) => adjust.mutate(v)} style={{ marginTop: 20 }}>
        <Space align="start" wrap>
          <Form.Item name="amount" label="Credits" rules={[{ required: true, message: 'Enter an amount' }]}>
            <InputNumber min={1} precision={0} />
          </Form.Item>
          <Form.Item name="reason" label="Reason (kept in the history)" rules={[{ required: true, min: 3, message: 'At least 3 characters' }]}>
            <Input style={{ width: 280 }} maxLength={200} placeholder="Rating screenshot" />
          </Form.Item>
        </Space>
        <Space>
          <Button type="primary" htmlType="submit" loading={adjust.isPending} onClick={() => setSign(1)}>Add credits</Button>
          <Button danger htmlType="submit" loading={adjust.isPending} onClick={() => setSign(-1)}>Remove credits</Button>
        </Space>
      </Form>

      <Title level={5} style={{ marginTop: 24 }}>History</Title>
      <Table<LedgerRow>
        size="small"
        rowKey="id"
        loading={wallet.isLoading}
        dataSource={data?.ledger ?? []}
        pagination={{ pageSize: 10 }}
        columns={[
          { title: 'When', dataIndex: 'at', render: (d: string) => formatDateTime(d) },
          { title: 'What', dataIndex: 'type', render: (t: string) => LABELS[t] ?? t },
          { title: 'Credits', dataIndex: 'delta', render: (n: number) => <Tag color={n >= 0 ? 'green' : 'red'}>{n > 0 ? `+${n}` : n}</Tag> },
          { title: 'Balance', dataIndex: 'balance_after' },
          { title: 'Reason', dataIndex: 'reason', render: (r?: string | null) => r || '-' },
        ]}
      />
    </Drawer>
  );
};
