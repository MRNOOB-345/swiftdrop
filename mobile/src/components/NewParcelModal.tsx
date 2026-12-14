import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { X, QrCode, PlusCircle, Building, UserCheck } from 'lucide-react-native';
import { API_URL } from '../api/config';
import { Parcel, User } from '../types';
import { showAlert } from '../utils/alert';

interface NewParcelModalProps {
  visible: boolean;
  currentUser: User;
  onClose: () => void;
  onSuccess: (newParcel: Parcel) => void;
}

const SAMPLE_DESTINATIONS = [
  { name: 'อ.วิภาดา ศรีสุข', room: 'แผนกการบัญชี (ห้อง 402)' },
  { name: 'นายเกรียงไกร มั่นคง', room: 'แผนกช่างยนต์ (โรงฝึกงาน 1)' },
  { name: 'ผอ. สมศักดิ์ เจริญดี', room: 'ห้องผู้อำนวยการ (ชั้น 3 อาคารอำนวยการ)' },
  { name: 'ฝ่ายทะเบียนและวัดผล', room: 'อาคาร 1 ชั้น 1' },
];

export const NewParcelModal: React.FC<NewParcelModalProps> = ({
  visible,
  currentUser,
  onClose,
  onSuccess,
}) => {
  const [trackingNo, setTrackingNo] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);

  const handleScanBarcode = () => {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const mockTracking = `SD-TH-${randomSuffix}`;
    setTrackingNo(mockTracking);
    showAlert('สแกนสำเร็จ', `อ่านค่าบาร์โค้ดพัสดุ: ${mockTracking}`);
  };

  const handleSelectSample = (sample: { name: string; room: string }) => {
    setRecipientName(sample.name);
    setDestination(sample.room);
  };

  const handleSubmit = async () => {
    if (!trackingNo.trim() || !recipientName.trim() || !destination.trim()) {
      showAlert('แจ้งเตือน', 'กรุณากรอกเลขพัสดุ ชื่อผู้รับ และปลายทางให้ครบถ้วน');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNo: trackingNo.trim(),
          recipientName: recipientName.trim(),
          destination: destination.trim(),
          staffId: currentUser.id,
        }),
      });

      if (res.ok) {
        const created = await res.json();
        showAlert('สำเร็จ', 'บันทึกรับพัสดุเข้าระบบเรียบร้อยแล้ว');
        onSuccess(created);
        onClose();
        setTrackingNo('');
        setRecipientName('');
        setDestination('');
      } else {
        const err = await res.json();
        showAlert('ข้อผิดพลาด', err.error || 'ไม่สามารถบันทึกพัสดุได้');
      }
    } catch (e) {
      console.error(e);
      showAlert('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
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
            <View style={styles.titleRow}>
              <PlusCircle size={22} color="#2563EB" />
              <Text style={styles.modalTitle}>รับพัสดุใหม่เข้าระบบ</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Tracking Field + Scan Button */}
            <Text style={styles.label}>เลขพัสดุ / Tracking Number *</Text>
            <View style={styles.trackingInputRow}>
              <TextInput
                style={styles.trackingInput}
                placeholder="เช่น SD-TH-123456"
                placeholderTextColor="#94A3B8"
                value={trackingNo}
                onChangeText={setTrackingNo}
              />
              <TouchableOpacity style={styles.scanBtn} onPress={handleScanBarcode}>
                <QrCode size={18} color="#FFFFFF" />
                <Text style={styles.scanBtnText}>สแกนกล้อง</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Presets */}
            <Text style={styles.sectionHeading}>
              เลือกปลายทางด่วน (Quick Presets):
            </Text>
            <View style={styles.presetsList}>
              {SAMPLE_DESTINATIONS.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.presetChip}
                  onPress={() => handleSelectSample(item)}
                >
                  <Text style={styles.presetChipText}>{item.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Recipient Name */}
            <Text style={styles.label}>ชื่อผู้รับ *</Text>
            <View style={styles.inputWithIcon}>
              <UserCheck size={18} color="#64748B" />
              <TextInput
                style={styles.textInput}
                placeholder="ชื่อ-นามสกุล หรือตำแหน่ง"
                placeholderTextColor="#94A3B8"
                value={recipientName}
                onChangeText={setRecipientName}
              />
            </View>

            {/* Destination / Room */}
            <Text style={styles.label}>ปลายทาง / เลขห้อง / แผนก *</Text>
            <View style={styles.inputWithIcon}>
              <Building size={18} color="#64748B" />
              <TextInput
                style={styles.textInput}
                placeholder="เช่น แผนกการเงิน ห้อง 402"
                placeholderTextColor="#94A3B8"
                value={destination}
                onChangeText={setDestination}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>บันทึกรับพัสดุเข้าคลัง</Text>
              )}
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
    marginTop: 12,
  },
  trackingInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  trackingInput: {
    flex: 1,
    height: 48,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    fontSize: 14,
    color: '#0F172A',
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0284C7',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  scanBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 14,
    marginBottom: 8,
    fontWeight: '600',
  },
  presetsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  presetChipText: {
    fontSize: 12,
    color: '#1D4ED8',
    fontWeight: '500',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 48,
    gap: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  submitBtn: {
    backgroundColor: '#2563EB',
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  submitBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
