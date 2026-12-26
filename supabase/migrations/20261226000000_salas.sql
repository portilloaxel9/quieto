-- Salas y muro: las notas se pueden responder, en hilos lentos.
-- Sin nombres, sin likes ni contadores, sin chat en vivo. Una respuesta tarda un rato en aparecer
-- (como las cartas), se puede reportar, y con dos reportes deja de verse hasta que alguien que modera la revise.
-- Las notas nuevas se siguen moderando antes de publicarse.

-- Quién escribió cada nota: nunca se muestra, solo sirve para que su autor vea las respuestas.
create table public.note_owners (
  note_id uuid primary key references public.notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade
);
create index on public.note_owners (user_id);
alter table public.note_owners enable row level security;
-- Sin políticas: solo las funciones la usan.

-- Aprobar una nota ahora recuerda (en privado) de quién es.
create or replace function public.approve_note(pending_id uuid)
returns public.notes
language plpgsql security definer set search_path = public
as $$
declare
  p public.pending_notes;
  n public.notes;
begin
  if not public.is_moderator() then
    raise exception 'Solo moderadores.' using errcode = '42501';
  end if;
  delete from public.pending_notes where id = pending_id returning * into p;
  if p.id is null then
    raise exception 'La nota ya no está pendiente.';
  end if;
  insert into public.notes (body, author, topic) values (p.body, 'alguien', p.topic) returning * into n;
  insert into public.note_owners (note_id, user_id) values (n.id, p.user_id);
  return n;
end $$;
revoke all on function public.approve_note(uuid) from public, anon;
grant execute on function public.approve_note(uuid) to authenticated;

create table public.note_replies (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now(),
  -- Aparece un rato después: sin ida y vuelta de chat.
  visible_at timestamptz not null default now() + interval '10 minutes',
  report_count integer not null default 0
);
create index on public.note_replies (note_id, created_at);
create index on public.note_replies (author, created_at);
alter table public.note_replies enable row level security;

create table public.reply_reports (
  reply_id uuid not null references public.note_replies (id) on delete cascade,
  reporter uuid not null references auth.users (id) on delete cascade,
  reason text not null default 'other' check (reason in ('other', 'hurts', 'minor', 'self_harm')),
  created_at timestamptz not null default now(),
  primary key (reply_id, reporter)
);
alter table public.reply_reports enable row level security;
-- Ninguna de las dos tiene políticas: se usan solo desde las funciones de abajo.

-- ¿Se ve esta respuesta? Ya llegó y tiene menos de dos reportes (o es tuya).
create or replace function public.reply_visible(r public.note_replies)
returns boolean
language sql stable set search_path = ''
as $$ select r.author = auth.uid() or (r.visible_at <= now() and r.report_count < 2) $$;

-- El muro: las notas publicadas, de todas las salas o de una. Sin contadores: solo si tiene respuestas.
create or replace function public.wall(sala text default null, before timestamptz default null)
returns table (id uuid, body text, author text, topic text, created_at timestamptz, has_replies boolean, mine boolean)
language sql stable security definer set search_path = ''
as $$
  select n.id, n.body, n.author, n.topic, n.created_at,
    exists (select 1 from public.note_replies r where r.note_id = n.id and public.reply_visible(r)),
    exists (select 1 from public.note_owners o where o.note_id = n.id and o.user_id = auth.uid())
  from public.notes n
  where n.report_count < 3
    and (sala is null or n.topic = sala)
    and (before is null or n.created_at < before)
  order by n.created_at desc
  limit 30
$$;

-- El hilo de una nota.
create or replace function public.note_thread(note uuid)
returns table (id uuid, body text, mine boolean, created_at timestamptz, arrived boolean)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.body, r.author = auth.uid(), r.created_at, r.visible_at <= now()
    from public.note_replies r
    join public.notes n on n.id = r.note_id and n.report_count < 3
   where r.note_id = note and public.reply_visible(r)
   order by r.created_at
   limit 200
$$;

