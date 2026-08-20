import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('uid') || '';
    const postId = params.id;

    const rows = await sql`
      select
        c.id::text as id,
        c.content,
        c.created_at,
        (c.author_id::text = ${userId}) as is_mine
      from comments c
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
  try {
    const { userId, content } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: 'Əvvəlcə adınızı daxil edin.' }, { status: 401 });
    }
    const clean = typeof content === 'string' ? content.trim().slice(0, 300) : '';
    if (!clean) {
      return NextResponse.json({ error: 'Boş şərh göndərilə bilməz.' }, { status: 400 });
    }
    const postId = params.id;

    const rows = await sql`
      insert into comments (post_id, author_id, content)
      values (${postId}, ${userId}, ${clean})
      returning id::text as id, content, created_at
    `;

    return NextResponse.json({ comment: { ...rows[0], is_mine: true } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Şərh göndərilmədi.' }, { status: 500 });
  }
}
