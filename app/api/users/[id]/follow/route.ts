import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// İzləmə göndər: hədəf gizlidirsə "pending" (sorğu), açıqdırsa birbaşa "accepted".
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    const targetId = params.id;
    const userId = session.id;
    if (userId === targetId) return NextResponse.json({ error: 'Özünü izləyə bilməzsən.' }, { status: 400 });

    const target = await sql`select is_private from users where id = ${targetId}`;
    if (target.length === 0) return NextResponse.json({ error: 'İstifadəçi tapılmadı.' }, { status: 404 });

    const status = target[0].is_private ? 'pending' : 'accepted';

    await sql`
      insert into follows (follower_id, followee_id, status)
      values (${userId}, ${targetId}, ${status})
      on conflict (follower_id, followee_id) do nothing
    `;

    const result = await sql`select status from follows where follower_id = ${userId} and followee_id = ${targetId}`;
    return NextResponse.json({ follow_status: result[0]?.status || status });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Sorğu göndərilmədi.' }, { status: 500 });
  }
}

// İzləməkdən çıx / gözləyən sorğunu geri çək.
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ error: 'Giriş edilməyib.' }, { status: 401 });

  try {
    await sql`delete from follows where follower_id = ${session.id} and followee_id = ${params.id}`;
    return NextResponse.json({ follow_status: 'none' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Əməliyyat alınmadı.' }, { status: 500 });
  }
}
