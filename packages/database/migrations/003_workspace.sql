-- One row per workspace or entity. JSONB is confined to variable nested adapter fields and UI metadata.
create table user_preferences(
  workspace_id uuid primary key references workspaces on delete cascade,
  settings jsonb not null, usage jsonb not null, unread integer not null check(unread>=0),
  tools text[] not null, updated_at timestamptz not null default now()
);
create table security_policies(
  workspace_id uuid references workspaces on delete cascade, id text, payload jsonb not null,
  position integer not null, primary key(workspace_id,id),
  check(payload->>'id'=id and (payload->>'version')::int>=1)
);
create table policy_versions(
  workspace_id uuid, id text, revision integer, payload jsonb not null, position integer not null,
  primary key(workspace_id,id,revision),
  foreign key(workspace_id,id) references security_policies on delete cascade
);
create table ai_agents(
  workspace_id uuid references workspaces on delete cascade, id text, payload jsonb not null,
  position integer not null, policy_id text generated always as (payload->>'policyId') stored not null,
  primary key(workspace_id,id), foreign key(workspace_id,policy_id) references security_policies on delete cascade,
  check(payload->>'id'=id and payload->>'status' in ('active','paused','disabled'))
);
create table conversations(
 workspace_id uuid references workspaces on delete cascade, id text, payload jsonb not null,
 position integer not null, primary key(workspace_id,id)
);
create table messages(
 workspace_id uuid, id text, conversation_id text not null, payload jsonb not null,
 position integer not null, primary key(workspace_id,id),
 foreign key(workspace_id,conversation_id) references conversations on delete cascade,
 check(payload->>'role' in ('user','assistant'))
);
create index message_order on messages(workspace_id,conversation_id,position);
create table tool_requests(
 workspace_id uuid references workspaces on delete cascade, id text, payload jsonb not null,
 position integer not null, risk integer generated always as ((payload->>'risk')::integer) stored not null check(risk between 0 and 100),
 status text generated always as (payload->>'status') stored not null,
 primary key(workspace_id,id),
 check(payload->>'id'=id and payload->>'decision' in ('ALLOW','BLOCK','REQUIRE_APPROVAL'))
);
create index request_status on tool_requests(workspace_id,status,risk);
create table approval_requests(
 workspace_id uuid, request_id text, ticket jsonb not null, primary key(workspace_id,request_id),
 foreign key(workspace_id,request_id) references tool_requests on delete cascade
);
create table execution_outbox(
 workspace_id uuid, request_id text, receipt jsonb not null, primary key(workspace_id,request_id),
 foreign key(workspace_id,request_id) references tool_requests on delete cascade
);
create table audit_logs(
 workspace_id uuid references workspaces on delete cascade, id text, payload jsonb not null,
 recorded_at timestamptz not null, sequence bigint generated always as identity,
 primary key(workspace_id,id), check(payload->>'id'=id)
);
create index audit_timeline on audit_logs(workspace_id,sequence desc);

do $rls$
declare relation text;
begin
 foreach relation in array array['user_preferences','security_policies','policy_versions','ai_agents','conversations',
 'messages','tool_requests','approval_requests','execution_outbox','audit_logs'] loop
  execute format('alter table %I enable row level security',relation);
  execute format('create policy scoped on %I for all to tg_gateway using (can_manage(workspace_id)) with check (can_manage(workspace_id))',relation);
  execute format('grant select,insert on %I to tg_gateway',relation);
 end loop;
end $rls$;
grant update on user_preferences,security_policies,ai_agents,conversations,messages,tool_requests,policy_versions to tg_gateway;
grant delete on ai_agents,conversations,messages,approval_requests to tg_gateway;

-- These read models use the invoking role's RLS policies, including in ad hoc reports.
create view connected_tools with(security_invoker=true) as select workspace_id,unnest(tools) as tool from user_preferences;
create view agent_permissions with(security_invoker=true) as select workspace_id,id as agent_id,jsonb_array_elements_text(payload->'tools') as tool from ai_agents;
create view tool_permission_grants with(security_invoker=true) as select workspace_id,id as policy_id,jsonb_array_elements_text(payload->'tools') as tool from security_policies;
create view trusted_user_intents with(security_invoker=true) as select workspace_id,id,payload->>'instruction' as instruction from tool_requests;
create view content_sources with(security_invoker=true) as select workspace_id,id,payload->>'source' as source,payload->>'reference' as reference from tool_requests;
create view uploaded_files with(security_invoker=true) as select workspace_id,id as message_id,payload->>'attachment' as name from messages where payload ? 'attachment';
create view prompt_injection_findings with(security_invoker=true) as select workspace_id,id as request_id,jsonb_array_elements(payload->'findings') as finding from tool_requests;
create view risk_assessments with(security_invoker=true) as select workspace_id,id as request_id,risk,payload->>'level' as level,payload->>'reason' as reason from tool_requests;
create view risk_contributions with(security_invoker=true) as select workspace_id,id as request_id,k.key,k.value from tool_requests cross join lateral jsonb_each(payload->'factors') k;
create view policy_decisions with(security_invoker=true) as select workspace_id,id,payload->>'policyId' as policy_id,payload->>'decision' as decision from tool_requests;
create view approval_history with(security_invoker=true) as select workspace_id,id,recorded_at,payload from audit_logs where payload->>'event' like 'Approval %';
create view execution_attempts with(security_invoker=true) as select workspace_id,id,recorded_at,payload from audit_logs where payload->>'event' like 'Execution %';
create view security_events with(security_invoker=true) as select workspace_id,id,recorded_at,payload from audit_logs where payload->>'event'='Request evaluated';
create view notifications with(security_invoker=true) as select workspace_id,id,status from tool_requests where status in ('pending','blocked');
create view notification_preferences with(security_invoker=true) as select workspace_id,settings from user_preferences;
create view token_usage with(security_invoker=true) as select workspace_id,id,(payload->>'tokens')::int as tokens,(payload->>'cost')::numeric as cost from tool_requests;
create view budget_limits with(security_invoker=true) as select workspace_id,(usage->>'budget')::numeric as budget from user_preferences;
create view favorite_items with(security_invoker=true) as select workspace_id,id as conversation_id from conversations where (payload->>'favorite')::bool;
grant select on connected_tools,agent_permissions,tool_permission_grants,trusted_user_intents,content_sources,uploaded_files,prompt_injection_findings,risk_assessments,risk_contributions,policy_decisions,approval_history,execution_attempts,security_events,notifications,notification_preferences,token_usage,budget_limits,favorite_items to tg_gateway;

create table demo_scenarios(id text primary key, title text not null, expected text not null);
grant select on demo_scenarios to tg_gateway;

