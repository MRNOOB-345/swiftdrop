import { Platform } from 'react-native';

// ใส่ URL ของ Render Web Service ที่นี่ (เช่น 'https://swiftdrop-xxxx.onrender.com')
// หากปล่อยว่างไว้ แอปจะใช้ localhost (บน Web) หรือ IP ในวง Wi-Fi เดียวกัน (บน Expo Go)
export const CLOUD_SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://swiftdrop-235j.onrender.com';

// IP ของเครื่องคอมพิวเตอร์ในวง Wi-Fi เดียวกัน (ใช้เฉพาะตอนรันทดสอบ Local ผ่าน Expo Go)
export const SERVER_HOST = '192.168.100.64';
export const SERVER_PORT = 5000;

const LOCAL_URL =
  Platform.select({
    web: 'http://localhost:5000',
    default: `http://${SERVER_HOST}:${SERVER_PORT}`,
  }) || 'http://localhost:5000';

export const BASE_URL = CLOUD_SERVER_URL.trim().replace(/\/+$/, '') || LOCAL_URL;

export const API_URL = `${BASE_URL}/api`;
export const SOCKET_URL = BASE_URL;
