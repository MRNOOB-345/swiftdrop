import crypto from 'crypto';

const PIN_SALT = 'swiftdrop-pin-v1:';
export const DEFAULT_DEMO_PIN = '1234';

export const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  department: true,
  phone: true,
  createdAt: true,
} as const;

const DEMO_QUICK_EMAILS = new Set([
  'staff@swiftdrop.internal',
  'staff2@swiftdrop.internal',
  'wipada@college.internal',
  'kriengkrai@college.internal',
]);

export function hashPin(pin: string): string {
  return crypto
    .createHash('sha256')
    .update(`${PIN_SALT}${pin}`)
    .digest('hex');
}

export function verifyPin(pin: string, pinHash?: string | null): boolean {
  const expectedHash = pinHash || hashPin(DEFAULT_DEMO_PIN);
  const candidateHash = hashPin(pin);
  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(expectedHash, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function isValidPinFormat(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

export function isDemoQuickEmail(email: string): boolean {
  return DEMO_QUICK_EMAILS.has(email.trim().toLowerCase());
}
