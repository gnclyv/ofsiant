import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });
  }

  const rows = await sql`
    select id::text as id, username, avatar_url, is_verified, is_admin, is_private
    from users where id = ${session.id}
  `;
  if (rows.length === 0) {
    return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });
  }

  return NextResponse.json({ user: rows[0] });
}
