import { ApiService } from './api.service';
import type { ApiResponse, OfferBanner, OfferContent } from '@app-types/index';

class OfferBannerServiceClass extends ApiService {
  load(): Promise<ApiResponse<OfferBanner>> {
    return this.get<OfferBanner>('/api/admin/offer-banner');
  }

  save(enabled: boolean, content: OfferContent | null): Promise<ApiResponse<OfferBanner>> {
    return this.put<OfferBanner>('/api/admin/offer-banner', { enabled, content });
  }

  showAgain(): Promise<ApiResponse<OfferBanner>> {
    return this.post<OfferBanner>('/api/admin/offer-banner/show-again');
  }
}

export const offerBannerService = new OfferBannerServiceClass();
