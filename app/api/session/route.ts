import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Login = sadəcə ad. Şifrə yoxdur. Client tərəfdə yaradılan sabit id ilə
// istifadəçini yaradır (yoxdursa) və ya adını yeniləyir (varsa) — tək sorğu.
export async function POST(req: NextRequest) {
  try {
    const { userId, name } = await req.json();
    if (!userId || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Ad tələb olunur.' }, { status: 400 });
    }
    const cleanName = name.trim().slice(0, 40);

    await sql`
      insert into users (id, name)
      values (${userId}, ${cleanName})
      on conflict (id) do update set name = excluded.name
    `;

    return NextResponse.json({ ok: true, userId, name: cleanName });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Giriş alınmadı.' }, { status: 500 });
  }
}
