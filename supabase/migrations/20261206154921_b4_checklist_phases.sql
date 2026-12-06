alter table public.checklist_items
  add column phase text not null default 'outbound',
  add constraint checklist_items_phase_check check (phase in ('outbound', 'return'));

-- NULL keys still allow independent manual tasks. A full index makes the
-- existing trip/template identity usable for insert-on-conflict via PostgREST.
drop index public.checklist_items_trip_template_key_idx;
create unique index checklist_items_trip_template_key_idx
  on public.checklist_items (trip_id, template_key);

-- Give the original London defaults an identity without altering their text
-- or completion. The previous initializer recognized these same exact titles.
with defaults (title, template_key) as (
  values
    ('Reservar el pàrquing de l’aeroport', 'london-parking-reservation'),
    ('Guardar la planta i la plaça del cotxe', 'london-parking-location'),
    ('Fer una foto del lloc on hem aparcat', 'london-parking-photo'),
    ('Preparar menjar i aigua per als dos gats', 'london-pets-food'),
    ('Revisar la sorra dels gats', 'london-pets-litter'),
    ('Confirmar qui cuidarà els gats i deixar-li les claus', 'london-pets-care')
), existing as (
  select distinct on (item.trip_id, defaults.template_key) item.id, defaults.template_key
  from public.checklist_items item
  join public.trips trip on trip.id = item.trip_id and trip.experience_key = 'london-2026'
  join defaults on lower(btrim(item.text)) = lower(defaults.title)
  where item.template_key is null
    and not exists (
      select 1 from public.checklist_items keyed
      where keyed.trip_id = item.trip_id and keyed.template_key = defaults.template_key
    )
  order by item.trip_id, defaults.template_key, item.created_at, item.id
)
update public.checklist_items item
set template_key = existing.template_key
from existing
where item.id = existing.id;
