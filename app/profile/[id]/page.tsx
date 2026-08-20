'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import FollowButton from '@/components/FollowButton';
import UserListDrawer from '@/components/UserListDrawer';
import { getStoredIdentity } from '@/lib/identity';
import type { FollowRequest, FollowStatus, Profile } from '@/lib/types';

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [myId, setMyId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState<'followers' | 'following' | null>(null);
  const [requests, setRequests] = useState<FollowRequest[]>([]);
  const [privacyBusy, setPrivacyBusy] = useState(false);

  useEffect(() => {
    const identity = getStoredIdentity();
    if (!identity) {
      router.replace('/');
      return;
    }
    setMyId(identity.userId);
  }, [router]);

  async function loadProfile(uid: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${params.id}?uid=${uid}`);
      const data = await res.json();
      if (res.ok) setProfile(data.profile);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (myId) loadProfile(myId);
  }, [myId, params.id]);

  useEffect(() => {
    if (!myId || !profile?.is_me) return;
    fetch(`/api/me/requests?uid=${myId}`)
      .then((r) => r.json())
      .then((d) => setRequests(d.requests || []));
  }, [myId, profile?.is_me, profile?.pending_request_count]);

  async function respondRequest(followerId: string, action: 'accept' | 'decline') {
    if (!myId) return;
    setRequests((prev) => prev.filter((r) => r.follower_id !== followerId));
    await fetch(`/api/requests/${followerId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: myId, action }),
    });
    if (action === 'accept' && profile) {
      setProfile({ ...profile, follower_count: profile.follower_count + 1, pending_request_count: Math.max(0, profile.pending_request_count - 1) });
    } else if (profile) {
      setProfile({ ...profile, pending_request_count: Math.max(0, profile.pending_request_count - 1) });
    }
  }

  async function togglePrivacy() {
    if (!myId || !profile || privacyBusy) return;
    setPrivacyBusy(true);
    const next = !profile.is_private;
    try {
      const res = await fetch(`/api/users/${myId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: myId, isPrivate: next }),
      });
      if (res.ok) setProfile({ ...profile, is_private: next });
    } finally {
      setPrivacyBusy(false);
    }
  }

  function handleFollowChange(next: FollowStatus) {
    if (!profile) return;
    const wasAccepted = profile.follow_status === 'accepted';
    const nowAccepted = next === 'accepted';
    let delta = 0;
    if (!wasAccepted && nowAccepted) delta = 1;
    if (wasAccepted && !nowAccepted) delta = -1;
    setProfile({ ...profile, follow_status: next, follower_count: profile.follower_count + delta });
  }

  if (!myId || loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="h-32 rounded-2xl bg-surface border border-line animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-md mx-auto px-4 py-10 text-center">
        <p className="text-muted text-sm">İstifadəçi tapılmadı.</p>
        <Link href="/" className="text-gold text-sm mt-2 inline-block">← Lentə qayıt</Link>
      </div>
    );
  }

  const locked = profile.is_private && profile.follow_status !== 'accepted' && !profile.is_me;

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <Link href="/" className="text-muted text-sm hover:text-cream transition mb-5 inline-block">← Lent</Link>

      <div className="bg-surface border border-line rounded-2xl p-5 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-violet/15 border border-violet/30 flex items-center justify-center text-2xl font-display text-violet mb-3">
          {profile.name.slice(0, 1).toUpperCase()}
        </div>
        <h1 className="font-display text-xl text-cream font-semibold flex items-center justify-center gap-1.5">
          {profile.name}
          {profile.is_private && <span title="Gizli profil" className="text-muted text-sm">🔒</span>}
        </h1>
        {profile.is_me && <p className="text-muted text-xs mt-1">Bu sənin profilindir</p>}

        <div className="flex items-center justify-center gap-6 mt-4">
          <button onClick={() => setDrawer('followers')} className="text-center">
            <div className="font-mono text-lg text-cream">{profile.follower_count}</div>
            <div className="text-[11px] text-muted uppercase tracking-wide">İzləyən</div>
          </button>
          <div className="w-px h-8 bg-line" />
          <button onClick={() => setDrawer('following')} className="text-center">
            <div className="font-mono text-lg text-cream">{profile.following_count}</div>
            <div className="text-[11px] text-muted uppercase tracking-wide">İzlədiyi</div>
          </button>
        </div>

        <div className="mt-4">
          {profile.is_me ? (
            <button
              onClick={togglePrivacy}
              disabled={privacyBusy}
              className="px-4 py-2 rounded-lg bg-surface2 border border-line text-xs text-muted hover:text-cream transition disabled:opacity-50"
            >
              {profile.is_private ? '🔒 Profil gizlidir — açmaq üçün klikləyin' : '🌐 Profil açıqdır — gizlətmək üçün klikləyin'}
            </button>
          ) : (
            <FollowButton myId={myId} targetId={profile.id} status={profile.follow_status} onChange={handleFollowChange} />
          )}
        </div>
      </div>

      {profile.is_me && requests.length > 0 && (
        <div className="mt-5 bg-surface border border-gold/30 rounded-2xl p-4">
          <h2 className="font-display text-base text-cream mb-3">İzləmə sorğuları ({requests.length})</h2>
          <div className="space-y-2">
            {requests.map((r) => (
              <div key={r.follower_id} className="flex items-center justify-between">
                <Link href={`/profile/${r.follower_id}`} className="text-sm text-cream hover:text-gold transition">
                  {r.follower_name}
                </Link>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => respondRequest(r.follower_id, 'accept')}
                    className="px-3 py-1.5 rounded-lg bg-sage/15 border border-sage/40 text-sage text-xs hover:bg-sage/25 transition"
                  >
                    Qəbul et
                  </button>
                  <button
                    onClick={() => respondRequest(r.follower_id, 'decline')}
                    className="px-3 py-1.5 rounded-lg bg-surface2 border border-line text-muted text-xs hover:text-rust hover:border-rust/40 transition"
                  >
                    Rədd et
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {locked && (
        <div className="mt-5 text-center py-10 border border-dashed border-line rounded-2xl">
          <p className="text-2xl mb-2">🔒</p>
          <p className="text-muted text-sm">Bu profil gizlidir.{profile.follow_status === 'pending' ? ' Sorğun göndərilib, təsdiq gözlənilir.' : ''}</p>
        </div>
      )}

      {drawer && (
        <UserListDrawer
          title={drawer === 'followers' ? 'İzləyənlər' : 'İzlədikləri'}
          url={`/api/users/${profile.id}/${drawer}?uid=${myId}`}
          myId={myId}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
