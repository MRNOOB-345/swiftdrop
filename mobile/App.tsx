import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  StatusBar,
  Platform,
} from 'react-native';
import { io } from 'socket.io-client';
import {
  Package,
  Search,
  Plus,
  Clock,
  Truck,
  CheckCircle2,
  Users,
} from 'lucide-react-native';
import { API_URL, SOCKET_URL } from './src/api/config';
import { Parcel, User, DashboardStats, ParcelStatus } from './src/types';
import { ParcelCard } from './src/components/ParcelCard';
import { ChatModal } from './src/components/ChatModal';
import { DeliveryModal } from './src/components/DeliveryModal';
import { NewParcelModal } from './src/components/NewParcelModal';
import { ProofModal } from './src/components/ProofModal';
import { showAlert } from './src/utils/alert';

// ผู้ใช้งานจำลองสำหรับสลับโหมดสาธิต (ID ตรงกับ seed.ts ในฐานข้อมูล)
const DEMO_STAFF: User = {
  id: 'staff-demo-id',
  email: 'staff@swiftdrop.internal',
  name: 'สมชาย จัดส่งไว (เจ้าหน้าที่)',
  role: 'STAFF',
  department: 'ศูนย์กระจายพัสดุและประชาสัมพันธ์',
  createdAt: new Date().toISOString(),
};

