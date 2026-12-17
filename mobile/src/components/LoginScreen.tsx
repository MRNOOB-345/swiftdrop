import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Package,
  Mail,
  Lock,
  LogIn,
  Truck,
  User as UserIcon,
  RefreshCw,
  UserPlus,
  X,
  Building,
  Phone,
} from 'lucide-react-native';
import { API_URL } from '../api/config';
import { User, UserRole } from '../types';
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

const DEMO_EMAIL_SET = new Set(
  FALLBACK_DEMO_USERS.map((u) => u.email.toLowerCase())
);

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [users, setUsers] = useState<User[]>(FALLBACK_DEMO_USERS);
  const [serverOnline, setServerOnline] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Registration modal state
  const [registerVisible, setRegisterVisible] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDept, setRegDept] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('RECIPIENT');
  const [registering, setRegistering] = useState(false);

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
    const trimmedEmail = email.trim();
    const trimmedPin = pin.trim();
    if (!trimmedEmail) {
      showAlert('แจ้งเตือน', 'กรุณากรอกอีเมลก่อนเข้าสู่ระบบ');
      return;
    }
    if (!/^\d{4}$/.test(trimmedPin)) {
      showAlert('แจ้งเตือน', 'กรุณากรอกรหัส PIN ตัวเลข 4 หลัก (บัญชีตัวอย่าง: 1234)');
      return;
    }

    try {
      setLoggingIn(true);
      const res = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, pin: trimmedPin }),
      });

      if (res.ok) {
        const user: User = await res.json();
        onLogin(user);
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('เข้าสู่ระบบไม่สำเร็จ', err.error || 'อีเมลหรือรหัส PIN ไม่ถูกต้อง');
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

  const handleQuickDemoLogin = async (demoUser: User) => {
    if (!DEMO_EMAIL_SET.has(demoUser.email.toLowerCase())) {
      showAlert(
        'กรุณาเข้าสู่ระบบด้วย PIN',
        'บัญชีที่สมัครใหม่ต้องกรอกอีเมลและรหัส PIN 4 หลักด้านบน'
      );
      return;
    }

    try {
      const res = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoUser.email, quickDemo: true }),
      });
      if (res.ok) {
        const verifiedUser: User = await res.json();
        onLogin(verifiedUser);
        return;
      }
      const err = await res.json().catch(() => ({}));
      showAlert(
        'เข้าสู่ระบบไม่สำเร็จ',
        err.error || 'ไม่สามารถเข้าสู่ระบบด่วนได้'
      );
      return;
    } catch {
      // Fall back to demo user object only if network fails / Render server is still waking up
      onLogin(demoUser);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regEmail.trim() || !regDept.trim()) {
      showAlert('แจ้งเตือน', 'กรุณากรอกชื่อ อีเมล และแผนก/ห้องให้ครบถ้วน');
      return;
    }
    if (!/^\d{4}$/.test(regPin.trim())) {
      showAlert('แจ้งเตือน', 'กรุณาตั้งรหัส PIN เป็นตัวเลข 4 หลัก');
      return;
    }

    try {
      setRegistering(true);
      const res = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          department: regDept.trim(),
          phone: regPhone.trim() || null,
          role: regRole,
          pin: regPin.trim(),
        }),
      });

      if (res.ok) {
        const created: User = await res.json();
        showAlert('สมัครสมาชิกสำเร็จ', `ยินดีต้อนรับ ${created.name}`);
        setRegisterVisible(false);
        setRegName('');
        setRegEmail('');
        setRegDept('');
        setRegPhone('');
        setRegPin('');
        onLogin(created);
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('สมัครไม่สำเร็จ', err.error || 'ไม่สามารถสร้างบัญชีใหม่ได้');
      }
    } catch {
      showAlert('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setRegistering(false);
    }
  };

  const demoOnlyUsers = users.filter((u) =>
    DEMO_EMAIL_SET.has(u.email.toLowerCase())
  );
  const visibleDemoUsers =
    demoOnlyUsers.length > 0 ? demoOnlyUsers : FALLBACK_DEMO_USERS;
  const staffUsers = visibleDemoUsers.filter((u) => u.role === 'STAFF');
  const recipientUsers = visibleDemoUsers.filter((u) => u.role === 'RECIPIENT');

  return (
    <View
      style={[
        styles.safeArea,
        {
          paddingTop:
            Platform.OS === 'android'
              ? Math.max(insets.top, StatusBar.currentHeight || 28)
              : insets.top,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 24 + insets.bottom },
        ]}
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

          {/* Email + PIN Login Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>เข้าสู่ระบบด้วยอีเมล & PIN</Text>
            <View style={styles.inputRow}>
              <Mail size={18} color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="อีเมล เช่น staff@swiftdrop.internal"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.inputRow}>
              <Lock size={18} color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="รหัส PIN 4 หลัก (บัญชีตัวอย่าง: 1234)"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                keyboardType="number-pad"
                maxLength={4}
                value={pin}
                onChangeText={setPin}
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

            <TouchableOpacity
              style={styles.registerLinkBtn}
              onPress={() => setRegisterVisible(true)}
            >
              <UserPlus size={16} color="#2563EB" />
              <Text style={styles.registerLinkText}>
                ยังไม่มีบัญชี? สมัครบัญชีผู้ใช้ใหม่
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick Demo Accounts */}
          <View style={styles.demoSection}>
            <Text style={styles.demoHeader}>
              เข้าสู่ระบบด่วนสำหรับสาธิต (Quick Demo Login • PIN: 1234)
            </Text>

            {/* Staff Accounts */}
            <Text style={styles.roleGroupLabel}>
              เจ้าหน้าที่จัดส่ง ({staffUsers.length} คน)
            </Text>
            {staffUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={[styles.accountCard, styles.staffCard]}
                onPress={() => handleQuickDemoLogin(user)}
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
                onPress={() => handleQuickDemoLogin(user)}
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

      {/* Registration Modal */}
      <Modal
        visible={registerVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setRegisterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <SafeAreaView edges={['bottom']} style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <UserPlus size={20} color="#2563EB" />
                <Text style={styles.modalTitle}>สมัครบัญชีผู้ใช้ใหม่</Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setRegisterVisible(false)}
              >
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Role Picker */}
              <Text style={styles.regLabel}>ประเภทบัญชี *</Text>
              <View style={styles.roleSelector}>
                <TouchableOpacity
                  style={[
                    styles.roleChoice,
                    regRole === 'RECIPIENT' && styles.roleChoiceRecipient,
                  ]}
                  onPress={() => setRegRole('RECIPIENT')}
                >
                  <UserIcon
                    size={16}
                    color={regRole === 'RECIPIENT' ? '#059669' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.roleChoiceText,
                      regRole === 'RECIPIENT' && { color: '#059669', fontWeight: '700' },
                    ]}
                  >
                    ลูกค้าผู้รับพัสดุ
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.roleChoice,
                    regRole === 'STAFF' && styles.roleChoiceStaff,
                  ]}
                  onPress={() => setRegRole('STAFF')}
                >
                  <Truck
                    size={16}
                    color={regRole === 'STAFF' ? '#2563EB' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.roleChoiceText,
                      regRole === 'STAFF' && { color: '#2563EB', fontWeight: '700' },
                    ]}
                  >
                    เจ้าหน้าที่จัดส่ง
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.regLabel}>ชื่อ-นามสกุล *</Text>
              <View style={styles.inputRow}>
                <UserIcon size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  placeholder="เช่น นายสมพงษ์ ใจดี"
                  placeholderTextColor="#94A3B8"
                  value={regName}
                  onChangeText={setRegName}
                />
              </View>

              <Text style={styles.regLabel}>อีเมลสำหรับเข้าสู่ระบบ *</Text>
              <View style={styles.inputRow}>
                <Mail size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  placeholder="เช่น sompong@college.internal"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={regEmail}
                  onChangeText={setRegEmail}
                />
              </View>

              <Text style={styles.regLabel}>แผนก / ห้องพัก *</Text>
              <View style={styles.inputRow}>
                <Building size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  placeholder="เช่น แผนกคอมพิวเตอร์ (ห้อง 204)"
                  placeholderTextColor="#94A3B8"
                  value={regDept}
                  onChangeText={setRegDept}
                />
              </View>

              <Text style={styles.regLabel}>เบอร์โทรศัพท์</Text>
              <View style={styles.inputRow}>
                <Phone size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  placeholder="เช่น 081-xxx-xxxx (ไม่บังคับ)"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={regPhone}
                  onChangeText={setRegPhone}
                />
              </View>

              <Text style={styles.regLabel}>ตั้งรหัส PIN 4 หลัก *</Text>
              <View style={styles.inputRow}>
                <Lock size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  placeholder="ตัวเลข 4 หลัก เช่น 1234"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={4}
                  value={regPin}
                  onChangeText={setRegPin}
                />
              </View>

              <TouchableOpacity
                style={[styles.regSubmitBtn, registering && styles.loginBtnDisabled]}
                onPress={handleRegister}
                disabled={registering}
              >
                {registering ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.loginBtnText}>สร้างบัญชีและเข้าสู่ระบบ</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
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
    marginBottom: 10,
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
    marginTop: 4,
  },
  loginBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  registerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 6,
  },
  registerLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  demoSection: {
    gap: 8,
  },
  demoHeader: {
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  regLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 4,
  },
  roleSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  roleChoice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  roleChoiceRecipient: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  roleChoiceStaff: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  roleChoiceText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  regSubmitBtn: {
    backgroundColor: '#2563EB',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
});
