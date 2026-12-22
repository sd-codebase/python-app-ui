import { ApiService } from './api.service';
import type { ApiResponse } from '@app-types/index';

export type AiStatus = 'none' | 'draft' | 'draft_newer' | 'published';

export interface AiUserRow {
  user_id: string;
  name?: string | null;
  whatsapp?: string | null;
  realistic_mocks: number;
  status: AiStatus;
  generated_at?: string | null;
  published_at?: string | null;
}

export interface AiOverview {
  key_set: boolean;
  model: string;
  flag_on: boolean;
  needed: number;
  published: number;
  users: AiUserRow[];
}

export interface AiInsight {
  summary: string;
  tips: string[];
  language?: string;
  model?: string;
  based_on_tests?: number;
  generated_at?: string;
  published_at?: string;
}

/** The student's dashboard numbers as the web shows them (loosely typed: it is only displayed). */
export interface AiPreview {
  user: { full_name?: string; whatsapp_number?: string };
  numbers: any;
  web: any;
  draft: AiInsight | null;
  published: AiInsight | null;
  status: AiStatus;
}

class PerformanceAiServiceClass extends ApiService {
  overview(): Promise<ApiResponse<AiOverview>> {
    return this.get<AiOverview>('/api/admin/performance-ai');
  }
  saveConfig(body: { api_key?: string; model?: string }): Promise<ApiResponse<{ key_set: boolean; model: string }>> {
    return this.put('/api/admin/performance-ai/config', body);
  }
  removeKey(): Promise<ApiResponse<{ key_set: boolean }>> {
    return this.delete('/api/admin/performance-ai/config/key');
  }
  preview(userId: string): Promise<ApiResponse<AiPreview>> {
    return this.get<AiPreview>(`/api/admin/performance-ai/${userId}/preview`);
  }
  generate(userId: string, language: string): Promise<ApiResponse<AiInsight>> {
    return this.post<AiInsight>(`/api/admin/performance-ai/${userId}/generate`, { language });
  }
  publish(userId: string): Promise<ApiResponse<{ published_at: string }>> {
    return this.post(`/api/admin/performance-ai/${userId}/publish`);
  }
  unpublish(userId: string): Promise<ApiResponse<{ changed: number }>> {
    return this.post(`/api/admin/performance-ai/${userId}/unpublish`);
  }
  remove(userId: string): Promise<ApiResponse<{ deleted: number }>> {
    return this.delete(`/api/admin/performance-ai/${userId}`);
  }
}

export const performanceAiService = new PerformanceAiServiceClass();
