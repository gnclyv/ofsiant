'use client';

import { useRef, useState } from 'react';
import type { Post } from '@/lib/types';

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

// Şəkil BİRBAŞA brauzerdən Cloudinary-ə yüklənir (unsigned preset ilə) —
// Vercel funksiyası heç vaxt şəkil faylını görmür. Bu, həm sürətlidir, həm də
// serverless funksiya müddətini/"token" istifadəsini minimuma endirir.
async function uploadToCloudinary(file: File, onProgress: (pct: number) => void): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Cloudinary konfiqurasiyası tapılmadı (.env dəyişənlərini yoxlayın).');
  }
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        resolve(data.secure_url as string);
      } else {
        reject(new Error('Şəkil yüklənmədi.'));
      }
    };
    xhr.onerror = () => reject(new Error('Şəbəkə xətası.'));
    xhr.send(form);
  });
}

export default function Composer({
  userId,
  onPosted,
}: {
  userId: string;
  onPosted: (post: Post) => void;
}) {
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickFile(f: File | null) {
    setFile(f);
    setError('');
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  function reset() {
    setCaption('');
    pickFile(null);
    setProgress(0);
    setOpen(false);
  }

  async function submit() {
    if (!caption.trim() && !file) return;
    setPosting(true);
    setError('');
    try {
      let imageUrl: string | null = null;
      if (file) {
        imageUrl = await uploadToCloudinary(file, setProgress);
      }
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, caption: caption.trim() || null, imageUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Xəta baş verdi.');
      onPosted(data.post);
      reset();
    } catch (err: any) {
      setError(err.message || 'Paylaşılmadı, yenidən cəhd edin.');
    } finally {
      setPosting(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full text-left bg-surface border border-line rounded-2xl px-4 py-3.5 text-muted text-sm hover:border-gold/40 transition flex items-center gap-3"
      >
        <span className="w-8 h-8 rounded-full bg-surface2 border border-line flex items-center justify-center text-sm">✎</span>
        Zalda nə baş verir? Anonim paylaş...
      </button>
    );
  }

  return (
    <div className="bg-surface border border-gold/30 rounded-2xl p-4 animate-rise">
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Anonim yaz... (məs: bugünkü zarafat, bir hadisə, təşəkkür)"
        maxLength={500}
        rows={3}
        autoFocus
        className="w-full bg-transparent text-cream placeholder-muted/60 text-sm resize-none focus:outline-none"
      />

      {preview && (
        <div className="relative mt-2 rounded-xl overflow-hidden border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="w-full max-h-72 object-cover" />
          <button
            onClick={() => pickFile(null)}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white text-xs flex items-center justify-center"
          >
            ✕
          </button>
          {posting && file && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-black/30">
              <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}

      {error && <p className="text-rust text-xs mt-2">{error}</p>}

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => pickFile(e.target.files?.[0] || null)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-lg bg-surface2 border border-line flex items-center justify-center hover:border-teal/50 transition text-base"
            title="Şəkil əlavə et"
          >
            🖼️
          </button>
          <span className="text-[11px] text-muted font-mono">anonim olaraq göndəriləcək</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={reset} className="px-3 py-2 rounded-lg text-xs text-muted hover:text-cream transition">
            Ləğv et
          </button>
          <button
            onClick={submit}
            disabled={posting || (!caption.trim() && !file)}
            className="px-4 py-2 rounded-lg bg-gold text-[#14130f] text-xs font-semibold disabled:opacity-40 active:scale-[0.98] transition"
          >
            {posting ? 'Göndərilir...' : 'Paylaş'}
          </button>
        </div>
      </div>
    </div>
  );
}
