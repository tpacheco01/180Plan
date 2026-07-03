import { createClient } from '@/lib/supabase/server';
import type { AgentIntervention } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function SignalsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <div className="text-gray-500 py-16 text-center">Sign in to view signals.</div>;
  }

  const { data: interventions } = await supabase
    .from('agent_interventions')
    .select(
      `
      id, deal_id, intervention_text, status, signal_type, source,
      rep_response, created_at,
      deals!inner(company_name),
      profiles!agent_interventions_manager_id_fkey(first_name)
    `,
    )
    .eq('rep_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  type SignalRow = AgentIntervention & {
    deals: { company_name: string } | null;
    profiles: { first_name: string } | null;
  };
  const rows = (interventions ?? []) as unknown as SignalRow[];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Signals</h1>

      {rows.length === 0 && (
        <p className="text-gray-400 text-sm">No signals yet.</p>
      )}

      {rows.map((row) => {
        const isCoachingNote = row.source === 'manager_judgment';
        const borderColor = isCoachingNote ? 'border-purple-500' : 'border-red-500';
        const statusColor =
          row.status === 'acknowledged'
            ? 'text-green-600 bg-green-50'
            : row.status === 'declined'
              ? 'text-gray-400 bg-gray-100'
              : 'text-yellow-700 bg-yellow-50';

        return (
          <div
            key={row.id}
            className={`border-l-4 ${borderColor} bg-white rounded-lg shadow-sm p-4 space-y-1.5`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {isCoachingNote && (
                  <span className="text-xs font-semibold text-purple-600 uppercase tracking-wide">
                    Coaching Note
                  </span>
                )}
                <span className="text-sm font-semibold text-gray-900">
                  {row.deals?.company_name ?? row.deal_id}
                </span>
                {row.signal_type && (
                  <span className="text-xs text-gray-400">
                    · {row.signal_type.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor}`}
              >
                {row.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-sm text-gray-700">{row.intervention_text}</p>

            {row.rep_response && (
              <p className="text-xs text-gray-500 italic mt-1">
                Your response: &ldquo;{row.rep_response}&rdquo;
              </p>
            )}

            <p className="text-xs text-gray-400">
              {new Date(row.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        );
      })}
    </div>
  );
}
