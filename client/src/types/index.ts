import type { EventType } from '../constants/eventTypes';
import type { EventScheduleType } from '../constants/eventSchedule';

export type { EventType, EventScheduleType };

export interface Event {
  _id: string;
  type: EventType;
  scheduleType: EventScheduleType;
  title: string;
  description: string;
  date?: string;
  dayOfWeek?: number;
  startDate?: string;
  endDate?: string;
  timeLabel: string;
  linkLabel?: string;
  linkUrl?: string;
}

export interface SiteSettings {
  announcement: {
    enabled: boolean;
    message: string;
    linkTarget: 'Events' | 'Christmas Party' | 'Menu' | 'Contact';
  };
  christmasParty: {
    enabled: boolean;
    title: string;
    date?: string;
    note: string;
    advancePriceCents?: number;
    startTime?: string;
    endTime?: string;
    calloutPlacement?: 'standard' | 'belowHero';
    posterUrl?: string;
    paypalClientId?: string | null;
  };
  hero: {
    videoUrl?: string;
    posterUrl?: string;
    headline: string;
    subheadline: string;
  };
  hours: Array<{ label: string; value: string; order: number }>;
  contact: {
    address: string;
    phone: string;
  };
  tagline: string;
  about: string;
  instagram: {
    handle: string;
    showApprovedInGallery: boolean;
  };
}

export interface GallerySubmission {
  _id: string;
  submitterName: string;
  caption: string;
  imageUrl: string;
  thumbnailUrl: string;
}

export interface PendingSubmission {
  _id: string;
  submitterName: string;
  caption: string;
  thumbnailUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface AdminSubmission {
  _id: string;
  submitterName: string;
  caption: string;
  thumbnailUrl?: string;
  consent: boolean;
  status: SubmissionStatus;
  when: string;
}

export interface OverviewStats {
  pendingSubmissions: number;
  upcomingEvents: number;
  announcement: {
    enabled: boolean;
    message: string;
  };
  christmas: {
    enabled: boolean;
    daysUntil: number | null;
  };
}

export interface AdminTicketOrder {
  _id: string;
  payerName: string;
  payerEmail: string;
  quantity: number;
  amountCents: number;
  paidAt: string;
  reference: string;
}

export interface ApiListResponse<T> {
  data: T[];
  meta: { count: number };
}
