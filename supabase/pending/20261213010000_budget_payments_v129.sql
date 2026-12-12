-- Review draft. Promote to migrations only after approval. Requires TB-06.1 and shared journeys.
begin;

-- A booking owns its price. Store only the deadline for the outstanding balance.
create table public.trip_budget_deadlines (
  trip_id uuid not null references public.trips(id) on delete cascade,
  kind text not null check (kind in ('flight','accommodation','activity','car_rental')),
  booking_id uuid not null,
  due_date date check (due_date between date '0001-01-01' and date '9999-12-31'),
  revision integer not null default 1 check (revision > 0),
  primary key (trip_id, kind, booking_id)
);
alter table public.trip_budget_deadlines enable row level security;
revoke all on public.trip_budget_deadlines from public, anon, authenticated, service_role;
grant select, insert (trip_id, kind, booking_id, due_date), update (due_date)
  on public.trip_budget_deadlines to authenticated;

-- Only active, chargeable bookings in this trip. An included ticket uses its journey.
create policy "Trip members manage booking deadlines"
on public.trip_budget_deadlines for all to authenticated
using (public.is_trip_member(trip_id) and exists (
  select 1 from public.trip_budget_bookings b
  where b.trip_id = trip_budget_deadlines.trip_id and b.kind = trip_budget_deadlines.kind
    and b.id = trip_budget_deadlines.booking_id and b.charge_booking_id is null
));

create function public.revise_trip_budget_deadline()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end $$;
create trigger revise_trip_budget_deadline before update on public.trip_budget_deadlines
for each row execute function public.revise_trip_budget_deadline();

-- Manual quote: one unit of the original expense buys fx_rate units of fx_currency.
-- The target remains attached to this payment when the budget currency changes.
alter table public.travel_expenses
  add column fx_currency text,
  add column fx_rate numeric(22,12),
  add column fx_date date,
  add constraint travel_expense_effective_rate check (
    (fx_currency is null and fx_rate is null and fx_date is null) or
    (payer_user_id is not null and currency is not null and fx_currency is not null
     and fx_currency ~ '^[A-Z]{3}$' and fx_currency <> currency
     and fx_rate is not null and fx_rate > 0 and fx_rate < 10000000000
     and fx_date is not null and fx_date between date '0001-01-01' and date '9999-12-31')
  );

-- Retain EXP-01 creator RLS and compare-and-swap revision, including on FX edits.
create or replace function public.guard_shared_expense_split_edit_v2()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  editable constant text[] := array['split_shares','split_revision','budget_booking_kind',
    'budget_booking_id','fx_currency','fx_rate','fx_date'];
begin
  if old.payer_user_id is null or old.created_by is distinct from auth.uid()
     or (to_jsonb(new) - editable) is distinct from (to_jsonb(old) - editable) then
    raise exception 'Only the original creator can revise allocation, booking or exchange rate'
      using errcode = '42501';
  end if;
  new.split_revision := old.split_revision + 1;
  return new;
end $$;

