import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

interface PatchBody {
  action: 'acknowledge' | 'decline' | 'defer';
  rep_response?: string;
  decline_reason?: string;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: PatchBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const serviceClient = await createServiceClient();

  // Verify the intervention belongs to this rep
  const { data: intervention } = await serviceClient
    .from('agent_interventions')
    .select('rep_id')
    .eq('id', id)
    .single();

  if (!intervention || intervention.rep_id !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const now = new Date().toISOString();

  if (body.action === 'acknowledge') {
    const { error } = await serviceClient
      .from('agent_interventions')
      .update({
        status: 'acknowledged',
        rep_response: body.rep_response ?? null,
        updated_at: now,
      })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else if (body.action === 'decline') {
    const { error } = await serviceClient
      .from('agent_interventions')
      .update({
        status: 'declined',
        decline_reason: body.decline_reason ?? null,
        updated_at: now,
      })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
  // 'defer' is a client-side-only action — no DB write, just hide until next session

  return NextResponse.json({ ok: true });
}
