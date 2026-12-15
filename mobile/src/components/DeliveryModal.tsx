import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { X, CheckCircle2, PenTool, Camera, PackageCheck } from 'lucide-react-native';
import { SignaturePad } from './SignaturePad';
import { API_URL } from '../api/config';
import { Parcel, DeliveryType, User } from '../types';
import { showAlert } from '../utils/alert';

interface DeliveryModalProps {
  visible: boolean;
  parcel: Parcel | null;
  currentUser: User;
  onClose: () => void;
  onSuccess: (updatedParcel: Parcel) => void;
}

export const DeliveryModal: React.FC<DeliveryModalProps> = ({
  visible,
  parcel,
  currentUser,
  onClose,
  onSuccess,
}) => {
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('SIGNATURE');
  const [loading, setLoading] = useState(false);
  const [proofPhotoCaptured, setProofPhotoCaptured] = useState(false);

  useEffect(() => {
    if (visible) {
      setDeliveryType('SIGNATURE');
      setProofPhotoCaptured(false);
    }
  }, [visible, parcel?.id]);

  if (!parcel) return null;

  const handleSaveSignature = async (svgPathData: string) => {
    try {
      setLoading(true);

      const deliverRes = await fetch(`${API_URL}/parcels/${parcel.id}/deliver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryType: 'SIGNATURE',
          signaturePhoto: svgPathData,
          staffId: currentUser.id,
        }),
      });

      if (deliverRes.ok) {
        const updated = await deliverRes.json();
        showAlert('สำเร็จ', 'บันทึกลายเซ็นและส่งมอบพัสดุเรียบร้อยแล้ว!');
        onSuccess(updated);
        onClose();
      } else {
        const err = await deliverRes.json().catch(() => ({}));
        showAlert('ผิดพลาด', err.error || 'ไม่สามารถปิดงานส่งมอบได้');
      }
    } catch (e) {
      console.error(e);
      showAlert('ข้อผิดพลาด', 'เกิดปัญหาในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPhotoDrop = async () => {
    try {
      setLoading(true);
      const mockPhotoUrl = `/uploads/proof-drop-${parcel.trackingNo}.jpg`;

      const deliverRes = await fetch(`${API_URL}/parcels/${parcel.id}/deliver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryType: 'PHOTO_DROP',
          proofPhoto: mockPhotoUrl,
          staffId: currentUser.id,
        }),
      });

      if (deliverRes.ok) {
        const updated = await deliverRes.json();
        showAlert('สำเร็จ', 'บันทึกภาพถ่ายหลักฐานการวางของเรียบร้อยแล้ว!');
        onSuccess(updated);
        onClose();
      } else {
        const err = await deliverRes.json().catch(() => ({}));
        showAlert('ผิดพลาด', err.error || 'ไม่สามารถบันทึกข้อมูลได้');
      }
    } catch (e) {
      console.error(e);
      showAlert('ข้อผิดพลาด', 'เกิดปัญหาในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerInfo}>
              <View style={styles.titleRow}>
                <PackageCheck size={22} color="#10B981" />
                <Text style={styles.modalTitle}>บันทึกส่งมอบพัสดุ</Text>
              </View>
              <Text style={styles.modalSubtitle}>
                {parcel.trackingNo} • {parcel.recipientName} ({parcel.destination})
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Mode Selector Tabs */}
            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[
                  styles.typeTab,
                  deliveryType === 'SIGNATURE' && styles.typeTabActive,
                ]}
                onPress={() => setDeliveryType('SIGNATURE')}
              >
                <PenTool
                  size={16}
                  color={deliveryType === 'SIGNATURE' ? '#2563EB' : '#64748B'}
                />
                <Text
                  style={[
                    styles.typeTabText,
                    deliveryType === 'SIGNATURE' && styles.typeTabTextActive,
                  ]}
                >
                  ผู้รับเซ็นชื่อสด
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeTab,
                  deliveryType === 'PHOTO_DROP' && styles.typeTabActive,
                ]}
                onPress={() => setDeliveryType('PHOTO_DROP')}
              >
                <Camera
                  size={16}
                  color={deliveryType === 'PHOTO_DROP' ? '#2563EB' : '#64748B'}
                />
                <Text
                  style={[
                    styles.typeTabText,
                    deliveryType === 'PHOTO_DROP' && styles.typeTabTextActive,
                  ]}
                >
                  วางของหน้าห้อง (ภาพถ่าย)
                </Text>
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={styles.loadingText}>กำลังบันทึกข้อมูลหลักฐาน...</Text>
              </View>
            ) : deliveryType === 'SIGNATURE' ? (
              <View style={styles.sectionContainer}>
                <SignaturePad onSave={handleSaveSignature} onCancel={onClose} />
              </View>
            ) : (
              <View style={styles.photoDropContainer}>
                <View style={styles.photoPlaceholder}>
                  <Camera size={48} color="#94A3B8" />
                  <Text style={styles.photoGuideTitle}>ถ่ายภาพจุดวางพัสดุหน้าห้อง</Text>
                  <Text style={styles.photoGuideSubtitle}>
                    (กรณีผู้รับไม่อยู่โต๊ะ หรืออนุญาตให้ฝากวางไว้)
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.captureBtn}
                  onPress={() => setProofPhotoCaptured(true)}
                >
                  <Camera size={18} color="#FFFFFF" />
                  <Text style={styles.captureBtnText}>
                    {proofPhotoCaptured
                      ? '✓ ถ่ายภาพสำเร็จแล้ว (กดถ่ายใหม่)'
                      : 'กดชัตเตอร์ถ่ายภาพหลักฐาน'}
                  </Text>
                </TouchableOpacity>

                {proofPhotoCaptured && (
                  <TouchableOpacity
                    style={styles.confirmPhotoBtn}
                    onPress={handleConfirmPhotoDrop}
                  >
                    <CheckCircle2 size={18} color="#FFFFFF" />
                    <Text style={styles.confirmPhotoBtnText}>ยืนยันการวางส่งมอบ</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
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
    maxHeight: '90%',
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
  headerInfo: {
    flex: 1,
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
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  modalBody: {
    padding: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  typeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  typeTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  typeTabText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  typeTabTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  sectionContainer: {
    marginTop: 4,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
  },
  photoDropContainer: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 10,
  },
  photoPlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  photoGuideTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  photoGuideSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
  },
  captureBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  confirmPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#10B981',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
  },
  confirmPhotoBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