-- Keep the existing TB-06 revision and operation receipts, including currency-only settings.
create or replace function public.set_trip_budget_settings_v1(p_trip_id uuid,p_expected_revision bigint,p_operation_id uuid,p_target_amount numeric default null,p_maximum_amount numeric default null,p_currency text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); existing public.trip_budget_settings; receipt public.trip_budget_setting_operations; normalized_currency text:=nullif(upper(trim(p_currency)),''); req jsonb;
begin
  if actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_trip_id is null or p_expected_revision is null or p_expected_revision<0 or p_operation_id is null then raise exception 'Invalid budget request' using errcode='22023'; end if;
  if not public.is_trip_member(p_trip_id) then raise exception 'Trip unavailable' using errcode='42501'; end if;
  if p_target_amount is not null and p_target_amount<0 then raise exception 'Target amount must be non-negative' using errcode='22023'; end if;
  if p_maximum_amount is not null and p_maximum_amount<0 then raise exception 'Maximum amount must be non-negative' using errcode='22023'; end if;
  if p_target_amount is not null and p_maximum_amount is not null and p_maximum_amount<p_target_amount then raise exception 'Maximum budget cannot be below target' using errcode='22023'; end if;
  if (p_target_amount is not null or p_maximum_amount is not null) and (normalized_currency is null or normalized_currency !~ '^[A-Z]{3}$') then raise exception 'Budget currency required' using errcode='22023'; end if;
  if normalized_currency is not null and normalized_currency !~ '^[A-Z]{3}$' then raise exception 'Invalid budget currency' using errcode='22023'; end if;
  req:=jsonb_build_object('trip_id',p_trip_id,'expected_revision',p_expected_revision,'target_amount',p_target_amount,'maximum_amount',p_maximum_amount,'currency',normalized_currency);
  perform pg_advisory_xact_lock(hashtextextended('tb06-budget:'||actor::text||':'||p_operation_id::text,0));
  select * into receipt from public.trip_budget_setting_operations where actor_id=actor and operation_id=p_operation_id;
  if found then
    if receipt.request is distinct from req then raise exception 'Operation reused with different request' using errcode='22023'; end if;
    select * into existing from public.trip_budget_settings where trip_id=receipt.trip_id;
    return jsonb_build_object('trip_id',existing.trip_id,'target_amount',existing.target_amount,'maximum_amount',existing.maximum_amount,'currency',existing.currency,'revision',existing.revision,'updated_at',existing.updated_at,'replayed',true);
  end if;
  select * into existing from public.trip_budget_settings where trip_id=p_trip_id for update;
  if not found then
    if p_expected_revision<>0 then raise exception 'Budget version conflict' using errcode='40001'; end if;
    insert into public.trip_budget_settings(trip_id,target_amount,maximum_amount,currency,revision,updated_by) values(p_trip_id,p_target_amount,p_maximum_amount,normalized_currency,1,actor) returning * into existing;
  else
    if existing.revision<>p_expected_revision then raise exception 'Budget version conflict' using errcode='40001'; end if;
    update public.trip_budget_settings set target_amount=p_target_amount,maximum_amount=p_maximum_amount,currency=normalized_currency,revision=existing.revision+1,updated_by=actor,updated_at=now() where trip_id=p_trip_id returning * into existing;
  end if;
  insert into public.trip_budget_setting_operations(actor_id,operation_id,trip_id,request,result_revision) values(actor,p_operation_id,p_trip_id,req,existing.revision);
  return jsonb_build_object('trip_id',existing.trip_id,'target_amount',existing.target_amount,'maximum_amount',existing.maximum_amount,'currency',existing.currency,'revision',existing.revision,'updated_at',existing.updated_at,'replayed',false);
end; $$;

