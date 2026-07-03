import { createServiceClient } from '@/lib/supabase/server';
import type { AgentIntervention, InterventionSource } from '@/lib/types';

interface CreateInterventionParams {
  org_id: string;
  rep_id: string;
  deal_id: string;
  manager_id?: string;
  intervention_text: string;
  signal_type?: string;
  source?: InterventionSource;
}

interface UpsertInterventionParams extends CreateInterventionParams {
  // When these three match an existing waiting_rep row, update instead of insert
  upsert_key?: {
    rep_id: string;
    deal_id: string;
    signal_type: string;
  };
}

export async function createIntervention(
  params: CreateInterventionParams,
): Promise<AgentIntervention> {
  const supabase = await createServiceClient();

  const { data, error } = await supabase
    .from('agent_interventions')
    .insert({
      org_id: params.org_id,
      rep_id: params.rep_id,
      deal_id: params.deal_id,
      manager_id: params.manager_id ?? null,
      intervention_text: params.intervention_text,
      status: 'waiting_rep',
      signal_type: params.signal_type ?? null,
      source: params.source ?? 'agent_run',
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create intervention: ${error.message}`);
  return data as AgentIntervention;
}

export async function upsertManagerJudgmentIntervention(
  params: UpsertInterventionParams,
): Promise<AgentIntervention> {
  const supabase = await createServiceClient();

  if (params.upsert_key) {
    const { data: existing } = await supabase
      .from('agent_interventions')
      .select('id')
      .eq('rep_id', params.upsert_key.rep_id)
      .eq('deal_id', params.upsert_key.deal_id)
      .eq('signal_type', params.upsert_key.signal_type)
      .eq('status', 'waiting_rep')
      .eq('source', 'manager_judgment')
      .maybeSingle();

    if (existing) {
      const { data, error } = await supabase
        .from('agent_interventions')
        .update({
          intervention_text: params.intervention_text,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(`Failed to update intervention: ${error.message}`);
      return data as AgentIntervention;
    }
  }

  return createIntervention({ ...params, source: 'manager_judgment' });
}

export async function acknowledgeIntervention(
  id: string,
  repResponse: string,
): Promise<void> {
  const supabase = await createServiceClient();

  const { error } = await supabase
    .from('agent_interventions')
    .update({
      status: 'acknowledged',
      rep_response: repResponse,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) throw new Error(`Failed to acknowledge intervention: ${error.message}`);
}

export async function declineIntervention(
  id: string,
  reason?: string,
): Promise<void> {
  const supabase = await createServiceClient();

  const { error } = await supabase
    .from('agent_interventions')
    .update({
      status: 'declined',
      decline_reason: reason ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) throw new Error(`Failed to decline intervention: ${error.message}`);
}
