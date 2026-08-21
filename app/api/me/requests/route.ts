import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const rows = await sql`
      select f.follower_id::text as follower_id, u.username as follower_username, u.avatar_url as follower_avatar_url, f.created_at
      from follows f
      join users u on u.id = f.follower_id
      where f.followee_id = ${session.id} and f.status = 'pending'
      order by f.created_at desc
      limit 100
    `;
    return NextResponse.json({ requests: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Sorğular yüklənmədi.' }, { status: 500 });
  }
}
