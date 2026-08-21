import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Komanda directory-si: boş axtarışla hamını, mətnlə uyğun adları qaytarır.
export async function GET(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    const uid = session.id;

    const rows = q
      ? await sql`
          select
            u.id::text as id, u.username, u.avatar_url, u.is_verified, u.is_private,
            coalesce((select status from follows f where f.follower_id = ${uid} and f.followee_id = u.id), 'none') as follow_status
          from users u
          where u.id <> ${uid} and u.username ilike ${'%' + q + '%'}
          order by u.username asc
          limit 50
        `
      : await sql`
          select
            u.id::text as id, u.username, u.avatar_url, u.is_verified, u.is_private,
            coalesce((select status from follows f where f.follower_id = ${uid} and f.followee_id = u.id), 'none') as follow_status
          from users u
          where u.id <> ${uid}
          order by u.username asc
          limit 100
        `;

    return NextResponse.json({ users: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Axtarış alınmadı.' }, { status: 500 });
  }
}
