import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import {
  Package,
  Mail,
  LogIn,
  Truck,
  User as UserIcon,
  RefreshCw,
} from 'lucide-react-native';
import { API_URL } from '../api/config';
import { User } from '../types';
import { showAlert } from '../utils/alert';

interface LoginScreenProps {
  onLogin: (user: User) => void;
}

const FALLBACK_DEMO_USERS: User[] = [
  {
    id: 'staff-demo-id',
    email: 'staff@swiftdrop.internal',
    name: 'สมชาย จัดส่งไว',
    role: 'STAFF',
    department: 'ศูนย์กระจายพัสดุ อาคาร 1',
    phone: '081-234-5678',
    createdAt: '',
  },
  {
    id: 'staff-2-id',
    email: 'staff2@swiftdrop.internal',
    name: 'วีระ ส่งด่วน',
    role: 'STAFF',
    department: 'ศูนย์กระจายพัสดุ อาคาร 2',
    phone: '082-345-6789',
    createdAt: '',
  },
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

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [users, setUsers] = useState<User[]>(FALLBACK_DEMO_USERS);
  const [serverOnline, setServerOnline] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const loadAccounts = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch(`${API_URL}/users`);
      if (res.ok) {
        const data: User[] = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setUsers(data);
        }
        setServerOnline(true);
      }
    } catch {
      setServerOnline(false);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleEmailLogin = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      showAlert('แจ้งเตือน', 'กรุณากรอกอีเมลก่อนเข้าสู่ระบบ');
      return;
    }

    try {
      setLoggingIn(true);
      const res = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });

      if (res.ok) {
        const user: User = await res.json();
        onLogin(user);
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('เข้าสู่ระบบไม่สำเร็จ', err.error || 'ไม่พบบัญชีอีเมลนี้ในระบบ');
      }
    } catch {
      showAlert(
        'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์',
        'กรุณารอสักครู่ให้เซิร์ฟเวอร์ Cloud ตื่น แล้วลองกดอีกครั้ง'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const staffUsers = users.filter((u) => u.role === 'STAFF');
  const recipientUsers = users.filter((u) => u.role === 'RECIPIENT');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Brand Header */}
          <View style={styles.brandSection}>
            <View style={styles.logoBadge}>
              <Package size={32} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>SwiftDrop</Text>
            <Text style={styles.brandSubtitle}>
              ระบบบริหารจัดการรับ-ส่งพัสดุภายใน พร้อมลายเซ็นดิจิทัล
            </Text>
            <TouchableOpacity style={styles.statusPill} onPress={loadAccounts}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: serverOnline ? '#10B981' : '#F59E0B' },
                ]}
              />
              <Text style={styles.statusText}>
                {serverOnline
                  ? 'เซิร์ฟเวอร์ Cloud พร้อมใช้งาน'
                  : 'กำลังปลุกเซิร์ฟเวอร์ Cloud (กดรีเฟรช)'}
              </Text>
              {loadingUsers ? (
                <ActivityIndicator size="small" color="#64748B" />
              ) : (
                <RefreshCw size={12} color="#64748B" />
              )}
            </TouchableOpacity>
          </View>

          {/* Email Login Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>เข้าสู่ระบบด้วยอีเมล</Text>
            <View style={styles.inputRow}>
              <Mail size={18} color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="เช่น staff@swiftdrop.internal หรือ wipada@college.internal"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={handleEmailLogin}
              />
            </View>
            <TouchableOpacity
              style={[styles.loginBtn, loggingIn && styles.loginBtnDisabled]}
              onPress={handleEmailLogin}
              disabled={loggingIn}
            >
              {loggingIn ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <LogIn size={18} color="#FFFFFF" />
                  <Text style={styles.loginBtnText}>เข้าสู่ระบบ</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Quick Demo Accounts */}
          <View style={styles.demoSection}>
            <Text style={styles.demoHeader}>
              เข้าสู่ระบบด่วน (Quick Demo Login)
            </Text>

            {/* Staff Accounts */}
            <Text style={styles.roleGroupLabel}>
              เจ้าหน้าที่จัดส่ง ({staffUsers.length} คน)
            </Text>
            {staffUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={[styles.accountCard, styles.staffCard]}
                onPress={() => onLogin(user)}
              >
                <View style={[styles.avatarBadge, styles.staffAvatar]}>
                  <Truck size={20} color="#FFFFFF" />
                </View>
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName}>{user.name}</Text>
                  <Text style={styles.accountDept}>{user.department}</Text>
                  <Text style={styles.accountEmail}>{user.email}</Text>
                </View>
                <View style={[styles.enterPill, styles.staffPill]}>
                  <Text style={styles.staffPillText}>เข้าใช้งาน</Text>
                </View>
              </TouchableOpacity>
            ))}

            {/* Recipient Accounts */}
            <Text style={[styles.roleGroupLabel, { marginTop: 14 }]}>
              ลูกค้า / ผู้รับพัสดุ ({recipientUsers.length} คน)
            </Text>
            {recipientUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={[styles.accountCard, styles.recipientCard]}
                onPress={() => onLogin(user)}
              >
                <View style={[styles.avatarBadge, styles.recipientAvatar]}>
                  <UserIcon size={20} color="#FFFFFF" />
                </View>
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName}>{user.name}</Text>
                  <Text style={styles.accountDept}>{user.department}</Text>
                  <Text style={styles.accountEmail}>{user.email}</Text>
                </View>
                <View style={[styles.enterPill, styles.recipientPill]}>
                  <Text style={styles.recipientPillText}>เข้าใช้งาน</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 0,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    height: 46,
    borderRadius: 12,
  },
  loginBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  demoSection: {
    gap: 8,
  },
  demoHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 4,
  },
  roleGroupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 2,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    gap: 12,
  },
  staffCard: {
    borderColor: '#BFDBFE',
  },
  recipientCard: {
    borderColor: '#A7F3D0',
  },
  avatarBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  staffAvatar: {
    backgroundColor: '#2563EB',
  },
  recipientAvatar: {
    backgroundColor: '#059669',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  accountDept: {
    fontSize: 12,
    color: '#475569',
    marginTop: 1,
  },
  accountEmail: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  enterPill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  staffPill: {
    backgroundColor: '#EFF6FF',
  },
  staffPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  recipientPill: {
    backgroundColor: '#ECFDF5',
  },
  recipientPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
});
