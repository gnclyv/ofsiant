import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest, NextResponse } from 'next/server';

// Bu fayl EDGE-SAFE-dir (yalnız jose/Web Crypto istifadə edir — bcrypt YOXDUR).
// Şifrə hash/verify funksiyaları qəsdən lib/password.ts-dədir, ki, bu fayl edge
// runtime-lı route-lara (posts, follow, comments və s.) təhlükəsiz import oluna bilsin.

export const SESSION_COOKIE_NAME = 'zl_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 gün

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET təyin olunmayıb — .env.local faylını yoxlayın.');
  }
  return new TextEncoder().encode(secret);
}

// --- Sessiya token-i (JWT, Web Crypto ilə — edge runtime-da da işləyir) ---
export type SessionPayload = { id: string; username: string };

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.id === 'string' && typeof payload.username === 'string') {
      return { id: payload.id, username: payload.username };
    }
    return null;
  } catch {
    return null;
  }
}

export function attachSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}

// Sorğu daxilində cookie-dən istifadəçini oxuyur. bcrypt ehtiyac olmadığı üçün
// bu funksiya edge runtime-lı route-larda da təhlükəsiz istifadə oluna bilər.
export async function getSessionUser(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
}
