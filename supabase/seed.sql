-- Demo seed — run after migrations

-- Demo users
INSERT INTO profiles (user_id, org_id, full_name, first_name, last_name, role, email)
VALUES
  -- Diana (manager)
  ('b7564a0c-92bc-4703-b9bb-213c1e5e9f60', 'tandem-demo-org', 'Diana Reyes', 'Diana', 'Reyes', 'manager', 'diana@tandemdemo.com'),
  -- Alex (AE / rep)
  ('a1234567-0000-0000-0000-000000000001', 'tandem-demo-org', 'Alex Carter', 'Alex', 'Carter', 'rep', 'alex@tandemdemo.com')
ON CONFLICT (user_id) DO NOTHING;

-- Demo deals
INSERT INTO deals (id, org_id, user_id, company_name, stage, close_date, days_to_close)
VALUES
  ('hartwell', 'tandem-demo-org', 'a1234567-0000-0000-0000-000000000001', 'Hartwell Industries', 'Proposal', (CURRENT_DATE + INTERVAL '17 days')::date, 17),
  ('pinnacle', 'tandem-demo-org', 'a1234567-0000-0000-0000-000000000001', 'Pinnacle Tech', 'Negotiation', (CURRENT_DATE + INTERVAL '5 days')::date, 5)
ON CONFLICT (id) DO NOTHING;

-- Coaching signals for manager morning tab
INSERT INTO coaching_signals (id, org_id, rep_id, deal_id, signal_type, signal_context)
VALUES
  ('sig-hartwell-1', 'tandem-demo-org', 'a1234567-0000-0000-0000-000000000001', 'hartwell', 'call_pattern', 'Economic buyer not surfaced in last call — 17 days to close'),
  ('sig-pinnacle-1', 'tandem-demo-org', 'a1234567-0000-0000-0000-000000000001', 'pinnacle', 'stage_stall', 'No activity logged in 8 days — deal at Negotiation stage')
ON CONFLICT (id) DO NOTHING;

-- reset_demo_environment — call this to restore demo state
CREATE OR REPLACE FUNCTION reset_demo_environment()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  -- Clear prior state
  DELETE FROM agent_interventions
    WHERE org_id = 'tandem-demo-org';

  DELETE FROM manager_coaching_reads
    WHERE org_id = 'tandem-demo-org';

  -- Pinnacle: existing agent-run intervention (regression test — must still render)
  INSERT INTO agent_interventions (
    org_id, rep_id, deal_id, manager_id,
    intervention_text, status, signal_type, source
  ) VALUES (
    'tandem-demo-org',
    'a1234567-0000-0000-0000-000000000001',
    'pinnacle',
    'b7564a0c-92bc-4703-b9bb-213c1e5e9f60',
    'Pinnacle Tech has had no activity in 8 days at Negotiation stage — close in 5 days. Reach out today.',
    'waiting_rep',
    'stage_stall',
    'agent_run'
  );

  -- Hartwell: coaching note from Diana's judgment (the demo loop)
  INSERT INTO agent_interventions (
    org_id, rep_id, deal_id, manager_id,
    intervention_text, status, signal_type, source
  ) VALUES (
    'tandem-demo-org',
    'a1234567-0000-0000-0000-000000000001',
    'hartwell',
    'b7564a0c-92bc-4703-b9bb-213c1e5e9f60',
    'Diana flagged Hartwell Industries: Pattern on last call, Needs coaching. Economic buyer not surfaced in the last call — your 2PM demo is today.',
    'waiting_rep',
    'call_pattern',
    'manager_judgment'
  );
END;
$$;

-- Run it once on seed
SELECT reset_demo_environment();
