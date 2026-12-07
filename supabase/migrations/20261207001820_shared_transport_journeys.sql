begin;

-- A transport ticket is still an operational activity. Preserve its row, documents,
-- TB-06 cost, agenda links and EXP-01 expense links when it joins a journey.
alter table public.trip_activities
  add column transport_journey_id uuid,
  add column transport_passengers text,
  add column transport_fare_included boolean not null default false,
  add constraint trip_activity_transport_journey_fk foreign key (trip_id, transport_journey_id)
    references public.trip_activities(trip_id, id),
  add constraint trip_activity_transport_ticket_scope check (
    (transport_journey_id is null and transport_passengers is null and not transport_fare_included)
    or activity_type in ('transport','transport_activity')
  ),
  add constraint trip_activity_transport_ticket_fare check (
    not transport_fare_included or transport_journey_id is not null
  ),
  add constraint trip_activity_transport_passengers_length check (
    transport_passengers is null or char_length(btrim(transport_passengers)) between 1 and 1000
  );

create index trip_activities_transport_journey_idx on public.trip_activities(trip_id, transport_journey_id)
where transport_journey_id is not null;

create function public.guard_transport_journey()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if (new.transport_journey_id,new.activity_type,new.start_at,new.end_at,
          new.transport_mode,new.transport_service_number,new.provider)
       is not distinct from
       (old.transport_journey_id,old.activity_type,old.start_at,old.end_at,
          old.transport_mode,old.transport_service_number,old.provider) then
      return new;
    end if;
    if (new.transport_journey_id is not null or new.activity_type not in ('transport','transport_activity'))
       and exists (select 1 from public.trip_activities ticket
         where ticket.trip_id = new.trip_id and ticket.transport_journey_id = new.id) then
      raise exception 'Keep the main journey while it has linked tickets' using errcode = '23514';
    end if;
  end if;
  if new.transport_journey_id is not null then
    -- Serialize ticket attachment and identity edits with changes to the parent.
    perform 1 from public.trip_activities journey
      where journey.trip_id = new.trip_id and journey.id = new.transport_journey_id
        and journey.id <> new.id and journey.transport_journey_id is null
        and journey.activity_type in ('transport','transport_activity')
        and journey.reservation_status <> 'cancelled'
      for update;
    if not found then
      raise exception 'Shared journey unavailable' using errcode = '23503';
    end if;
  elsif tg_op = 'INSERT' then
    return new;
  end if;

  -- Validate known values in both directions. The row being edited is already
  -- locked; the compatibility check never rewrites another reservation.
  if exists (
    select 1 from public.trip_activities related
    where related.trip_id = new.trip_id
      and (related.id = new.transport_journey_id
        or (new.transport_journey_id is null and related.transport_journey_id = new.id))
      and (
        new.start_at <> related.start_at
        or new.end_at <> related.end_at
        or (new.transport_mode <> 'other' and related.transport_mode <> 'other'
            and new.transport_mode <> related.transport_mode)
        or regexp_replace(lower(new.transport_service_number), '[^[:alnum:]]', '', 'g')
           <> regexp_replace(lower(related.transport_service_number), '[^[:alnum:]]', '', 'g')
        or regexp_replace(lower(normalize(new.provider, NFD)), '[^[:alnum:]]', '', 'g')
           <> regexp_replace(lower(normalize(related.provider, NFD)), '[^[:alnum:]]', '', 'g')
      )
  ) then
    if new.transport_journey_id is null then
      raise exception 'Shared journey incompatible with linked tickets' using errcode = '23514';
    end if;
    raise exception 'Ticket and journey describe different services' using errcode = '23514';
  end if;
  return new;
end $$;

revoke all on function public.guard_transport_journey() from public, anon, authenticated;
create trigger guard_transport_journey
before insert or update of transport_journey_id, activity_type, start_at, end_at, transport_mode, transport_service_number, provider
on public.trip_activities
for each row execute function public.guard_transport_journey();

-- Share only the charge identity. Each payment continues to reference its actual
-- ticket, and its original currency and amount still enter the same TB-06.1 totals.
create or replace view public.trip_budget_bookings with (security_invoker = true) as
select trip_id, id, 'flight'::text as kind, 'flight'::text as category,
       nullif(concat_ws(' · ', flight_number, nullif(concat_ws(' → ', departure_airport_code, arrival_airport_code), '')), '') as label,
       (departure_at at time zone 'UTC')::date as booking_date, null::numeric as amount, null::text as currency, null::uuid as charge_booking_id
from public.trip_flights where flight_status <> 'cancelled'
union all
select trip_id, id, 'accommodation', 'accommodation', name,
       (check_in_at at time zone 'UTC')::date, null, null, null
from public.trip_accommodations where reservation_status <> 'cancelled'
union all
select ticket.trip_id, ticket.id, 'activity',
       case when ticket.activity_type in ('transport','transport_activity') then 'transport' else 'activity' end,
       concat_ws(' · ',ticket.title,coalesce(ticket.transport_seat,left(ticket.transport_passengers,60))),
       (ticket.start_at at time zone 'UTC')::date, ticket.amount, ticket.currency,
       case when ticket.transport_fare_included then journey.id end
from public.trip_activities ticket
left join public.trip_activities journey on journey.trip_id = ticket.trip_id
  and journey.id = ticket.transport_journey_id and journey.reservation_status <> 'cancelled'
where ticket.reservation_status <> 'cancelled'
union all
select trip_id, id, 'car_rental', 'car_rental', nullif(concat_ws(' · ', provider, pickup_city), ''),
       (pickup_at at time zone 'UTC')::date, null, null, null
from public.trip_car_rentals where reservation_status <> 'cancelled';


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
      select b.id, b.kind, b.category, case when coalesce(p.confirmed_amount,p.expected_amount) is not null then p.currency else b.currency end as currency,
        coalesce(p.confirmed_amount, p.expected_amount, b.amount) as projected,
        p.confirmed_amount as confirmed, coalesce(jsonb_array_length(p.unknown_required_costs),0) as unknown_extras
      from bookings b left join prices p on p.source_kind = b.kind and p.source_id = b.id
    ), expenses as (
      select b.id as booking_id, b.kind as booking_kind, b.currency as booking_currency,
        e.amount, e.currency,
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
