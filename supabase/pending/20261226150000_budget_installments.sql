-- Proposal only. Requires v133.1. No backfill and no new ledger.
begin;
set local lock_timeout = '3s';

-- The previous dashboard first filters the table by due_date, then reads
-- get_trip_budget_v2 to issue alerts. Keep a conservative lower bound here
-- (even a settled instalment can reopen after a reversal). No ledger triggers.
create function public.valid_budget_plan_dates(parts jsonb, first_due date)
returns boolean language sql immutable security invoker set search_path='' as $$
  select coalesce(bool_and(
    coalesce(jsonb_typeof(p->'cents')='number' and p->>'cents' ~ '^[1-9][0-9]{0,13}$'
      and p->>'currency' ~ '^[A-Z]{3}$' and jsonb_typeof(p->'label')='string'
      and length(btrim(p->>'label')) between 1 and 200
      and (p->>'due' is null or p->>'due' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),false)
  ),false) and min((p->>'due')::date) is not distinct from first_due
  from jsonb_array_elements(parts) p
$$;
revoke all on function public.valid_budget_plan_dates(jsonb,date) from public,anon;
grant execute on function public.valid_budget_plan_dates(jsonb,date) to authenticated;

alter table public.trip_budget_deadlines
  add column installments jsonb not null default '[]'::jsonb,
  add constraint valid_installments check (
    jsonb_typeof(installments)='array' and jsonb_array_length(installments)<=36
    and pg_column_size(installments)<=65536
    and (installments='[]'::jsonb or public.valid_budget_plan_dates(installments,due_date))
  );
grant insert (installments), update (installments) on public.trip_budget_deadlines to authenticated;

-- v133 projection with the plan, payer and capability in the same snapshot.
CREATE OR REPLACE FUNCTION public.get_trip_budget_v2(p_trip_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
        e.id, e.budget_parts, e.description, e.payer_user_id, e.paid_by, case when e.payer_unassigned then e.paid_by end as payment_source, e.expense_date, e.amount, e.currency,
        e.fx_rate, e.fx_currency, e.fx_date, e.split_revision,
        ((e.payer_user_id is not null or e.payer_unassigned) and e.created_by = auth.uid()) as editable,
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
    ), allocations as (
      -- Only this projection is expanded. The ledger returned to clients is not.
      select booking_id,booking_kind,booking_currency,category,currency,amount,
        fx_currency,fx_date,fx_rate,0::numeric as offset_cents
      from expenses where budget_parts is null
      union all
      select b.id,b.kind,b.currency,coalesce(b.category,e.category),e.currency,part.value::numeric/100,
        e.fx_currency,e.fx_date,e.fx_rate,
        sum(part.value::numeric) over (partition by e.id order by part.key collate "C")-part.value::numeric
      from expenses e cross join lateral jsonb_each_text(e.budget_parts) part
      left join priced_bookings b on b.kind||'|'||b.id::text=part.key
      where part.value::numeric>0
    ), plan_payments as (
      -- Match shareIn: round the two cumulative endpoints of each FX split.
      select booking_id,booking_kind,
        case when count(rate)=count(*) then
          sum(round((offset_cents+amount*100)*rate)-round(offset_cents*rate))
        end as paid_cents
      from (select a.*,case when currency=booking_currency then 1
              when fx_currency=booking_currency and fx_date is not null then fx_rate end as rate
            from allocations a) converted
      group by booking_id,booking_kind
    ), plan_dates as (
      select d.booking_id,d.kind,
        min(term.due) filter (where term.through_cents > coalesce(pp.paid_cents,0)) as next_due
      from public.trip_budget_deadlines d
      join priced_bookings b on b.id=d.booking_id and b.kind=d.kind
      left join plan_payments pp on pp.booking_id=d.booking_id and pp.booking_kind=d.kind
      cross join lateral (
        select (p->>'due')::date as due, p->>'currency' as currency,
          sum((p->>'cents')::numeric) over (order by n) as through_cents
        from jsonb_array_elements(d.installments) with ordinality as terms(p,n)
      ) term
      where d.trip_id=p_trip_id and b.unknown_extras=0
        and (pp.booking_id is null or pp.paid_cents is not null)
      group by d.booking_id,d.kind,b.confirmed,b.currency
      having max(term.through_cents)=b.confirmed*100 and bool_and(term.currency=b.currency)
    ), linked_payments as (
      select booking_id, booking_kind, sum(amount) as paid
      from allocations where booking_currency = currency group by booking_id, booking_kind
    ), costs as (
      select b.category, b.currency, greatest(b.projected, p.paid) as projected,
        b.confirmed, p.paid
      from priced_bookings b
      left join linked_payments p on p.booking_id = b.id and p.booking_kind = b.kind
      where b.currency is not null and (b.projected is not null or p.paid is not null)
      union all
      select category, currency, case when booking_currency is null then amount end,
        case when booking_id is null then amount end, amount
      from allocations where booking_currency is distinct from currency
    ), totals as (
      select currency, category, sum(projected) as projected, sum(confirmed) as confirmed, sum(paid) as paid
      from costs group by grouping sets ((currency), (category, currency))
    )
    select jsonb_build_object(
      'purchase_support', true, 'planSupport', true,
      'payers', coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'label',l.display_name) order by m.created_at,m.user_id)
        from public.trip_members m left join public.trip_expense_member_labels l
          on l.trip_id=m.trip_id and l.user_id=m.user_id where m.trip_id=p_trip_id),'[]'::jsonb),
      'bookings', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object(
          'due_date',case when d.installments<>'[]'::jsonb then pd.next_due else d.due_date end,
          'revision',d.revision,'installments',coalesce(d.installments,'[]'::jsonb),
          'manual_purchase',g.booking_id is not null,'purchase_id',g.purchase_id,
          'reference',f.booking_reference,'airline',f.airline,
          'passengers',coalesce((select string_agg(concat_ws(' · ',t.display_name,x.seat),' / ' order by t.display_name)
            from public.trip_flight_travelers x join public.trip_travelers t on t.trip_id=x.trip_id and t.id=x.traveler_id
            where x.trip_id=p_trip_id and x.flight_id=f.id),f.passengers),
          'documents',(select jsonb_agg(distinct doc.document_id) from (
            select document_id from public.trip_flight_documents where trip_id=p_trip_id and flight_id=f.id
            union select document_id from public.trip_flight_traveler_documents where trip_id=p_trip_id and flight_id=f.id
          ) doc)) order by b.booking_date, b.id)
        from priced_bookings b left join public.trip_budget_deadlines d
          on d.trip_id = p_trip_id and d.kind = b.kind and d.booking_id = b.id
        left join plan_dates pd on pd.kind=b.kind and pd.booking_id=b.id
        left join public.trip_budget_purchases g on g.trip_id=p_trip_id and g.kind=b.kind and g.booking_id=b.id
        left join public.trip_flights f on b.kind='flight' and f.trip_id=p_trip_id and f.id=b.id), '[]'::jsonb),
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
      'mixed_payment_currency', exists (select 1 from allocations where booking_currency <> currency)
    )
  );
