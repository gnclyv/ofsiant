import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { attachSessionCookie, createSessionToken, isValidUsername } from '@/lib/auth';
import { hashPassword } from '@/lib/password';

// bcrypt Node.js runtime tələb edir — bu route "edge" DEYİL (defolt Node.js serverless).
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (typeof username !== 'string' || !isValidUsername(username)) {
      return NextResponse.json(
        { error: 'İstifadəçi adı 3-20 simvol, yalnız hərf/rəqəm/alt xətt (_) ola bilər.' },
        { status: 400 }
      );
    }
    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' }, { status: 400 });
    }

    const existing = await sql`select id from users where lower(username) = lower(${username})`;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Bu istifadəçi adı artıq götürülüb.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const rows = await sql`
      insert into users (username, password_hash)
      values (${username}, ${passwordHash})
      returning id::text as id, username, avatar_url, is_verified, is_admin, is_private
    `;
    const user = rows[0];

    const token = await createSessionToken({ id: user.id, username: user.username });
    const res = NextResponse.json({ user });
    return attachSessionCookie(res, token);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Qeydiyyat alınmadı, yenidən cəhd edin.' }, { status: 500 });
  }
}
