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
  Image,
} from 'react-native';
import {
  X,
  QrCode,
  PlusCircle,
  Edit3,
  Building,
  UserCheck,
  CheckCircle2,
  Camera,
  Image as ImageIcon,
  Trash2,
  Sparkles,
  FileText,
  Eye,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../api/config';
import { Parcel, ParcelPriority, User } from '../types';
import { showAlert } from '../utils/alert';
import { capturePhotoAsDataUrl } from '../utils/camera';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { ImageViewerModal } from './ImageViewerModal';

interface NewParcelModalProps {
  visible: boolean;
  editingParcel?: Parcel | null;
  onClose: () => void;
  onSuccess: (parcel: Parcel) => void;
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

const PRIORITY_OPTIONS: Array<{
  value: ParcelPriority;
  label: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
}> = [
  {
    value: 'NORMAL',
    label: '📦 ทั่วไป',
    activeBg: '#EFF6FF',
    activeBorder: '#2563EB',
    activeText: '#1D4ED8',
  },
  {
    value: 'URGENT',
    label: '🔴 ด่วนมาก',
    activeBg: '#FEF2F2',
    activeBorder: '#DC2626',
    activeText: '#B91C1C',
  },
  {
    value: 'FRAGILE',
    label: '⚠️ แตกหักง่าย',
    activeBg: '#FFFBEB',
    activeBorder: '#D97706',
    activeText: '#B45309',
  },
];

export const NewParcelModal: React.FC<NewParcelModalProps> = ({
  visible,
  editingParcel,
  onClose,
  onSuccess,
}) => {
  const isEditing = !!editingParcel;

  const [trackingNo, setTrackingNo] = useState('');
  const [recipients, setRecipients] = useState<User[]>(FALLBACK_RECIPIENTS);
  const [selectedRecipient, setSelectedRecipient] = useState<User | null>(null);
  const [destination, setDestination] = useState('');
  const [priority, setPriority] = useState<ParcelPriority>('NORMAL');
  const [note, setNote] = useState('');
  const [parcelPhoto, setParcelPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [photoViewerVisible, setPhotoViewerVisible] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPhotoViewerVisible(false);
      return;
    }
    setPhotoViewerVisible(false);

    if (editingParcel) {
      setTrackingNo(editingParcel.trackingNo);
      setDestination(editingParcel.destination);
      setPriority(editingParcel.priority || 'NORMAL');
      setNote(editingParcel.note || '');
      setParcelPhoto(editingParcel.parcelPhoto || null);
    } else {
      setTrackingNo('');
      setSelectedRecipient(null);
      setDestination('');
      setPriority('NORMAL');
      setNote('');
      setParcelPhoto(null);
    }

    fetch(`${API_URL}/users?role=RECIPIENT`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: User[] | null) => {
        if (Array.isArray(data) && data.length > 0) {
          setRecipients(data);
          if (editingParcel) {
            const matched =
              data.find((u) => u.id === editingParcel.recipientId) ||
              editingParcel.recipient ||
              null;
            setSelectedRecipient(matched);
          }
        }
      })
      .catch(() => {
        if (editingParcel) {
          const matched =
            FALLBACK_RECIPIENTS.find((u) => u.id === editingParcel.recipientId) ||
            editingParcel.recipient ||
            null;
          setSelectedRecipient(matched);
        }
      });
  }, [visible, editingParcel]);

  const handleQuickRandomTracking = () => {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    setTrackingNo(`SD-TH-${randomSuffix}`);
  };

  const handleSelectRecipient = (user: User) => {
    setSelectedRecipient(user);
    setDestination(user.department);
  };

  const handlePickParcelPhoto = async (source: 'camera' | 'library') => {
    const dataUrl = await capturePhotoAsDataUrl(source);
    if (dataUrl) {
      setParcelPhoto(dataUrl);
    }
  };

  const handleSubmit = async () => {
    if (!trackingNo.trim()) {
      showAlert('แจ้งเตือน', 'กรุณากรอกหรือสแกนเลขพัสดุ (Tracking Number)');
      return;
    }
    if (!selectedRecipient && !isEditing) {
      showAlert('แจ้งเตือน', 'กรุณาเลือกลูกค้า / ผู้รับพัสดุจากรายการ');
      return;
    }
    if (!destination.trim()) {
      showAlert('แจ้งเตือน', 'กรุณาระบุปลายทาง / ห้อง / แผนก');
      return;
    }

    try {
      setLoading(true);
      const url = isEditing
        ? `${API_URL}/parcels/${editingParcel!.id}`
        : `${API_URL}/parcels`;
      const method = isEditing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNo: trackingNo.trim(),
          recipientId: selectedRecipient?.id || editingParcel?.recipientId || null,
          recipientName:
            selectedRecipient?.name || editingParcel?.recipientName || '',
          destination: destination.trim(),
          priority,
          note: note.trim() || null,
          parcelPhoto: parcelPhoto || null,
        }),
      });

      if (res.ok) {
        const saved: Parcel = await res.json();
        showAlert(
          'สำเร็จ',
          isEditing
            ? 'แก้ไขรายละเอียดพัสดุเรียบร้อยแล้ว'
            : `รับพัสดุเข้ากองกลางแล้ว\nจะแสดงในบัญชีของ ${saved.recipientName} ทันที`
        );
        onSuccess(saved);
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
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() =>
        photoViewerVisible ? setPhotoViewerVisible(false) : onClose()
      }
    >
      <View style={styles.modalOverlay}>
        <SafeAreaView edges={['bottom']} style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.titleRow}>
              {isEditing ? (
                <Edit3 size={22} color="#0284C7" />
              ) : (
                <PlusCircle size={22} color="#2563EB" />
              )}
              <Text style={styles.modalTitle}>
                {isEditing ? 'แก้ไขรายละเอียดพัสดุ' : 'รับพัสดุใหม่เข้ากองกลาง'}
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
            {/* Tracking Field + Real Camera Scanner + Quick Random */}
            <Text style={styles.label}>เลขพัสดุ / Tracking Number *</Text>
            <View style={styles.trackingInputRow}>
              <TextInput
                style={styles.trackingInput}
                placeholder="เช่น SD-TH-123456"
                placeholderTextColor="#94A3B8"
                value={trackingNo}
                onChangeText={setTrackingNo}
              />
              <TouchableOpacity
                style={styles.scanBtn}
                onPress={() => setScannerVisible(true)}
              >
                <QrCode size={18} color="#FFFFFF" />
                <Text style={styles.scanBtnText}>สแกนกล้อง</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.randomBtn}
                onPress={handleQuickRandomTracking}
              >
                <Sparkles size={16} color="#1D4ED8" />
              </TouchableOpacity>
            </View>

            {/* Real Box Intake Photo */}
            <Text style={styles.label}>ภาพถ่ายหน้ากล่องพัสดุ (ไม่บังคับ)</Text>
            {parcelPhoto ? (
              <View style={styles.photoPreviewBox}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.photoPreviewTap}
                  onPress={() => setPhotoViewerVisible(true)}
                >
                  <Image source={{ uri: parcelPhoto }} style={styles.photoPreview} />
                  <View style={styles.zoomHintBadge}>
                    <Eye size={13} color="#FFFFFF" />
                    <Text style={styles.zoomHintText}>แตะดูรูปเต็ม</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setParcelPhoto(null)}
                >
                  <Trash2 size={15} color="#DC2626" />
                  <Text style={styles.removePhotoText}>ลบรูปภาพ</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoActionsRow}>
                <TouchableOpacity
                  style={styles.photoBtn}
                  onPress={() => handlePickParcelPhoto('camera')}
                >
                  <Camera size={16} color="#2563EB" />
                  <Text style={styles.photoBtnText}>ถ่ายรูปกล่องจริง</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.photoBtn}
                  onPress={() => handlePickParcelPhoto('library')}
                >
                  <ImageIcon size={16} color="#0284C7" />
                  <Text style={styles.photoBtnText}>เลือกรูป</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Priority Picker */}
            <Text style={styles.label}>ระดับความด่วน / ประเภทพัสดุ</Text>
            <View style={styles.priorityRow}>
              {PRIORITY_OPTIONS.map((opt) => {
                const isActive = priority === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.priorityChip,
                      isActive && {
                        backgroundColor: opt.activeBg,
                        borderColor: opt.activeBorder,
                      },
                    ]}
                    onPress={() => setPriority(opt.value)}
                  >
                    <Text
                      style={[
                        styles.priorityText,
                        isActive && { color: opt.activeText, fontWeight: '700' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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

            {/* Note */}
            <Text style={styles.label}>หมายเหตุเพิ่มเติม</Text>
            <View style={styles.inputWithIcon}>
              <FileText size={18} color="#64748B" />
              <TextInput
                style={styles.textInput}
                placeholder="เช่น กล่องใหญ่ วางหน้าห้องได้ถ้าไม่อยู่"
                placeholderTextColor="#94A3B8"
                value={note}
                onChangeText={setNote}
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
                <Text style={styles.submitBtnText}>
                  {isEditing ? 'บันทึกการแก้ไข' : 'บันทึกรับพัสดุเข้ากองกลาง'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </View>

      {/* Real Barcode / QR Scanner Modal */}
      <BarcodeScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanned={(code) => {
          setTrackingNo(code);
          showAlert('สแกนสำเร็จ', `อ่านรหัสพัสดุ: ${code}`);
        }}
      />

      <ImageViewerModal
        visible={photoViewerVisible && !!parcelPhoto}
        imageUri={parcelPhoto}
        title="ภาพถ่ายหน้ากล่องพัสดุ"
        onClose={() => setPhotoViewerVisible(false)}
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
    maxHeight: '92%',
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
    flexShrink: 1,
  },
  modalBodyContent: {
    padding: 20,
    paddingBottom: 24,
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
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  scanBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  randomBtn: {
    width: 48,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 11,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  photoPreviewBox: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  photoPreviewTap: {
    position: 'relative',
  },
  photoPreview: {
    width: '100%',
    height: 150,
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
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
  },
  removePhotoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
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