-- Responder. Para cuidar a todos: sin teléfonos, mails, links ni usuarios de redes.
create or replace function public.reply_to_note(note uuid, body text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); t text := btrim(body);
begin
  if me is null or not public.is_linked() then
    raise exception 'Para responder hace falta entrar con Google.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.notes where id = note and report_count < 3) then
    raise exception 'Esa nota ya no está.' using errcode = 'P0001';
  end if;
  if char_length(t) = 0 then return; end if;
  if char_length(t) > 280 then
    raise exception 'Es un poco larga. Probá con menos de 280 letras.' using errcode = 'P0001';
  end if;
  if t ~* '(\d[\s.\-]?){7,}|[[:alnum:]._%+\-]+@[[:alnum:].\-]+\.[a-z]{2,}|https?://|www\.|\.(com|ar|net|org|io|me)(\W|$)|(^|\s)@[[:alnum:]_.]{2,}' then
    raise exception 'Para cuidarte, acá no van teléfonos, mails, links ni usuarios de redes.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.note_replies where note_id = note and author = me and created_at > now() - interval '10 minutes') then
    raise exception 'Ya respondiste hace un ratito. Dejá que llegue.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.note_replies where author = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Por hoy ya respondiste mucho. Mañana podés seguir.' using errcode = 'P0001';
  end if;
  insert into public.note_replies (note_id, author, body) values (note, me, t);
end $$;

-- Respuestas a tus notas: para ver qué te contestaron cuando volvés (sin avisos).
create or replace function public.replies_to_my_notes()
returns table (note_id uuid, body text, topic text, last_reply timestamptz)
language sql stable security definer set search_path = ''
as $$
  select n.id, n.body, n.topic, max(r.visible_at)
    from public.note_owners o
    join public.notes n on n.id = o.note_id and n.report_count < 3
    join public.note_replies r on r.note_id = n.id and r.author <> auth.uid() and r.visible_at <= now() and r.report_count < 2
   where o.user_id = auth.uid()
   group by n.id, n.body, n.topic
   order by max(r.visible_at) desc
   limit 20
$$;

-- Reportar una respuesta. Con dos reportes deja de verse.
create or replace function public.report_reply(reply uuid, reason text default 'other')
returns void
language plpgsql security definer set search_path = ''
as $$
declare why text := coalesce(reason, 'other'); added int;
begin
  if auth.uid() is null or not public.is_linked() then
    raise exception 'Para reportar hace falta entrar con Google.' using errcode = 'P0001';
  end if;
  if why not in ('other', 'hurts', 'minor', 'self_harm') then why := 'other'; end if;
  if not exists (select 1 from public.note_replies where id = reply and author <> auth.uid()) then
    raise exception 'Esa respuesta ya no está.' using errcode = 'P0001';
  end if;
  insert into public.reply_reports (reply_id, reporter, reason) values (reply, auth.uid(), why)
    on conflict (reply_id, reporter) do nothing;
  get diagnostics added = row_count;
  if added > 0 then
    update public.note_replies set report_count = report_count + 1 where id = reply;
  end if;
end $$;

-- Para quien modera: las respuestas reportadas (primero lo urgente) y qué hacer con ellas.
create or replace function public.reported_replies()
returns table (reply_id uuid, body text, note_body text, reason text, reports integer)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.body, n.body,
    (select rr.reason from public.reply_reports rr where rr.reply_id = r.id
      order by case rr.reason when 'self_harm' then 0 when 'minor' then 1 when 'hurts' then 2 else 3 end limit 1),
    r.report_count
    from public.note_replies r join public.notes n on n.id = r.note_id
   where public.is_moderator() and r.report_count > 0
   order by case (select rr.reason from public.reply_reports rr where rr.reply_id = r.id
      order by case rr.reason when 'self_harm' then 0 when 'minor' then 1 when 'hurts' then 2 else 3 end limit 1)
      when 'self_harm' then 0 when 'minor' then 1 else 2 end, r.created_at
$$;

create or replace function public.resolve_reply(reply uuid, remove boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_moderator() then raise exception 'Solo moderadores.' using errcode = '42501'; end if;
  if remove then
    delete from public.note_replies where id = reply;
  else
    delete from public.reply_reports where reply_id = reply;
    update public.note_replies set report_count = 0 where id = reply;
  end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.wall(text, timestamptz)', 'public.note_thread(uuid)', 'public.reply_to_note(uuid, text)',
    'public.replies_to_my_notes()', 'public.report_reply(uuid, text)', 'public.reported_replies()',
    'public.resolve_reply(uuid, boolean)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
-- El muro y los hilos también se leen sin cuenta (como las notas); responder y reportar, no.
grant execute on function public.wall(text, timestamptz) to anon;
grant execute on function public.note_thread(uuid) to anon;
revoke all on function public.reply_visible(public.note_replies) from public;
grant execute on function public.reply_visible(public.note_replies) to anon, authenticated;
