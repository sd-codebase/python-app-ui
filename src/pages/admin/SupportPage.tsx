import { useState } from 'react';
import { Typography, Table, Tag, Space, Button, Input, Segmented, Card, Drawer, Descriptions, List, Divider, message } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLayout } from '@components/layout';
import { supportService } from '@services/support.service';
import { formatDateTime } from '@utils/helpers';
import type { SupportTicket, TicketStatus } from '@app-types/index';

const { Title, Text, Paragraph } = Typography;

const PAGE_SIZE = 30;
const REPLY_MAX = 500;

const STATUS_LABEL: Record<TicketStatus, string> = {
  awaiting_reply: 'Awaiting reply',
  replied: 'Resolved',
  closed: 'Closed',
};
const STATUS_COLOR: Record<TicketStatus, string> = { awaiting_reply: 'orange', replied: 'blue', closed: 'default' };

type Filter = 'all' | TicketStatus;

export const AdminSupportPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('awaiting_reply');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  // Held as an object so the panel stays open on the updated ticket after a reply moves it to another filter
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const selectedId = selected?.id ?? null;
  const [reply, setReply] = useState('');

  const status = filter === 'all' ? undefined : filter;

  const counts = useQuery({ queryKey: ['supportCounts'], queryFn: () => supportService.getCounts() });
  const list = useQuery({
    queryKey: ['supportTickets', status, applied, page],
    queryFn: () => supportService.getTickets(status, applied, (page - 1) * PAGE_SIZE, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const items = list.data?.data?.items ?? [];

  const history = useQuery({
    queryKey: ['supportUserTickets', selected?.user_id],
    queryFn: () => supportService.getUserTickets(selected!.user_id),
    enabled: !!selected,
  });
  const earlier = (history.data?.data?.items ?? []).filter((t) => t.id !== selectedId);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['supportTickets'] });
    queryClient.invalidateQueries({ queryKey: ['supportCounts'] });
    queryClient.invalidateQueries({ queryKey: ['supportUserTickets'] });
  };

  const sendReply = useMutation({
    mutationFn: (v: { id: string; text: string }) => supportService.reply(v.id, v.text),
    onSuccess: (res) => { message.success('Reply sent'); setReply(''); if (res.data) setSelected(res.data); refresh(); },
    onError: (e: any) => message.error(e?.response?.data?.detail?.[0]?.msg ?? e?.response?.data?.detail ?? 'Could not send the reply'),
  });
  const changeStatus = useMutation({
    mutationFn: (v: { id: string; status: 'closed' | 'open' }) => supportService.setStatus(v.id, v.status),
    onSuccess: (res) => { if (res.data) setSelected(res.data); refresh(); },
    onError: () => message.error('Could not update the request'),
  });

  const c = counts.data?.data;
  const options = [
    { value: 'awaiting_reply', label: `Awaiting reply${c ? ` (${c.awaiting_reply})` : ''}` },
    { value: 'replied', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
    { value: 'all', label: 'All' },
  ];

  const columns: ColumnsType<SupportTicket> = [
    { title: 'Subject', dataIndex: 'subject', key: 'subject', ellipsis: true },
    {
      title: 'User', key: 'user', width: 200,
      render: (_, t) => (
        <div>
          <div>{t.user_name ?? '-'}</div>
          <Text type="secondary">{t.whatsapp_number ? `+91 ${t.whatsapp_number}` : t.user_id}</Text>
        </div>
      ),
    },
    { title: 'App', key: 'app', width: 150, render: (_, t) => `${t.app ?? '-'} (${t.platform === 'ios' ? 'iOS' : 'Android'})` },
    { title: 'Status', dataIndex: 'status', key: 'status', width: 130, render: (s: TicketStatus) => <Tag color={STATUS_COLOR[s]}>{STATUS_LABEL[s]}</Tag> },
    { title: 'Received', dataIndex: 'created_at', key: 'created_at', width: 170, render: (v: string) => formatDateTime(v) },
    { title: 'Last reply', dataIndex: 'last_reply_at', key: 'last_reply_at', width: 170, render: (v: string | null) => (v ? formatDateTime(v) : '-') },
  ];

  const thread = (t: SupportTicket) => (
    <>
      <Card size="small" style={{ marginBottom: 8 }}>
        <Text type="secondary">{formatDateTime(t.created_at)} · User</Text>
        <Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{t.message}</Paragraph>
      </Card>
      {t.replies.map((r) => (
        <Card size="small" key={r.id} style={{ marginBottom: 8, background: '#f0f7ff' }}>
          <Text type="secondary">{formatDateTime(r.created_at)} · {r.author_name}</Text>
          <Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{r.message}</Paragraph>
        </Card>
      ))}
    </>
  );

  return (
    <AppLayout>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Title level={3} style={{ margin: 0 }}>Support</Title>
        <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
          <Segmented
            options={options}
            value={filter}
            onChange={(v) => { setFilter(v as Filter); setPage(1); }}
          />
          <Space>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Subject, name or WhatsApp number"
              style={{ width: 280 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onPressEnter={() => { setApplied(search); setPage(1); }}
              onClear={() => { setApplied(''); setPage(1); }}
            />
            <Button icon={<ReloadOutlined />} onClick={refresh}>Refresh</Button>
          </Space>
        </Space>
        <Table<SupportTicket>
          rowKey="id"
          size="middle"
          loading={list.isFetching}
          columns={columns}
          dataSource={items}
          onRow={(t) => ({ onClick: () => { setSelected(t); setReply(''); }, style: { cursor: 'pointer' } })}
          pagination={{ current: page, pageSize: PAGE_SIZE, total: list.data?.data?.total ?? 0, showSizeChanger: false, onChange: setPage }}
          locale={{ emptyText: 'No requests' }}
        />
      </Space>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        width={560}
        title={selected ? selected.subject : ''}
        extra={selected && <Tag color={STATUS_COLOR[selected.status]}>{STATUS_LABEL[selected.status]}</Tag>}
      >
        {selected && (
          <>
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="Name">{selected.user_name ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="WhatsApp number">{selected.whatsapp_number ? `+91 ${selected.whatsapp_number}` : '-'}</Descriptions.Item>
              <Descriptions.Item label="User ID">{selected.user_id}</Descriptions.Item>
              <Descriptions.Item label="App">{selected.app ?? '-'} {selected.app_version ? `v${selected.app_version}` : ''}</Descriptions.Item>
              <Descriptions.Item label="Platform">{selected.platform === 'ios' ? 'iOS' : 'Android'}</Descriptions.Item>
            </Descriptions>
            <Divider />
            {thread(selected)}
            {selected.status === 'closed' ? (
              <Button loading={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: selected.id, status: 'open' })}>Reopen request</Button>
            ) : (
              <>
                <Input.TextArea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  maxLength={REPLY_MAX}
                  showCount
                  rows={4}
                  placeholder="Write a reply to the user"
                />
                <Space style={{ marginTop: 12 }}>
                  <Button
                    type="primary"
                    disabled={!reply.trim()}
                    loading={sendReply.isPending}
                    onClick={() => sendReply.mutate({ id: selected.id, text: reply })}
                  >
                    Send reply
                  </Button>
                  <Button loading={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: selected.id, status: 'closed' })}>Close request</Button>
                </Space>
              </>
            )}
            {earlier.length > 0 && (
              <>
                <Divider orientation="left">Earlier requests from this user</Divider>
                <List
                  size="small"
                  dataSource={earlier}
                  renderItem={(t) => (
                    <List.Item>
                      <List.Item.Meta
                        title={<Space><span>{t.subject}</span><Tag color={STATUS_COLOR[t.status]}>{STATUS_LABEL[t.status]}</Tag></Space>}
                        description={`${formatDateTime(t.created_at)} — ${t.message}`}
                      />
                    </List.Item>
                  )}
                />
              </>
            )}
          </>
        )}
      </Drawer>
    </AppLayout>
  );
};
