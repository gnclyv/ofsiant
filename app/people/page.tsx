'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import FollowButton from '@/components/FollowButton';
import { getStoredIdentity } from '@/lib/identity';
import type { UserSummary } from '@/lib/types';

export default function PeoplePage() {
  const router = useRouter();
  const [myId, setMyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const identity = getStoredIdentity();
    if (!identity) { router.replace('/'); return; }
    setMyId(identity.userId);
  }, [router]);

  useEffect(() => {
    if (!myId) return;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/users/search?uid=${myId}&q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setUsers(data.users || []);
      } finally {
        setLoading(false);
      }
    }, 250); // debounce — hər hərfdə sorğu getməsin
    return () => clearTimeout(t);
  }, [myId, query]);

  if (!myId) return <div className="min-h-screen" />;

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <Link href="/" className="text-muted text-sm hover:text-cream transition mb-4 inline-block">← Lent</Link>

      <h1 className="font-display text-2xl text-cream font-semibold mb-4">Komanda</h1>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Adla axtar..."
        className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-cream placeholder-muted/60 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-gold/40"
      />

      {loading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-xl bg-surface border border-line animate-pulse" />)}
        </div>
      )}

      {!loading && users.length === 0 && (
        <p className="text-muted text-sm text-center py-10">Heç kim tapılmadı.</p>
      )}

      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between bg-surface border border-line rounded-xl px-3.5 py-3">
            <Link href={`/profile/${u.id}`} className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-violet/15 border border-violet/30 flex items-center justify-center text-sm shrink-0">
                {u.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-sm text-cream truncate flex items-center gap-1">
                {u.name}
                {u.is_private && <span className="text-muted text-xs">🔒</span>}
              </span>
            </Link>
            <FollowButton myId={myId} targetId={u.id} status={u.follow_status} size="sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
