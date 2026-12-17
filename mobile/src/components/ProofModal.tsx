import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  X,
  CheckCircle2,
  Calendar,
  User as UserIcon,
  MapPin,
  PenTool,
  Camera,
  Clock,
  Truck,
  Star,
  FileText,
  Eye,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../api/config';
import { Parcel, User } from '../types';
import { showAlert } from '../utils/alert';
import { ImageViewerModal } from './ImageViewerModal';

interface ProofModalProps {
  visible: boolean;
  parcel: Parcel | null;
  currentUser: User;
  onClose: () => void;
  onRated?: () => void;
}

function computeSignatureViewBox(svgPathData: string): string {
  const regex = /[ML]\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
  const xs: number[] = [];
  const ys: number[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(svgPathData)) !== null) {
    xs.push(Number(match[1]));
    ys.push(Number(match[2]));
  }

  if (xs.length === 0 || ys.length === 0) {
    return '0 0 320 180';
  }

  const pad = 16;
  const minX = Math.min(...xs) - pad;
  const maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad;
  const maxY = Math.max(...ys) + pad;

  const width = Math.max(maxX - minX, 120);
  const height = Math.max(maxY - minY, 80);

  return `${minX} ${minY} ${width} ${height}`;
}

function isRealImageUri(uri?: string | null): uri is string {
  return !!uri && (uri.startsWith('data:image') || uri.startsWith('http'));
}

function formatPriorityLabel(priority?: string): { label: string; color: string; bg: string } {
  if (priority === 'URGENT') {
    return { label: '🔴 ด่วนมาก', color: '#B91C1C', bg: '#FEF2F2' };
  }
  if (priority === 'FRAGILE') {
    return { label: '⚠️ แตกหักง่าย', color: '#B45309', bg: '#FFFBEB' };
  }
  return { label: '📦 ทั่วไป', color: '#1D4ED8', bg: '#EFF6FF' };
}

function formatTimeTh(iso?: string | null): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('th-TH');
  } catch {
    return iso;
  }
}

