export type UserRole = 'STAFF' | 'RECIPIENT';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  phone?: string | null;
  createdAt: string;
}

export type ParcelStatus = 'PENDING' | 'IN_TRANSIT' | 'DELIVERED';
export type DeliveryType = 'SIGNATURE' | 'PHOTO_DROP';
export type ParcelPriority = 'NORMAL' | 'URGENT' | 'FRAGILE';

export interface Parcel {
  id: string;
  trackingNo: string;
  recipientName: string;
  destination: string;
  status: ParcelStatus;
  priority?: ParcelPriority;
  note?: string | null;
  parcelPhoto?: string | null;
  signaturePhoto?: string | null;
  proofPhoto?: string | null;
  deliveryType?: DeliveryType | null;
  recipientId?: string | null;
  staffId?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  rating?: number | null;
  feedback?: string | null;
  ratedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  recipient?: User;
  staff?: User;
  messages?: Message[];
}

export interface Message {
  id: string;
  parcelId: string;
  senderId: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
  sender?: User;
}

export interface DashboardStats {
  total: number;
  pending: number;
  inTransit: number;
  delivered: number;
}

export interface StaffLeaderboardItem {
  staff: User;
  deliveredCount: number;
  inTransitCount: number;
  ratingCount: number;
  avgRating: number;
}

export interface AnalyticsData {
  overview: {
    total: number;
    pending: number;
    inTransit: number;
    delivered: number;
    urgent: number;
  };
  staffLeaderboard: StaffLeaderboardItem[];
  recentFeedbacks: Parcel[];
}
