alter table public.checklist_items
  add column return_task_text text,
  add constraint checklist_items_return_task_text_check check (
    return_task_text is null or (
      phase = 'outbound' and template_key is null
      and return_task_text = btrim(return_task_text)
      and char_length(return_task_text) between 1 and 240
    )
  );

-- A null source selects the basic return tasks. Other sources must be
-- explicitly recognised templates or manual tasks with an authored action.
create function app_private.b4_return_tasks(p_source public.checklist_items)
returns table (template_key text, text text, category text)
language sql immutable set search_path = ''
as $$
  select task.key, task.title, task.category
  from (values
    ('return-pack', 'Recull l’equipatge i les teves pertinences', 'luggage',
      true, array['universal-luggage-prepare']),
    ('return-documents', 'Recull la documentació i els originals que hagis portat', 'documents',
      true, array['universal-documents-review-personal']),
    ('return-devices', 'Recull els dispositius, carregadors i adaptadors que hagis portat', 'technology',
      false, array['universal-technology-prepare-devices']),
    ('return-medication', 'Recull la medicació que hagis portat', 'health',
      false, array['universal-health-prepare-medication'])
  ) as task(key, title, category, basic, sources)
  where (p_source.id is null and task.basic)
     or (p_source.phase = 'outbound' and p_source.done and not p_source.dismissed
         and p_source.template_key = any(task.sources))
  union all
  select 'return-item:' || p_source.id, p_source.return_task_text, coalesce(p_source.category, 'other')
  where p_source.phase = 'outbound' and p_source.done and not p_source.dismissed
    and p_source.template_key is null and p_source.return_task_text is not null;
$$;

revoke all on function app_private.b4_return_tasks(public.checklist_items) from public, anon;
grant execute on function app_private.b4_return_tasks(public.checklist_items) to authenticated, service_role;

-- The same member permissions and transaction apply to both rows. A retained
-- template key preserves edits, completion and permanent dismissal on replay.
create function app_private.b4_carry_checklist_return_task()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  insert into public.checklist_items (trip_id, text, category, phase, template_key, created_by)
  select new.trip_id, task.text, task.category, 'return', task.template_key, coalesce(auth.uid(), new.created_by)
  from app_private.b4_return_tasks(new) task
  on conflict (trip_id, template_key) do nothing;
  return new;
end;
$$;

revoke all on function app_private.b4_carry_checklist_return_task() from public, anon;

create trigger b4_carry_checklist_return_task
after insert or update of done, return_task_text on public.checklist_items
for each row when (new.phase = 'outbound' and new.done and not new.dismissed)
execute function app_private.b4_carry_checklist_return_task();

-- Extend the B4 initializer in place. Opening a trip also picks up completed
-- outbound tasks already present at rollout, using the original RPC contract.
create or replace function public.initialize_generic_trip_checklist(p_trip_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
  inserted_count integer;
  return_count integer;
begin
  if authenticated_user_id is null or not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = authenticated_user_id
  ) then
    raise exception 'Cal formar part del viatge'
      using errcode = '42501';
  end if;

  insert into public.checklist_items (trip_id, text, category, template_key, created_by)
  values
    (p_trip_id, 'Revisar documentació personal necessària', 'documents', 'universal-documents-review-personal', authenticated_user_id),
    (p_trip_id, 'Guardar còpies dels documents importants', 'documents', 'universal-documents-save-copies', authenticated_user_id),
    (p_trip_id, 'Preparar l''equipatge', 'luggage', 'universal-luggage-prepare', authenticated_user_id),
    (p_trip_id, 'Preparar mòbil i carregadors', 'technology', 'universal-technology-prepare-devices', authenticated_user_id)
  on conflict (trip_id, template_key) do nothing;
  get diagnostics inserted_count = row_count;

  insert into public.checklist_items (trip_id, text, category, phase, template_key, created_by)
  select p_trip_id, task.text, task.category, 'return', task.template_key, authenticated_user_id
  from (
    select * from app_private.b4_return_tasks(null::public.checklist_items)
    union
    select derived.* from public.checklist_items source
    cross join lateral app_private.b4_return_tasks(source) derived
    where source.trip_id = p_trip_id and source.phase = 'outbound' and source.done and not source.dismissed
  ) task
  on conflict (trip_id, template_key) do nothing;
  get diagnostics return_count = row_count;
  return inserted_count + return_count;
end;
$$;
