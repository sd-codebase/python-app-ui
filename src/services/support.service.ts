import { ApiService } from './api.service';
import type { ApiResponse, SupportCounts, SupportTicket, SupportTicketList, TicketStatus } from '@app-types/index';

class SupportServiceClass extends ApiService {
  getCounts(): Promise<ApiResponse<SupportCounts>> {
    return this.get<SupportCounts>('/api/admin/support/counts');
  }

  getTickets(status: TicketStatus | undefined, q: string, skip: number, limit: number): Promise<ApiResponse<SupportTicketList>> {
    const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
    if (status) params.append('status', status);
    if (q.trim()) params.append('q', q.trim());
    return this.get<SupportTicketList>(`/api/admin/support/tickets?${params.toString()}`);
  }

  getUserTickets(userId: string): Promise<ApiResponse<SupportTicketList>> {
    return this.get<SupportTicketList>(`/api/admin/support/users/${encodeURIComponent(userId)}/tickets`);
  }

  reply(ticketId: string, message: string): Promise<ApiResponse<SupportTicket>> {
    return this.post<SupportTicket>(`/api/admin/support/tickets/${ticketId}/reply`, { message });
  }

  setStatus(ticketId: string, status: 'closed' | 'open'): Promise<ApiResponse<SupportTicket>> {
    return this.patch<SupportTicket>(`/api/admin/support/tickets/${ticketId}/status`, { status });
  }
}

export const supportService = new SupportServiceClass();
