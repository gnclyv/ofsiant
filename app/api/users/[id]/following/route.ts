import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const viewerId = session.id;
    const rows = await sql`
      select
        u.id::text as id, u.username, u.avatar_url, u.is_verified,
        case when u.id::text = ${viewerId} then 'self'
             else coalesce((select status from follows f2 where f2.follower_id = ${viewerId} and f2.followee_id = u.id), 'none')
        end as follow_status
      from follows f
      join users u on u.id = f.followee_id
      where f.follower_id = ${params.id} and f.status = 'accepted'
      order by f.created_at desc
      limit 200
    `;
    return NextResponse.json({ users: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Siyahı yüklənmədi.' }, { status: 500 });
  }
}
