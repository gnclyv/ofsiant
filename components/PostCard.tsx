'use client';

import { useState } from 'react';
import ScrollReveal from './ScrollReveal';
import type { Post } from '@/lib/types';

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'indicə';
  if (mins < 60) return `${mins} dəq əvvəl`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} saat əvvəl`;
  const days = Math.floor(hours / 24);
  return `${days} gün əvvəl`;
}

export default function PostCard({
  post,
  userId,
  onOpenComments,
}: {
  post: Post;
  userId: string;
  onOpenComments: (post: Post) => void;
}) {
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [popping, setPopping] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggleLike() {
    if (busy) return;
    setBusy(true);
    const optimisticLiked = !liked;
    setLiked(optimisticLiked);
    setLikeCount((c) => c + (optimisticLiked ? 1 : -1));
    setPopping(true);
    setTimeout(() => setPopping(false), 350);
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok) {
        setLiked(data.liked);
        setLikeCount(data.likeCount);
      }
    } catch {
      // sənədsiz uğursuzluq halında UI-ı geri qaytar
      setLiked(!optimisticLiked);
      setLikeCount((c) => c + (optimisticLiked ? -1 : 1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollReveal>
      <article className="bg-surface border border-line rounded-2xl overflow-hidden">
        {post.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image_url} alt="" loading="lazy" className="w-full max-h-[520px] object-cover" />
        )}

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-6 h-6 rounded-full bg-violet/15 border border-violet/30 flex items-center justify-center text-[10px]">
              🎭
            </span>
            <span className="text-[11px] font-mono text-muted uppercase tracking-wider">
              Anonim {post.is_mine && <span className="text-gold">· sən</span>}
            </span>
            <span className="text-[11px] text-muted/70 ml-auto font-mono">{timeAgo(post.created_at)}</span>
          </div>

          {post.caption && <p className="text-cream text-sm leading-relaxed whitespace-pre-wrap">{post.caption}</p>}

          <div className="flex items-center gap-4 mt-3.5 pt-3.5 border-t border-line/60">
            <button
              onClick={toggleLike}
              className={`heart-btn ${liked ? 'liked' : ''} flex items-center gap-1.5 text-sm text-muted hover:text-rust transition`}
            >
              <svg
                width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className={popping ? 'animate-pop' : ''}
              >
                <path d="M12 21s-6.7-4.35-9.5-8.3C.7 9.6 1.6 6 4.8 4.9c2-.7 4 .1 5.2 1.9 1.2-1.8 3.2-2.6 5.2-1.9C18.4 6 19.3 9.6 17.5 12.7 14.7 16.65 12 21 12 21z" />
              </svg>
              <span className="font-mono text-xs">{likeCount}</span>
            </button>

            <button
              onClick={() => onOpenComments(post)}
              className="flex items-center gap-1.5 text-sm text-muted hover:text-teal transition"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              <span className="font-mono text-xs">{post.comment_count}</span>
            </button>
          </div>
        </div>
      </article>
    </ScrollReveal>
  );
}