const DEMO_RECIPIENT: User = {
  id: 'recipient-demo-id',
  email: 'wipada@college.internal',
  name: 'อ.วิภาดา ศรีสุข',
  role: 'RECIPIENT',
  department: 'แผนกการบัญชี (ห้อง 402)',
  createdAt: new Date().toISOString(),
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User>(DEMO_STAFF);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    pending: 0,
    inTransit: 0,
    delivered: 0,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ParcelStatus>('ALL');
  const [serverOnline, setServerOnline] = useState(false);

  // Modals state
  const [activeChatParcel, setActiveChatParcel] = useState<Parcel | null>(null);
  const [activeDeliveryParcel, setActiveDeliveryParcel] = useState<Parcel | null>(null);
  const [activeProofParcel, setActiveProofParcel] = useState<Parcel | null>(null);
  const [newParcelModalVisible, setNewParcelModalVisible] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, parcelsRes] = await Promise.all([
        fetch(`${API_URL}/parcels/stats/dashboard`),
        fetch(`${API_URL}/parcels`),
      ]);

      if (statsRes.ok) {
        const statsData: DashboardStats = await statsRes.json();
        setStats(statsData);
        setServerOnline(true);
      }

      if (parcelsRes.ok) {
        const parcelsData: Parcel[] = await parcelsRes.json();
        setParcels(parcelsData);
      }
    } catch (e) {
      console.log('Server offline or network issue:', e);
      setServerOnline(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });
    socket.on('parcel_status_changed', () => {
      fetchData();
    });

    return () => {
      clearInterval(interval);
      socket.disconnect();
    };
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const toggleRole = () => {
    if (currentUser.role === 'STAFF') {
      setCurrentUser(DEMO_RECIPIENT);
      showAlert('สลับสิทธิ์การใช้งาน', 'ขณะนี้คุณอยู่ในมุมมองของ [ผู้รับพัสดุ: อ.วิภาดา]');
    } else {
      setCurrentUser(DEMO_STAFF);
      showAlert('สลับสิทธิ์การใช้งาน', 'ขณะนี้คุณอยู่ในมุมมองของ [เจ้าหน้าที่จัดส่ง: สมชาย]');
    }
  };

  const handleStartTransit = async (parcel: Parcel) => {
    try {
      const res = await fetch(`${API_URL}/parcels/${parcel.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'IN_TRANSIT', staffId: currentUser.id }),
      });
      if (res.ok) {
        await fetchData();
        showAlert('สถานะอัปเดต', `พัสดุ ${parcel.trackingNo} อยู่ระหว่างนำส่งแล้ว`);
      }
    } catch (e) {
      console.error(e);
      showAlert('ข้อผิดพลาด', 'ไม่สามารถอัปเดตสถานะพัสดุได้');
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      p.trackingNo.toLowerCase().includes(query) ||
      p.recipientName.toLowerCase().includes(query) ||
      p.destination.toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.appFrame}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Package size={22} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brandTitle}>SwiftDrop</Text>
              <View style={styles.statusIndicator}>
                <View
                  style={[
                    styles.onlineDot,
                    { backgroundColor: serverOnline ? '#10B981' : '#EF4444' },
                  ]}
                />
                <Text style={styles.onlineText}>
                  {serverOnline ? 'เซิร์ฟเวอร์ออนไลน์' : 'ออฟไลน์ / รอเชื่อมต่อ'}
                </Text>
              </View>
            </View>
          </View>

          {/* Role Toggle Switcher */}
          <TouchableOpacity style={styles.roleToggle} onPress={toggleRole}>
            <Users size={16} color="#2563EB" />
            <View style={styles.roleTextCol}>
              <Text style={styles.roleToggleLabel}>สิทธิ์: {currentUser.role}</Text>
              <Text style={styles.roleToggleName} numberOfLines={1}>
                {currentUser.name.split(' ')[0]} (กดสลับ)
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Dashboard Stats (4 Cards) */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { borderLeftColor: '#3B82F6' }]}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>พัสดุทั้งหมด</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#F59E0B' }]}>
            <View style={styles.statIconRow}>
              <Clock size={12} color="#F59E0B" />
              <Text style={styles.statNumber}>{stats.pending}</Text>
            </View>
            <Text style={styles.statLabel}>รอนำจ่าย</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#0284C7' }]}>
            <View style={styles.statIconRow}>
              <Truck size={12} color="#0284C7" />
              <Text style={styles.statNumber}>{stats.inTransit}</Text>
            </View>
            <Text style={styles.statLabel}>กำลังนำส่ง</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
            <View style={styles.statIconRow}>
              <CheckCircle2 size={12} color="#10B981" />
              <Text style={styles.statNumber}>{stats.delivered}</Text>
            </View>
            <Text style={styles.statLabel}>สำเร็จแล้ว</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBarContainer}>
          <View style={styles.searchBar}>
            <Search size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="ค้นหาเลขพัสดุ, ชื่อผู้รับ, ห้อง..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterTabs}>
          {(['ALL', 'PENDING', 'IN_TRANSIT', 'DELIVERED'] as const).map((s) => {
            const isActive = statusFilter === s;
            const labels: Record<string, string> = {
              ALL: 'ทั้งหมด',
              PENDING: 'รอนำจ่าย',
              IN_TRANSIT: 'กำลังนำส่ง',
              DELIVERED: 'ส่งสำเร็จ',
            };
            return (
              <TouchableOpacity
                key={s}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setStatusFilter(s)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {labels[s]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Parcels FlatList */}
        <FlatList
          data={filteredParcels}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ParcelCard
              parcel={item}
              currentUser={currentUser}
              onOpenChat={setActiveChatParcel}
              onOpenDelivery={setActiveDeliveryParcel}
              onOpenProof={setActiveProofParcel}
              onStartTransit={handleStartTransit}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Package size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>ไม่พบรายการพัสดุ</Text>
              <Text style={styles.emptySubtitle}>
                {serverOnline
                  ? 'ยังไม่มีรายการพัสดุในหมวดหมู่นี้'
                  : 'กำลังเชื่อมต่อ / ปลุกเซิร์ฟเวอร์ Cloud (รอสักครู่แล้วดึงลงเพื่อรีเฟรช)'}
              </Text>
            </View>
          }
        />

        {/* Floating Action Button (Only for Staff) */}
        {currentUser.role === 'STAFF' && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => setNewParcelModalVisible(true)}
          >
            <Plus size={24} color="#FFFFFF" />
            <Text style={styles.fabText}>รับพัสดุเข้า</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Modals */}
      <NewParcelModal
        visible={newParcelModalVisible}
        currentUser={currentUser}
        onClose={() => setNewParcelModalVisible(false)}
        onSuccess={() => fetchData()}
      />

      <DeliveryModal
        visible={!!activeDeliveryParcel}
        parcel={activeDeliveryParcel}
        onClose={() => setActiveDeliveryParcel(null)}
        onSuccess={() => fetchData()}
      />

      <ChatModal
        visible={!!activeChatParcel}
        parcel={activeChatParcel}
        currentUser={currentUser}
        onClose={() => setActiveChatParcel(null)}
      />

      <ProofModal
        visible={!!activeProofParcel}
        parcel={activeProofParcel}
        onClose={() => setActiveProofParcel(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E2E8F0' : '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 0,
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  onlineText: {
    fontSize: 11,
    color: '#64748B',
  },
  roleToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    maxWidth: 170,
  },
  roleTextCol: {
    flexShrink: 1,
  },
  roleToggleLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E40AF',
  },
  roleToggleName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderLeftWidth: 3.5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  filterTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 6,
    marginBottom: 10,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterChipText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: '80%',
    lineHeight: 18,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 28,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
