alter table public.checklist_items
  add column phase text not null default 'outbound',
  add constraint checklist_items_phase_check check (phase in ('outbound', 'return'));

-- NULL keys still allow independent manual tasks. A full index makes the
-- existing trip/template identity usable for insert-on-conflict via PostgREST.
drop index public.checklist_items_trip_template_key_idx;
create unique index checklist_items_trip_template_key_idx
  on public.checklist_items (trip_id, template_key);

-- Keep the existing initializer and membership check for all trips. Only
-- future inserts use this short baseline. Existing tasks and dismissals stay.
create or replace function public.initialize_generic_trip_checklist(p_trip_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
  inserted_count integer;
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
  return inserted_count;
end;
$$;
