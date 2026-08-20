import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Profil + izləyici/izlədiyi sayları + izləmə statusu — HAMISI TƏK sorğuda.
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get('uid') || '';
    const id = params.id;

    const rows = await sql`
      select
        u.id::text as id,
        u.name,
        u.is_private,
        (select count(*)::int from follows f where f.followee_id = u.id and f.status = 'accepted') as follower_count,
        (select count(*)::int from follows f where f.follower_id = u.id and f.status = 'accepted') as following_count,
        (select count(*)::int from follows f where f.followee_id = u.id and f.status = 'pending') as pending_request_count,
        (select status from follows f where f.follower_id = ${uid} and f.followee_id = u.id) as viewer_status
      from users u
      where u.id = ${id}
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });
    }

    const row = rows[0] as any;
    const isMe = uid === id;

    return NextResponse.json({
      profile: {
        id: row.id,
        name: row.name,
        is_private: row.is_private,
        is_me: isMe,
        follow_status: isMe ? 'self' : (row.viewer_status || 'none'),
        follower_count: row.follower_count,
        following_count: row.following_count,
        pending_request_count: isMe ? row.pending_request_count : 0,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Profil yüklənmədi.' }, { status: 500 });
  }
}

// Gizlilik açarı: yalnız öz profilini dəyişə bilər.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { userId, isPrivate } = await req.json();
    const id = params.id;
    if (userId !== id) {
      return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 403 });
    }
    const rows = await sql`
      update users set is_private = ${Boolean(isPrivate)} where id = ${id}
      returning is_private
    `;
    return NextResponse.json({ is_private: rows[0]?.is_private ?? Boolean(isPrivate) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Yenilənmədi.' }, { status: 500 });
  }
}
