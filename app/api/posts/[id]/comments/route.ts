import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const postId = params.id;
    const rows = await sql`
      select
        c.id::text as id, c.content, c.created_at,
        (c.author_id::text = ${session.id}) as is_mine,
        c.author_id::text as author_id,
        u.username as author_username,
        u.avatar_url as author_avatar_url,
        u.is_verified as author_is_verified
      from comments c
      join users u on u.id = c.author_id
      where c.post_id = ${postId}
      order by c.created_at asc
      limit 200
    `;
    return NextResponse.json({ comments: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Şərhlər yüklənmədi.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const { content } = await req.json();
    const clean = typeof content === 'string' ? content.trim().slice(0, 300) : '';
    if (!clean) return NextResponse.json({ error: 'Boş şərh göndərilə bilməz.' }, { status: 400 });

    const postId = params.id;
    const rows = await sql`
      insert into comments (post_id, author_id, content)
      values (${postId}, ${session.id}, ${clean})
      returning id::text as id, content, created_at
    `;

    const author = await sql`select username, avatar_url, is_verified from users where id = ${session.id}`;

    return NextResponse.json({
      comment: {
        ...rows[0],
        is_mine: true,
        author_id: session.id,
        author_username: author[0].username,
        author_avatar_url: author[0].avatar_url,
        author_is_verified: author[0].is_verified,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Şərh göndərilmədi.' }, { status: 500 });
  }
}
