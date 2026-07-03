-- Profiles / users
CREATE TABLE IF NOT EXISTS profiles (
  user_id  uuid PRIMARY KEY,
  org_id   text NOT NULL,
  full_name  text NOT NULL,
  first_name text NOT NULL,
  last_name  text NOT NULL,
  role       text NOT NULL DEFAULT 'rep', -- rep | manager | cro
  email      text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Deals
CREATE TABLE IF NOT EXISTS deals (
  id           text PRIMARY KEY,
  org_id       text NOT NULL,
  user_id      uuid NOT NULL REFERENCES profiles(user_id),
  company_name text NOT NULL,
  stage        text,
  close_date   date,
  days_to_close int,
  created_at   timestamptz DEFAULT now(),
  updated_at   timestamptz DEFAULT now()
);

-- Manager coaching reads (written on every judgment submission)
CREATE TABLE IF NOT EXISTS manager_coaching_reads (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id      text NOT NULL,
  rep_id      uuid NOT NULL REFERENCES profiles(user_id),
  deal_id     text NOT NULL REFERENCES deals(id),
  manager_id  uuid NOT NULL REFERENCES profiles(user_id),
  read_types  text[] NOT NULL DEFAULT '{}',
  signal_type text,
  signal_context text,
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

-- Agent interventions (surface to AE Today queue)
CREATE TABLE IF NOT EXISTS agent_interventions (
  id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id            text NOT NULL,
  rep_id            uuid NOT NULL REFERENCES profiles(user_id),
  deal_id           text NOT NULL REFERENCES deals(id),
  manager_id        uuid REFERENCES profiles(user_id),
  intervention_text text NOT NULL,
  status            text NOT NULL DEFAULT 'waiting_rep', -- waiting_rep | acknowledged | declined
  signal_type       text,
  rep_response      text,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interventions_rep_status
  ON agent_interventions(rep_id, status);

CREATE INDEX IF NOT EXISTS idx_interventions_deal
  ON agent_interventions(deal_id);

-- Coaching signals (what triggers manager morning tab)
CREATE TABLE IF NOT EXISTS coaching_signals (
  id             uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id         text NOT NULL,
  rep_id         uuid NOT NULL REFERENCES profiles(user_id),
  deal_id        text NOT NULL REFERENCES deals(id),
  signal_type    text NOT NULL,
  signal_context text NOT NULL,
  surfaced_at    timestamptz DEFAULT now(),
  resolved_at    timestamptz
);
