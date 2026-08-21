'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Composer from './Composer';
import PostCard from './PostCard';
import CommentDrawer from './CommentDrawer';
import Avatar from './Avatar';
import type { Post } from '@/lib/types';
import type { SessionUser } from '@/lib/useSession';

export default function Feed({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeComments, setActiveComments] = useState<Post | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/users/${user.id}`)
      .then((r) => r.json())
      .then((d) => setPendingCount(d.profile?.pending_request_count || 0))
      .catch(() => {});
  }, [user.id]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      setPosts(data.posts || []);
      setCursor(data.nextCursor);
      setHasMore(Boolean(data.nextCursor));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || !cursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/posts?cursor=${encodeURIComponent(cursor)}`);
      const data = await res.json();
      setPosts((prev) => [...prev, ...(data.posts || [])]);
      setCursor(data.nextCursor);
      setHasMore(Boolean(data.nextCursor));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, hasMore, loadingMore]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  function handlePosted(post: Post) {
    setPosts((prev) => [post, ...prev]);
  }

  function handleCommentAdded(postId: string) {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p)));
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <header className="flex items-center justify-between mb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-muted uppercase">Zal Lenti</p>
          <h1 className="font-display text-2xl font-semibold text-cream">Salam, {user.username} 👋</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/people"
            className="w-9 h-9 rounded-full bg-surface2 border border-line flex items-center justify-center text-sm hover:border-teal/50 transition"
            title="Komanda"
          >
            👥
          </Link>
          <div className="relative">
            <button onClick={() => setMenuOpen((v) => !v)} className="relative block">
              <Avatar url={user.avatar_url} name={user.username} size={36} />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rust text-[9px] text-white flex items-center justify-center font-mono">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-20 w-44 bg-surface border border-line rounded-xl overflow-hidden shadow-xl">
                  <Link
                    href={`/profile/${user.id}`}
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-cream hover:bg-surface2 transition"
                  >
                    🎭 Profilim
                  </Link>
                  <button
                    onClick={onLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-rust hover:bg-surface2 transition"
                  >
                    ⏻ Çıxış
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mb-5">
        <Composer user={user} onPosted={handlePosted} />
      </div>

      {loading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-surface border border-line animate-pulse" />
          ))}
        </div>
      )}

      {!loading && posts.length === 0 && (
        <div className="text-center py-16 border border-dashed border-line rounded-2xl">
          <p className="text-3xl mb-3">🫙</p>
          <p className="text-muted text-sm">Hələ heç nə paylaşılmayıb. İlk postu sən yaz!</p>
        </div>
      )}

      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onOpenComments={setActiveComments} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-10 flex items-center justify-center">
        {loadingMore && <span className="text-muted text-xs font-mono">yüklənir...</span>}
        {!hasMore && posts.length > 0 && <span className="text-muted/50 text-xs font-mono">— lentin sonu —</span>}
      </div>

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
