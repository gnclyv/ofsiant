'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import FollowButton from '@/components/FollowButton';
import UserListDrawer from '@/components/UserListDrawer';
import Avatar from '@/components/Avatar';
import VerifiedBadge from '@/components/VerifiedBadge';
import CommentDrawer from '@/components/CommentDrawer';
import { useSession } from '@/lib/useSession';
import { uploadToCloudinary } from '@/lib/cloudinary';
import type { FollowRequest, FollowStatus, Post, Profile } from '@/lib/types';

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user: me, loading: sessionLoading } = useSession();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState<'followers' | 'following' | null>(null);
  const [requests, setRequests] = useState<FollowRequest[]>([]);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);

  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLocked, setPostsLocked] = useState(false);
  const [postsLoading, setPostsLoading] = useState(true);
  const [activeComments, setActiveComments] = useState<Post | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!sessionLoading && !me) router.replace('/');
  }, [sessionLoading, me, router]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${params.id}`);
      const data = await res.json();
      if (res.ok) setProfile(data.profile);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => { if (me) loadProfile(); }, [me, loadProfile]);

  const loadPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const res = await fetch(`/api/users/${params.id}/posts`);
      const data = await res.json();
      setPostsLocked(Boolean(data.locked));
      setPosts(data.posts || []);
    } finally {
      setPostsLoading(false);
    }
  }, [params.id]);

  useEffect(() => { if (me && profile) loadPosts(); }, [me, profile, loadPosts]);

  useEffect(() => {
    if (!me || !profile?.is_me) return;
    fetch('/api/me/requests')
      .then((r) => r.json())
      .then((d) => setRequests(d.requests || []));
  }, [me, profile?.is_me, profile?.pending_request_count]);

  async function respondRequest(followerId: string, action: 'accept' | 'decline') {
    setRequests((prev) => prev.filter((r) => r.follower_id !== followerId));
    await fetch(`/api/requests/${followerId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (action === 'accept' && profile) {
      setProfile({ ...profile, follower_count: profile.follower_count + 1, pending_request_count: Math.max(0, profile.pending_request_count - 1) });
    } else if (profile) {
      setProfile({ ...profile, pending_request_count: Math.max(0, profile.pending_request_count - 1) });
    }
  }

  async function togglePrivacy() {
    if (!profile || privacyBusy) return;
    setPrivacyBusy(true);
    const next = !profile.is_private;
    try {
      const res = await fetch(`/api/users/${profile.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPrivate: next }),
      });
      if (res.ok) setProfile({ ...profile, is_private: next });
    } finally {
      setPrivacyBusy(false);
    }
  }

  async function handleAvatarPick(file: File | null) {
    if (!file || !profile) return;
    setAvatarBusy(true);
    try {
      const url = await uploadToCloudinary(file);
      const res = await fetch(`/api/users/${profile.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: url }),
      });
      if (res.ok) setProfile({ ...profile, avatar_url: url } as any);
    } finally {
      setAvatarBusy(false);
    }
  }

  async function toggleVerified() {
    if (!profile || verifyBusy) return;
    setVerifyBusy(true);
    const next = !profile.is_verified;
    try {
      const res = await fetch(`/api/users/${profile.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified: next }),
      });
      if (res.ok) setProfile({ ...profile, is_verified: next });
    } finally {
      setVerifyBusy(false);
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
    if (nowAccepted) loadPosts();
  }

  function handleCommentAdded(postId: string) {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p)));
  }

  if (!me || loading) {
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
  const canSeePosts = profile.is_me || !postsLocked;

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <Link href="/" className="text-muted text-sm hover:text-cream transition mb-5 inline-block">← Lent</Link>

      <div className="bg-surface border border-line rounded-2xl p-5 text-center">
        <div className="relative w-16 h-16 mx-auto mb-3">
          <Avatar url={profile.avatar_url} name={profile.username} size={64} />
          {profile.is_me && (
            <>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleAvatarPick(e.target.files?.[0] || null)}
              />
              <button
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarBusy}
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gold text-[#14130f] text-[11px] flex items-center justify-center border-2 border-surface"
                title="Profil şəklini dəyiş"
              >
                {avatarBusy ? '...' : '✎'}
              </button>
            </>
          )}
        </div>

        <h1 className="font-display text-xl text-cream font-semibold flex items-center justify-center gap-1.5">
          {profile.username}
          {profile.is_verified && <VerifiedBadge size={17} />}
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

        <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
          {profile.is_me ? (
            <button
              onClick={togglePrivacy}
              disabled={privacyBusy}
              className="px-4 py-2 rounded-lg bg-surface2 border border-line text-xs text-muted hover:text-cream transition disabled:opacity-50"
            >
              {profile.is_private ? '🔒 Profil gizlidir — açmaq üçün klikləyin' : '🌐 Profil açıqdır — gizlətmək üçün klikləyin'}
            </button>
          ) : (
            <FollowButton targetId={profile.id} status={profile.follow_status} onChange={handleFollowChange} />
          )}

          {me.is_admin && !profile.is_me && (
            <button
              onClick={toggleVerified}
              disabled={verifyBusy}
              className="px-4 py-2 rounded-lg bg-surface2 border border-teal/40 text-teal text-xs hover:bg-teal/10 transition disabled:opacity-50"
            >
              {profile.is_verified ? '✔️ Mavi tiki al' : '✔️ Mavi tik ver'}
            </button>
          )}
        </div>
      </div>

      {profile.is_me && requests.length > 0 && (
        <div className="mt-5 bg-surface border border-gold/30 rounded-2xl p-4">
          <h2 className="font-display text-base text-cream mb-3">İzləmə sorğuları ({requests.length})</h2>
          <div className="space-y-2">
            {requests.map((r) => (
              <div key={r.follower_id} className="flex items-center justify-between">
                <Link href={`/profile/${r.follower_id}`} className="flex items-center gap-2 text-sm text-cream hover:text-gold transition">
                  <Avatar url={r.follower_avatar_url} name={r.follower_username} size={26} />
                  {r.follower_username}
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

      {!locked && (
        <div className="mt-6">
          <h2 className="font-display text-base text-cream mb-3">
            {profile.is_me ? 'Postların' : 'Postları'}
          </h2>
          {postsLoading && (
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-lg bg-surface border border-line animate-pulse" />)}
            </div>
          )}
          {!postsLoading && posts.length === 0 && (
            <p className="text-muted text-sm text-center py-8 border border-dashed border-line rounded-2xl">Hələ post yoxdur.</p>
          )}
          <div className="space-y-3">
            {posts.map((p) => (
              <button
                key={p.id}
                onClick={() => setActiveComments(p)}
                className="w-full text-left bg-surface border border-line rounded-xl overflow-hidden hover:border-gold/30 transition"
              >
                {p.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" className="w-full max-h-56 object-cover" />
                )}
                <div className="p-3">
                  {p.caption && <p className="text-cream text-sm line-clamp-2">{p.caption}</p>}
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-muted font-mono">
                    <span>❤️ {p.like_count}</span>
                    <span>💬 {p.comment_count}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {drawer && (
        <UserListDrawer
          title={drawer === 'followers' ? 'İzləyənlər' : 'İzlədikləri'}
          url={`/api/users/${profile.id}/${drawer}`}
          onClose={() => setDrawer(null)}
        />
      )}

      {activeComments && (
        <CommentDrawer
          post={activeComments}
          onClose={() => setActiveComments(null)}
          onCommentAdded={handleCommentAdded}
        />
      )}
    </div>
  );
}
