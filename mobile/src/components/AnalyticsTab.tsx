import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {
  BarChart3,
  Download,
  Star,
  Truck,
  AlertCircle,
  CheckCircle2,
  MessageSquareHeart,
} from 'lucide-react-native';
import { API_URL } from '../api/config';
import { AnalyticsData, Parcel } from '../types';
import { exportParcelsToCsv } from '../utils/exportCsv';

interface AnalyticsTabProps {
  parcels: Parcel[];
  refreshTrigger?: number;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  parcels,
  refreshTrigger,
}) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/parcels/stats/analytics`);
      if (res.ok) {
        const json: AnalyticsData = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, refreshTrigger]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  if (loading && !data) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>กำลังโหลดสถิติและรายงาน...</Text>
      </View>
    );
  }

  const overview = data?.overview || {
    total: parcels.length,
    pending: parcels.filter((p) => p.status === 'PENDING').length,
    inTransit: parcels.filter((p) => p.status === 'IN_TRANSIT').length,
    delivered: parcels.filter((p) => p.status === 'DELIVERED').length,
    urgent: parcels.filter((p) => p.priority === 'URGENT' && p.status !== 'DELIVERED')
      .length,
  };

  const leaderboard = data?.staffLeaderboard || [];
  const maxDelivered = Math.max(
    1,
    ...leaderboard.map((item) => item.deliveredCount)
  );
  const feedbacks = data?.recentFeedbacks || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header + Export CSV */}
      <View style={styles.headerCard}>
        <View style={styles.headerTitleRow}>
          <BarChart3 size={22} color="#2563EB" />
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle}>สถิติผลงาน & รายงานสรุป</Text>
            <Text style={styles.headerSubtitle}>
              สรุปยอดนำส่งรายบุคคล คะแนนดาว และส่งออก Excel
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.exportBtn}
          onPress={() => exportParcelsToCsv(parcels)}
        >
          <Download size={17} color="#FFFFFF" />
          <Text style={styles.exportBtnText}>
            Export รายงาน Excel (CSV) • {parcels.length} รายการ
          </Text>
        </TouchableOpacity>
      </View>

      {/* Overview Grid */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { borderLeftColor: '#2563EB' }]}>
          <Text style={styles.kpiNumber}>{overview.total}</Text>
          <Text style={styles.kpiLabel}>พัสดุทั้งระบบ</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: '#10B981' }]}>
          <View style={styles.kpiIconRow}>
            <CheckCircle2 size={14} color="#10B981" />
            <Text style={styles.kpiNumber}>{overview.delivered}</Text>
          </View>
          <Text style={styles.kpiLabel}>ส่งสำเร็จแล้ว</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: '#DC2626' }]}>
          <View style={styles.kpiIconRow}>
            <AlertCircle size={14} color="#DC2626" />
            <Text style={styles.kpiNumber}>{overview.urgent}</Text>
          </View>
          <Text style={styles.kpiLabel}>งานด่วนค้างส่ง</Text>
        </View>
      </View>

      {/* Staff Performance Leaderboard */}
      <Text style={styles.sectionTitle}>อันดับผลงานเจ้าหน้าที่จัดส่ง</Text>
      {leaderboard.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>ยังไม่มีข้อมูลสถิติเจ้าหน้าที่</Text>
        </View>
      ) : (
        leaderboard.map((item, idx) => {
          const barPct = Math.round((item.deliveredCount / maxDelivered) * 100);
          return (
            <View key={item.staff.id} style={styles.leaderCard}>
              <View style={styles.leaderHeader}>
                <View style={styles.rankRow}>
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>#{idx + 1}</Text>
                  </View>
                  <View>
                    <Text style={styles.staffName}>{item.staff.name}</Text>
                    <Text style={styles.staffDept}>{item.staff.department}</Text>
                  </View>
                </View>

                <View style={styles.ratingBadge}>
                  <Star size={14} color="#F59E0B" fill="#F59E0B" />
                  <Text style={styles.ratingBadgeText}>
                    {item.ratingCount > 0
                      ? `${item.avgRating} (${item.ratingCount})`
                      : 'ยังไม่มีรีวิว'}
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.barBg}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.max(barPct, 8)}%` },
                  ]}
                />
              </View>

              <View style={styles.leaderMetrics}>
                <Text style={styles.metricText}>
                  ✓ ส่งสำเร็จ: {item.deliveredCount} ชิ้น
                </Text>
                <View style={styles.metricInline}>
                  <Truck size={13} color="#0284C7" />
                  <Text style={styles.metricText}>
                    กำลังส่ง: {item.inTransitCount} ชิ้น
                  </Text>
                </View>
              </View>
            </View>
          );
        })
      )}

      {/* Recent Customer Reviews */}
      <Text style={[styles.sectionTitle, { marginTop: 10 }]}>
        รีวิวล่าสุดจากลูกค้า
      </Text>
      {feedbacks.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>ยังไม่มีรีวิวจากลูกค้า</Text>
        </View>
      ) : (
        feedbacks.map((fb) => (
          <View key={fb.id} style={styles.feedbackCard}>
            <View style={styles.feedbackHeader}>
              <View style={styles.feedbackLeft}>
                <MessageSquareHeart size={15} color="#059669" />
                <Text style={styles.feedbackTracking}>{fb.trackingNo}</Text>
              </View>
              <View style={styles.starsInline}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={13}
                    color={s <= (fb.rating || 0) ? '#F59E0B' : '#CBD5E1'}
                    fill={s <= (fb.rating || 0) ? '#F59E0B' : 'none'}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.feedbackMeta}>
              ผู้รับ: {fb.recipientName} • ผู้ส่ง: {fb.staff?.name || '-'}
            </Text>
            {fb.feedback ? (
              <Text style={styles.feedbackBody}>"{fb.feedback}"</Text>
            ) : null}
          </View>
        ))
      )}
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
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    gap: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 12,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    alignItems: 'center',
  },
  kpiIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  kpiNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  kpiLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  leaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    gap: 10,
  },
  leaderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2563EB',
  },
  staffName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  staffDept: {
    fontSize: 11,
    color: '#64748B',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  ratingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  barBg: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  leaderMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  feedbackCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    gap: 6,
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feedbackLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackTracking: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  starsInline: {
    flexDirection: 'row',
    gap: 2,
  },
  feedbackMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  feedbackBody: {
    fontSize: 13,
    color: '#334155',
    fontStyle: 'italic',
  },
});
