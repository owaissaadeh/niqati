export const SCHEMA = `
create table if not exists merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sector text not null default 'cafe',
  city text not null default '',
  trial_ends_at timestamptz not null,
  paid_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  email text not null unique,
  pass_hash text not null,
  name text not null,
  role text not null check (role in ('owner','staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists programs (
  merchant_id uuid primary key references merchants(id) on delete cascade,
  kind text not null default 'stamps' check (kind in ('stamps','points','units')),
  goal int not null default 8 check (goal between 1 and 100000),
  points_per_jod int not null default 10 check (points_per_jod between 1 and 1000),
  reward text not null,
  unit_label text not null default 'غسلة',
  terms text not null default '',
  theme text not null default 'sumac',
  icon text not null default 'cup',
  logo text,
  cooldown_min int not null default 5 check (cooldown_min between 0 and 1440),
  winback_on boolean not null default false,
  winback_days int not null default 14 check (winback_days between 3 and 180),
  winback_msg text not null default '',
  birthday_on boolean not null default false,
  birthday_msg text not null default ''
);
create table if not exists cards (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  token text not null unique,
  name text not null,
  phone text not null,
  birthday date,
  balance int not null default 0 check (balance >= 0),
  visits int not null default 0,
  rewards int not null default 0,
  spent_fils bigint not null default 0,
  last_visit_at timestamptz,
  marketing boolean not null default false,
  marketing_at timestamptz,
  created_at timestamptz not null default now(),
  unique (merchant_id, phone)
);
create table if not exists events (
  id bigint generated always as identity primary key,
  merchant_id uuid not null references merchants(id) on delete cascade,
  card_id uuid not null references cards(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  kind text not null check (kind in ('earn','redeem','topup','use')),
  delta int not null,
  amount_fils int,
  op_key text not null,
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  undone_by uuid references users(id) on delete set null,
  unique (merchant_id, op_key)
);
create index if not exists events_card on events(card_id, id desc);
create index if not exists events_merchant_time on events(merchant_id, created_at);
create table if not exists messages (
  id bigint generated always as identity primary key,
  merchant_id uuid not null references merchants(id) on delete cascade,
  card_id uuid not null references cards(id) on delete cascade,
  campaign_id uuid,
  source text not null check (source in ('campaign','winback','birthday')),
  body text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists messages_card on messages(card_id, created_at desc);
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  segment text not null,
  body text not null,
  sent int not null default 0,
  pushed int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists push_subs (
  endpoint text primary key,
  card_id uuid not null references cards(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_card on push_subs(card_id);
alter table cards add column if not exists wallet_at timestamptz not null default now();
alter table cards add column if not exists google_at timestamptz;
create table if not exists apple_passes (
  device text not null,
  card_id uuid not null references cards(id) on delete cascade,
  push_token text not null,
  created_at timestamptz not null default now(),
  primary key (device, card_id)
);
create index if not exists apple_passes_card on apple_passes(card_id);
create table if not exists rate_hits (
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_key on rate_hits(key, at);
`;
