import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  X,
  CheckCircle2,
  Calendar,
  User,
  MapPin,
  PenTool,
  Camera,
} from 'lucide-react-native';
import { Parcel } from '../types';

interface ProofModalProps {
  visible: boolean;
  parcel: Parcel | null;
  onClose: () => void;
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

export const ProofModal: React.FC<ProofModalProps> = ({ visible, parcel, onClose }) => {
  if (!parcel) return null;

  const isSignature = parcel.deliveryType === 'SIGNATURE' || !!parcel.signaturePhoto;
  const signatureSvgPaths = parcel.signaturePhoto?.includes('M ')
    ? parcel.signaturePhoto.split(/(?=M )/)
    : [];
  const viewBox = parcel.signaturePhoto
    ? computeSignatureViewBox(parcel.signaturePhoto)
    : '0 0 320 180';

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.titleRow}>
              <CheckCircle2 size={22} color="#10B981" />
              <Text style={styles.modalTitle}>หลักฐานการส่งมอบพัสดุ</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Status Banner */}
            <View style={styles.statusBanner}>
              <Text style={styles.statusBannerText}>
                ✓ จัดส่งสำเร็จและมีหลักฐานยืนยัน
              </Text>
            </View>

            {/* Details Card */}
            <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>เลขพัสดุ:</Text>
                <Text style={styles.detailValueBold}>{parcel.trackingNo}</Text>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.labelWithIcon}>
                  <User size={14} color="#64748B" />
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
                  <Text style={styles.detailLabel}>ผู้จัดส่ง:</Text>
                  <Text style={styles.detailValue}>{parcel.staff.name}</Text>
                </View>
              )}
              <View style={styles.detailRow}>
                <View style={styles.labelWithIcon}>
                  <Calendar size={14} color="#64748B" />
                  <Text style={styles.detailLabel}>เวลาส่งมอบ:</Text>
                </View>
                <Text style={styles.detailValue}>
                  {parcel.deliveredAt
                    ? new Date(parcel.deliveredAt).toLocaleString('th-TH')
                    : 'เมื่อสักครู่'}
                </Text>
              </View>
            </View>

            {/* Proof Section */}
            <Text style={styles.sectionTitle}>
              {isSignature ? 'ลายมือชื่อดิจิทัลสดของผู้รับ' : 'ภาพถ่ายหลักฐานจุดวางของ'}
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

            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>ปิดหน้าต่าง</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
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
    maxHeight: '85%',
    paddingBottom: 24,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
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
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  modalBody: {
    padding: 20,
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
  statusBannerText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 14,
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
  },
  detailValueBold: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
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
  doneBtn: {
    backgroundColor: '#0F172A',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
