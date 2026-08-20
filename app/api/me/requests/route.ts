import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get('uid') || '';

    const rows = await sql`
      select f.follower_id::text as follower_id, u.name as follower_name, f.created_at
      from follows f
      join users u on u.id = f.follower_id
      where f.followee_id = ${uid} and f.status = 'pending'
      order by f.created_at desc
      limit 100
    `;

    return NextResponse.json({ requests: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Sorğular yüklənmədi.' }, { status: 500 });
  }
}
