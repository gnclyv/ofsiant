import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 8;

// Lent siyahısı — kursor əsaslı pagination. Müəllif (nickname, avatar, mavi tik,
// izləmə statusu) və sayğaclar (bəyənmə/şərh) TƏK sorğuda gətirilir (N+1 yoxdur).
export async function GET(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get('cursor'); // ISO timestamp
    const viewerId = session.id;

    const rows = cursor
      ? await sql`
          select
            p.id::text as id, p.caption, p.image_url, p.created_at,
            p.author_id::text as author_id,
            u.username as author_username,
            u.avatar_url as author_avatar_url,
            u.is_verified as author_is_verified,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${viewerId}) as liked_by_me,
            (p.author_id::text = ${viewerId}) as is_mine,
            case when p.author_id::text = ${viewerId} then 'self'
                 else coalesce((select status from follows f where f.follower_id = ${viewerId} and f.followee_id = p.author_id), 'none')
            end as author_follow_status
          from posts p
          join users u on u.id = p.author_id
          where p.created_at < ${cursor}
          order by p.created_at desc
          limit ${PAGE_SIZE}
        `
      : await sql`
          select
            p.id::text as id, p.caption, p.image_url, p.created_at,
            p.author_id::text as author_id,
            u.username as author_username,
            u.avatar_url as author_avatar_url,
            u.is_verified as author_is_verified,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${viewerId}) as liked_by_me,
            (p.author_id::text = ${viewerId}) as is_mine,
            case when p.author_id::text = ${viewerId} then 'self'
                 else coalesce((select status from follows f where f.follower_id = ${viewerId} and f.followee_id = p.author_id), 'none')
            end as author_follow_status
          from posts p
          join users u on u.id = p.author_id
          order by p.created_at desc
          limit ${PAGE_SIZE}
        `;

    const nextCursor = rows.length === PAGE_SIZE ? rows[rows.length - 1].created_at : null;
    return NextResponse.json({ posts: rows, nextCursor });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Lent yüklənmədi.' }, { status: 500 });
  }
}

// Yeni post. Müəllif SESSİYADAN götürülür (client-dən deyil) — başqasının adından
// post edilməsinin qarşısını alır. caption və/və ya image_url-dən biri lazımdır.
export async function POST(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const { caption, imageUrl } = await req.json();
    const cleanCaption = typeof caption === 'string' ? caption.trim().slice(0, 500) : null;
    if (!cleanCaption && !imageUrl) {
      return NextResponse.json({ error: 'Şəkil və ya mətn lazımdır.' }, { status: 400 });
    }

    const rows = await sql`
      insert into posts (author_id, caption, image_url)
      values (${session.id}, ${cleanCaption || null}, ${imageUrl || null})
      returning id::text as id, caption, image_url, created_at
    `;

    const author = await sql`
      select username, avatar_url, is_verified from users where id = ${session.id}
    `;

    const post = {
      ...rows[0],
      author_id: session.id,
      author_username: author[0].username,
      author_avatar_url: author[0].avatar_url,
      author_is_verified: author[0].is_verified,
      like_count: 0,
      comment_count: 0,
      liked_by_me: false,
      is_mine: true,
      author_follow_status: 'self',
    };

    return NextResponse.json({ post });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Paylaşılmadı, yenidən cəhd edin.' }, { status: 500 });
  }
}
