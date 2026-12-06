-- Marine Ford OS · Le voyage (journal de bord public des talents)
-- Relie le back-office aux deux zones de texte du site :
--   « Ce qui s'est passé »  → journey_steps.facts        (écrit par le management)
--   « Le mot de Tidiane »   → journey_steps.talent_text  (écrit ou validé par le talent)
-- À adapter aux noms réels de l'outil : table des talents, table des partenaires, rôles.

-- ---------------------------------------------------------------- types
do $$ begin
  create type journey_step_status as enum ('termine', 'en-cours', 'a-venir', 'a-confirmer', 'objectif');
exception when duplicate_object then null; end $$;
do $$ begin
  create type journey_importance as enum ('log', 'checkpoint', 'territory', 'boss', 'victory', 'treasure');
exception when duplicate_object then null; end $$;
do $$ begin
  -- brouillon : en cours d'écriture · soumis : à relire par le talent · valide : le talent l'a écrit ou approuvé
  create type journey_text_status as enum ('brouillon', 'soumis', 'valide');
exception when duplicate_object then null; end $$;
do $$ begin
  create type journey_visibility as enum ('revealed', 'partial', 'fog');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- rôles
-- Hypothèse : une table profiles(id = auth.users.id, role text, talent_id uuid).
-- role = 'manager' pour l'équipe Marine Ford, 'talent' pour le talent (talent_id renseigné).
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'manager');
$$;
create or replace function public.my_talent_id() returns uuid
language sql stable security definer set search_path = public as $$
  select talent_id from profiles where id = auth.uid() and role = 'talent';
$$;

-- ---------------------------------------------------------------- chapitres (les îles du voyage)
create table if not exists journey_chapters (
  id          text not null,                 -- ex. 'preparation'
  talent_id   uuid not null references talents(id) on delete cascade,
  position    int  not null,
  no          text not null,                 -- '3'
  name        text not null,                 -- 'La préparation'
  period      text not null default '',      -- '2026'
  place       text not null default '',
  coords      text not null default '',
  visibility  journey_visibility not null default 'revealed',
  island      jsonb not null default '{}'::jsonb,   -- {x, z, r} position de l'île dans le monde 3D
  seed        int  not null default 7,
  primary key (talent_id, id)
);

-- ---------------------------------------------------------------- étapes
create table if not exists journey_steps (
  id                 uuid primary key default gen_random_uuid(),
  talent_id          uuid not null references talents(id) on delete cascade,
  slug               text not null,                    -- ancre publique : road-to-la28.html#<slug>
  chapter_id         text not null,
  position           int  not null default 0,          -- ordre dans le chapitre
  date               date,                             -- date exacte si connue
  date_label         text not null default '',         -- '19 décembre 2026', 'Saison 2026–2027'
  place              text not null default '',
  title              text not null,
  summary            text not null default '',         -- une phrase (repli si pas de texte du talent)
  status             journey_step_status not null default 'termine',
  importance         journey_importance  not null default 'log',

  -- « Ce qui s'est passé » : faits, écrits par le management
  facts              text not null default '',
  source             text not null default '',         -- d'où vient l'information

  -- « Le mot de Tidiane » : première personne, écrit ou validé par le talent
  talent_text            text,
  talent_text_status     journey_text_status not null default 'brouillon',
  talent_text_written_by text not null default 'talent' check (talent_text_written_by in ('talent', 'management')),
  talent_text_validated_at timestamptz,
  talent_text_feedback   text,                         -- remarque du talent s'il demande une modification

  -- résultat officiel : affiché seulement si vérifié
  result             text,
  result_verified    boolean not null default false,
  result_source      text,

  episode_no         int,                              -- numéro dans la page Journal de bord
  published          boolean not null default false,   -- le management publie l'étape
  created_by         uuid default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (talent_id, slug),
  foreign key (talent_id, chapter_id) references journey_chapters (talent_id, id)
);

-- ---------------------------------------------------------------- médias (photos, vidéos) avec point d'intérêt
create table if not exists journey_media (
  id              uuid primary key default gen_random_uuid(),
  step_id         uuid not null references journey_steps(id) on delete cascade,
  kind            text not null check (kind in ('photo', 'video', 'link')),
  storage_path    text,          -- fichier dans le bucket public 'journey'
  url             text,          -- lien externe (Instagram, TikTok…) ou URL publique
  site_key        text,          -- photo déjà hébergée sur le site (ex. 'kettlebell')
  label           text,
  alt             text,
  focus_x         numeric(5,2) not null default 50 check (focus_x between 0 and 100),  -- % : où est le visage
  focus_y         numeric(5,2) not null default 30 check (focus_y between 0 and 100),
  is_cover        boolean not null default false,
  is_illustration boolean not null default false,   -- photo d'illustration (pas de l'événement)
  is_public       boolean not null default true,
  position        int not null default 0
);

-- ---------------------------------------------------------------- partenaires associés
-- Hypothèse : table allies(id uuid, slug text, name text, public boolean).
create table if not exists journey_step_allies (
  step_id  uuid not null references journey_steps(id) on delete cascade,
  ally_id  uuid not null references allies(id) on delete cascade,
  primary key (step_id, ally_id)
);

-- ---------------------------------------------------------------- horodatage
create or replace function journey_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists journey_steps_touch on journey_steps;
create trigger journey_steps_touch before update on journey_steps for each row execute function journey_touch();

-- Si le management modifie un texte déjà validé, il repart chez le talent.
create or replace function journey_guard_talent_text() returns trigger language plpgsql as $$
begin
  if new.talent_text is distinct from old.talent_text and not coalesce(current_setting('journey.by_talent', true), '') = 'on' then
    new.talent_text_written_by := 'management';
    new.talent_text_status := (case when new.talent_text is null then 'brouillon' else 'soumis' end)::journey_text_status;
    new.talent_text_validated_at := null;
  end if;
  return new;
