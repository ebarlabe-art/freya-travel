// Only a disposable database in a local Docker container; never a remote URL.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {testPlaces} from './place-resolution-db.mjs';
const container=process.argv.includes('--ci-container')?'freya_shared_trip_ci':'supabase_db_freya-travel';
const database=`freya_shared_trip_test_${process.pid}`;
const owner='12500000-0000-4000-8000-000000000001',friend='12500000-0000-4000-8000-000000000002',outsider='12500000-0000-4000-8000-000000000003';
function docker(args,input){const r=spawnSync('docker',['exec','-i',container,...args],{input,encoding:'utf8',maxBuffer:16*1024*1024});if(r.status!==0)throw Error(r.error?.message||r.stderr);return r.stdout.trim()}
const sql=(input,db=database)=>docker(['psql','-XAt','-v','ON_ERROR_STOP=1','-U','postgres','-d',db],input);
const file=p=>sql(readFileSync(p,'utf8'));
const as=(user,query)=>sql(`begin; set local role authenticated; set local "request.jwt.claim.sub"='${user}'; ${query}; commit;`).split('\n').filter(x=>!['BEGIN','SET','COMMIT'].includes(x)).join('\n');
const check=(user,condition)=>assert.equal(as(user,`select (${condition})`),'t',condition);
let created=false;
try{
 sql(`create database ${database}`,'postgres');created=true;
 for(const p of ['supabase/tests/local_progress_baseline.sql','supabase.sql','supabase/tests/local_progress_travel_baseline.sql'])file(p);
 file('supabase/tests/local_shared_expenses_baseline.sql');
 for(const name of readdirSync('supabase/migrations').filter(n=>n.endsWith('.sql')).sort()){
  if(name==='20260901144811_schedule_itinerary_notifications.sql')continue;
  if(name==='20260903172118_identify_london_2026_experience.sql')sql("insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'); insert into public.trips(id,name,owner_id) values ('9035e47f-f16c-4fa3-83fd-873bd98dc221','Historical local fixture','00000000-0000-4000-8000-000000000001');");
  if(name.endsWith('_travel_book_ingestion_v1.sql'))file('supabase/tests/alb03_storage_baseline.sql');
  file(`supabase/migrations/${name}`);
 }
 sql(`insert into auth.users(id) values ('${owner}'),('${friend}'),('${outsider}')`);
 const stops=JSON.stringify([{label:'Synthetic destination',canonical_name:'Synthetic destination',latitude:0,longitude:0,time_zone:'UTC',provider:'geoapify',provider_place_id:'synthetic-125'}]);
 const create=name=>JSON.parse(as(owner,`select row_to_json(t) from public.create_trip_with_stops_v1('${name}','2030-01-01','2030-01-02','${stops}') t`));
 const a=create('Synthetic shared trip'),b=create('Synthetic private trip');
 check(owner,'(select count(*) from public.get_my_trips())=2');
 check(friend,'(select count(*) from public.get_my_trips())=0');
 for(let i=0;i<2;i++)assert.equal(JSON.parse(as(friend,`select row_to_json(t) from public.join_trip_v2(' ${a.invite_code.toLowerCase()} ') t`)).id,a.id);
 check(friend,`(select count(*) from public.trip_members where user_id='${friend}' and trip_id='${a.id}')=1`);
 check(friend,`(select count(*) from public.get_my_trips())=1 and (select id from public.get_my_trips())='${a.id}'`);
 check(friend,`(select count(*) from public.trip_stops)=1 and not exists(select 1 from public.trips where id='${b.id}')`);
 const insert=(t,title)=>`insert into public.trip_itinerary_items(trip_id,title,timing_kind,created_by) values ('${t}','${title}','unscheduled','${owner}') returning id`;
 const item=as(owner,insert(a.id,'Shared agenda')).split('\n')[0];as(owner,insert(b.id,'Private agenda'));
 check(friend,`(select count(*) from public.trip_itinerary_items)=1`);

 // Real RLS and validation contract for the same two trip members, in disposable DB.
 const split=JSON.stringify([{user_id:owner,amount_cents:2500},{user_id:friend,amount_cents:2500}]);
 const expenseId=as(owner,`insert into public.travel_expenses(trip_id,description,amount,currency,paid_by,created_by,payer_user_id,split_shares)
   values ('${a.id}','Shared dinner',50.00,'USD','Owner','${owner}','${owner}','${split}'::jsonb) returning id`).split('\n')[0];
 assert.match(expenseId,/^[0-9a-f-]{36}$/);
 check(friend,`(select count(*) from public.travel_expenses where id='${expenseId}')=1`);
 check(outsider,`not exists(select 1 from public.travel_expenses where id='${expenseId}')`);
 assert.match(as(friend,`delete from public.travel_expenses where id='${expenseId}'`),/DELETE 0/);
 check(owner,`(select count(*) from public.travel_expenses where id='${expenseId}')=1`);
 assert.throws(()=>as(owner,`insert into public.travel_expenses(trip_id,description,amount,currency,paid_by,created_by,payer_user_id,split_shares)
   values ('${a.id}','Invalid split',50,'USD','Owner','${owner}','${owner}','[{"user_id":"${owner}","amount_cents":4999}]'::jsonb)`),/Split total/);
 assert.throws(()=>as(owner,`insert into public.travel_expenses(trip_id,description,amount,currency,paid_by,created_by)
   values ('${a.id}','No split',50,'EUR','Compte comú','${owner}')`),/Shared split required/);
 const settlementId=as(friend,`insert into public.trip_expense_settlements(trip_id,payer_user_id,receiver_user_id,amount,currency,created_by)
   values ('${a.id}','${friend}','${owner}',25.00,'USD','${friend}') returning id`).split('\n')[0];
 check(owner,`exists(select 1 from public.trip_expense_settlements where id='${settlementId}')`);
 assert.match(as(owner,`delete from public.trip_expense_settlements where id='${settlementId}'`),/DELETE 0/);
 assert.match(as(friend,`delete from public.trip_expense_settlements where id='${settlementId}'`),/DELETE 1/);
 as(owner,`insert into public.trip_expense_member_labels(trip_id,user_id,display_name) values ('${a.id}','${owner}','Owner')`);
 check(friend,`exists(select 1 from public.trip_expense_member_labels where trip_id='${a.id}' and display_name='Owner')`);
 assert.match(as(friend,`update public.trip_expense_member_labels set display_name='Hijack' where trip_id='${a.id}' and user_id='${owner}'`),/UPDATE 0/);
 check(owner,`(select display_name='Owner' from public.trip_expense_member_labels where trip_id='${a.id}' and user_id='${owner}')`);
 const updatedSplit=JSON.stringify([{user_id:owner,amount_cents:3000},{user_id:friend,amount_cents:2000}]);
 assert.match(as(friend,`update public.travel_expenses set split_shares='${updatedSplit}'::jsonb where id='${expenseId}'`),/UPDATE 0/);
 check(owner,`(select split_revision=0 from public.travel_expenses where id='${expenseId}')`);
 assert.match(as(owner,`update public.travel_expenses set split_shares='${updatedSplit}'::jsonb where id='${expenseId}' and split_revision=0`),/UPDATE 1/);
 check(friend,`(select split_revision=1 from public.travel_expenses where id='${expenseId}')`);
 assert.match(as(owner,`update public.travel_expenses set split_shares='${split}'::jsonb where id='${expenseId}' and split_revision=0`),/UPDATE 0/);
 assert.throws(()=>as(owner,`update public.travel_expenses set amount=51 where id='${expenseId}'`),/Only the original creator/);
 check(owner,`(select amount=50 and split_revision=1 from public.travel_expenses where id='${expenseId}')`);
 const invalidSplit=JSON.stringify([{user_id:owner,amount_cents:4900}]);
 assert.throws(()=>as(owner,`update public.travel_expenses set split_shares='${invalidSplit}'::jsonb where id='${expenseId}'`),/Split total/);
 check(owner,`(select split_revision=1 from public.travel_expenses where id='${expenseId}')`);
 console.log('PASS author-only split edit, locked amount/payer, exact validation and stale-revision rejection');
 assert.match(as(owner,`delete from public.travel_expenses where id='${expenseId}'`),/DELETE 1/);
 console.log('PASS shared expense: USD split validation, read scope, restrictive deletion, settlement, and member label isolation');

 // TB-06.1: reproduce the zero-component report with generic legacy/imported
 // bookings. Use the actual booking, component, settings and EXP-01 contracts.
 const budget=()=>JSON.parse(as(owner,`select public.get_trip_budget_v2('${a.id}')`));
 assert.deepEqual(budget().currencies,[]);
 assert.deepEqual(budget().unknown_categories,{});
 const booking=(table,fields,values,trip=a.id)=>as(owner,`insert into public.${table}(trip_id,${fields})
   values ('${trip}',${values}) returning id`).split('\n')[0];
 const flight=booking('trip_flights','flight_number,flight_status',"'FT106','confirmed'");
 const stay=booking('trip_accommodations','name,accommodation_type,time_zone,reservation_status',"'Synthetic hotel','hotel','UTC','confirmed'");
 const otherTripTransport=booking('trip_activities','title,activity_type,amount,currency',"'Train','transport_activity',30,'EUR'");
 booking('trip_activities','title,activity_type,amount,currency',"'Free visit','other',0,'EUR'");
 const car=booking('trip_car_rentals','provider,deposit_amount,deposit_currency,excess_amount,excess_currency',"'Synthetic car',400,'GBP',100,'GBP'");
 const privateFlight=booking('trip_flights','flight_number',"'FT107'",b.id);
 assert.equal(JSON.parse(as(owner,`select public.get_trip_budget_v1('${a.id}')`)).total_components,0);
 assert.deepEqual(budget().unknown_categories,{accommodation:1,car_rental:1,flight:1});
 assert.deepEqual(budget().currencies,[{currency:'EUR',projected:30,confirmed:null,paid:null}]);
 const price=(id,kind,expected,confirmed,currency,extras=[])=>{
   const linked=JSON.parse(as(owner,`select public.ensure_trip_standalone_component_v1('${a.id}','${kind}','${id}')`));
   as(owner,`select public.set_trip_component_cost_v1('${a.id}','${linked.component_id}',0,gen_random_uuid(),
      ${expected},${confirmed},'${currency}','estimated',null,'{}','${JSON.stringify(extras)}')`);
 };
 price(flight,'flight',100,80,'EUR');
 price(stay,'accommodation',150,160,'EUR');
 price(car,'car_rental',60,null,'GBP',['fuel']);
 const expense=(description,amount,currency,kind=null,id=null)=>as(owner,`insert into public.travel_expenses
   (trip_id,description,amount,currency,paid_by,created_by,payer_user_id,split_shares,category,budget_booking_kind,budget_booking_id)
   values ('${a.id}','${description}',${amount},'${currency}','Owner','${owner}','${owner}',
     '[{"user_id":"${owner}","amount_cents":${amount*100}}]','Menjar',${kind?"'"+kind+"'":'null'},${id?"'"+id+"'":'null'}) returning id`).split('\n')[0];
 const linkedPayment=expense('Hotel instalment',70,'EUR','accommodation',stay);
 const foreignPayment=expense('Hotel payment in another currency',20,'USD','accommodation',stay);
 const otherExpense=expense('Meal',13,'EUR');
 as(friend,`insert into public.trip_expense_settlements(trip_id,payer_user_id,receiver_user_id,amount,currency,created_by)
   values ('${a.id}','${friend}','${owner}',12,'EUR','${friend}')`);
 assert.deepEqual(budget().currencies,[
   {currency:'EUR',projected:283,confirmed:253,paid:83},
   {currency:'GBP',projected:60,confirmed:null,paid:null},
   {currency:'USD',projected:null,confirmed:null,paid:20}
 ]);
 assert.equal(budget().mixed_payment_currency,true);
 assert.deepEqual(budget().unknown_categories,{car_rental:1});
 assert.ok(budget().categories.some(r=>r.category==='activity'&&r.projected===0));
 assert.ok(budget().categories.some(r=>r.category==='transport'&&r.projected===30));
 assert.throws(()=>expense('Wrong trip',1,'EUR','flight',privateFlight),/Booking unavailable/);
 assert.throws(()=>as(outsider,`select public.get_trip_budget_v2('${a.id}')`),/Trip unavailable/);
 check(friend,`not exists(select 1 from public.trip_budget_bookings where trip_id='${b.id}')`);
 assert.match(as(friend,`update travel_expenses set budget_booking_kind=null,budget_booking_id=null where id='${linkedPayment}'`),/UPDATE 0/);
 as(owner,`update travel_expenses set budget_booking_kind='flight',budget_booking_id='${flight}' where id='${otherExpense}' and split_revision=0`);
 check(owner,`(select split_revision=1 and amount=13 from travel_expenses where id='${otherExpense}')`);
 assert.equal(budget().currencies[0].projected,270);
 as(owner,`update trip_accommodations set reservation_status='cancelled' where id='${stay}'`);
 assert.deepEqual(budget().currencies[0],{currency:'EUR',projected:180,confirmed:150,paid:83});
 assert.deepEqual(budget().currencies[2],{currency:'USD',projected:20,confirmed:20,paid:20});
 check(owner,`exists(select 1 from travel_expenses where id='${foreignPayment}')`);
 as(owner,`delete from travel_expenses where id in ('${linkedPayment}','${foreignPayment}','${otherExpense}')`);
 console.log('PASS operational budget: legacy bookings, confirmed replacement, unknowns, linked and foreign payments, transfer exclusion, RLS and cancellation');

 // Shared Riga–Tallinn journey: own prices remain independent until explicitly
 // covered. Attachments, proposals/ledger identities and payments stay on tickets.
 const journey=create('Synthetic Riga–Tallinn');
 const transportFields='title,activity_type,transport_mode,provider,transport_service_number,start_at,end_at,time_zone,amount,currency,transport_passengers,transport_seat,booking_reference';
 const transportBase="'Riga → Tallinn','transport','bus','Synthetic Express',";
 const journeyTimes=",'2030-01-01T08:00:00Z','2030-01-01T12:00:00Z','Europe/Riga',25,'EUR',";
 const firstTicket=booking('trip_activities',transportFields,transportBase+"'R12'"+journeyTimes+"'Traveler A','04A','SYN-A'",journey.id);
 const secondTicket=booking('trip_activities',transportFields,transportBase+"'R12'"+journeyTimes+"'Traveler B','04B','SYN-B'",journey.id);
 const differentTicket=booking('trip_activities',transportFields,transportBase+"'R13'"+journeyTimes+"'Traveler C','05A','SYN-C'",journey.id);
 const ticketBudget=()=>JSON.parse(as(owner,`select public.get_trip_budget_v2('${journey.id}')`));
 const ticketPayment=(ticket,amount)=>as(owner,`insert into public.travel_expenses
   (trip_id,description,amount,currency,paid_by,created_by,payer_user_id,split_shares,category,budget_booking_kind,budget_booking_id)
   values ('${journey.id}','Synthetic payment',${amount},'EUR','Owner','${owner}','${owner}',
     '[{"user_id":"${owner}","amount_cents":${amount*100}}]','Transport','activity','${ticket}') returning id`).split('\n')[0];
 const paidA=ticketPayment(firstTicket,5),paidB=ticketPayment(secondTicket,20);
 const addTicketDocument=(ticket,fileName)=>{
   const doc=as(owner,`insert into public.travel_documents(trip_id,title,file_name,file_path,created_by)
     values ('${journey.id}','Synthetic ticket','${fileName}','${journey.id}/${fileName}','${owner}') returning id`).split('\n')[0];
   as(owner,`select public.sync_trip_activity_document('${journey.id}','${ticket}','ticket',
     (select updated_at from trip_activities where id='${ticket}'),null,'${doc}')`);
   return doc;
 };
 const docA=addTicketDocument(firstTicket,'synthetic-a.pdf'),docB=addTicketDocument(secondTicket,'synthetic-b.pdf');
 const link=(child,parent,covered=false)=>`update trip_activities set transport_journey_id='${parent}',
   transport_fare_included=${covered} where trip_id='${journey.id}' and id='${child}'`;
 assert.deepEqual(ticketBudget().currencies,[{currency:'EUR',projected:75,confirmed:null,paid:25}]);
 assert.throws(()=>as(owner,link(secondTicket,differentTicket)),/different services/);
 assert.throws(()=>as(owner,link(secondTicket,otherTripTransport)),/Shared journey unavailable/);
 assert.throws(()=>as(owner,link(secondTicket,secondTicket)),/Shared journey unavailable/);
 assert.match(as(outsider,link(secondTicket,firstTicket)),/UPDATE 0/);
 as(owner,link(secondTicket,firstTicket));
 assert.throws(()=>as(owner,`update trip_activities set transport_service_number='R13' where id='${secondTicket}'`),/different services/);
 const updateMain=patch=>as(owner,`update trip_activities set ${patch} where id='${firstTicket}'`);
 const journeySnapshot=()=>as(owner,`select jsonb_agg(to_jsonb(ticket) order by id)
   from trip_activities ticket where id in ('${firstTicket}','${secondTicket}')`);
 const beforeIncompatibleEdit=journeySnapshot();
 for(const patch of [
   "start_at='2030-01-01T08:30:00Z'","end_at='2030-01-01T12:30:00Z'",
   "transport_mode='train'","transport_service_number='R13'","provider='Other Express'",
 ]){
   assert.throws(()=>updateMain(patch),/Shared journey incompatible with linked tickets/);
   assert.equal(journeySnapshot(),beforeIncompatibleEdit);
 }
 assert.match(updateMain("transport_service_number='R-12'"),/UPDATE 1/);

 assert.deepEqual(ticketBudget().currencies,[{currency:'EUR',projected:75,confirmed:null,paid:25}]);
 assert.throws(()=>as(owner,link(firstTicket,differentTicket)),/Keep the main journey/);
 assert.throws(()=>as(owner,`delete from trip_activities where id='${firstTicket}'`),/foreign key/);
 as(owner,link(secondTicket,firstTicket,true));
 assert.deepEqual(ticketBudget().currencies,[{currency:'EUR',projected:50,confirmed:null,paid:25}]);
 check(owner,`(select label like '%04B' from trip_budget_bookings where id='${secondTicket}')`);
 as(owner,`update trip_activities set reservation_status='cancelled' where id='${secondTicket}'`);
 assert.deepEqual(ticketBudget().currencies,[{currency:'EUR',projected:50,confirmed:null,paid:25}]);
 check(owner,`(select budget_booking_id='${firstTicket}' from travel_expenses where id='${paidA}') and
   (select budget_booking_id='${secondTicket}' from travel_expenses where id='${paidB}') and
   (select transport_seat='04B' and amount=25 and booking_reference='SYN-B' from trip_activities where id='${secondTicket}')`);
 check(owner,`(select document_id='${docA}' from trip_activity_documents where activity_id='${firstTicket}') and
   (select document_id='${docB}' from trip_activity_documents where activity_id='${secondTicket}')`);
 assert.throws(()=>as(outsider,`select public.get_trip_budget_v2('${journey.id}')`),/Trip unavailable/);
 as(owner,`update trip_activities set transport_journey_id=null,transport_fare_included=false where id='${secondTicket}'`);
 assert.match(updateMain("start_at='2030-01-01T08:30:00Z',transport_service_number='R15'"),/UPDATE 1/);
 check(owner,`(select start_at='2030-01-01T08:00:00Z' and transport_service_number='R12'
   and booking_reference='SYN-B' and transport_journey_id is null from trip_activities where id='${secondTicket}')
   and (select document_id='${docB}' from trip_activity_documents where activity_id='${secondTicket}')
   and (select budget_booking_id='${secondTicket}' from travel_expenses where id='${paidB}')`);

 console.log('PASS shared transport: separate fares, explicit joint fare, existing documents and payments, RLS and service identity');



 check(outsider,`not exists(select 1 from public.trips) and not exists(select 1 from public.trip_stops) and not exists(select 1 from public.trip_itinerary_items) and not exists(select 1 from public.get_my_trips())`);
 for(const user of [friend,outsider]){
  assert.match(as(user,`update public.trip_itinerary_items set title='Intrusion' where trip_id='${b.id}'`),/UPDATE 0/);
  assert.match(as(user,`delete from public.trip_itinerary_items where trip_id='${b.id}'`),/DELETE 0/);
  assert.throws(()=>as(user,`insert into public.trip_itinerary_items(trip_id,title,timing_kind,created_by) values ('${b.id}','Intrusion','unscheduled','${user}')`),/row-level security/);
 }
 as(friend,`update public.trip_itinerary_items set title='Friend edit' where id='${item}'`);
 check(owner,`(select title='Friend edit' and updated_by='${friend}' from public.trip_itinerary_items where id='${item}')`);
 assert.throws(()=>as(friend,`update public.trip_itinerary_items set trip_id='${b.id}' where id='${item}'`),/immutables|row-level security/);
 console.log('PASS real create-with-stops → list → normalized/repeated join; three identities, two trips; RLS read/write/delete and immutable trip scope');
 const version=as(owner,`select updated_at from public.trip_itinerary_items where id='${item}'`);
 const update=title=>`update public.trip_itinerary_items set title='${title}' where trip_id='${a.id}' and id='${item}' and updated_at='${version}' returning id;`;
 function client(user,command,onOutput=()=>{}){
  const child=spawn('docker',['exec','-i',container,'psql','-XAt','-v','ON_ERROR_STOP=1','-U','postgres','-d',database]);let output='';
  child.stdout.on('data',data=>{output+=data;onOutput(output)});child.stderr.on('data',data=>output+=data);
  child.stdin.end(`begin; set local role authenticated; set local "request.jwt.claim.sub"='${user}'; ${command} commit;`);
  return new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>resolve({code,output}))});
 }
 let second;
 const first=await client(owner,`${update('Owner wins')} select 'LOCK_HELD'; select pg_sleep(0.5);`,output=>{if(!second&&output.includes('LOCK_HELD'))second=client(friend,update('Stale overwrite'))});
 assert.equal(first.code,0,first.output);assert.ok(second);const stale=await second;assert.equal(stale.code,0,stale.output);assert.match(stale.output,/UPDATE 0/);
 for(const user of [owner,friend])check(user,`(select title='Owner wins' from public.trip_itinerary_items where id='${item}')`);
 const fresh=as(friend,`select updated_at from public.trip_itinerary_items where id='${item}'`);
 assert.match(as(friend,`update public.trip_itinerary_items set title='Reconciled' where id='${item}' and updated_at='${fresh}'`),/UPDATE 1/);
 check(owner,`(select title='Reconciled' from public.trip_itinerary_items where id='${item}')`);
 check(owner,`(select count(*) from public.trip_itinerary_items)=2`);
 check(owner,`exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='trip_itinerary_items')`);
 console.log('PASS two concurrent authenticated clients: stale CAS rejected, fresh retry observed by both, no duplicate agenda items; Realtime publication present');

 // A3.2: revocation invalidates both current/legacy invites without rewriting historic expenses.
 const historicalSplit=JSON.stringify([{user_id:owner,amount_cents:1200},{user_id:friend,amount_cents:1200}]);
 const historicalExpense=as(owner,`insert into public.travel_expenses(trip_id,description,amount,currency,paid_by,created_by,payer_user_id,split_shares)
   values ('${a.id}','Historical dinner',24.00,'EUR','Owner','${owner}','${owner}','${historicalSplit}'::jsonb) returning id`).split('\n')[0];
 const historicalSettlement=as(friend,`insert into public.trip_expense_settlements(trip_id,payer_user_id,receiver_user_id,amount,currency,created_by)
   values ('${a.id}','${friend}','${owner}',12.00,'EUR','${friend}') returning id`).split('\n')[0];
 assert.throws(()=>as(friend,`select public.revoke_trip_member_v1('${a.id}','${owner}')`),/organitzador/);
 assert.throws(()=>as(owner,`select public.revoke_trip_member_v1('${a.id}','${owner}')`),/organitzadora/);
 const newInvite=as(owner,`select public.revoke_trip_member_v1('${a.id}','${friend}')`);
 assert.match(newInvite,/^[A-F0-9]{32}$/);
 assert.notEqual(newInvite,a.invite_code);
 check(owner,`(select invite_code='${newInvite}' from public.trips where id='${a.id}')`);
 check(owner,`not exists(select 1 from public.trip_members where trip_id='${a.id}' and user_id='${friend}')`);
 check(owner,`exists(select 1 from public.travel_expenses where id='${historicalExpense}' and split_shares='${historicalSplit}'::jsonb)`);
 check(owner,`exists(select 1 from public.trip_expense_settlements where id='${historicalSettlement}')`);
 check(friend,`not public.is_trip_member('${a.id}') and not exists(select 1 from public.travel_expenses where trip_id='${a.id}') and not exists(select 1 from public.trip_expense_member_labels where trip_id='${a.id}')`);
 assert.throws(()=>as(friend,`select * from public.join_trip_v2('${a.invite_code}')`),/Codi incorrecte/);
 assert.throws(()=>as(friend,`select * from public.join_trip('${a.invite_code}')`),/Codi incorrecte/);
 assert.throws(()=>as(owner,`select public.revoke_trip_member_v1('${a.id}','${friend}')`),/ja no forma part/);
 console.log('PASS A3.2: owner-only revocation, rotated code, both join paths blocked, RLS isolation, historical expense preservation');
 const mixedStops=JSON.parse(stops);
 mixedStops.unshift(
  {...mixedStops[0],label:'Australia',canonical_name:'Australia',country_code:'AU',provider_place_id:'country-au',time_zone:null},
  {...mixedStops[0],label:'Tuscany',canonical_name:'Tuscany',country_code:'IT',provider_place_id:'region-it',time_zone:'Europe/Rome'},
  {...mixedStops[0],label:'Iceland',canonical_name:'Iceland',country_code:'IS',provider_place_id:'island-is',time_zone:'Atlantic/Reykjavik'}
 );
 const createMixed=destinations=>`select row_to_json(t) from public.create_trip_with_stops_v1('Mixed trip','2030-01-01','2030-01-02','${JSON.stringify(destinations)}') t`;
 const mixed=JSON.parse(as(owner,createMixed(mixedStops)));
 assert.equal(mixed.time_zone,null);
 assert.deepEqual(JSON.parse(as(owner,`select jsonb_agg(time_zone order by position) from public.trip_stops where trip_id='${mixed.id}'`)),[null,'Europe/Rome','Atlantic/Reykjavik','UTC']);
 as(friend,`select * from public.join_trip_v2('${mixed.invite_code}')`);
 check(friend,`(select count(*)=4 from public.trip_stops where trip_id='${mixed.id}')`);
 check(outsider,`not exists(select 1 from public.trip_stops where trip_id='${mixed.id}')`);
 const invalid=[{...mixedStops[0],time_zone:'Not/AZone'}];
 assert.throws(()=>as(owner,createMixed(invalid)),/zona horària no verificable/);
 check(owner,`(select count(*)=1 from public.trips where name='Mixed trip')`);
 console.log('PASS mixed destinations: canonical IANA zones, null primary, ordered stops, invalid zone rejection and member access');
 await testPlaces({docker,database});
 await testPlaces({docker,database,unverified:true});

}finally{if(created){sql(`drop database ${database}`,'postgres');console.log('Removed disposable shared-trip database')}}
