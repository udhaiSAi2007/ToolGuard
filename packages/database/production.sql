create table schema_version(version integer primary key);
insert into schema_version values(1);
alter table "user" add column account_status text not null default 'active';
create unique index provider_account_unique on account ("providerId","accountId");
create unique index verification_unique on verification(identifier);
create table workspace_members(
  workspace_id uuid primary key default gen_random_uuid(),
  user_id text unique not null references "user" on delete cascade,
  role_name text not null default 'owner' check(role_name='owner'),
  state jsonb
);
create table user_consents(
  user_id text references "user" on delete cascade, kind text, version text,
  accepted_at timestamptz not null default now(),primary key(user_id,kind,version)
);
create table login_history(user_id text references "user" on delete cascade, user_agent text,
  created_at timestamptz not null default now());
create index history_by_user on login_history(user_id,created_at desc);
create table data_export_requests(user_id text references "user" on delete cascade, requested_at timestamptz default now());
create table rate_windows(key text primary key, hits int not null, expires_at timestamptz not null);
create table uploads(
  id uuid primary key, owner text not null references "user" on delete cascade,
  record jsonb not null, expires_at timestamptz not null default now()+interval '1 hour'
);
create index upload_expiry on uploads(expires_at);
create index upload_owner on uploads(owner);
create function provision_user() returns trigger language plpgsql set search_path=pg_catalog,toolguard as $$
begin
  insert into workspace_members(user_id) values(new.id);
  insert into user_consents(user_id,kind,version) values(new.id,'terms','1.0'),(new.id,'privacy','1.0');
  return new;
end $$;
create trigger provision after insert on "user" for each row execute function provision_user();
create function record_login() returns trigger language plpgsql set search_path=pg_catalog,toolguard as $$
begin
  insert into login_history(user_id,user_agent) values(new."userId",left(new."userAgent",240));
  return new;
end $$;
create trigger login after insert on "session" for each row execute function record_login();
revoke all on all tables in schema toolguard from public;
