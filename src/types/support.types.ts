export type TicketStatus = 'awaiting_reply' | 'replied' | 'closed';

export interface TicketReply {
  id: string;
  message: string;
  author_name: string;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: TicketStatus;
  has_unread_reply: boolean;
  replies: TicketReply[];
  created_at: string;
  last_reply_at: string | null;
  closed_at: string | null;
  user_id: string;
  user_name: string | null;
  whatsapp_number: string | null;
  platform: 'android' | 'ios';
  app: string | null;
  app_version: string | null;
}

export interface SupportTicketList {
  items: SupportTicket[];
  total: number;
}

export interface SupportCounts {
  awaiting_reply: number;
  replied: number;
  closed: number;
}