end $function$
;

-- Preserve v1 for old clients. As in v1, revision checks, RLS, validation of
-- members and splits, and the replacement all run in one transaction.
create function public.correct_trip_payment_v2(
  p_trip_id uuid, p_id uuid, p_revision integer, p_cents bigint, p_parts jsonb, p_details jsonb
) returns uuid language plpgsql security invoker set search_path='' as $$
declare
  expense public.travel_expenses%rowtype;
  inserted uuid;
  item jsonb;
  shares jsonb := '[]';
  cumulative numeric := 0;
  previous_cents numeric := 0;
  target numeric;
begin
  if auth.uid() is null or not public.is_trip_member(p_trip_id)
    or p_cents is null or p_cents not between 1 and 99999999999999 then
    raise exception 'Invalid payment' using errcode='22023';
  end if;
  delete from public.travel_expenses
    where trip_id=p_trip_id and id=p_id and created_by=auth.uid()
      and split_revision=p_revision and (payer_user_id is not null or payer_unassigned)
    returning * into expense;
  if not found then return null; end if;
  if (expense.budget_parts is null) <> (p_parts is null)
    or (p_parts is not null and
       (select array_agg(k order by k) from jsonb_object_keys(p_parts) k)
       is distinct from
       (select array_agg(k order by k) from jsonb_object_keys(expense.budget_parts) k)) then
    raise exception 'Services changed' using errcode='23514';
  end if;
  -- Round cumulative shares so every cent is assigned, retaining participant order.
  if expense.split_shares is not null and expense.amount*100 <> p_cents then
    for item in select value from jsonb_array_elements(expense.split_shares) loop
      cumulative := cumulative + (item->>'amount_cents')::numeric;
      target := round(cumulative*p_cents/(expense.amount*100));
      if target <= previous_cents then
        raise exception 'Payment too small for existing split' using errcode='23514';
      end if;
      shares := shares || jsonb_build_array(item || jsonb_build_object('amount_cents',target-previous_cents));
      previous_cents := target;
    end loop;
    expense.split_shares := shares;
  end if;
  if nullif(btrim(p_details->>'description'),'') is null or length(p_details->>'description')>200
     or coalesce(p_details->>'currency','') !~ '^[A-Z]{3}$' then
    raise exception 'Invalid payment details' using errcode='22023';
  end if;
  expense.description := btrim(p_details->>'description');
  expense.expense_date := (p_details->>'date')::date;
  if expense.currency is distinct from p_details->>'currency' then
    if expense.fx_rate is not null then
      raise exception 'Clear effective rate first' using errcode='23514';
    end if;
    expense.currency := p_details->>'currency';
  end if;
  if expense.payer_user_id is not null and expense.payer_user_id is distinct from (p_details->>'payer')::uuid then
    select m.user_id, coalesce(l.display_name,'Participant') into expense.payer_user_id, expense.paid_by
      from public.trip_members m left join public.trip_expense_member_labels l
        on l.trip_id=m.trip_id and l.user_id=m.user_id
      where m.trip_id=p_trip_id and m.user_id=(p_details->>'payer')::uuid;
    if not found then raise exception 'Invalid payer' using errcode='23514'; end if;
  end if;
  expense.amount := p_cents/100.0;
  expense.budget_parts := p_parts;
  expense.split_revision := expense.split_revision+1;
  insert into public.travel_expenses select (expense).* returning id into inserted;
  if inserted is distinct from p_id then raise exception 'Payment unavailable'; end if;
  return inserted;
end $$;
revoke all on function public.correct_trip_payment_v2(uuid,uuid,integer,bigint,jsonb,jsonb) from public,anon;
grant execute on function public.correct_trip_payment_v2(uuid,uuid,integer,bigint,jsonb,jsonb) to authenticated;
commit;
