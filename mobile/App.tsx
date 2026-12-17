import React, { useState, useEffect, useCallback } from 'react';
import {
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
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { io } from 'socket.io-client';
import {
  Package,
  Search,
  Plus,
  Clock,
  Truck,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  BarChart3,
  User as UserIcon,
} from 'lucide-react-native';
import { API_URL, SOCKET_URL } from './src/api/config';
import { Parcel, User, DashboardStats, ParcelStatus } from './src/types';
import { LoginScreen } from './src/components/LoginScreen';
import { ParcelCard } from './src/components/ParcelCard';
import { ChatModal } from './src/components/ChatModal';
import { DeliveryModal } from './src/components/DeliveryModal';
import { NewParcelModal } from './src/components/NewParcelModal';
import { ProofModal } from './src/components/ProofModal';
import { ImageViewerModal } from './src/components/ImageViewerModal';
import { AnalyticsTab } from './src/components/AnalyticsTab';
import { ProfileTab } from './src/components/ProfileTab';
import { showAlert, showConfirm } from './src/utils/alert';

type StaffScope = 'ALL' | 'MINE';
type AppTab = 'PARCELS' | 'ANALYTICS' | 'PROFILE';

function AppContent() {
  const insets = useSafeAreaInsets();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('PARCELS');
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
  const [staffScope, setStaffScope] = useState<StaffScope>('ALL');
  const [serverOnline, setServerOnline] = useState(false);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  // Modals state
  const [activeChatParcel, setActiveChatParcel] = useState<Parcel | null>(null);
  const [activeDeliveryParcel, setActiveDeliveryParcel] = useState<Parcel | null>(null);
  const [activeProofParcel, setActiveProofParcel] = useState<Parcel | null>(null);
  const [newParcelModalVisible, setNewParcelModalVisible] = useState(false);
  const [editingParcel, setEditingParcel] = useState<Parcel | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    uri: string;
    title: string;
  } | null>(null);

  const fetchData = useCallback(async () => {
    if (!currentUser) return;

    try {
      const queryParams = new URLSearchParams();
      if (currentUser.role === 'RECIPIENT') {
        queryParams.set('recipientId', currentUser.id);
      } else if (currentUser.role === 'STAFF' && staffScope === 'MINE') {
        queryParams.set('staffId', currentUser.id);
      }

      const qs = queryParams.toString();
      const suffix = qs ? `?${qs}` : '';

      const [statsRes, parcelsRes] = await Promise.all([
        fetch(`${API_URL}/parcels/stats/dashboard${suffix}`),
        fetch(`${API_URL}/parcels${suffix}`),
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
      setAnalyticsRefreshKey((k) => k + 1);
    } catch (e) {
      console.log('Server offline or network issue:', e);
      setServerOnline(false);
    }
  }, [currentUser, staffScope]);

  useEffect(() => {
    if (!currentUser) return;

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
  }, [currentUser, fetchData]);

  const handleLogin = (user: User) => {
    setParcels([]);
    setStats({ total: 0, pending: 0, inTransit: 0, delivered: 0 });
    setSearchQuery('');
    setStatusFilter('ALL');
    setStaffScope('ALL');
    setActiveTab('PARCELS');
    setEditingParcel(null);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setActiveChatParcel(null);
    setActiveDeliveryParcel(null);
    setActiveProofParcel(null);
    setNewParcelModalVisible(false);
    setEditingParcel(null);
    setPreviewImage(null);
    setParcels([]);
    setStats({ total: 0, pending: 0, inTransit: 0, delivered: 0 });
    setActiveTab('PARCELS');
    setCurrentUser(null);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleStartTransit = async (parcel: Parcel) => {
    if (!currentUser) return;

    try {
      const res = await fetch(`${API_URL}/parcels/${parcel.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'IN_TRANSIT', staffId: currentUser.id }),
      });

      if (res.ok) {
        await fetchData();
        showAlert(
          'รับงานสำเร็จ',
          `คุณรับงานจัดส่งพัสดุ ${parcel.trackingNo} แล้ว`
        );
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('ไม่สามารถรับงานได้', err.error || 'พัสดุอาจถูกรับงานไปแล้ว');
        await fetchData();
      }
    } catch (e) {
      console.error(e);
      showAlert('ข้อผิดพลาด', 'ไม่สามารถอัปเดตสถานะพัสดุได้');
    }
  };

  const handleEditParcel = (parcel: Parcel) => {
    setEditingParcel(parcel);
    setNewParcelModalVisible(true);
  };

  const handleDeleteParcel = (parcel: Parcel) => {
    showConfirm(
      'ยืนยันลบพัสดุ',
      `ต้องการลบพัสดุ ${parcel.trackingNo} (${parcel.recipientName}) ใช่หรือไม่?`,
      async () => {
        try {
          const res = await fetch(`${API_URL}/parcels/${parcel.id}`, {
            method: 'DELETE',
          });
          if (res.ok) {
            await fetchData();
            showAlert('สำเร็จ', `ลบพัสดุ ${parcel.trackingNo} เรียบร้อยแล้ว`);
          } else {
            const err = await res.json().catch(() => ({}));
            showAlert('ไม่สามารถลบได้', err.error || 'ลบได้เฉพาะพัสดุที่รอนำจ่ายเท่านั้น');
          }
        } catch {
          showAlert('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
        }
      }
    );
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const isStaff = currentUser.role === 'STAFF';
  const themeColor = isStaff ? '#2563EB' : '#059669';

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

      <View style={styles.appFrame}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={[styles.logoBadge, { backgroundColor: themeColor }]}>
              <Package size={22} color="#FFFFFF" />
            </View>
            <View>
              <View style={styles.brandTitleRow}>
                <Text style={styles.brandTitle}>SwiftDrop</Text>
                <View
                  style={[
                    styles.roleTag,
                    { backgroundColor: isStaff ? '#EFF6FF' : '#ECFDF5' },
                  ]}
                >
                  <Text style={[styles.roleTagText, { color: themeColor }]}>
                    {isStaff ? 'เจ้าหน้าที่จัดส่ง' : 'ลูกค้าผู้รับ'}
                  </Text>
                </View>
              </View>
              <View style={styles.statusIndicator}>
                <View
                  style={[
                    styles.onlineDot,
                    { backgroundColor: serverOnline ? '#10B981' : '#EF4444' },
                  ]}
                />
                <Text style={styles.onlineText} numberOfLines={1}>
                  {currentUser.name}
                </Text>
              </View>
            </View>
          </View>

          {/* Logout / Switch Account Button */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <LogOut size={15} color="#475569" />
            <Text style={styles.logoutBtnText}>สลับบัญชี</Text>
          </TouchableOpacity>
        </View>

        {/* Main Content Switcher by Bottom Tab */}
        {activeTab === 'PARCELS' && (
          <View style={styles.tabBody}>
            {/* Role Banner */}
            {!isStaff ? (
              <View style={styles.customerBanner}>
                <ShieldCheck size={16} color="#047857" />
                <Text style={styles.customerBannerText}>
                  บัญชีลูกค้า: {currentUser.name} • แสดงเฉพาะพัสดุของคุณ
                </Text>
              </View>
            ) : (
              <View style={styles.staffScopeBar}>
                <TouchableOpacity
                  style={[
                    styles.scopeTab,
                    staffScope === 'ALL' && styles.scopeTabActive,
                  ]}
                  onPress={() => setStaffScope('ALL')}
                >
                  <Text
                    style={[
                      styles.scopeTabText,
                      staffScope === 'ALL' && styles.scopeTabTextActive,
                    ]}
                  >
                    ทั้งหมด (รวมกองกลาง)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.scopeTab,
                    staffScope === 'MINE' && styles.scopeTabActive,
                  ]}
                  onPress={() => setStaffScope('MINE')}
                >
                  <Text
                    style={[
                      styles.scopeTabText,
                      staffScope === 'MINE' && styles.scopeTabTextActive,
                    ]}
                  >
                    งานของฉัน ({currentUser.name.split(' ')[0]})
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Dashboard Stats (4 Cards) */}
            <View style={styles.statsContainer}>
              <View style={[styles.statCard, { borderLeftColor: themeColor }]}>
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
                    style={[
                      styles.filterChip,
                      isActive && {
                        backgroundColor: themeColor,
                        borderColor: themeColor,
                      },
                    ]}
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
                  onEdit={handleEditParcel}
                  onDelete={handleDeleteParcel}
                  onPreviewImage={(uri, title) => setPreviewImage({ uri, title })}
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
                      ? isStaff
                        ? 'ยังไม่มีรายการพัสดุในหมวดหมู่นี้'
                        : 'ยังไม่มีพัสดุที่จัดส่งถึงคุณในหมวดหมู่นี้'
                      : 'กำลังเชื่อมต่อ / ปลุกเซิร์ฟเวอร์ Cloud (รอสักครู่แล้วดึงลงเพื่อรีเฟรช)'}
                  </Text>
                </View>
              }
            />

            {/* Floating Action Button (Only for Staff on Parcels Tab) */}
            {isStaff && (
              <TouchableOpacity
                style={styles.fab}
                onPress={() => {
                  setEditingParcel(null);
                  setNewParcelModalVisible(true);
                }}
              >
                <Plus size={24} color="#FFFFFF" />
                <Text style={styles.fabText}>รับพัสดุเข้า</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {activeTab === 'ANALYTICS' && (
          <AnalyticsTab
            parcels={parcels}
            refreshTrigger={analyticsRefreshKey}
          />
        )}

        {activeTab === 'PROFILE' && (
          <ProfileTab
            currentUser={currentUser}
            stats={stats}
            onLogout={handleLogout}
          />
        )}

        {/* Bottom Navigation Bar (3 Tabs) */}
        <View style={[styles.bottomNav, { paddingBottom: 8 + insets.bottom }]}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab('PARCELS')}
          >
            <Package
              size={20}
              color={activeTab === 'PARCELS' ? themeColor : '#94A3B8'}
            />
            <Text
              style={[
                styles.navLabel,
                activeTab === 'PARCELS' && { color: themeColor, fontWeight: '700' },
              ]}
            >
              พัสดุ
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab('ANALYTICS')}
          >
            <BarChart3
              size={20}
              color={activeTab === 'ANALYTICS' ? themeColor : '#94A3B8'}
            />
            <Text
              style={[
                styles.navLabel,
                activeTab === 'ANALYTICS' && { color: themeColor, fontWeight: '700' },
              ]}
            >
              สถิติ & รายงาน
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab('PROFILE')}
          >
            <UserIcon
              size={20}
              color={activeTab === 'PROFILE' ? themeColor : '#94A3B8'}
            />
            <Text
              style={[
                styles.navLabel,
                activeTab === 'PROFILE' && { color: themeColor, fontWeight: '700' },
              ]}
            >
              โปรไฟล์
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modals */}
      <NewParcelModal
        visible={newParcelModalVisible}
        editingParcel={editingParcel}
        onClose={() => {
          setNewParcelModalVisible(false);
          setEditingParcel(null);
        }}
        onSuccess={() => fetchData()}
      />

      <DeliveryModal
        visible={!!activeDeliveryParcel}
        parcel={activeDeliveryParcel}
        currentUser={currentUser}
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
        currentUser={currentUser}
        onClose={() => setActiveProofParcel(null)}
        onRated={() => fetchData()}
      />

      <ImageViewerModal
        visible={!!previewImage}
        imageUri={previewImage?.uri || null}
        title={previewImage?.title}
        onClose={() => setPreviewImage(null)}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E2E8F0' : '#FFFFFF',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  tabBody: {
    flex: 1,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  roleTag: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '700',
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
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  customerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#A7F3D0',
  },
  customerBannerText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
    flex: 1,
  },
  staffScopeBar: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  scopeTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  scopeTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  scopeTabText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  scopeTabTextActive: {
    color: '#2563EB',
    fontWeight: '700',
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
    bottom: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 28,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 12,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  navLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
});
