CREATE TABLE public.bot_resource_transactions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  character_id text NOT NULL CHECK (length(character_id) BETWEEN 1 AND 200),
  resource text NOT NULL CHECK (resource IN ('gold', 'crystals', 'petCoins', 'stones', 'xp')),
  amount numeric NOT NULL CHECK (amount <> 0 AND amount BETWEEN -1e30 AND 1e30),
  source_type text NOT NULL CHECK (source_type IN
    ('reward', 'drop', 'sale', 'purchase', 'trade', 'admin_grant', 'other')),
  source_ref text NOT NULL CHECK (length(source_ref) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (character_id, resource, source_type, source_ref)
);

CREATE INDEX bot_resource_transactions_character_time
  ON public.bot_resource_transactions (character_id, created_at);

ALTER TABLE public.bot_resource_transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.bot_resource_transactions FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON TABLE public.bot_resource_transactions TO service_role;
