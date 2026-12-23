revoke create on schema public from public;
alter table "user" add column account_status text not null default 'active' check(account_status in ('active','disabled'));
create unique index provider_account_unique on account ("providerId","accountId");
create unique index verification_unique on verification(identifier);
grant select,insert,update,delete on "user",account,"session","twoFactor",verification,"rateLimit" to tg_web;

create table legal_documents (
  kind text not null, version text not null, created_at timestamptz not null default now(),
  primary key(kind,version)
);
insert into legal_documents(kind,version) values ('terms','1.0'),('privacy','1.0'),('cookies','1.0'),('refunds','1.0');
create table user_consents (
  user_id text references "user"(id) on delete cascade, kind text, version text,
  accepted_at timestamptz not null default now(), primary key(user_id,kind,version),
  foreign key(kind,version) references legal_documents(kind,version)
);
create table login_history (
  id uuid primary key default gen_random_uuid(), user_id text not null references "user"(id) on delete cascade,
  user_agent text, created_at timestamptz not null default now()
);
create index history_by_user on login_history(user_id,created_at desc);
create table rate_windows(key text primary key, hits int not null, expires_at timestamptz not null);
create table account_deletion_requests(id uuid primary key default gen_random_uuid(), completed_at timestamptz not null default now());
create table data_export_requests(id uuid primary key default gen_random_uuid(), user_id text not null references "user"(id) on delete cascade, requested_at timestamptz not null default now());
create table roles(name text primary key);
insert into roles values('owner'),('viewer');
create table permissions(role_name text references roles, action text, primary key(role_name,action));
insert into permissions values ('owner','manage_workspace'),('owner','export'),('viewer','view_summary');
create table workspaces (
  id uuid primary key default gen_random_uuid(), owner_id text not null unique references "user"(id) on delete cascade,
  name text not null default 'Personal workspace', created_at timestamptz not null default now()
);
create table workspace_members (
  workspace_id uuid references workspaces on delete cascade, user_id text references "user" on delete cascade,
  role_name text not null references roles, primary key (workspace_id,user_id)
);
create index members_by_user on workspace_members(user_id,workspace_id);
create function provision_user() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare workspace_key uuid;
begin
  insert into workspaces(owner_id) values(new.id) returning id into workspace_key;
  insert into workspace_members values (workspace_key,new.id,'owner');
  insert into user_consents(user_id,kind,version) values(new.id,'terms','1.0'),(new.id,'privacy','1.0');
  return new;
end $$;
-- Signup and social enrollment both pass mandatory consent checks at the HTTP boundary.
create trigger provision after insert on "user" for each row execute function provision_user();
create function clean_identity() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from verification where identifier in ('email-verification-otp-'||old.email,'forget-password-otp-'||old.email);
  insert into account_deletion_requests default values;
  return old;
end $$;
create trigger on_removal after delete on "user" for each row execute function clean_identity();
grant select on user_consents,legal_documents,login_history,workspace_members,workspaces,data_export_requests to tg_web;
grant insert on login_history,data_export_requests to tg_web;
grant select,insert,update,delete on rate_windows to tg_web;

-- Authenticate at the web boundary. Match membership and active identity again inside each transaction.
create function can_manage(wid uuid) returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select wid::text=current_setting('tg.workspace',true) and exists(
   select 1 from workspace_members m join "user" u on m.user_id=u.id
   join workspaces w on w.id=m.workspace_id and w.owner_id=m.user_id
   join permissions p on p.role_name=m.role_name and p.action='manage_workspace'
   where m.workspace_id=wid and u.id=current_setting('tg.user_id',true)
     and u."emailVerified" and u.account_status='active'
 )
$$;
revoke all on function can_manage(uuid) from public;
grant execute on function can_manage(uuid) to tg_gateway;

