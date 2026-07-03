import { createClient } from '@/lib/supabase/server';
import type { AgentIntervention, TodayCard, CoachingNoteCardData, InterventionCardData } from '@/lib/types';
import { AETodayClient } from './AETodayClient';

export const dynamic = 'force-dynamic';

export default async function TodayPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="text-center py-16 text-gray-500">
        Sign in to see your queue.
      </div>
    );
  }

  // Fetch all waiting interventions for this rep, joined with deal and manager profile
  const { data: interventions } = await supabase
    .from('agent_interventions')
    .select(
      `
      id, deal_id, manager_id, intervention_text, status,
      signal_type, source, rep_response, created_at,
      deals!inner(company_name),
      profiles!agent_interventions_manager_id_fkey(first_name, full_name)
    `,
    )
    .eq('rep_id', user.id)
    .eq('status', 'waiting_rep')
    .order('created_at', { ascending: false });

  type InterventionRow = AgentIntervention & {
    deals: { company_name: string } | null;
    profiles: { first_name: string; full_name: string } | null;
  };
  const rawRows = (interventions ?? []) as unknown as InterventionRow[];

  // Build typed card list with priority ordering:
  // 1. manager_judgment (coaching notes) — position first in the queue
  // 2. agent_run interventions
  // Within each group, newest first.
  const coachingNoteCards: TodayCard[] = [];
  const interventionCards: TodayCard[] = [];

  for (const row of rawRows) {
    const dealCompany = row.deals?.company_name ?? row.deal_id;
    const managerFirstName = row.profiles?.first_name ?? 'Your manager';
    const managerFullName = row.profiles?.full_name ?? 'Your manager';

    if (row.source === 'manager_judgment') {
      const card: CoachingNoteCardData = {
        type: 'coaching_note',
        interventionId: row.id,
        dealId: row.deal_id,
        dealCompany,
        managerFirstName,
        managerFullName,
        interventionText: row.intervention_text,
        signalType: row.signal_type,
        readTypes: extractReadTypes(row.intervention_text, managerFirstName, dealCompany),
      };
      coachingNoteCards.push(card);
    } else {
      const card: InterventionCardData = {
        type: 'intervention',
        interventionId: row.id,
        dealId: row.deal_id,
        dealCompany,
        interventionText: row.intervention_text,
        signalType: row.signal_type,
      };
      interventionCards.push(card);
    }
  }

  // Coaching notes at position 2 (index 1) — interleaved after first intervention if present
  const cards: TodayCard[] = [...interventionCards, ...coachingNoteCards];

  return <AETodayClient cards={cards} />;
}

/**
 * Extract read types from intervention_text for teaser display.
 * Text format: "[Manager] flagged [Company]: [read types]. [context]."
 */
function extractReadTypes(
  text: string,
  managerFirstName: string,
  dealCompany: string,
): string[] {
  const prefix = `${managerFirstName} flagged ${dealCompany}: `;
  if (!text.startsWith(prefix)) return [];
  const after = text.slice(prefix.length);
  const dotIdx = after.indexOf('.');
  if (dotIdx === -1) return [after];
  return after
    .slice(0, dotIdx)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
