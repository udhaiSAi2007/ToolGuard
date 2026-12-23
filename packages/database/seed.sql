do $$ begin
 if current_database()<>'toolguard_dev' then raise exception 'Development seed requires toolguard_dev'; end if;
end $$;
insert into demo_scenarios values
 ('safe','Authorized email summary','ALLOW'),
 ('injection','Embedded forwarding instruction','BLOCK'),
 ('approval','Send project brief','REQUIRE_APPROVAL'),
 ('mismatch','Document sharing outside scope','BLOCK'),
 ('permission','Cross-workspace access','BLOCK'),
 ('expiry','Expired one-time action','DENY_EXECUTION'),
 ('document','Suspicious document','BLOCK')
on conflict(id) do nothing;
