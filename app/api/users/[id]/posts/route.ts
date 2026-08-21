import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 9;

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const authorId = params.id;
    const viewerId = session.id;
    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get('cursor');

    // Gizlilik yoxlaması: özü deyilsə və hədəf gizlidirsə, yalnız qəbul olunmuş izləyici görə bilər.
    const target = await sql`select is_private from users where id = ${authorId}`;
    if (target.length === 0) return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });

    const isOwner = authorId === viewerId;
    if (target[0].is_private && !isOwner) {
      const rel = await sql`select status from follows where follower_id = ${viewerId} and followee_id = ${authorId}`;
      if (rel[0]?.status !== 'accepted') {
        return NextResponse.json({ locked: true, posts: [], nextCursor: null });
      }
    }

    const rows = cursor
      ? await sql`
          select
            p.id::text as id, p.caption, p.image_url, p.created_at,
            p.author_id::text as author_id,
            u.username as author_username, u.avatar_url as author_avatar_url, u.is_verified as author_is_verified,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${viewerId}) as liked_by_me,
            (p.author_id::text = ${viewerId}) as is_mine,
            case when p.author_id::text = ${viewerId} then 'self' else 'accepted' end as author_follow_status
          from posts p
          join users u on u.id = p.author_id
          where p.author_id = ${authorId} and p.created_at < ${cursor}
          order by p.created_at desc
          limit ${PAGE_SIZE}
        `
      : await sql`
          select
            p.id::text as id, p.caption, p.image_url, p.created_at,
            p.author_id::text as author_id,
            u.username as author_username, u.avatar_url as author_avatar_url, u.is_verified as author_is_verified,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${viewerId}) as liked_by_me,
            (p.author_id::text = ${viewerId}) as is_mine,
            case when p.author_id::text = ${viewerId} then 'self' else 'accepted' end as author_follow_status
          from posts p
          join users u on u.id = p.author_id
          where p.author_id = ${authorId}
          order by p.created_at desc
          limit ${PAGE_SIZE}
        `;

    const nextCursor = rows.length === PAGE_SIZE ? rows[rows.length - 1].created_at : null;
    return NextResponse.json({ locked: false, posts: rows, nextCursor });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Postlar yüklənmədi.' }, { status: 500 });
  }
}
