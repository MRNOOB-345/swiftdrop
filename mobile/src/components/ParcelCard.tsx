import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Package,
  MapPin,
  Clock,
  CheckCircle,
  Truck,
  MessageSquare,
  PenTool,
  FileCheck,
  Lock,
} from 'lucide-react-native';
import { Parcel, User } from '../types';

interface ParcelCardProps {
  parcel: Parcel;
  currentUser: User;
  onOpenChat: (parcel: Parcel) => void;
  onOpenDelivery: (parcel: Parcel) => void;
  onOpenProof: (parcel: Parcel) => void;
  onStartTransit: (parcel: Parcel) => void;
}

export const ParcelCard: React.FC<ParcelCardProps> = ({
  parcel,
  currentUser,
  onOpenChat,
  onOpenDelivery,
  onOpenProof,
  onStartTransit,
}) => {
  const getStatusBadge = () => {
    switch (parcel.status) {
      case 'PENDING':
        return {
          bg: '#FEF3C7',
          text: '#B45309',
          label: 'รอนำจ่าย',
          icon: <Clock size={12} color="#B45309" />,
        };
      case 'IN_TRANSIT':
        return {
          bg: '#E0F2FE',
          text: '#0369A1',
          label: 'กำลังนำส่ง',
          icon: <Truck size={12} color="#0369A1" />,
        };
      case 'DELIVERED':
        return {
          bg: '#DCFCE7',
          text: '#15803D',
          label: 'ส่งมอบสำเร็จ',
          icon: <CheckCircle size={12} color="#15803D" />,
        };
    }
  };

  const badge = getStatusBadge();
  const isStaff = currentUser.role === 'STAFF';
  const isLockedToOtherStaff =
    isStaff &&
    parcel.status === 'IN_TRANSIT' &&
    !!parcel.staffId &&
    parcel.staffId !== currentUser.id;

  const canDeliverThisJob =
    isStaff &&
    parcel.status === 'IN_TRANSIT' &&
    (!parcel.staffId || parcel.staffId === currentUser.id);

  const canChat = !isLockedToOtherStaff;

  return (
    <View style={styles.card}>
      {/* Top Header: Tracking & Status */}
      <View style={styles.cardHeader}>
        <View style={styles.trackingRow}>
          <Package size={18} color={isStaff ? '#2563EB' : '#059669'} />
          <Text style={styles.trackingText}>{parcel.trackingNo}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          {badge.icon}
          <Text style={[styles.statusText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>
      </View>

      {/* Body: Recipient, Room & Courier Assignment */}
      <View style={styles.cardBody}>
        <Text style={styles.recipientName}>{parcel.recipientName}</Text>
        <View style={styles.infoRow}>
          <MapPin size={14} color="#64748B" />
          <Text style={styles.destinationText}>{parcel.destination}</Text>
        </View>

        {parcel.staff ? (
          <View style={styles.infoRow}>
            <Truck size={14} color="#0284C7" />
            <Text style={styles.courierText}>
              ผู้จัดส่ง: {parcel.staff.name}
              {isStaff && parcel.staff.id === currentUser.id ? ' (คุณ)' : ''}
            </Text>
          </View>
        ) : (
          parcel.status === 'PENDING' && (
            <View style={styles.infoRow}>
              <Clock size={14} color="#D97706" />
              <Text style={styles.poolText}>
                รอนำจ่าย (กองกลาง - รอคนส่งรับงาน)
              </Text>
            </View>
          )
        )}
      </View>

      {/* Action Footer */}
      <View style={styles.cardFooter}>
        {canChat && (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => onOpenChat(parcel)}
          >
            <MessageSquare size={16} color="#2563EB" />
            <Text style={styles.chatButtonText}>แชท</Text>
          </TouchableOpacity>
        )}

        {isStaff && parcel.status === 'PENDING' && (
          <TouchableOpacity
            style={styles.actionBtnPrimary}
            onPress={() => onStartTransit(parcel)}
          >
            <Truck size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>เริ่มนำส่ง</Text>
          </TouchableOpacity>
        )}

        {canDeliverThisJob && (
          <TouchableOpacity
            style={styles.actionBtnSuccess}
            onPress={() => onOpenDelivery(parcel)}
          >
            <PenTool size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>เซ็นชื่อส่งมอบ</Text>
          </TouchableOpacity>
        )}

        {isLockedToOtherStaff && (
          <View style={styles.lockedBadge}>
            <Lock size={14} color="#64748B" />
            <Text style={styles.lockedBadgeText}>
              กำลังส่งโดย {parcel.staff?.name || 'เจ้าหน้าที่อื่น'}
            </Text>
          </View>
        )}

        {parcel.status === 'DELIVERED' && (
          <TouchableOpacity
            style={styles.proofButton}
            onPress={() => onOpenProof(parcel)}
          >
            <FileCheck size={16} color="#15803D" />
            <Text style={styles.proofButtonText}>ดูหลักฐาน</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  trackingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackingText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    gap: 5,
    marginBottom: 14,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  destinationText: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
  },
  courierText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '600',
    flex: 1,
  },
  poolText: {
    fontSize: 12,
    color: '#B45309',
    fontWeight: '600',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
  },
  chatButtonText: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '600',
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#0284C7',
  },
  actionBtnSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#10B981',
  },
  actionBtnPrimaryText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  lockedBadgeText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  proofButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
  },
  proofButtonText: {
    fontSize: 13,
    color: '#15803D',
    fontWeight: '600',
  },
});