end $$;
drop trigger if exists journey_steps_guard on journey_steps;
create trigger journey_steps_guard before update on journey_steps for each row execute function journey_guard_talent_text();

-- ---------------------------------------------------------------- sécurité (RLS)
alter table journey_chapters    enable row level security;
alter table journey_steps       enable row level security;
alter table journey_media       enable row level security;
alter table journey_step_allies enable row level security;

create policy "manager all chapters" on journey_chapters for all using (is_manager()) with check (is_manager());
create policy "talent reads own chapters" on journey_chapters for select using (talent_id = my_talent_id());

create policy "manager all steps" on journey_steps for all using (is_manager()) with check (is_manager());
create policy "talent reads own steps" on journey_steps for select using (talent_id = my_talent_id());
-- Le talent n'écrit jamais directement dans la table : il passe par les fonctions ci-dessous.

create policy "manager all media" on journey_media for all using (is_manager()) with check (is_manager());
create policy "talent reads own media" on journey_media for select
  using (exists (select 1 from journey_steps s where s.id = step_id and s.talent_id = my_talent_id()));
create policy "talent adds media to own steps" on journey_media for insert
  with check (exists (select 1 from journey_steps s where s.id = step_id and s.talent_id = my_talent_id()) and is_public = false);

create policy "manager all allies links" on journey_step_allies for all using (is_manager()) with check (is_manager());
create policy "talent reads own allies links" on journey_step_allies for select
  using (exists (select 1 from journey_steps s where s.id = step_id and s.talent_id = my_talent_id()));

-- ---------------------------------------------------------------- actions du talent
-- Écrire sa page (brouillon) ou la publier directement (valide).
create or replace function talent_write_page(p_step uuid, p_text text, p_publish boolean)
returns journey_steps language plpgsql security definer set search_path = public as $$
declare r journey_steps;
begin
  perform set_config('journey.by_talent', 'on', true);
  update journey_steps set
    talent_text = nullif(trim(p_text), ''),
    talent_text_written_by = 'talent',
    talent_text_status = (case when p_publish then 'valide' else 'brouillon' end)::journey_text_status,
    talent_text_validated_at = case when p_publish then now() else null end,
    talent_text_feedback = null
  where id = p_step and talent_id = my_talent_id()
  returning * into r;
  if r.id is null then raise exception 'Étape introuvable ou non autorisée'; end if;
  return r;
end $$;

-- Approuver le texte proposé par le management (« C'est bien moi »).
create or replace function talent_approve_page(p_step uuid)
returns journey_steps language plpgsql security definer set search_path = public as $$
declare r journey_steps;
begin
  perform set_config('journey.by_talent', 'on', true);
  update journey_steps set talent_text_status = 'valide', talent_text_validated_at = now(), talent_text_feedback = null
  where id = p_step and talent_id = my_talent_id() and talent_text is not null
  returning * into r;
  if r.id is null then raise exception 'Étape introuvable, sans texte ou non autorisée'; end if;
  return r;
end $$;

-- Demander une modification au management, avec un mot.
create or replace function talent_request_change(p_step uuid, p_feedback text)
returns journey_steps language plpgsql security definer set search_path = public as $$
declare r journey_steps;
begin
  perform set_config('journey.by_talent', 'on', true);
  update journey_steps set talent_text_status = 'brouillon', talent_text_feedback = p_feedback, talent_text_validated_at = null
  where id = p_step and talent_id = my_talent_id()
  returning * into r;
  if r.id is null then raise exception 'Étape introuvable ou non autorisée'; end if;
  return r;
end $$;

-- Proposer une nouvelle page (nouvelle étape) : le management la range dans un chapitre et la publie.
create or replace function talent_new_page(p_title text, p_date date, p_place text, p_text text, p_chapter text)
returns journey_steps language plpgsql security definer set search_path = public as $$
declare r journey_steps; t uuid := my_talent_id();
begin
  if t is null then raise exception 'Réservé au talent'; end if;
  perform set_config('journey.by_talent', 'on', true);
  insert into journey_steps (talent_id, slug, chapter_id, title, date, date_label, place, talent_text,
                             talent_text_status, talent_text_written_by, talent_text_validated_at, published, position)
  values (t, regexp_replace(lower(unaccent(p_title)), '[^a-z0-9]+', '-', 'g') || '-' || to_char(coalesce(p_date, current_date), 'YYYYMMDD'),
          p_chapter, p_title, p_date, coalesce(to_char(p_date, 'DD/MM/YYYY'), ''), coalesce(p_place, ''), p_text,
          'valide', 'talent', now(), false,
          coalesce((select max(position) + 1 from journey_steps where talent_id = t and chapter_id = p_chapter), 0))
  returning * into r;
  return r;
end $$;
-- unaccent : create extension if not exists unaccent;

grant execute on function talent_write_page, talent_approve_page, talent_request_change, talent_new_page to authenticated;

-- ---------------------------------------------------------------- vue publique (ce que le site a le droit de lire)
-- Seulement les étapes publiées. Le texte du talent n'est exposé que s'il est validé par lui.
-- Le résultat n'est exposé que s'il est vérifié. Aucune donnée privée.
create or replace view journey_public as
select
  s.talent_id, s.id, s.slug, s.chapter_id, s.position, s.date, s.date_label, s.place, s.title, s.summary,
  s.status, s.importance, s.facts, s.source, s.episode_no,
  case when s.talent_text_status = 'valide' then s.talent_text end as talent_text,
  case when s.talent_text_status = 'valide' then s.talent_text_written_by end as talent_text_written_by,
  case when s.result_verified then s.result end as result
from journey_steps s
where s.published;
