import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { upsertManagerJudgmentIntervention } from '@/lib/agent/run';

interface CoachingReadBody {
  rep_id: string;
  deal_id: string;
  deal_company: string;
  read_types: string[];
  signal_type: string;
  signal_context: string;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: CoachingReadBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { rep_id, deal_id, deal_company, read_types, signal_type, signal_context } = body;

  if (!rep_id || !deal_id || !deal_company || !read_types?.length || !signal_type) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const serviceClient = await createServiceClient();

  // Fetch manager profile for first name and org_id
  const { data: managerProfile, error: profileError } = await serviceClient
    .from('profiles')
    .select('first_name, org_id')
    .eq('user_id', user.id)
    .single();

  if (profileError || !managerProfile) {
    return NextResponse.json({ error: 'Manager profile not found' }, { status: 403 });
  }

  const { first_name: managerFirstName, org_id } = managerProfile;

  // 1. Upsert manager_coaching_reads (always write, regardless of intervention state)
  const { error: coachingReadError } = await serviceClient
    .from('manager_coaching_reads')
    .upsert(
      {
        org_id,
        rep_id,
        deal_id,
        manager_id: user.id,
        read_types,
        signal_type,
        signal_context: signal_context ?? null,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'manager_id,rep_id,deal_id,signal_type',
        ignoreDuplicates: false,
      },
    );

  if (coachingReadError) {
    // Upsert constraint may not exist — fall back to plain insert
    await serviceClient.from('manager_coaching_reads').insert({
      org_id,
      rep_id,
      deal_id,
      manager_id: user.id,
      read_types,
      signal_type,
      signal_context: signal_context ?? null,
    });
  }

  // 2. Build intervention_text
  // Format: "[Manager first name] flagged [deal company]: [read types]. [signal context.]"
  const readTypesSummary = read_types.join(', ');
  const contextSentence = signal_context
    ? signal_context.endsWith('.')
      ? signal_context
      : `${signal_context}.`
    : '';
  const intervention_text = `${managerFirstName} flagged ${deal_company}: ${readTypesSummary}. ${contextSentence}`.trim();

  // 3. Insert or update agent_interventions — duplicate prevention on rep+deal+signal
  try {
    await upsertManagerJudgmentIntervention({
      org_id,
      rep_id,
      deal_id,
      manager_id: user.id,
      intervention_text,
      signal_type,
      source: 'manager_judgment',
      upsert_key: { rep_id, deal_id, signal_type },
    });
  } catch (err) {
    console.error('Failed to write agent_intervention:', err);
    return NextResponse.json(
      { error: 'Failed to create intervention' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
