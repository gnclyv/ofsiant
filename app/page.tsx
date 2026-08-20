'use client';

import { useEffect, useState } from 'react';
import NameGate from '@/components/NameGate';
import Feed from '@/components/Feed';
import { getStoredIdentity } from '@/lib/identity';

export default function Home() {
  const [identity, setIdentity] = useState<{ userId: string; name: string } | null | undefined>(undefined);

  useEffect(() => {
    setIdentity(getStoredIdentity());
  }, []);

  if (identity === undefined) {
    return <div className="min-h-screen" />; // ilk render zamanı yalnış yanıp-sönməsin deyə boş saxlanılır
  }

  if (!identity) {
    return <NameGate onDone={(name, userId) => setIdentity({ name, userId })} />;
  }

  return <Feed userId={identity.userId} name={identity.name} />;
}
