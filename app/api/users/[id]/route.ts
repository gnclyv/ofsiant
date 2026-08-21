import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Profil + izləyici/izlədiyi sayları + izləmə statusu — HAMISI TƏK sorğuda.
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const id = params.id;
    const viewerId = session.id;

    const rows = await sql`
      select
        u.id::text as id, u.username, u.avatar_url, u.is_private, u.is_verified, u.is_admin,
        (select count(*)::int from follows f where f.followee_id = u.id and f.status = 'accepted') as follower_count,
        (select count(*)::int from follows f where f.follower_id = u.id and f.status = 'accepted') as following_count,
        (select count(*)::int from follows f where f.followee_id = u.id and f.status = 'pending') as pending_request_count,
        (select status from follows f where f.follower_id = ${viewerId} and f.followee_id = u.id) as viewer_status
      from users u
      where u.id = ${id}
    `;

    if (rows.length === 0) return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });

    const row = rows[0] as any;
    const isMe = viewerId === id;

    return NextResponse.json({
      profile: {
        id: row.id,
        username: row.username,
        avatar_url: row.avatar_url,
        is_private: row.is_private,
        is_verified: row.is_verified,
        is_admin: row.is_admin,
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

// Öz profilini yeniləmək: gizlilik açarı və/və ya profil şəkli.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const id = params.id;
    if (session.id !== id) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 403 });

    const { isPrivate, avatarUrl } = await req.json();

    if (typeof isPrivate === 'boolean' && typeof avatarUrl === 'string') {
      const rows = await sql`
        update users set is_private = ${isPrivate}, avatar_url = ${avatarUrl} where id = ${id}
        returning is_private, avatar_url
      `;
      return NextResponse.json(rows[0]);
    }
    if (typeof isPrivate === 'boolean') {
      const rows = await sql`update users set is_private = ${isPrivate} where id = ${id} returning is_private`;
      return NextResponse.json(rows[0]);
    }
    if (typeof avatarUrl === 'string') {
      const rows = await sql`update users set avatar_url = ${avatarUrl} where id = ${id} returning avatar_url`;
      return NextResponse.json(rows[0]);
    }
    return NextResponse.json({ error: 'Yenilənəcək sahə göstərilməyib.' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Yenilənmədi.' }, { status: 500 });
  }
}
