import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 8;

// Lent siyahısı — kursor əsaslı pagination (OFFSET yox, created_at kursoru).
// Bütün sayğaclar (bəyənmə/şərh) TƏK sorğuda alt-sorğularla gətirilir ki,
// hər post üçün ayrıca DB call getməsin (N+1 problemi olmasın, token qənaəti).
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('uid') || '';
    const cursor = searchParams.get('cursor'); // ISO timestamp

    const rows = cursor
      ? await sql`
          select
            p.id::text as id,
            p.caption,
            p.image_url,
            p.created_at,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${userId}) as liked_by_me,
            (p.author_id::text = ${userId}) as is_mine
          from posts p
          where p.created_at < ${cursor}
          order by p.created_at desc
          limit ${PAGE_SIZE}
        `
      : await sql`
          select
            p.id::text as id,
            p.caption,
            p.image_url,
            p.created_at,
            (select count(*)::int from likes l where l.post_id = p.id) as like_count,
            (select count(*)::int from comments c where c.post_id = p.id) as comment_count,
            exists(select 1 from likes l2 where l2.post_id = p.id and l2.user_id = ${userId}) as liked_by_me,
            (p.author_id::text = ${userId}) as is_mine
          from posts p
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

// Yeni post (anonim). caption və/və ya image_url-dən ən azı biri lazımdır.
export async function POST(req: NextRequest) {
  try {
    const { userId, caption, imageUrl } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: 'Əvvəlcə adınızı daxil edin.' }, { status: 401 });
    }
    const cleanCaption = typeof caption === 'string' ? caption.trim().slice(0, 500) : null;
    if (!cleanCaption && !imageUrl) {
      return NextResponse.json({ error: 'Şəkil və ya mətn lazımdır.' }, { status: 400 });
    }

    const rows = await sql`
      insert into posts (author_id, caption, image_url)
      values (${userId}, ${cleanCaption || null}, ${imageUrl || null})
      returning id::text as id, caption, image_url, created_at
    `;

    const post = {
      ...rows[0],
      like_count: 0,
      comment_count: 0,
      liked_by_me: false,
      is_mine: true,
    };

    return NextResponse.json({ post });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Paylaşılmadı, yenidən cəhd edin.' }, { status: 500 });
  }
}