-- Extend the current shared-journey read in place. Details and totals use the same snapshot.
create or replace function public.get_trip_budget_v2(p_trip_id uuid)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_trip_member(p_trip_id) then
    raise exception 'Trip unavailable' using errcode = '42501';
  end if;

  return (
    with operational_bookings as (
      select * from public.trip_budget_bookings where trip_id = p_trip_id
    ), bookings as (
      select * from operational_bookings where charge_booking_id is null
    ), component_links as (
      select component_id,
        case when flight_id is not null then 'flight' when accommodation_id is not null then 'accommodation' else 'activity' end as kind,
        coalesce(flight_id, accommodation_id, activity_id) as source_id
      from public.trip_proposal_component_links where trip_id = p_trip_id
      union
      select component_id, source_kind, source_id
      from public.trip_standalone_component_links where trip_id = p_trip_id
    ), prices as (
      select distinct on (c.source_kind, c.source_id)
        c.source_kind, c.source_id, c.currency, c.expected_amount, c.confirmed_amount, c.unknown_required_costs
      from public.trip_component_costs c
      join component_links l on l.component_id = c.component_id and l.kind = c.source_kind and l.source_id = c.source_id
      where c.trip_id = p_trip_id
      order by c.source_kind, c.source_id, (c.confirmed_amount is not null) desc,
        (c.expected_amount is not null) desc, c.updated_at desc, c.component_id
    ), priced_bookings as (
      select b.id, b.kind, b.category, b.label, b.booking_date, case when coalesce(p.confirmed_amount,p.expected_amount) is not null then p.currency else b.currency end as currency,
        coalesce(p.confirmed_amount, p.expected_amount, b.amount) as projected,
        p.confirmed_amount as confirmed, coalesce(jsonb_array_length(p.unknown_required_costs),0) as unknown_extras
      from bookings b left join prices p on p.source_kind = b.kind and p.source_id = b.id
    ), expenses as (
      select b.id as booking_id, b.kind as booking_kind, b.currency as booking_currency,
        e.id, e.description, e.expense_date, e.amount, e.currency,
        e.fx_rate, e.fx_currency, e.fx_date, e.split_revision,
        (e.payer_user_id is not null and e.created_by = auth.uid()) as editable,
        coalesce(b.category, case lower(e.category)
          when 'menjar' then 'food' when 'vols' then 'flight' when 'transport' then 'transport'
          when 'entrades' then 'activity' when 'allotjament' then 'accommodation' when 'hotel' then 'accommodation'
          when 'lloguer de cotxes' then 'car_rental' when 'compres' then 'shopping' else 'other' end) as category
      from public.travel_expenses e
      -- A cancellation can hide a ticket from the picker without severing a
      -- payment that already belongs to an active joint booking.
      left join public.trip_activities covered on e.budget_booking_kind = 'activity'
        and covered.trip_id = e.trip_id and covered.id = e.budget_booking_id and covered.transport_fare_included
      left join priced_bookings charge on charge.kind = 'activity' and charge.id = covered.transport_journey_id
      left join priced_bookings b on b.id = coalesce(charge.id, e.budget_booking_id) and b.kind = e.budget_booking_kind
      where e.trip_id = p_trip_id and e.amount is not null and e.currency ~ '^[A-Z]{3}$'
    ), linked_payments as (
      select booking_id, booking_kind, sum(amount) as paid
      from expenses where booking_currency = currency group by booking_id, booking_kind
    ), costs as (
      select b.category, b.currency, greatest(b.projected, p.paid) as projected,
        b.confirmed, p.paid
      from priced_bookings b
      left join linked_payments p on p.booking_id = b.id and p.booking_kind = b.kind
      where b.currency is not null and (b.projected is not null or p.paid is not null)
      union all
      select category, currency, case when booking_currency is null then amount end,
        case when booking_id is null then amount end, amount
      from expenses where booking_currency is distinct from currency
    ), totals as (
      select currency, category, sum(projected) as projected, sum(confirmed) as confirmed, sum(paid) as paid
      from costs group by grouping sets ((currency), (category, currency))
    )
    select jsonb_build_object(
      'bookings', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object(
          'due_date', d.due_date, 'revision', d.revision) order by b.booking_date, b.id)
        from priced_bookings b left join public.trip_budget_deadlines d
          on d.trip_id = p_trip_id and d.kind = b.kind and d.booking_id = b.id), '[]'::jsonb),
      'payments', coalesce((select jsonb_agg(to_jsonb(e) order by e.expense_date desc, e.id)
        from expenses e), '[]'::jsonb),
      'settings', (select jsonb_build_object('target_amount', target_amount,'maximum_amount', maximum_amount,
          'currency', currency,'revision', revision) from public.trip_budget_settings where trip_id = p_trip_id),
      'currencies', coalesce((select jsonb_agg(to_jsonb(t) - 'category' order by currency)
        from totals t where category is null), '[]'::jsonb),
      'categories', coalesce((select jsonb_agg(to_jsonb(t) order by category, currency)
        from totals t where category is not null), '[]'::jsonb),
      'unknown_categories', coalesce((select jsonb_object_agg(category, missing) from (
        select category, count(*) filter (where projected is null) + sum(unknown_extras) as missing
        from priced_bookings group by category
      ) m where missing > 0), '{}'::jsonb),
      'mixed_payment_currency', exists (select 1 from expenses where booking_currency <> currency)
    )
  );
end $$;

commit;
