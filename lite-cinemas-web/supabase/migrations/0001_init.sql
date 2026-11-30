-- Lite Cinemas booking schema (Supabase / Postgres). Draft - review before production.
create table if not exists movies (
  id text primary key, title text not null, tagline text, runtime_min int, rating text, genre text,
  format text check (format in ('2D','3D')) default '2D', poster_url text, trailer_url text
);
create table if not exists halls (id text primary key, name text not null);
create table if not exists seats (
  hall_id text references halls(id), seat_id text, row text not null, number int not null,
  type text check (type in ('BOX','ODC')) not null, pair_id text,
  primary key (hall_id, seat_id)
);
create table if not exists shows (
  id text primary key, movie_id text references movies(id), hall_id text references halls(id),
  starts_at timestamptz not null, format text default '2D',
  price_full int not null default 800, price_half int not null default 400, price_box int not null default 900
);
create table if not exists bookings (
  ref text primary key, show_id text references shows(id), user_id uuid references auth.users(id),
  customer_name text not null, phone text not null, email text,
  payment text check (payment in ('counter','card-simulated','card')) not null,
  total int not null, status text check (status in ('confirmed','cancelled')) not null default 'confirmed',
  created_at timestamptz not null default now()
);
create table if not exists booking_seats (
  booking_ref text references bookings(ref) on delete cascade, show_id text not null, seat_id text not null,
  kind text check (kind in ('box','full','half')) not null, price int not null, active boolean not null default true
);
-- the core guarantee: a seat can only be actively booked once per show
create unique index if not exists booking_seats_one_per_show on booking_seats (show_id, seat_id) where active;

create table if not exists seat_holds (
  show_id text not null, seat_id text not null, user_id uuid not null, expires_at timestamptz not null,
  primary key (show_id, seat_id)
);

-- Atomic booking: fails with unique_violation if any seat is already booked.
create or replace function book_seats(p_ref text, p_show text, p_user uuid, p_name text, p_phone text, p_email text,
                                      p_payment text, p_seats jsonb) returns text
language plpgsql security definer as $$
declare s jsonb; v_total int := 0;
begin
  delete from seat_holds where expires_at < now();
  if exists (select 1 from seat_holds h join jsonb_array_elements(p_seats) x on h.seat_id = x->>'id'
             where h.show_id = p_show and h.user_id <> p_user) then
    raise exception 'seat held by someone else';
  end if;
  for s in select * from jsonb_array_elements(p_seats) loop v_total := v_total + (s->>'price')::int; end loop;
  insert into bookings(ref, show_id, user_id, customer_name, phone, email, payment, total)
    values (p_ref, p_show, p_user, p_name, p_phone, nullif(p_email,''), p_payment, v_total);
  insert into booking_seats(booking_ref, show_id, seat_id, kind, price)
    select p_ref, p_show, x->>'id', x->>'kind', (x->>'price')::int from jsonb_array_elements(p_seats) x;
  delete from seat_holds where show_id = p_show and user_id = p_user;
  return p_ref;
end $$;

alter table bookings enable row level security;
create policy "own bookings" on bookings for select using (auth.uid() = user_id);
alter table booking_seats enable row level security;
create policy "seat availability is public" on booking_seats for select using (true);
