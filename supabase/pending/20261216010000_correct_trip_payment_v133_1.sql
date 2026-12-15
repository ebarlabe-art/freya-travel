-- Requires v133. Tighten the existing restrictive DELETE policy for modern expenses.
-- EXP-01 forbids amount updates. Perform the creator's existing delete and
-- insert in a single transaction. Any failed validation restores the old row.
begin;
-- Preserve legacy unallocated expenses; protect neutral and joint payments.
alter policy "shared expense author can delete" on public.travel_expenses
using (created_by = (select auth.uid()) or
       (payer_user_id is null and not payer_unassigned and budget_parts is null));

create function public.correct_trip_payment_v1(
  p_trip_id uuid, p_id uuid, p_revision integer, p_cents bigint, p_parts jsonb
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
  expense.amount := p_cents/100.0;
  expense.budget_parts := p_parts;
  expense.split_revision := expense.split_revision+1;
  insert into public.travel_expenses select (expense).* returning id into inserted;
  if inserted is distinct from p_id then raise exception 'Payment unavailable'; end if;
  return inserted;
end $$;
revoke all on function public.correct_trip_payment_v1(uuid,uuid,integer,bigint,jsonb) from public,anon;
grant execute on function public.correct_trip_payment_v1(uuid,uuid,integer,bigint,jsonb) to authenticated;
commit;
