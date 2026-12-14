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

  return (
    <View style={styles.card}>
      {/* Top Header: Tracking & Status */}
      <View style={styles.cardHeader}>
        <View style={styles.trackingRow}>
          <Package size={18} color="#2563EB" />
          <Text style={styles.trackingText}>{parcel.trackingNo}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          {badge.icon}
          <Text style={[styles.statusText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>
      </View>

      {/* Body: Recipient & Room */}
      <View style={styles.cardBody}>
        <Text style={styles.recipientName}>{parcel.recipientName}</Text>
        <View style={styles.destinationRow}>
          <MapPin size={14} color="#64748B" />
          <Text style={styles.destinationText}>{parcel.destination}</Text>
        </View>
      </View>

      {/* Action Footer */}
      <View style={styles.cardFooter}>
        {/* Chat Button */}
        <TouchableOpacity
          style={styles.chatButton}
          onPress={() => onOpenChat(parcel)}
        >
          <MessageSquare size={16} color="#2563EB" />
          <Text style={styles.chatButtonText}>แชท</Text>
        </TouchableOpacity>

        {/* Status-dependent Actions */}
        {isStaff && parcel.status === 'PENDING' && (
          <TouchableOpacity
            style={styles.actionBtnPrimary}
            onPress={() => onStartTransit(parcel)}
          >
            <Truck size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>เริ่มนำส่ง</Text>
          </TouchableOpacity>
        )}

        {isStaff && parcel.status === 'IN_TRANSIT' && (
          <TouchableOpacity
            style={styles.actionBtnSuccess}
            onPress={() => onOpenDelivery(parcel)}
          >
            <PenTool size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>เซ็นชื่อส่งมอบ</Text>
          </TouchableOpacity>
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
    gap: 4,
    marginBottom: 14,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  destinationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  destinationText: {
    fontSize: 13,
    color: '#64748B',
  },
  cardFooter: {
    flexDirection: 'row',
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
