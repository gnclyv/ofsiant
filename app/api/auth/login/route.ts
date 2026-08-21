import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { attachSessionCookie, createSessionToken } from '@/lib/auth';
import { verifyPassword } from '@/lib/password';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (typeof username !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ error: 'İstifadəçi adı və şifrə tələb olunur.' }, { status: 400 });
    }

    const rows = await sql`
      select id::text as id, username, password_hash, avatar_url, is_verified, is_admin, is_private
      from users where lower(username) = lower(${username})
    `;

    // Qəsdən eyni ümumi mesaj — hansının səhv olduğunu (ad/şifrə) bildirmirik.
    const genericError = NextResponse.json({ error: 'İstifadəçi adı və ya şifrə yanlışdır.' }, { status: 401 });
    if (rows.length === 0) return genericError;

    const row = rows[0] as any;
    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) return genericError;

    const user = {
      id: row.id, username: row.username, avatar_url: row.avatar_url,
      is_verified: row.is_verified, is_admin: row.is_admin, is_private: row.is_private,
    };
    const token = await createSessionToken({ id: user.id, username: user.username });
    const res = NextResponse.json({ user });
    return attachSessionCookie(res, token);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Giriş alınmadı, yenidən cəhd edin.' }, { status: 500 });
  }
}
