import pg from 'pg'
import type {PrivateState} from '../../apps/gateway/service'
import {Refusal} from '../security/contracts'

let pool:pg.Pool|undefined
function gatewayPool(){
  if (!process.env.GATEWAY_DATABASE_URL) throw Error('Missing gateway configuration')
  return pool??=new pg.Pool({connectionString:process.env.GATEWAY_DATABASE_URL, max:6,
    connectionTimeoutMillis:3000,idleTimeoutMillis:5000,allowExitOnIdle:true})
}

// Reconstruct exactly the state consumed by the policy engine. The outer predicate
// is also applied by RLS to every joined or nested relation.
const loadSql=`
 select p.settings as preferences,p.usage,p.unread,p.tools,
 coalesce((select jsonb_agg(payload order by position) from ai_agents where workspace_id=$1),'[]') agents,
 coalesce((select jsonb_agg(payload order by position) from security_policies where workspace_id=$1),'[]') policies,
 coalesce((select jsonb_agg(payload order by position) from policy_versions where workspace_id=$1),'[]') "policyHistory",
 coalesce((select jsonb_agg(payload order by position) from tool_requests where workspace_id=$1),'[]') requests,
 coalesce((select jsonb_agg(payload order by sequence desc) from audit_logs where workspace_id=$1),'[]') audit,
 coalesce((select jsonb_object_agg(request_id,ticket) from approval_requests where workspace_id=$1),'{}') tickets,
 coalesce((select jsonb_object_agg(request_id,receipt) from execution_outbox where workspace_id=$1),'{}') receipts,
 coalesce((select jsonb_agg(c.payload||jsonb_build_object('messages',coalesce(
   (select jsonb_agg(m.payload order by m.position) from messages m where m.workspace_id=c.workspace_id and m.conversation_id=c.id),'[]'))
   order by c.position) from conversations c where c.workspace_id=$1),'[]') chats
 from user_preferences p where p.workspace_id=$1`

async function persist(db:pg.PoolClient,id:string,s:PrivateState,before:PrivateState|undefined){
  await db.query(`insert into user_preferences(workspace_id,settings,usage,unread,tools) values($1,$2,$3,$4,$5)
    on conflict(workspace_id) do update set settings=excluded.settings,usage=excluded.usage,unread=excluded.unread,tools=excluded.tools,updated_at=now()`,
    [id,s.preferences,s.usage,s.unread,s.tools])
  // All relation and column names come from this fixed mapping.
  const upsert=async(table:string,entries:object[],extra='',fields='',keys='')=>{
    if(!entries.length)return
    await db.query(`insert into ${table}(workspace_id,id,payload,position${extra})
      select $1,item->>'id',item,pos${fields} from jsonb_array_elements($2) with ordinality as r(item,pos)
      on conflict(workspace_id,id${keys}) do update set payload=excluded.payload,position=excluded.position
      where (${table}.payload,${table}.position) is distinct from (excluded.payload,excluded.position)`,[id,JSON.stringify(entries)])
  }
  await upsert('security_policies',s.policies)
  await upsert('policy_versions',s.policyHistory,',revision',",(item->>'version')::int",',revision')
  await upsert('ai_agents',s.agents)
  await db.query('delete from ai_agents where workspace_id=$1 and not(id=any($2::text[]))',[id,s.agents.map(a=>a.id)])
  await upsert('tool_requests',s.requests)
  const chats=s.chats.map(({id,favorite,title,updatedAt})=>({id,favorite,title,updatedAt}))
  await upsert('conversations',chats)
  await db.query('delete from conversations where workspace_id=$1 and not(id=any($2::text[]))',[id,chats.map(c=>c.id)])
  const rows=s.chats.flatMap(({id,messages})=>messages.map((msg,i)=>({id,msg,i})))
  if(rows.length)await db.query(`insert into messages(workspace_id,id,payload,position,conversation_id)
    select $1,m->'msg'->>'id',m->'msg',(m->>'i')::integer,m->>'id' from jsonb_array_elements($2) m
    on conflict(workspace_id,id) do nothing`,[id,JSON.stringify(rows)])
  await db.query('delete from approval_requests where workspace_id=$1 and not(request_id=any($2::text[]))',[id,Object.keys(s.tickets)])
  await db.query(`insert into approval_requests(workspace_id,request_id,ticket)
    select $1,key,value from jsonb_each($2) on conflict(workspace_id,request_id) do nothing`,[id,s.tickets])
  // A duplicate receipt aborts the entire transaction, including review and audit writes.
  const receipts=Object.fromEntries(Object.entries(s.receipts).filter(([key])=>!Object.hasOwn(before?.receipts??{},key)))
  await db.query(`insert into execution_outbox(workspace_id,request_id,receipt)
     select $1,key,value from jsonb_each($2)`,[id,receipts])
  const added=s.audit.slice(0,s.audit.length-(before?.audit.length??0)).reverse()
  await db.query(`insert into audit_logs(workspace_id,id,payload,recorded_at)
    select $1,a->>'id',a,(a->>'timestamp')::timestamptz from jsonb_array_elements($2) with ordinality x(a,n) order by n`,
    [id,JSON.stringify(added)])
}

export async function transact<R>(workspaceId:string,userId:string,initial:()=>PrivateState,
  handler:(s:PrivateState)=>R|Promise<R>):Promise<R>{
  const db=await gatewayPool().connect()
  try{
    await db.query('begin')
    await db.query("set local lock_timeout='4s'")
    await db.query("select set_config('tg.workspace',$1,true), set_config('tg.user_id',$2,true)",[workspaceId,userId])
    await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))',[workspaceId])
    if(!(await db.query('select can_manage($1) as ok',[workspaceId])).rows[0].ok)throw new Refusal('Workspace access denied.',403)
    const before=(await db.query<PrivateState>(loadSql,[workspaceId])).rows[0]
    const state=before?structuredClone(before):initial()
    const result=await handler(state)
    if(!before||JSON.stringify(state)!==JSON.stringify(before)) await persist(db,workspaceId,state,before)
    await db.query('commit')
    return result
  } catch(e){
    await db.query('rollback').catch(()=>{})
    throw e
  }finally{db.release()}
}

