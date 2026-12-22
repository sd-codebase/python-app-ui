import { ApiService } from './api.service';
import type { ApiResponse } from '@app-types/index';

export interface LedgerRow {
  id: string;
  delta: number;
  balance_after: number;
  type: string;
  reason?: string | null;
  by?: string | null;
  at: string;
  ref?: Record<string, unknown>;
}

export interface UserWallet {
  balance: number | null;
  ledger: LedgerRow[];
}

class CreditsServiceClass extends ApiService {
  wallet(userId: string): Promise<ApiResponse<UserWallet>> {
    return this.get<UserWallet>(`/api/admin/credits/${userId}`);
  }

  adjust(userId: string, amount: number, reason: string): Promise<ApiResponse<{ balance: number }>> {
    return this.post<{ balance: number }>(`/api/admin/credits/${userId}/adjust`, { amount, reason });
  }
}

export const creditsService = new CreditsServiceClass();
