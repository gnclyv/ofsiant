import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { followerId: string } }) {
  try {
    const { userId, action } = await req.json();
    const followerId = params.followerId;
    if (!userId) return NextResponse.json({ error: 'Əvvəlcə adınızı daxil edin.' }, { status: 401 });
    if (action !== 'accept' && action !== 'decline') {
      return NextResponse.json({ error: 'Yanlış əməliyyat.' }, { status: 400 });
    }

    if (action === 'accept') {
      await sql`
        update follows set status = 'accepted'
        where follower_id = ${followerId} and followee_id = ${userId} and status = 'pending'
      `;
    } else {
      await sql`
        delete from follows
        where follower_id = ${followerId} and followee_id = ${userId} and status = 'pending'
      `;
    }

    return NextResponse.json({ ok: true, action });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Əməliyyat alınmadı.' }, { status: 500 });
  }
}
