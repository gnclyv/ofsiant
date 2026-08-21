import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const postId = params.id;
    const userId = session.id;

    const removed = await sql`
      delete from likes where post_id = ${postId} and user_id = ${userId}
      returning post_id
    `;

    let liked: boolean;
    if (removed.length > 0) {
      liked = false;
    } else {
      await sql`
        insert into likes (post_id, user_id) values (${postId}, ${userId})
        on conflict do nothing
      `;
      liked = true;
    }

    const countRows = await sql`select count(*)::int as count from likes where post_id = ${postId}`;

    return NextResponse.json({ liked, likeCount: countRows[0].count });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Əməliyyat alınmadı.' }, { status: 500 });
  }
}
