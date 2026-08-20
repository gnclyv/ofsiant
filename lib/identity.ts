'use client';

const ID_KEY = 'zal_lenti_uid';
const NAME_KEY = 'zal_lenti_name';

export function getStoredIdentity(): { userId: string; name: string } | null {
  if (typeof window === 'undefined') return null;
  const userId = localStorage.getItem(ID_KEY);
  const name = localStorage.getItem(NAME_KEY);
  if (!userId || !name) return null;
  return { userId, name };
}

export function saveIdentity(name: string): { userId: string; name: string } {
  const existingId = localStorage.getItem(ID_KEY);
  const userId = existingId || crypto.randomUUID();
  localStorage.setItem(ID_KEY, userId);
  localStorage.setItem(NAME_KEY, name);
  return { userId, name };
}

export function clearIdentity() {
  localStorage.removeItem(ID_KEY);
  localStorage.removeItem(NAME_KEY);
}
