-- KHPA plate orders for project khpa-crew-rooms (bgmwnixvphbmfndbgdqc). NOT APPLIED YET: waits on Solo's yes.
-- Held plate stock, orders with status, public order + track functions, office-only status updates.
create table public.khpa_plate_stock (
  island text not null check (island in ('HAW','MAU','OAH','MOL','LAN','KAU','NII')),
  number int not null check (number between 1 and 999),
  plate_type text not null default 'STD' check (plate_type in ('STD','MC','TRL')),
  created_at timestamptz not null default now(),
  primary key (island, number)
);
create table public.khpa_plate_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  island text not null check (island in ('HAW','MAU','OAH','MOL','LAN','KAU','NII')),
  plate_type text not null default 'STD' check (plate_type in ('STD','MC','TRL')),
  number int,
  status text not null default 'office' check (status in ('waiting','office','on_the_way','delivered','cancelled')),
  tracking text, name text not null, email text not null, phone text, vehicle text, vin text, office_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index khpa_plate_orders_one_active_number on public.khpa_plate_orders (island, number) where number is not null and status <> 'cancelled';
create index khpa_plate_orders_email on public.khpa_plate_orders (lower(email));
create table public.khpa_plate_office (email text primary key, created_at timestamptz not null default now());

alter table public.khpa_plate_stock enable row level security;
alter table public.khpa_plate_orders enable row level security;
alter table public.khpa_plate_office enable row level security;
revoke all on public.khpa_plate_stock, public.khpa_plate_orders, public.khpa_plate_office from anon, authenticated;

insert into public.khpa_plate_stock (island, number, plate_type)
select 'HAW', n, 'STD' from generate_series(327,343) n
union all select 'HAW', 344, 'MC' union all select 'OAH', 527, 'STD' union all select 'OAH', 528, 'TRL';
-- Office staff = Solo's KHPA Forms account email (HA0202115)
insert into public.khpa_plate_office (email)
select lower(email) from public.khpa_forms_accounts where khpa_id = 'HA0202115' and email is not null;

create or replace function public.khpa_plate_order(p_name text, p_email text, p_phone text, p_island text, p_type text, p_vehicle text, p_vin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_island text := upper(trim(coalesce(p_island,''))); v_type text := upper(trim(coalesce(p_type,'STD')));
        v_email text := lower(trim(coalesce(p_email,''))); v_name text := trim(coalesce(p_name,''));
        v_num int; v_code text; v_status text;
begin
  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'Please enter your full name.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then raise exception 'Please enter a working email address.'; end if;
  if v_island not in ('HAW','MAU','OAH','MOL','LAN','KAU','NII') then raise exception 'Please pick an island.'; end if;
  if v_type not in ('STD','MC','TRL') then raise exception 'Please pick a plate type.'; end if;
  if length(coalesce(p_phone,'')) > 40 or length(coalesce(p_vehicle,'')) > 120 or length(coalesce(p_vin,'')) > 20 then raise exception 'One of the details is too long.'; end if;
  if (select count(*) from khpa_plate_orders where created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many orders right now. Please try again in an hour or contact the office.'; end if;
  if (select count(*) from khpa_plate_orders where lower(email) = v_email and status <> 'cancelled') >= 3 then
    raise exception 'This email already has 3 open plate orders. Please contact the office.'; end if;
  select s.number into v_num from khpa_plate_stock s
   where s.island = v_island and s.plate_type = v_type
     and not exists (select 1 from khpa_plate_orders o where o.island = s.island and o.number = s.number and o.status <> 'cancelled')
   order by s.number limit 1 for update skip locked;
  v_status := case when v_num is null then 'waiting' else 'office' end;
  loop
    v_code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
    exit when not exists (select 1 from khpa_plate_orders where order_code = v_code);
  end loop;
  insert into khpa_plate_orders (order_code, island, plate_type, number, status, name, email, phone, vehicle, vin)
  values (v_code, v_island, v_type, v_num, v_status, v_name, v_email, nullif(trim(coalesce(p_phone,'')),''),
          nullif(trim(coalesce(p_vehicle,'')),''), nullif(upper(trim(coalesce(p_vin,''))),''));
  return jsonb_build_object('order_code', v_code, 'status', v_status, 'island', v_island, 'plate_type', v_type,
    'number', v_num, 'plate', case when v_num is null then null else v_island || ' ' || v_num end);
end $$;

create or replace function public.khpa_plate_track(p_code text, p_plate text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o khpa_plate_orders; m text[];
begin
  select * into o from khpa_plate_orders where order_code = upper(trim(coalesce(p_code,'')));
  if not found then return jsonb_build_object('found', false); end if;
  if nullif(trim(coalesce(p_plate,'')),'') is not null then
    m := regexp_match(upper(p_plate), '^\s*([A-Z]{3})\s*-?\s*(\d{1,3})\s*$');
    if m is null or m[1] <> o.island or o.number is null or m[2]::int <> o.number then return jsonb_build_object('found', false); end if;
  end if;
  return jsonb_build_object('found', true, 'order_code', o.order_code, 'status', o.status, 'island', o.island,
    'plate_type', o.plate_type, 'number', o.number, 'plate', case when o.number is null then null else o.island || ' ' || o.number end,
    'tracking', o.tracking, 'ordered', o.created_at, 'updated', o.updated_at);
end $$;

create or replace function public.khpa_plate_is_office() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from khpa_plate_office where email = lower(coalesce(auth.jwt() ->> 'email','')));
$$;
create or replace function public.khpa_plate_office_list() returns setof public.khpa_plate_orders language plpgsql stable security definer set search_path = public as $$
begin
  if not khpa_plate_is_office() then raise exception 'Office sign-in needed.'; end if;
  return query select * from khpa_plate_orders order by created_at desc;
end $$;
create or replace function public.khpa_plate_set_status(p_code text, p_status text, p_tracking text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o khpa_plate_orders;
begin
  if not khpa_plate_is_office() then raise exception 'Office sign-in needed.'; end if;
  if p_status not in ('waiting','office','on_the_way','delivered','cancelled') then raise exception 'Unknown status.'; end if;
  update khpa_plate_orders set status = p_status, tracking = coalesce(nullif(trim(coalesce(p_tracking,'')),''), tracking),
         office_note = coalesce(nullif(trim(coalesce(p_note,'')),''), office_note), updated_at = now()
   where order_code = upper(trim(coalesce(p_code,''))) returning * into o;
  if not found then raise exception 'No order with that code.'; end if;
  return to_jsonb(o);
end $$;

revoke all on function public.khpa_plate_order(text,text,text,text,text,text,text), public.khpa_plate_track(text,text),
  public.khpa_plate_is_office(), public.khpa_plate_office_list(), public.khpa_plate_set_status(text,text,text,text) from public;
grant execute on function public.khpa_plate_order(text,text,text,text,text,text,text), public.khpa_plate_track(text,text) to anon, authenticated;
grant execute on function public.khpa_plate_is_office(), public.khpa_plate_office_list(), public.khpa_plate_set_status(text,text,text,text) to authenticated;
