'use client';

import { useCallback, useEffect, useState } from 'react';

export type SessionUser = {
  id: string;
  username: string;
  avatar_url: string | null;
  is_verified: boolean;
  is_admin: boolean;
  is_private: boolean;
};

export function useSession() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined); // undefined = hələ yüklənir
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }, []);

  return { user, loading, refresh, logout };
}
