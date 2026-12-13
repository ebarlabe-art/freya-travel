-- v130. Apply before publishing the branch. Existing rows remain attributed as before.
begin;
alter table public.travel_expenses add column payer_unassigned boolean not null default false,
  add constraint unassigned_without_split check (not payer_unassigned or
    (payer_user_id is null and split_shares is null and paid_by is not null and paid_by in ('Indistint','Compte comú')));
alter table public.travel_expenses drop constraint travel_expense_effective_rate,
  add constraint travel_expense_effective_rate CHECK ((((fx_currency IS NULL) AND (fx_rate IS NULL) AND (fx_date IS NULL)) OR ((payer_unassigned OR payer_user_id IS NOT NULL) AND (currency IS NOT NULL) AND (fx_currency IS NOT NULL) AND (fx_currency ~ '^[A-Z]{3}$'::text) AND (fx_currency <> currency) AND (fx_rate IS NOT NULL) AND (fx_rate > (0)::numeric) AND (fx_rate < ('10000000000'::bigint)::numeric) AND (fx_date IS NOT NULL) AND ((fx_date >= '0001-01-01'::date) AND (fx_date <= '9999-12-31'::date)))));

CREATE OR REPLACE FUNCTION public.validate_shared_travel_expense_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  item jsonb;
  actor_text text;
  cents_text text;
  participant uuid;
  total_cents numeric := 0;
  seen uuid[] := '{}'::uuid[];
begin
  if new.payer_unassigned then
    if new.created_by is distinct from auth.uid() or not public.is_trip_member(new.trip_id) then
      raise exception 'Trip unavailable' using errcode='42501';
    end if;
    return new;
  end if;
  if new.payer_user_id is null and new.split_shares is null then
    if tg_op = 'INSERT' and exists(select 1 from public.trips where id=new.trip_id and experience_key is distinct from 'london-2026') then
      raise exception 'Shared split required for generic trips' using errcode='23514';
    end if;
    return new;
  end if;
  if new.payer_user_id is null or new.split_shares is null
     or jsonb_typeof(new.split_shares) is distinct from 'array'
     or jsonb_array_length(new.split_shares) not between 1 and 100 then
    raise exception 'Invalid shared expense split' using errcode='22023';
  end if;
  if new.amount is null or new.amount <= 0 or new.amount * 100 <> trunc(new.amount * 100) then
    raise exception 'Amount needs positive whole cents' using errcode='22023';
  end if;
  if not exists (select 1 from public.trip_members
     where trip_id = new.trip_id and user_id = new.payer_user_id) then
    raise exception 'Payer must belong to this trip' using errcode='23514';
  end if;
  for item in select value from jsonb_array_elements(new.split_shares) value loop
    if jsonb_typeof(item) is distinct from 'object' then
      raise exception 'Invalid split row' using errcode='22023';
    end if;
    actor_text := item->>'user_id';
    cents_text := item->>'amount_cents';
    if actor_text is null or actor_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or cents_text is null or cents_text !~ '^[1-9][0-9]{0,14}$' then
      raise exception 'Invalid split participant or cents' using errcode='22023';
    end if;
    participant := actor_text::uuid;
    if participant = any(seen) or not exists(select 1 from public.trip_members
       where trip_id=new.trip_id and user_id=participant) then
      raise exception 'Split members must be distinct trip members' using errcode='23514';
    end if;
    seen := array_append(seen,participant);
    total_cents := total_cents + cents_text::numeric;
  end loop;
  if total_cents <> new.amount * 100 then
    raise exception 'Split total must match expense amount' using errcode='23514';
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.check_expense_budget_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.budget_booking_id is not null and
     (tg_op = 'INSERT' or (new.trip_id, new.budget_booking_kind, new.budget_booking_id)
          is distinct from (old.trip_id, old.budget_booking_kind, old.budget_booking_id)) then
    if (new.payer_user_id is null and not new.payer_unassigned) or not public.is_trip_member(new.trip_id)
       or not exists (
        select 1 from public.trip_budget_bookings b
        where b.trip_id = new.trip_id and b.kind = new.budget_booking_kind and b.id = new.budget_booking_id
    ) then
      raise exception 'Booking unavailable for this expense' using errcode = '23503';
    end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.guard_shared_expense_split_edit_v2()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  editable constant text[] := array['split_shares','split_revision','budget_booking_kind',
    'budget_booking_id','fx_currency','fx_rate','fx_date'];
begin
  if (old.payer_user_id is null and not old.payer_unassigned) or old.created_by is distinct from auth.uid()
     or (to_jsonb(new) - editable) is distinct from (to_jsonb(old) - editable) then
    raise exception 'Only the original creator can revise allocation, booking or exchange rate'
      using errcode = '42501';
  end if;
  new.split_revision := old.split_revision + 1;
  return new;
end $function$
;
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
        e.id, e.description, case when e.payer_unassigned then e.paid_by end as payment_source, e.expense_date, e.amount, e.currency,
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
end $function$
;
commit;
