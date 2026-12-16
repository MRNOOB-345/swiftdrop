import { Platform, Share } from 'react-native';
import { Parcel } from '../types';
import { showAlert } from './alert';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function formatPriorityTh(priority?: string): string {
  if (priority === 'URGENT') return 'ด่วนมาก';
  if (priority === 'FRAGILE') return 'แตกหักง่าย';
  return 'ทั่วไป';
}

function formatStatusTh(status: string): string {
  if (status === 'PENDING') return 'รอนำจ่าย';
  if (status === 'IN_TRANSIT') return 'กำลังนำส่ง';
  if (status === 'DELIVERED') return 'ส่งมอบสำเร็จ';
  return status;
}

function formatDeliveryTypeTh(type?: string | null): string {
  if (type === 'SIGNATURE') return 'เซ็นชื่อดิจิทัล';
  if (type === 'PHOTO_DROP') return 'ภาพถ่ายจุดวางของ';
  return '-';
}

function formatDateTh(iso?: string | null): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('th-TH');
  } catch {
    return iso;
  }
}

export async function exportParcelsToCsv(parcels: Parcel[]): Promise<void> {
  if (parcels.length === 0) {
    showAlert('ไม่มีข้อมูล', 'ยังไม่มีรายการพัสดุสำหรับส่งออกรายงาน CSV');
    return;
  }

  const headers = [
    'เลขพัสดุ',
    'ผู้รับ',
    'ปลายทาง',
    'ความด่วน',
    'สถานะ',
    'ผู้จัดส่ง',
    'รูปแบบการส่ง',
    'คะแนนดาว',
    'รีวิว',
    'เวลารับเข้า',
    'เวลาเริ่มนำส่ง',
    'เวลาส่งมอบ',
  ];

  const rows = parcels.map((p) => [
    p.trackingNo,
    p.recipientName,
    p.destination,
    formatPriorityTh(p.priority),
    formatStatusTh(p.status),
    p.staff?.name || '-',
    formatDeliveryTypeTh(p.deliveryType),
    p.rating ? `${p.rating}/5` : '-',
    p.feedback || '-',
    formatDateTh(p.createdAt),
    formatDateTh(p.pickedUpAt),
    formatDateTh(p.deliveredAt),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  if (Platform.OS === 'web') {
    try {
      const dateStr = new Date().toISOString().slice(0, 10);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `swiftdrop-report-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showAlert('ส่งออกสำเร็จ', 'ดาวน์โหลดไฟล์รายงาน Excel (CSV) เรียบร้อยแล้ว');
    } catch (err) {
      console.error('Web CSV export failed:', err);
      showAlert('ข้อผิดพลาด', 'ไม่สามารถดาวน์โหลดไฟล์ CSV ได้');
    }
    return;
  }

  try {
    await Share.share({
      title: 'SwiftDrop Report CSV',
      message: csvContent,
    });
  } catch (err) {
    console.error('Native CSV share failed:', err);
    showAlert('ข้อผิดพลาด', 'ไม่สามารถแชร์รายงาน CSV ได้');
  }
}
