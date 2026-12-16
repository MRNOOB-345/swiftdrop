import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { showAlert } from './alert';

const MAX_WEB_IMAGE_DIM = 800;
const WEB_JPEG_QUALITY = 0.65;

function resizeWebFileToDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > MAX_WEB_IMAGE_DIM || height > MAX_WEB_IMAGE_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_WEB_IMAGE_DIM) / width);
            width = MAX_WEB_IMAGE_DIM;
          } else {
            width = Math.round((width * MAX_WEB_IMAGE_DIM) / height);
            height = MAX_WEB_IMAGE_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', WEB_JPEG_QUALITY);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.src = objectUrl;
  });
}

function captureWebPhoto(source: 'camera' | 'library'): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') {
      input.setAttribute('capture', 'environment');
    }

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('focus', handleFocusBack);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };

    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const handleFocusBack = () => {
      setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          finish(null);
        }
      }, 450);
    };

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      const dataUrl = await resizeWebFileToDataUrl(file);
      finish(dataUrl);
    };

    (input as HTMLInputElement & { oncancel?: () => void }).oncancel = () => {
      finish(null);
    };

    window.addEventListener('focus', handleFocusBack, { once: true });
    input.style.display = 'none';
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Capture or pick an image across Android, iOS, and Web,
 * returning a compressed JPEG Data URL ready to store in PostgreSQL.
 */
export async function capturePhotoAsDataUrl(
  source: 'camera' | 'library'
): Promise<string | null> {
  if (Platform.OS === 'web') {
    return captureWebPhoto(source);
  }

  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showAlert('ต้องได้รับอนุญาต', 'กรุณาเปิดสิทธิ์การใช้งานกล้องเพื่อถ่ายภาพหลักฐาน');
        return null;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.45,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]?.base64) {
        return `data:image/jpeg;base64,${result.assets[0].base64}`;
      }
      return null;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('ต้องได้รับอนุญาต', 'กรุณาเปิดสิทธิ์เข้าถึงคลังภาพเพื่อเลือกรูปถ่าย');
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.45,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]?.base64) {
      return `data:image/jpeg;base64,${result.assets[0].base64}`;
    }
    return null;
  } catch (err) {
    console.error('capturePhotoAsDataUrl error:', err);
    showAlert('ข้อผิดพลาด', 'ไม่สามารถเปิดกล้องหรือคลังภาพได้');
    return null;
  }
}
