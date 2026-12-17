import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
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
  Edit3,
  Trash2,
  Star,
  Eye,
} from 'lucide-react-native';
import { Parcel, User } from '../types';

interface ParcelCardProps {
  parcel: Parcel;
  currentUser: User;
  onOpenChat: (parcel: Parcel) => void;
  onOpenDelivery: (parcel: Parcel) => void;
  onOpenProof: (parcel: Parcel) => void;
  onStartTransit: (parcel: Parcel) => void;
  onEdit?: (parcel: Parcel) => void;
  onDelete?: (parcel: Parcel) => void;
  onPreviewImage?: (uri: string, title: string) => void;
}

function isRealImageUri(uri?: string | null): uri is string {
  return !!uri && (uri.startsWith('data:image') || uri.startsWith('http'));
}

export const ParcelCard: React.FC<ParcelCardProps> = ({
  parcel,
  currentUser,
  onOpenChat,
  onOpenDelivery,
  onOpenProof,
  onStartTransit,
  onEdit,
  onDelete,
  onPreviewImage,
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
  const hasPhoto = isRealImageUri(parcel.parcelPhoto);

  return (
    <View style={styles.card}>
      {/* Top Header: Tracking, Priority & Status */}
      <View style={styles.cardHeader}>
        <View style={styles.trackingGroup}>
          <View style={styles.trackingRow}>
            <Package size={18} color={isStaff ? '#2563EB' : '#059669'} />
            <Text style={styles.trackingText}>{parcel.trackingNo}</Text>
          </View>
          {parcel.priority === 'URGENT' && (
            <View style={styles.urgentBadge}>
              <Text style={styles.urgentBadgeText}>ด่วนมาก</Text>
            </View>
          )}
          {parcel.priority === 'FRAGILE' && (
            <View style={styles.fragileBadge}>
              <Text style={styles.fragileBadgeText}>ระวังแตก</Text>
            </View>
          )}
        </View>

        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          {badge.icon}
          <Text style={[styles.statusText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>
      </View>

      {/* Body: Optional Thumbnail + Recipient, Room, Note, Courier */}
      <View style={styles.bodyWrapper}>
        {hasPhoto && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              onPreviewImage?.(
                parcel.parcelPhoto!,
                `ภาพถ่ายหน้ากล่อง • ${parcel.trackingNo}`
              )
            }
          >
            <Image
              source={{ uri: parcel.parcelPhoto! }}
              style={styles.parcelThumb}
            />
          </TouchableOpacity>
        )}

        <View style={styles.cardBody}>
          <Text style={styles.recipientName}>{parcel.recipientName}</Text>
          <View style={styles.infoRow}>
            <MapPin size={14} color="#64748B" />
            <Text style={styles.destinationText}>{parcel.destination}</Text>
          </View>

          {parcel.note ? (
            <Text style={styles.noteLine} numberOfLines={1}>
              หมายเหตุ: {parcel.note}
            </Text>
          ) : null}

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

          {typeof parcel.rating === 'number' && (
            <View style={styles.ratingRow}>
              <Star size={13} color="#F59E0B" fill="#F59E0B" />
              <Text style={styles.ratingText}>
                คะแนน {parcel.rating}/5
                {parcel.feedback ? ` • "${parcel.feedback}"` : ''}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Footer */}
      <View style={styles.cardFooter}>
        {/* Detail / Proof Button */}
        <TouchableOpacity
          style={parcel.status === 'DELIVERED' ? styles.proofButton : styles.detailButton}
          onPress={() => onOpenProof(parcel)}
        >
          {parcel.status === 'DELIVERED' ? (
            <FileCheck size={15} color="#15803D" />
          ) : (
            <Eye size={15} color="#475569" />
          )}
          <Text
            style={
              parcel.status === 'DELIVERED'
                ? styles.proofButtonText
                : styles.detailButtonText
            }
          >
            {parcel.status === 'DELIVERED' ? 'หลักฐาน / ให้คะแนน' : 'รายละเอียด'}
          </Text>
        </TouchableOpacity>

        {canChat && (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => onOpenChat(parcel)}
          >
            <MessageSquare size={15} color="#2563EB" />
            <Text style={styles.chatButtonText}>แชท</Text>
          </TouchableOpacity>
        )}

        {isStaff && parcel.status === 'PENDING' && onEdit && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => onEdit(parcel)}
          >
            <Edit3 size={15} color="#0369A1" />
          </TouchableOpacity>
        )}

        {isStaff && parcel.status === 'PENDING' && onDelete && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(parcel)}
          >
            <Trash2 size={15} color="#DC2626" />
          </TouchableOpacity>
        )}

        {isStaff && parcel.status === 'PENDING' && (
          <TouchableOpacity
            style={styles.actionBtnPrimary}
            onPress={() => onStartTransit(parcel)}
          >
            <Truck size={15} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>เริ่มนำส่ง</Text>
          </TouchableOpacity>
        )}

        {canDeliverThisJob && (
          <TouchableOpacity
            style={styles.actionBtnSuccess}
            onPress={() => onOpenDelivery(parcel)}
          >
            <PenTool size={15} color="#FFFFFF" />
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
    gap: 8,
  },
  trackingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  trackingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trackingText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  urgentBadge: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  urgentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
  fragileBadge: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  fragileBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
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
  bodyWrapper: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  parcelThumb: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardBody: {
    flex: 1,
    gap: 4,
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
  noteLine: {
    fontSize: 12,
    color: '#475569',
    fontStyle: 'italic',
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
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  ratingText: {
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
    gap: 7,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  detailButtonText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
  },
  chatButtonText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
  },
  editButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#E0F2FE',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: '#0284C7',
  },
  actionBtnSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: '#10B981',
  },
  actionBtnPrimaryText: {
    fontSize: 12,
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
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
  },
  proofButtonText: {
    fontSize: 12,
    color: '#15803D',
    fontWeight: '600',
  },
});
