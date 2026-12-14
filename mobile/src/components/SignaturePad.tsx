import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  GestureResponderEvent,
  Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Eraser, Check, PenTool } from 'lucide-react-native';
import { showAlert } from '../utils/alert';

interface SignaturePadProps {
  onSave: (svgPathData: string) => void;
  onCancel?: () => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onSave, onCancel }) => {
  const [paths, setPaths] = useState<string[]>([]);
  const pathsRef = useRef<string[]>([]);
  const currentPathRef = useRef<string>('');
  const isDrawingWebRef = useRef<boolean>(false);

  const startStroke = (x: number, y: number) => {
    const startCmd = `M ${Math.round(x)} ${Math.round(y)}`;
    currentPathRef.current = startCmd;
    const next = [...pathsRef.current, startCmd];
    pathsRef.current = next;
    setPaths(next);
  };

  const moveStroke = (x: number, y: number) => {
    if (!currentPathRef.current) return;
    currentPathRef.current += ` L ${Math.round(x)} ${Math.round(y)}`;
    const next = [...pathsRef.current];
    if (next.length > 0) {
      next[next.length - 1] = currentPathRef.current;
      pathsRef.current = next;
      setPaths(next);
    }
  };

  const endStroke = () => {
    currentPathRef.current = '';
    isDrawingWebRef.current = false;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        const { locationX, locationY } = evt.nativeEvent;
        startStroke(locationX, locationY);
      },
      onPanResponderMove: (evt: GestureResponderEvent) => {
        const { locationX, locationY } = evt.nativeEvent;
        moveStroke(locationX, locationY);
      },
      onPanResponderRelease: () => {
        endStroke();
      },
      onPanResponderTerminate: () => {
        endStroke();
      },
    })
  ).current;

  const getWebLocalPoint = (evt: {
    clientX: number;
    clientY: number;
    currentTarget: { getBoundingClientRect: () => { left: number; top: number } };
  }) => {
    const rect = evt.currentTarget.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  };

  const webPointerHandlers =
    Platform.OS === 'web'
      ? {
          onPointerDown: (evt: any) => {
            evt.preventDefault?.();
            evt.currentTarget?.setPointerCapture?.(evt.pointerId);
            isDrawingWebRef.current = true;
            const { x, y } = getWebLocalPoint(evt);
            startStroke(x, y);
          },
          onPointerMove: (evt: any) => {
            if (!isDrawingWebRef.current) return;
            evt.preventDefault?.();
            const { x, y } = getWebLocalPoint(evt);
            moveStroke(x, y);
          },
          onPointerUp: () => {
            endStroke();
          },
          onPointerCancel: () => {
            endStroke();
          },
        }
      : panResponder.panHandlers;

  const handleClear = () => {
    pathsRef.current = [];
    currentPathRef.current = '';
    isDrawingWebRef.current = false;
    setPaths([]);
  };

  const handleConfirm = () => {
    if (pathsRef.current.length === 0) {
      showAlert('แจ้งเตือน', 'กรุณาลงลายมือชื่อบนหน้าจอก่อนกดยืนยัน');
      return;
    }
    const fullSvgString = pathsRef.current.join(' ');
    onSave(fullSvgString);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <PenTool size={18} color="#2563EB" />
          <Text style={styles.title}>ลงลายมือชื่อดิจิทัลสด (Digital Signature)</Text>
        </View>
        <Text style={styles.subtitle}>ใช้นิ้วหรือเมาส์ตวัดเซ็นชื่อในกรอบด้านล่าง</Text>
      </View>

      <View
        style={[
          styles.canvasContainer,
          Platform.OS === 'web' &&
            ({ touchAction: 'none', userSelect: 'none', cursor: 'crosshair' } as any),
        ]}
        {...webPointerHandlers}
      >
        <Svg
          width="100%"
          height="100%"
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          pointerEvents="none"
        >
          {paths.map((p, idx) => (
            <Path
              key={idx}
              d={p}
              stroke="#0F172A"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </Svg>

        {paths.length === 0 && (
          <View style={styles.placeholder} pointerEvents="none">
            <Text style={styles.placeholderText}>เซ็นชื่อที่นี่ (Sign Here)</Text>
            <View style={styles.signLine} />
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
          <Eraser size={18} color="#64748B" />
          <Text style={styles.clearButtonText}>ล้างลายเซ็น</Text>
        </TouchableOpacity>

        <View style={styles.actionButtons}>
          {onCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>ยกเลิก</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
            <Check size={18} color="#FFFFFF" />
            <Text style={styles.confirmButtonText}>บันทึกลายเซ็น</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  header: {
    marginBottom: 12,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  canvasContainer: {
    height: 180,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    alignItems: 'center',
    width: '80%',
  },
  placeholderText: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 10,
    fontWeight: '500',
  },
  signLine: {
    width: '100%',
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  clearButtonText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  cancelButtonText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  confirmButtonText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
