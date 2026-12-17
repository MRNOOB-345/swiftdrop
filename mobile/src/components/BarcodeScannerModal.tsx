import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, QrCode, Sparkles, Camera } from 'lucide-react-native';

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (trackingNo: string) => void;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  visible,
  onClose,
  onScanned,
}) => {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const scannedRef = useRef(false);
  const [webStatus, setWebStatus] = useState<'loading' | 'active' | 'unsupported' | 'error'>('loading');
  const [webMessage, setWebMessage] = useState('กำลังเปิดกล้อง...');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!visible) {
      scannedRef.current = false;
      return;
    }

    if (Platform.OS !== 'web') {
      if (permission && !permission.granted && permission.canAskAgain) {
        requestPermission();
      }
      return;
    }

    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startWebScanner = async () => {
      try {
        setWebStatus('loading');
        setWebMessage('กำลังขอสิทธิ์เปิดกล้อง...');

        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {
          setWebStatus('unsupported');
          setWebMessage('เบราว์เซอร์นี้ไม่รองรับการเปิดกล้องสแกนโดยตรง');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;

        if (!DetectorCtor) {
          setWebStatus('unsupported');
          setWebMessage(
            'เปิดกล้องได้แล้ว แต่เบราว์เซอร์นี้ไม่รองรับ BarcodeDetector อัตโนมัติ (แนะนำ Chrome / Edge หรือใช้ปุ่มสุ่มเลขทดสอบด้านล่าง)'
          );
          return;
        }

        const detector = new DetectorCtor({
          formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'upc_e'],
        });
        setWebStatus('active');
        setWebMessage('หันกล้องไปที่บาร์โค้ดหรือ QR Code บนกล่องพัสดุ');

        const scanFrame = async () => {
          if (cancelled || scannedRef.current) return;
          try {
            if (videoRef.current && videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              const found = codes.find((c) => c.rawValue && c.rawValue.trim().length > 0);
              if (found?.rawValue) {
                scannedRef.current = true;
                onScanned(found.rawValue.trim());
                onClose();
                return;
              }
            }
          } catch {
            // Ignore transient frame detection errors
          }
          rafId = window.requestAnimationFrame(scanFrame);
        };

        rafId = window.requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setWebStatus('error');
          setWebMessage('ไม่พบกล้องหรือไม่ได้รับอนุญาตให้ใช้กล้อง');
        }
      }
    };

    startWebScanner();

    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [visible, permission?.granted]);

  const handleNativeBarcodeScanned = ({ data }: { data: string }) => {
    if (scannedRef.current || !data?.trim()) return;
    scannedRef.current = true;
    onScanned(data.trim());
    onClose();
  };

  const handleUseMockTracking = () => {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    onScanned(`SD-TH-${randomSuffix}`);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          { paddingTop: 16 + insets.top, paddingBottom: 16 + insets.bottom },
        ]}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <QrCode size={20} color="#2563EB" />
              <Text style={styles.title}>สแกนบาร์โค้ด / QR พัสดุ</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Scanner Viewport */}
          <View style={styles.viewport}>
            {Platform.OS === 'web' ? (
              <View style={styles.webCameraBox}>
                {React.createElement('video', {
                  ref: videoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: 16,
                  },
                })}
                <View style={styles.viewfinderOverlay} pointerEvents="none">
                  <View style={styles.scanFrame} />
                </View>
                {webStatus !== 'active' && (
                  <View style={styles.webStatusBanner}>
                    {webStatus === 'loading' && (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    )}
                    <Text style={styles.webStatusText}>{webMessage}</Text>
                  </View>
                )}
              </View>
            ) : !permission ? (
              <View style={styles.permissionBox}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={styles.permissionText}>กำลังตรวจสอบสิทธิ์กล้อง...</Text>
              </View>
            ) : !permission.granted ? (
              <View style={styles.permissionBox}>
                <Camera size={40} color="#64748B" />
                <Text style={styles.permissionText}>
                  แอปต้องได้รับสิทธิ์กล้องเพื่อสแกนบาร์โค้ด
                </Text>
                <TouchableOpacity
                  style={styles.grantBtn}
                  onPress={requestPermission}
                >
                  <Text style={styles.grantBtnText}>อนุญาตเปิดกล้อง</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.nativeCameraBox}>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: [
                      'qr',
                      'code128',
                      'code39',
                      'ean13',
                      'ean8',
                      'upc_a',
                      'upc_e',
                    ],
                  }}
                  onBarcodeScanned={handleNativeBarcodeScanned}
                />
                <View style={styles.viewfinderOverlay} pointerEvents="none">
                  <View style={styles.scanFrame} />
                  <Text style={styles.guideText}>
                    วางบาร์โค้ด / QR Code ให้อยู่ในกรอบ
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Fallback Demo Generator */}
          <TouchableOpacity style={styles.mockBtn} onPress={handleUseMockTracking}>
            <Sparkles size={16} color="#1D4ED8" />
            <Text style={styles.mockBtnText}>
              สุ่มเลขพัสดุทดสอบ (กรณีไม่มีบาร์โค้ดข้างตัว)
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  viewport: {
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    marginBottom: 14,
  },
  webCameraBox: {
    flex: 1,
    position: 'relative',
  },
  nativeCameraBox: {
    flex: 1,
    position: 'relative',
  },
  viewfinderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  scanFrame: {
    width: 220,
    height: 140,
    borderWidth: 2.5,
    borderColor: '#38BDF8',
    borderRadius: 16,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  guideText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  webStatusBanner: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 10,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  webStatusText: {
    color: '#FFFFFF',
    fontSize: 11,
    textAlign: 'center',
    flex: 1,
  },
  permissionBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  permissionText: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  grantBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  grantBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  mockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 12,
    borderRadius: 12,
  },
  mockBtnText: {
    fontSize: 13,
    color: '#1D4ED8',
    fontWeight: '700',
  },
});
