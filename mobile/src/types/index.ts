export type UserRole = 'STAFF' | 'RECIPIENT';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  phone?: string;
  createdAt: string;
}

export type ParcelStatus = 'PENDING' | 'IN_TRANSIT' | 'DELIVERED';
export type DeliveryType = 'SIGNATURE' | 'PHOTO_DROP';

export interface Parcel {
  id: string;
  trackingNo: string;
  recipientName: string;
  destination: string;
  status: ParcelStatus;
  parcelPhoto?: string | null;
  signaturePhoto?: string | null;
  proofPhoto?: string | null;
  deliveryType?: DeliveryType | null;
  recipientId?: string | null;
  staffId?: string | null;
  deliveredAt?: string | null;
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