export const ProofModal: React.FC<ProofModalProps> = ({
  visible,
  parcel,
  currentUser,
  onClose,
  onRated,
}) => {
  const [selectedStars, setSelectedStars] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [viewerImage, setViewerImage] = useState<{
    uri: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    setViewerImage(null);
    if (visible) {
      setSelectedStars(5);
      setFeedbackText('');
    }
  }, [visible, parcel?.id]);

  if (!parcel) return null;

  const isDelivered = parcel.status === 'DELIVERED';
  const isSignature = parcel.deliveryType === 'SIGNATURE' || !!parcel.signaturePhoto;
  const signatureSvgPaths = parcel.signaturePhoto?.includes('M ')
    ? parcel.signaturePhoto.split(/(?=M )/)
    : [];
  const viewBox = parcel.signaturePhoto
    ? computeSignatureViewBox(parcel.signaturePhoto)
    : '0 0 320 180';

  const priorityInfo = formatPriorityLabel(parcel.priority);
  const canCustomerRate =
    isDelivered &&
    !parcel.rating &&
    currentUser.role === 'RECIPIENT' &&
    parcel.recipientId === currentUser.id;

  const handleSubmitRating = async () => {
    try {
      setSubmittingRating(true);
      const res = await fetch(`${API_URL}/parcels/${parcel.id}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: currentUser.id,
          rating: selectedStars,
          feedback: feedbackText.trim() || null,
        }),
      });

      if (res.ok) {
        showAlert('ขอบคุณครับ!', `บันทึกคะแนน ${selectedStars} ดาวเรียบร้อยแล้ว`);
        onRated?.();
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('ไม่สามารถส่งคะแนนได้', err.error || 'เกิดข้อผิดพลาด');
      }
    } catch {
      showAlert('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => (viewerImage ? setViewerImage(null) : onClose())}
    >
      <View style={styles.modalOverlay}>
        <SafeAreaView edges={['bottom']} style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.titleRow}>
              <CheckCircle2
                size={22}
                color={isDelivered ? '#10B981' : '#2563EB'}
              />
              <Text style={styles.modalTitle}>
                {isDelivered
                  ? 'รายละเอียด & หลักฐานการส่งมอบ'
                  : 'รายละเอียด & เส้นทางพัสดุ'}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalBody}
            contentContainerStyle={styles.modalBodyContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Status Banner */}
            <View
              style={[
                styles.statusBanner,
                parcel.status === 'PENDING' && styles.bannerPending,
                parcel.status === 'IN_TRANSIT' && styles.bannerTransit,
              ]}
            >
              <Text
                style={[
                  styles.statusBannerText,
                  parcel.status === 'PENDING' && { color: '#92400E' },
                  parcel.status === 'IN_TRANSIT' && { color: '#075985' },
                ]}
              >
                {parcel.status === 'DELIVERED'
                  ? '✓ จัดส่งสำเร็จและมีหลักฐานยืนยัน'
                  : parcel.status === 'IN_TRANSIT'
                  ? '🚚 เจ้าหน้าที่กำลังนำส่งพัสดุไปยังปลายทาง'
                  : '⏳ พัสดุอยู่ในกองกลาง รอเจ้าหน้าที่รับนำส่ง'}
              </Text>
            </View>

            {/* Details Card */}
            <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>เลขพัสดุ:</Text>
                <Text style={styles.detailValueBold}>{parcel.trackingNo}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>ประเภท / ความด่วน:</Text>
                <View style={[styles.priorityPill, { backgroundColor: priorityInfo.bg }]}>
                  <Text style={[styles.priorityPillText, { color: priorityInfo.color }]}>
                    {priorityInfo.label}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.labelWithIcon}>
                  <UserIcon size={14} color="#64748B" />
                  <Text style={styles.detailLabel}>ผู้รับ:</Text>
                </View>
                <Text style={styles.detailValue}>{parcel.recipientName}</Text>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.labelWithIcon}>
                  <MapPin size={14} color="#64748B" />
                  <Text style={styles.detailLabel}>ปลายทาง:</Text>
                </View>
                <Text style={styles.detailValue}>{parcel.destination}</Text>
              </View>
              {parcel.staff && (
                <View style={styles.detailRow}>
                  <View style={styles.labelWithIcon}>
                    <Truck size={14} color="#64748B" />
                    <Text style={styles.detailLabel}>ผู้จัดส่ง:</Text>
                  </View>
                  <Text style={styles.detailValue}>{parcel.staff.name}</Text>
                </View>
              )}
              {parcel.note ? (
                <View style={styles.noteBox}>
                  <FileText size={14} color="#475569" />
                  <Text style={styles.noteText}>หมายเหตุ: {parcel.note}</Text>
                </View>
              ) : null}
            </View>

            {/* 3-Step Tracking Timeline */}
            <Text style={styles.sectionTitle}>เส้นทางสถานะ (Tracking Timeline)</Text>
            <View style={styles.timelineCard}>
              <View style={styles.timelineStep}>
                <View style={[styles.stepDot, styles.stepDotActive]} />
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>1. รับพัสดุเข้าคลัง</Text>
                  <View style={styles.stepTimeRow}>
                    <Calendar size={11} color="#64748B" />
                    <Text style={styles.stepTime}>{formatTimeTh(parcel.createdAt)}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.timelineLine} />

              <View style={styles.timelineStep}>
                <View
                  style={[
                    styles.stepDot,
                    (parcel.pickedUpAt || parcel.status !== 'PENDING') &&
                      styles.stepDotActive,
                  ]}
                />
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>
                    2. เริ่มนำส่ง {parcel.staff ? `(${parcel.staff.name})` : ''}
                  </Text>
                  <View style={styles.stepTimeRow}>
                    <Clock size={11} color="#64748B" />
                    <Text style={styles.stepTime}>
                      {parcel.pickedUpAt ? formatTimeTh(parcel.pickedUpAt) : 'รอดำเนินการ'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.timelineLine} />

              <View style={styles.timelineStep}>
                <View
                  style={[
                    styles.stepDot,
                    isDelivered && styles.stepDotDelivered,
                  ]}
                />
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>3. ส่งมอบสำเร็จ</Text>
                  <View style={styles.stepTimeRow}>
                    <CheckCircle2 size={11} color="#64748B" />
                    <Text style={styles.stepTime}>
                      {parcel.deliveredAt ? formatTimeTh(parcel.deliveredAt) : 'รอดำเนินการ'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Box Intake Photo */}
            {isRealImageUri(parcel.parcelPhoto) && (
              <View style={styles.mediaSection}>
                <Text style={styles.sectionTitle}>ภาพถ่ายหน้ากล่องตอนรับเข้า</Text>
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.realImageCard}
                  onPress={() =>
                    setViewerImage({
                      uri: parcel.parcelPhoto!,
                      title: `ภาพถ่ายหน้ากล่อง • ${parcel.trackingNo}`,
                    })
                  }
                >
                  <Image
                    source={{ uri: parcel.parcelPhoto }}
                    style={styles.realImage}
                  />
                  <View style={styles.zoomHintBadge}>
                    <Eye size={13} color="#FFFFFF" />
                    <Text style={styles.zoomHintText}>แตะดูรูปเต็ม</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* Delivery Proof Section */}
            {isDelivered && (
              <View style={styles.mediaSection}>
                <Text style={styles.sectionTitle}>
                  {isSignature
                    ? 'ลายมือชื่อดิจิทัลสดของผู้รับ'
                    : 'ภาพถ่ายหลักฐานจุดวางของ'}
                </Text>

                {isSignature ? (
                  <View style={styles.signatureDisplayCard}>
                    <View style={styles.signatureBadge}>
                      <PenTool size={14} color="#2563EB" />
                      <Text style={styles.signatureBadgeText}>
                        Digital Signature Verified
                      </Text>
                    </View>

                    <View style={styles.svgContainer}>
                      {signatureSvgPaths.length > 0 ? (
                        <Svg
                          width="100%"
                          height="100%"
                          viewBox={viewBox}
                          preserveAspectRatio="xMidYMid meet"
                        >
                          {signatureSvgPaths.map((p, idx) => (
                            <Path
                              key={idx}
                              d={p.trim()}
                              stroke="#0F172A"
                              strokeWidth={3.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              fill="none"
                            />
                          ))}
                        </Svg>
                      ) : (
                        <View style={styles.signatureFallback}>
                          <Text style={styles.signatureFallbackText}>
                            ✍️ บันทึกลายมือชื่อยืนยันการรับเรียบร้อย
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.signeeName}>
                      ลงชื่อโดย: {parcel.recipientName}
                    </Text>
                  </View>
                ) : isRealImageUri(parcel.proofPhoto) ? (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.realImageCard}
                    onPress={() =>
                      setViewerImage({
                        uri: parcel.proofPhoto!,
                        title: `หลักฐานจุดวางของ • ${parcel.trackingNo}`,
                      })
                    }
                  >
                    <Image
                      source={{ uri: parcel.proofPhoto }}
                      style={styles.realImage}
                    />
                    <View style={styles.zoomHintBadge}>
                      <Eye size={13} color="#FFFFFF" />
                      <Text style={styles.zoomHintText}>แตะดูรูปเต็ม</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.photoDropCard}>
                    <Camera size={36} color="#64748B" />
                    <Text style={styles.photoDropTitle}>
                      บันทึกภาพถ่ายจุดวางพัสดุหน้าห้อง
                    </Text>
                    <Text style={styles.photoDropSub}>
                      หลักฐานอ้างอิง: {parcel.proofPhoto || 'proof-photo.jpg'}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Rating Display or Form */}
            {isDelivered && parcel.rating ? (
              <View style={styles.ratingDisplayCard}>
                <Text style={styles.ratingCardTitle}>คะแนนความพึงพอใจจากผู้รับ</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={22}
                      color={star <= (parcel.rating || 0) ? '#F59E0B' : '#CBD5E1'}
                      fill={star <= (parcel.rating || 0) ? '#F59E0B' : 'none'}
                    />
                  ))}
                  <Text style={styles.ratingScoreText}>{parcel.rating}/5 ดาว</Text>
                </View>
                {parcel.feedback ? (
                  <Text style={styles.feedbackQuote}>"{parcel.feedback}"</Text>
                ) : null}
              </View>
            ) : canCustomerRate ? (
              <View style={styles.rateFormCard}>
                <Text style={styles.ratingCardTitle}>ให้คะแนนการบริการจัดส่ง</Text>
                <Text style={styles.rateSubtitle}>
                  แตะเลือกดาว 1–5 ดวงเพื่อประเมินความพึงพอใจ
                </Text>
                <View style={styles.starsPickerRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setSelectedStars(star)}
                      style={styles.starBtn}
                    >
                      <Star
                        size={30}
                        color={star <= selectedStars ? '#F59E0B' : '#CBD5E1'}
                        fill={star <= selectedStars ? '#F59E0B' : 'none'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.feedbackInput}
                  placeholder="เขียนคำชมหรือข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)..."
                  placeholderTextColor="#94A3B8"
                  value={feedbackText}
                  onChangeText={setFeedbackText}
                />
                <TouchableOpacity
                  style={[
                    styles.submitRatingBtn,
                    submittingRating && { backgroundColor: '#94A3B8' },
                  ]}
                  onPress={handleSubmitRating}
                  disabled={submittingRating}
                >
                  {submittingRating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitRatingBtnText}>
                      ส่งคะแนนประเมิน ({selectedStars} ดาว)
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>ปิดหน้าต่าง</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </View>

      <ImageViewerModal
        visible={!!viewerImage}
        imageUri={viewerImage?.uri || null}
        title={viewerImage?.title}
        onClose={() => setViewerImage(null)}
        useModal={false}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 16,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  modalBody: {
    flexShrink: 1,
  },
  modalBodyContent: {
    padding: 20,
    paddingBottom: 24,
  },
  statusBanner: {
    backgroundColor: '#ECFDF5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 16,
    alignItems: 'center',
  },
  bannerPending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  bannerTransit: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  statusBannerText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  detailValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  detailValueBold: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '700',
  },
  priorityPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  priorityPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  noteText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  timelineCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 18,
  },
  timelineStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#CBD5E1',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  stepDotActive: {
    backgroundColor: '#2563EB',
  },
  stepDotDelivered: {
    backgroundColor: '#10B981',
  },
  timelineLine: {
    width: 2,
    height: 16,
    backgroundColor: '#CBD5E1',
    marginLeft: 6,
    marginVertical: 2,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  stepTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  stepTime: {
    fontSize: 11,
    color: '#64748B',
  },
  mediaSection: {
    marginBottom: 18,
  },
  realImageCard: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#0F172A',
  },
  realImage: {
    width: '100%',
    height: 210,
    resizeMode: 'cover',
  },
  zoomHintBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  zoomHintText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  signatureDisplayCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  signatureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  signatureBadgeText: {
    fontSize: 11,
    color: '#1D4ED8',
    fontWeight: '600',
  },
  svgContainer: {
    width: '100%',
    height: 140,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signatureFallback: {
    padding: 20,
    alignItems: 'center',
  },
  signatureFallbackText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  signeeName: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 10,
    fontStyle: 'italic',
  },
  photoDropCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  photoDropTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  photoDropSub: {
    fontSize: 11,
    color: '#94A3B8',
  },
  ratingDisplayCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  ratingCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingScoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B45309',
    marginLeft: 6,
  },
  feedbackQuote: {
    fontSize: 13,
    color: '#475569',
    fontStyle: 'italic',
  },
  rateFormCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 10,
  },
  rateSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  starsPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  starBtn: {
    padding: 4,
  },
  feedbackInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: '#0F172A',
  },
  submitRatingBtn: {
    backgroundColor: '#F59E0B',
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitRatingBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  doneBtn: {
    backgroundColor: '#0F172A',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
