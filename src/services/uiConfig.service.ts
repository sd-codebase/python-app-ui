import apiClient from '@config/axios';

export interface UiSettings {
  min_version?: { android?: string; ios?: string };
  update_message?: string;
  store_url?: { android?: string; ios?: string };
  ads?: {
    banner_enabled?: boolean;
    rewarded_enabled?: boolean;
    android?: { banner?: string; rewarded?: string };
    ios?: { banner?: string; rewarded?: string };
  };
}

export interface AdminUiConfig {
  version: number;
  app: UiSettings;
  home?: unknown;
  banners?: unknown;
  updated_at?: string;
}

export const uiConfigService = {
  load: async () => (await apiClient.get<{ data: AdminUiConfig }>('/api/admin/ui-config')).data.data,
  save: async (app: UiSettings, home: unknown, banners: unknown) =>
    (await apiClient.put<{ data: AdminUiConfig }>('/api/admin/ui-config', { app, home, banners })).data.data,
};
