import { ApiService } from './api.service';
import type { ApiResponse } from '@app-types/index';

export type SettingType = 'bool' | 'int' | 'float' | 'string' | 'json';

export interface SettingOverride {
  value: unknown;
  users: string[];
  platforms: string[];
  min_app_version?: string | null;
  max_app_version?: string | null;
}

export interface AppSetting {
  key: string;
  type?: SettingType;
  enabled?: boolean;
  value?: unknown;
  overrides?: SettingOverride[];
  platforms?: string[];
  min_app_version?: string | null;
  max_app_version?: string | null;
  allow_users?: string[];
  deny_users?: string[];
  rollout_percent?: number | null;
  updated_by?: string;
  updated_at?: string;
}

export interface SettingAudit {
  key: string;
  by: string;
  at: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown>;
}

class FeatureFlagsServiceClass extends ApiService {
  list(): Promise<ApiResponse<AppSetting[]>> {
    return this.get<AppSetting[]>('/api/admin/feature-flags');
  }

  save(key: string, body: Omit<AppSetting, 'key' | 'updated_by' | 'updated_at'>): Promise<ApiResponse<AppSetting>> {
    return this.put<AppSetting>(`/api/admin/feature-flags/${key}`, body);
  }

  audit(key: string): Promise<ApiResponse<SettingAudit[]>> {
    return this.get<SettingAudit[]>(`/api/admin/feature-flags/${key}/audit`);
  }
}

export const featureFlagsService = new FeatureFlagsServiceClass();
