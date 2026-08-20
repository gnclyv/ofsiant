import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Komanda directory-si: boş axtarışla hamını, mətnlə uyğun adları qaytarır.
// Restoran heyəti kiçik olduğu üçün pagination tələb olunmur (limit 100 kifayətdir).
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get('uid') || '';
    const q = (searchParams.get('q') || '').trim();

    const rows = q
      ? await sql`
          select
            u.id::text as id,
            u.name,
            u.is_private,
            coalesce((select status from follows f where f.follower_id = ${uid} and f.followee_id = u.id), 'none') as follow_status
          from users u
          where u.id <> ${uid} and u.name ilike ${'%' + q + '%'}
          order by u.name asc
          limit 50
        `
      : await sql`
          select
            u.id::text as id,
            u.name,
            u.is_private,
            coalesce((select status from follows f where f.follower_id = ${uid} and f.followee_id = u.id), 'none') as follow_status
          from users u
          where u.id <> ${uid}
          order by u.name asc
          limit 100
        `;

    return NextResponse.json({ users: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Axtarış alınmadı.' }, { status: 500 });
  }
}
