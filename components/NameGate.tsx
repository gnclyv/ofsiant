'use client';

import { useState } from 'react';
import { saveIdentity } from '@/lib/identity';

export default function NameGate({ onDone }: { onDone: (name: string, userId: string) => void }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const identity = saveIdentity(trimmed);
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: identity.userId, name: trimmed }),
      });
      if (!res.ok) throw new Error();
      onDone(trimmed, identity.userId);
    } catch {
      setError('Giriş alınmadı — internetə baxıb yenidən cəhd edin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-2xl mb-4">
            🎭
          </div>
          <h1 className="font-display text-3xl font-semibold text-cream mb-2">Zal Lenti</h1>
          <p className="text-muted text-sm">
            Şifrə yoxdur. Sadəcə adını yaz — postlar anonim görünür, sən sadəcə öz bəyəndiklərini
            və şərhlərini izləyə biləsən deyə adın lazımdır.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Adın (məs: Vəli)"
            maxLength={40}
            autoFocus
            className="w-full bg-surface border border-line rounded-xl px-4 py-3.5 text-cream placeholder-muted/60 text-base focus:outline-none focus:ring-2 focus:ring-gold/50"
          />
          {error && <p className="text-rust text-xs">{error}</p>}
          <button
            type="submit"
            disabled={!name.trim() || loading}
            className="w-full py-3.5 rounded-xl bg-gold text-[#14130f] font-semibold text-base disabled:opacity-40 active:scale-[0.98] transition"
          >
            {loading ? 'Girirəm...' : 'Lentə keç →'}
          </button>
        </form>
      </div>
    </div>
  );
}
