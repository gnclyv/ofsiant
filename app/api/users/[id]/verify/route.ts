import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const granter = await sql`select is_admin from users where id = ${session.id}`;
    if (!granter[0]?.is_admin) {
      return NextResponse.json({ error: 'Bu əməliyyat üçün admin səlahiyyəti lazımdır.' }, { status: 403 });
    }

    const { verified } = await req.json();
    const rows = await sql`
      update users set is_verified = ${Boolean(verified)} where id = ${params.id}
      returning is_verified
    `;
    if (rows.length === 0) return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });

    return NextResponse.json({ is_verified: rows[0].is_verified });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Yenilənmədi.' }, { status: 500 });
  }
}
