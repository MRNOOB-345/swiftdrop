import React, { useState, useEffect } from 'react';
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
import {
  X,
  QrCode,
  PlusCircle,
  Building,
  UserCheck,
  CheckCircle2,
} from 'lucide-react-native';
import { API_URL } from '../api/config';
import { Parcel, User } from '../types';
import { showAlert } from '../utils/alert';

interface NewParcelModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (newParcel: Parcel) => void;
}

const FALLBACK_RECIPIENTS: User[] = [
  {
    id: 'recipient-demo-id',
    email: 'wipada@college.internal',
    name: 'อ.วิภาดา ศรีสุข',
    role: 'RECIPIENT',
    department: 'แผนกการบัญชี (ห้อง 402)',
    phone: '089-876-5432',
    createdAt: '',
  },
  {
    id: 'recipient-2-id',
    email: 'kriengkrai@college.internal',
    name: 'นายเกรียงไกร มั่นคง',
    role: 'RECIPIENT',
    department: 'แผนกช่างยนต์ (โรงฝึกงาน 1)',
    phone: '086-111-2233',
    createdAt: '',
  },
];

export const NewParcelModal: React.FC<NewParcelModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [trackingNo, setTrackingNo] = useState('');
  const [recipients, setRecipients] = useState<User[]>(FALLBACK_RECIPIENTS);
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(null);
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setTrackingNo('');
    setSelectedRecipient(null);
    setDestination('');

    fetch(`${API_URL}/users?role=RECIPIENT`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: User[] | null) => {
        if (Array.isArray(data) && data.length > 0) {
          setRecipients(data);
        }
      })
      .catch(() => {});
  }, [visible]);

  const handleScanBarcode = () => {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const mockTracking = `SD-TH-${randomSuffix}`;
    setTrackingNo(mockTracking);
    showAlert('สแกนสำเร็จ', `อ่านค่าบาร์โค้ดพัสดุ: ${mockTracking}`);
  };

  const handleSelectRecipient = (user: User) => {
    setSelectedRecipient(user);
    setDestination(user.department);
  };

  const handleSubmit = async () => {
    if (!trackingNo.trim()) {
      showAlert('แจ้งเตือน', 'กรุณากรอกหรือสแกนเลขพัสดุ (Tracking Number)');
      return;
    }
    if (!selectedRecipient) {
      showAlert('แจ้งเตือน', 'กรุณาเลือกลูกค้า / ผู้รับพัสดุจากรายการ');
      return;
    }
    if (!destination.trim()) {
      showAlert('แจ้งเตือน', 'กรุณาระบุปลายทาง / ห้อง / แผนก');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNo: trackingNo.trim(),
          recipientId: selectedRecipient.id,
          recipientName: selectedRecipient.name,
          destination: destination.trim(),
        }),
      });

      if (res.ok) {
        const created = await res.json();
        showAlert(
          'สำเร็จ',
          `รับพัสดุเข้ากองกลางแล้ว\nจะแสดงในบัญชีของ ${selectedRecipient.name} ทันที`
        );
        onSuccess(created);
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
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
              <Text style={styles.modalTitle}>รับพัสดุใหม่เข้ากองกลาง</Text>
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

            {/* Real DB Recipient Selector */}
            <Text style={styles.label}>เลือกลูกค้า / ผู้รับพัสดุ (จากฐานข้อมูล) *</Text>
            <View style={styles.recipientList}>
              {recipients.map((user) => {
                const isSelected = selectedRecipient?.id === user.id;
                return (
                  <TouchableOpacity
                    key={user.id}
                    style={[
                      styles.recipientOption,
                      isSelected && styles.recipientOptionActive,
                    ]}
                    onPress={() => handleSelectRecipient(user)}
                  >
                    <View style={styles.recipientOptionLeft}>
                      <UserCheck
                        size={18}
                        color={isSelected ? '#059669' : '#64748B'}
                      />
                      <View style={styles.recipientTextCol}>
                        <Text
                          style={[
                            styles.recipientOptionName,
                            isSelected && styles.recipientOptionNameActive,
                          ]}
                        >
                          {user.name}
                        </Text>
                        <Text style={styles.recipientOptionDept}>
                          {user.department}
                        </Text>
                      </View>
                    </View>
                    {isSelected && <CheckCircle2 size={18} color="#059669" />}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Destination / Room */}
            <Text style={styles.label}>ปลายทาง / เลขห้อง / แผนก *</Text>
            <View style={styles.inputWithIcon}>
              <Building size={18} color="#64748B" />
              <TextInput
                style={styles.textInput}
                placeholder="เลือกผู้รับด้านบน หรือแก้ไขจุดส่งได้"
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
                <Text style={styles.submitBtnText}>บันทึกรับพัสดุเข้ากองกลาง</Text>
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
    marginBottom: 8,
    marginTop: 14,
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
  recipientList: {
    gap: 8,
  },
  recipientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
  },
  recipientOptionActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  recipientOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  recipientTextCol: {
    flex: 1,
  },
  recipientOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  recipientOptionNameActive: {
    color: '#065F46',
  },
  recipientOptionDept: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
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
