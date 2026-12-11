export type OfferIcon = 'file' | 'layers' | 'book' | 'calendar' | 'clock' | 'check';

export interface OfferItem {
  icon: OfferIcon;
  title: string;
  subtitle: string;
}

export interface OfferContent {
  headline: string;
  count_text: string;
  count_label: string;
  solutions_title: string;
  solutions_text: string;
  items: OfferItem[];
  chips: string[];
}

export interface OfferBanner {
  enabled: boolean;
  version: number;
  content: OfferContent | null;
  updated_at: string | null;
  bumped_at: string | null;
}
