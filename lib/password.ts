import bcrypt from 'bcryptjs';

// Bu fayl YALNIZ Node.js runtime-lı route-larda (register/login) import olunmalıdır.
// bcryptjs Node-un 'crypto' modulunu tələb edir və edge runtime-da işləmir — buna görə
// bu funksiyalar qəsdən lib/auth.ts-dən (edge-safe) ayrı saxlanılıb.
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
