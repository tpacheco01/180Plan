export type InterventionStatus = 'waiting_rep' | 'acknowledged' | 'declined';
export type InterventionSource = 'agent_run' | 'manager_judgment';

export interface AgentIntervention {
  id: string;
  org_id: string;
  rep_id: string;
  deal_id: string;
  manager_id: string | null;
  intervention_text: string;
  status: InterventionStatus;
  signal_type: string | null;
  source: InterventionSource;
  rep_response: string | null;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ManagerCoachingRead {
  id: string;
  org_id: string;
  rep_id: string;
  deal_id: string;
  manager_id: string;
  read_types: string[];
  signal_type: string | null;
  signal_context: string | null;
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  org_id: string;
  user_id: string; // rep_id
  company_name: string;
  close_date: string | null;
  stage: string | null;
  days_to_close: number | null;
}

export interface Profile {
  user_id: string;
  org_id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  role: 'manager' | 'rep' | 'cro';
  email: string;
}

export interface CoachingSignal {
  id: string;
  deal_id: string;
  rep_id: string;
  company_name: string;
  rep_name: string;
  signal_type: string;
  signal_context: string;
  days_to_close: number | null;
}

export const COACHING_SIGNAL_TYPES = [
  'call_pattern',
  'deal_health',
  'activity_drop',
  'stage_stall',
  'coaching',
] as const;

export type CoachingSignalType = typeof COACHING_SIGNAL_TYPES[number];

export function isCoachingSignalType(signalType: string | null): boolean {
  if (!signalType) return false;
  return (COACHING_SIGNAL_TYPES as readonly string[]).includes(signalType);
}

export const READ_TYPE_OPTIONS = [
  'Pattern on last call',
  'Needs coaching',
  'Needs guidance',
  'Talk track issue',
  'Positioning problem',
  'Missing discovery',
] as const;

// Today card types
export type TodayCardType = 'coaching_note' | 'intervention' | 'buyer_signal' | 'stalled';

export interface CoachingNoteCardData {
  type: 'coaching_note';
  interventionId: string;
  dealId: string;
  dealCompany: string;
  managerFirstName: string;
  managerFullName: string;
  interventionText: string;
  signalType: string | null;
  readTypes: string[];
}

export interface InterventionCardData {
  type: 'intervention';
  interventionId: string;
  dealId: string;
  dealCompany: string;
  interventionText: string;
  signalType: string | null;
  suggestedNextStep?: string;
}

export type TodayCard = CoachingNoteCardData | InterventionCardData;
