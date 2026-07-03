import { createClient } from '@/lib/supabase/server';
import type { CoachingSignal } from '@/lib/types';
import { MorningTab } from './MorningTab';

export const dynamic = 'force-dynamic';

export default async function ManagerPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <div className="text-gray-500 py-16 text-center">Manager access required.</div>;
  }

  // Fetch today's unresolved coaching signals for this manager's org
  const { data: profileData } = await supabase
    .from('profiles')
    .select('org_id, role')
    .eq('user_id', user.id)
    .single();

  if (!profileData || profileData.role !== 'manager') {
    return <div className="text-gray-500 py-16 text-center">Manager access required.</div>;
  }

  const { data: signalRows } = await supabase
    .from('coaching_signals')
    .select(
      `
      id, deal_id, rep_id, signal_type, signal_context,
      deals!inner(company_name, days_to_close),
      profiles!coaching_signals_rep_id_fkey(full_name)
    `,
    )
    .eq('org_id', profileData.org_id)
    .is('resolved_at', null)
    .order('surfaced_at', { ascending: false })
    .limit(20);

  const signals: CoachingSignal[] = (signalRows ?? []).map((row) => {
    const r = row as typeof row & {
      deals: { company_name: string; days_to_close: number | null } | null;
      profiles: { full_name: string } | null;
    };
    return {
      id: r.id,
      deal_id: r.deal_id,
      rep_id: r.rep_id,
      company_name: r.deals?.company_name ?? r.deal_id,
      rep_name: r.profiles?.full_name ?? 'Unknown rep',
      signal_type: r.signal_type,
      signal_context: r.signal_context,
      days_to_close: r.deals?.days_to_close ?? null,
    };
  });

  return (
    <div>
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Manager · Morning</h1>
      <MorningTab signals={signals} />
    </div>
  );
}
