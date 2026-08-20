'use client';

import { useEffect, useRef, useState } from 'react';
import type { Comment, Post } from '@/lib/types';

export default function CommentDrawer({
  post,
  userId,
  onClose,
  onCommentAdded,
}: {
  post: Post;
  userId: string;
  onClose: () => void;
  onCommentAdded: (postId: string) => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/posts/${post.id}/comments?uid=${userId}`);
        const data = await res.json();
        if (!cancelled) setComments(data.comments || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [post.id, userId]);

  async function send() {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, content: clean }),
      });
      const data = await res.json();
      if (res.ok) {
        setComments((c) => [...c, data.comment]);
        setText('');
        onCommentAdded(post.id);
        requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }));
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg bg-surface border border-line rounded-t-2xl sm:rounded-2xl max-h-[80vh] flex flex-col animate-rise">
        <div className="flex items-center justify-between px-4 py-3 border-b border-line/60 shrink-0">
          <h3 className="font-display text-lg text-cream">Şərhlər</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-surface2 border border-line text-muted hover:text-cream transition">✕</button>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {loading && <p className="text-muted text-sm text-center py-6">Yüklənir...</p>}
          {!loading && comments.length === 0 && (
            <p className="text-muted text-sm text-center py-6">Hələ şərh yoxdur. İlk şərhi sən yaz!</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2.5">
              <span className="w-7 h-7 rounded-full bg-violet/15 border border-violet/30 flex items-center justify-center text-[10px] shrink-0 mt-0.5">🎭</span>
              <div className="bg-surface2 rounded-xl rounded-tl-sm px-3 py-2 text-sm text-cream max-w-[85%]">
                <p className="whitespace-pre-wrap">{c.content}</p>
                {c.is_mine && <span className="text-[10px] text-gold font-mono">sən</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-line/60 flex items-center gap-2 shrink-0">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
            placeholder="Anonim şərh yaz..."
            maxLength={300}
            className="flex-1 bg-surface2 border border-line rounded-xl px-3.5 py-2.5 text-sm text-cream placeholder-muted/60 focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
          <button
            onClick={send}
            disabled={!text.trim() || sending}
            className="px-4 py-2.5 rounded-xl bg-gold text-[#14130f] text-sm font-semibold disabled:opacity-40 active:scale-[0.98] transition"
          >
            Göndər
          </button>
        </div>
      </div>
    </div>
  );
}
