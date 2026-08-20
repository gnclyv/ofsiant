'use client';

import { useState } from 'react';
import type { FollowStatus } from '@/lib/types';

export default function FollowButton({
  myId,
  targetId,
  status,
  onChange,
  size = 'md',
}: {
  myId: string;
  targetId: string;
  status: FollowStatus;
  onChange?: (next: FollowStatus) => void;
  size?: 'sm' | 'md';
}) {
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<FollowStatus>(status);

  if (local === 'self') return null;

  async function act() {
    if (busy) return;
    setBusy(true);
    try {
      if (local === 'none') {
        const res = await fetch(`/api/users/${targetId}/follow`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: myId }),
        });
        const data = await res.json();
        if (res.ok) {
          setLocal(data.follow_status);
          onChange?.(data.follow_status);
        }
      } else {
        const res = await fetch(`/api/users/${targetId}/follow`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: myId }),
        });
        if (res.ok) {
          setLocal('none');
          onChange?.('none');
        }
      }
    } finally {
      setBusy(false);
    }
  }

  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';

  const styles: Record<FollowStatus, string> = {
    none: 'bg-gold text-[#14130f] font-semibold hover:brightness-110',
    pending: 'bg-surface2 border border-line text-muted hover:border-rust/40 hover:text-rust',
    accepted: 'bg-surface2 border border-sage/40 text-sage hover:border-rust/40 hover:text-rust',
    self: '',
  };

  const labels: Record<FollowStatus, string> = {
    none: '+ İzlə',
    pending: 'Gözlənilir ⏳',
    accepted: 'İzləyirsən ✓',
    self: '',
  };

  return (
    <button
      onClick={act}
      disabled={busy}
      className={`rounded-lg ${pad} transition active:scale-[0.97] disabled:opacity-50 ${styles[local]}`}
    >
      {busy ? '...' : labels[local]}
    </button>
  );
}
