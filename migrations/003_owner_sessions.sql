create table if not exists owner_sessions (
  token_hash text primary key,
  expires_at timestamptz not null
);

create index if not exists owner_sessions_expires_idx on owner_sessions (expires_at);