begin;
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100)
);
create table public.admin_users (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table public.lines (
  id uuid primary key default gen_random_uuid(), code text not null unique check (length(code) between 1 and 20),
  name text not null check (length(name) between 1 and 150),
  color text not null default '#0f766e' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_demo boolean not null default true
);
create table public.stops (
  id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 1 and 150),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography) stored,
  is_demo boolean not null default true
);
create table public.routes (
  id uuid primary key default gen_random_uuid(), line_id uuid not null references public.lines(id) on delete cascade,
  name text not null check (length(name) between 1 and 150), direction smallint not null check (direction in (0,1)),
  geometry extensions.geometry(LineString,4326), unique(line_id,direction)
);
create table public.route_stops (
  route_id uuid not null references public.routes(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete restrict,
  sequence integer not null check (sequence >= 0),
  elapsed_seconds integer not null check (elapsed_seconds between 0 and 21600),
  primary key(route_id,sequence), unique(route_id,stop_id),
  check ((sequence=0 and elapsed_seconds=0) or (sequence>0 and elapsed_seconds>0))
);
-- Deferred validation permits atomic reordering while rejecting incomplete/nonmonotonic sequences.
create function public.validate_route_sequence() returns trigger language plpgsql set search_path = '' as $$
declare target uuid;
begin
  for target in select distinct id from unnest(array[case when TG_OP <> 'INSERT' then OLD.route_id end, case when TG_OP <> 'DELETE' then NEW.route_id end]) as ids(id) where id is not null loop
    if exists (
      select 1 from (
        select sequence, elapsed_seconds, row_number() over(order by sequence)-1 expected,
          lag(elapsed_seconds) over(order by sequence) previous
        from public.route_stops where route_id=target
      ) s where sequence<>expected or elapsed_seconds<=previous
    ) then raise exception 'La secuencia debe ser continua desde cero y los tiempos crecientes'; end if;
  end loop;
  return null;
end;
$$;
create constraint trigger route_sequence_check after insert or update or delete on public.route_stops deferrable initially deferred for each row execute function public.validate_route_sequence();
create table public.schedules (
  id uuid primary key default gen_random_uuid(), route_id uuid not null references public.routes(id) on delete cascade,
  departure_time time not null check(departure_time < time '24:00'), unique(route_id,departure_time)
);
create table public.arrivals (
  id uuid primary key default gen_random_uuid(), route_id uuid not null references public.routes(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete cascade,
  observed_at timestamptz not null, expected_at timestamptz not null, valid_until timestamptz not null,
  source text not null check(length(source) between 1 and 200), is_demo boolean not null default true,
  check(valid_until>=observed_at), check(expected_at>=observed_at)
);
create table public.favorites (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  line_id uuid references public.lines(id) on delete cascade, stop_id uuid references public.stops(id) on delete cascade,
  check(num_nonnulls(line_id,stop_id)=1)
);
create unique index favorites_line_unique on public.favorites(user_id,line_id) where line_id is not null;
create unique index favorites_stop_unique on public.favorites(user_id,stop_id) where stop_id is not null;
create table public.service_alerts (
  id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 150),
  description text not null check(length(description) between 1 and 2000),
  line_id uuid references public.lines(id) on delete cascade, stop_id uuid references public.stops(id) on delete cascade,
  starts_at timestamptz not null, ends_at timestamptz not null, is_demo boolean not null default true,
  check(ends_at>starts_at)
);
create index stops_location_idx on public.stops using gist(location);
create index stops_name_idx on public.stops(name);
create index lines_name_idx on public.lines(name);
create index routes_line_idx on public.routes(line_id);
create index routes_geometry_idx on public.routes using gist(geometry);
create index route_stops_stop_idx on public.route_stops(stop_id);
create index arrivals_lookup_idx on public.arrivals(stop_id,valid_until);
create index arrivals_route_idx on public.arrivals(route_id);
create index alerts_line_idx on public.service_alerts(line_id,ends_at);
create index alerts_stop_idx on public.service_alerts(stop_id,ends_at);

do $$ declare tbl text; begin
  foreach tbl in array array['lines','stops','routes','route_stops','schedules','arrivals','service_alerts'] loop
    execute format('alter table public.%I enable row level security',tbl);
    execute format('grant select on public.%I to anon, authenticated',tbl);
    execute format('grant insert, update, delete on public.%I to authenticated',tbl);
    execute format('create policy public_read on public.%I for select to anon, authenticated using (true)',tbl);
    execute format('create policy admin_write on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',tbl);
  end loop;
end $$;
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
grant select,insert,update,delete on public.profiles,public.favorites to authenticated;
create policy own_profile on public.profiles for all to authenticated using (id=(select auth.uid())) with check(id=(select auth.uid()));
create policy own_favorites on public.favorites for all to authenticated using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
commit;
