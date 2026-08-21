'use client';

import AuthGate from '@/components/AuthGate';
import Feed from '@/components/Feed';
import { useSession } from '@/lib/useSession';

export default function Home() {
  const { user, loading, refresh, logout } = useSession();

  if (loading && user === undefined) {
    return <div className="min-h-screen" />; // ilk yüklənmə zamanı yanıp-sönmə olmasın
  }

  if (!user) {
    return <AuthGate onDone={refresh} />;
  }

  return <Feed user={user} onLogout={logout} />;
}
