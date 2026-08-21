'use client';

import { useState } from 'react';

export default function AuthGate({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Xəta baş verdi.');
        return;
      }
      onDone();
    } catch {
      setError('Şəbəkə xətası — yenidən cəhd edin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-7">
          <div className="w-14 h-14 mx-auto rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-2xl mb-4">
            🍽️
          </div>
          <h1 className="font-display text-3xl font-semibold text-cream mb-2">Zal Lenti</h1>
          <p className="text-muted text-sm">Komandanın daxili lenti — hər kəsin öz şəxsi hesabı var.</p>
        </div>

        <div className="flex bg-surface2 border border-line rounded-xl p-1 mb-5">
          <button
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${mode === 'login' ? 'bg-gold text-[#14130f]' : 'text-muted'}`}
          >
            Giriş
          </button>
          <button
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${mode === 'register' ? 'bg-gold text-[#14130f]' : 'text-muted'}`}
          >
            Qeydiyyat
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="İstifadəçi adı (məs: nihad)"
            maxLength={20}
            autoCapitalize="none"
            autoFocus
            className="w-full bg-surface border border-line rounded-xl px-4 py-3.5 text-cream placeholder-muted/60 text-base focus:outline-none focus:ring-2 focus:ring-gold/50"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifrə"
            className="w-full bg-surface border border-line rounded-xl px-4 py-3.5 text-cream placeholder-muted/60 text-base focus:outline-none focus:ring-2 focus:ring-gold/50"
          />
          {mode === 'register' && (
            <p className="text-[11px] text-muted px-1">İstifadəçi adı 3-20 simvol (hərf/rəqəm/_), şifrə ən azı 6 simvol.</p>
          )}
          {error && <p className="text-rust text-xs px-1">{error}</p>}
          <button
            type="submit"
            disabled={!username.trim() || !password || loading}
            className="w-full py-3.5 rounded-xl bg-gold text-[#14130f] font-semibold text-base disabled:opacity-40 active:scale-[0.98] transition"
          >
            {loading ? 'Gözləyin...' : mode === 'login' ? 'Daxil ol' : 'Hesab yarat'}
          </button>
        </form>
      </div>
    </div>
  );
}
