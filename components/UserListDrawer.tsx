'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import FollowButton from './FollowButton';
import Avatar from './Avatar';
import type { FollowStatus } from '@/lib/types';

type ListUser = { id: string; username: string; avatar_url: string | null; is_verified: boolean; follow_status: FollowStatus };

export default function UserListDrawer({
  title,
  url,
  onClose,
}: {
  title: string;
  url: string;
  onClose: () => void;
}) {
  const [users, setUsers] = useState<ListUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(url);
        const data = await res.json();
        if (!cancelled) setUsers(data.users || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [url]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full sm:max-w-sm bg-surface border border-line rounded-t-2xl sm:rounded-2xl max-h-[75vh] flex flex-col animate-rise">
        <div className="flex items-center justify-between px-4 py-3 border-b border-line/60 shrink-0">
          <h3 className="font-display text-lg text-cream">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-surface2 border border-line text-muted hover:text-cream transition">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2">
          {loading && <p className="text-muted text-sm text-center py-8">Yüklənir...</p>}
          {!loading && users.length === 0 && <p className="text-muted text-sm text-center py-8">Siyahı boşdur.</p>}
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-2 py-2.5 rounded-xl hover:bg-surface2/60 transition">
              <Link href={`/profile/${u.id}`} onClick={onClose} className="flex items-center gap-2.5 min-w-0">
                <Avatar url={u.avatar_url} name={u.username} size={32} />
                <span className="text-sm text-cream truncate flex items-center gap-1">
                  {u.username}
                  {u.is_verified && <span className="text-teal text-xs">✔️</span>}
                </span>
              </Link>
              <FollowButton targetId={u.id} status={u.follow_status} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
