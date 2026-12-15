-- v133 proposal only. Requires the v130 budget contract. No backfill.
begin;
-- Missing row = use reference. Explicit NULL = detached even if references match.
create table public.trip_budget_purchases (
  trip_id uuid not null references public.trips(id) on delete cascade,
  kind text not null,
  booking_id uuid not null,
  purchase_id uuid,
  primary key (trip_id,kind,booking_id)
);
alter table public.trip_budget_purchases enable row level security;
revoke all on public.trip_budget_purchases from public, anon, authenticated;
grant select,insert,update on public.trip_budget_purchases to authenticated;
create policy "trip members group active services" on public.trip_budget_purchases
for all to authenticated using (public.is_trip_member(trip_id))
with check (public.is_trip_member(trip_id) and exists (
  select from public.trip_budget_bookings b
  where b.trip_id=trip_budget_purchases.trip_id and b.id=trip_budget_purchases.booking_id
    and b.kind=trip_budget_purchases.kind and b.charge_booking_id is null
));

-- One immutable map per joint expense. Keys identify services, not travellers.
-- EXP-01 continues to guard updates, split revisions, payer, FX and the single insert.
alter table public.travel_expenses add column budget_parts jsonb,
 add constraint budget_one_link_mode check (budget_parts is null or
   (budget_booking_id is null and budget_booking_kind is null and jsonb_typeof(budget_parts)='object'));

create function public.check_budget_parts_v133() returns trigger
language plpgsql security invoker set search_path='' as $$
declare part record; allocated numeric:=0; n integer:=0;
begin
  if new.budget_parts is null then return new; end if;
  if new.created_by is distinct from auth.uid() or not public.is_trip_member(new.trip_id)
    or new.amount is null or new.amount<=0 or new.currency is null or new.currency !~ '^[A-Z]{3}$' then
    raise exception 'Invalid joint expense' using errcode='23514';
  end if;
  for part in select * from jsonb_each(new.budget_parts) loop
    if jsonb_typeof(part.value)<>'number' or part.value::text !~ '^[0-9]{1,14}$'
       or not exists (select from public.trip_budget_bookings b where b.trip_id=new.trip_id
         and b.charge_booking_id is null and b.kind||'|'||b.id::text=part.key) then
      raise exception 'Invalid booking allocation' using errcode='23514';
    end if;
    n:=n+1;
    allocated:=allocated+part.value::numeric;
  end loop;
  if n<2 or allocated<>new.amount*100 then
    raise exception 'Booking allocations must match the expense' using errcode='23514';
  end if;
  return new;
end $$;
create trigger check_budget_parts before insert on public.travel_expenses
for each row execute function public.check_budget_parts_v133();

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
        e.id, e.budget_parts, e.description, case when e.payer_unassigned then e.paid_by end as payment_source, e.expense_date, e.amount, e.currency,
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
      select booking_id,booking_kind,booking_currency,category,currency,amount
      from expenses where budget_parts is null
      union all
      select b.id,b.kind,b.currency,coalesce(b.category,e.category),e.currency,part.value::numeric/100
      from expenses e cross join lateral jsonb_each_text(e.budget_parts) part
      left join priced_bookings b on b.kind||'|'||b.id::text=part.key
      where part.value::numeric>0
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
      'purchase_support', true,
      'bookings', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object(
          'due_date',d.due_date,'revision',d.revision,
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
commit;
