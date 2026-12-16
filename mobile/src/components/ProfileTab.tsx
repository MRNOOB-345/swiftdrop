import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  User as UserIcon,
  Truck,
  Mail,
  Building,
  Phone,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react-native';
import { API_URL } from '../api/config';
import { DashboardStats, User } from '../types';
import { showAlert } from '../utils/alert';

interface ProfileTabProps {
  currentUser: User;
  stats: DashboardStats;
  onLogout: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  currentUser,
  stats,
  onLogout,
}) => {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const isStaff = currentUser.role === 'STAFF';
  const accentColor = isStaff ? '#2563EB' : '#059669';

  const handleChangePin = async () => {
    if (!/^\d{4}$/.test(currentPin.trim())) {
      showAlert('แจ้งเตือน', 'กรุณากรอกรหัส PIN เดิมเป็นตัวเลข 4 หลัก');
      return;
    }
    if (!/^\d{4}$/.test(newPin.trim())) {
      showAlert('แจ้งเตือน', 'รหัส PIN ใหม่ต้องเป็นตัวเลข 4 หลัก');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      showAlert('แจ้งเตือน', 'รหัส PIN ใหม่และยืนยันรหัส PIN ไม่ตรงกัน');
      return;
    }

    try {
      setSavingPin(true);
      const res = await fetch(`${API_URL}/users/${currentUser.id}/pin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPin: currentPin.trim(),
          newPin: newPin.trim(),
        }),
      });

      if (res.ok) {
        showAlert('สำเร็จ', 'เปลี่ยนรหัส PIN 4 หลักเรียบร้อยแล้ว');
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('ไม่สำเร็จ', err.error || 'ไม่สามารถเปลี่ยนรหัส PIN ได้');
      }
    } catch {
      showAlert('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* User Identity Card */}
      <View style={styles.profileCard}>
        <View style={[styles.avatarCircle, { backgroundColor: accentColor }]}>
          {isStaff ? (
            <Truck size={28} color="#FFFFFF" />
          ) : (
            <UserIcon size={28} color="#FFFFFF" />
          )}
        </View>
        <Text style={styles.userName}>{currentUser.name}</Text>
        <View
          style={[
            styles.roleBadge,
            { backgroundColor: isStaff ? '#EFF6FF' : '#ECFDF5' },
          ]}
        >
          <Text style={[styles.roleBadgeText, { color: accentColor }]}>
            {isStaff ? 'เจ้าหน้าที่จัดส่ง (STAFF)' : 'ลูกค้าผู้รับพัสดุ (RECIPIENT)'}
          </Text>
        </View>

        <View style={styles.infoList}>
          <View style={styles.infoItem}>
            <Mail size={16} color="#64748B" />
            <Text style={styles.infoValue}>{currentUser.email}</Text>
          </View>
          <View style={styles.infoItem}>
            <Building size={16} color="#64748B" />
            <Text style={styles.infoValue}>{currentUser.department}</Text>
          </View>
          {currentUser.phone ? (
            <View style={styles.infoItem}>
              <Phone size={16} color="#64748B" />
              <Text style={styles.infoValue}>{currentUser.phone}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Personal Stats Summary */}
      <View style={styles.statsCard}>
        <Text style={styles.cardTitle}>สรุปรายการในมุมมองของคุณ</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLbl}>ทั้งหมด</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#0284C7' }]}>
              {stats.inTransit}
            </Text>
            <Text style={styles.statLbl}>กำลังส่ง</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#10B981' }]}>
              {stats.delivered}
            </Text>
            <Text style={styles.statLbl}>ส่งสำเร็จ</Text>
          </View>
        </View>
      </View>

      {/* Change PIN Card */}
      <View style={styles.pinCard}>
        <View style={styles.pinHeader}>
          <ShieldCheck size={18} color="#2563EB" />
          <Text style={styles.cardTitle}>ความปลอดภัย: เปลี่ยนรหัส PIN 4 หลัก</Text>
        </View>

        <View style={styles.inputRow}>
          <Lock size={16} color="#64748B" />
          <TextInput
            style={styles.input}
            placeholder="รหัส PIN เดิม (ค่าเริ่มต้น: 1234)"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            value={currentPin}
            onChangeText={setCurrentPin}
          />
        </View>

        <View style={styles.inputRow}>
          <Lock size={16} color="#64748B" />
          <TextInput
            style={styles.input}
            placeholder="รหัส PIN ใหม่ 4 หลัก"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            value={newPin}
            onChangeText={setNewPin}
          />
        </View>

        <View style={styles.inputRow}>
          <Lock size={16} color="#64748B" />
          <TextInput
            style={styles.input}
            placeholder="ยืนยันรหัส PIN ใหม่"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            value={confirmPin}
            onChangeText={setConfirmPin}
          />
        </View>

        <TouchableOpacity
          style={[styles.savePinBtn, savingPin && { backgroundColor: '#94A3B8' }]}
          onPress={handleChangePin}
          disabled={savingPin}
        >
          {savingPin ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.savePinBtnText}>บันทึกรหัส PIN ใหม่</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutFullBtn} onPress={onLogout}>
        <LogOut size={18} color="#DC2626" />
        <Text style={styles.logoutFullBtnText}>ออกจากระบบ / สลับบัญชี</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  roleBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 6,
    marginBottom: 14,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  infoList: {
    width: '100%',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoValue: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    gap: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLbl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  pinCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    gap: 10,
  },
  pinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  savePinBtn: {
    backgroundColor: '#2563EB',
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  savePinBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  logoutFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    height: 48,
    borderRadius: 14,
  },
  logoutFullBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
});
