-- Las cartas pasan a ser un chat tranquilo.
-- Los mensajes llegan al instante y se pueden mandar varios seguidos, con un tope suave.
-- Sigue sin haber "escribiendo…", "visto" ni "en línea", y se mantiene todo el cuidado:
-- 18+ y reglas aceptadas, invitación que la otra luz acepta, sin datos de contacto, y terminar, bloquear y reportar.
-- Las tablas siguen llamándose letters y conversations, y las funciones mantienen sus nombres: la app no cambia de contrato.

-- Al instante: lo que estaba en camino llega ya.
alter table public.letters alter column deliver_at set default now();
update public.letters set deliver_at = now() where deliver_at > now();

create or replace function public.send_letter(conv uuid, body text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); c public.conversations; text_ text := btrim(body); in_a_row int;
begin
  select * into c from public.conversations where id = conv;
  if c.id is null or me not in (c.a, c.b) then raise exception 'Esa conversación ya no está.' using errcode = 'P0001'; end if;
  if c.status = 'invited' then raise exception 'La otra luz todavía no aceptó. Cuando acepte, pueden hablar.' using errcode = 'P0001'; end if;
  if c.status <> 'open' then raise exception 'Este chat terminó.' using errcode = 'P0001'; end if;
  if char_length(text_) = 0 then return; end if;
  if char_length(text_) > 500 then raise exception 'El mensaje es un poco largo. Probá con menos de 500 letras.' using errcode = 'P0001'; end if;
  -- Sin datos de contacto: ni teléfonos, ni mails, ni links, ni @usuarios (como en las respuestas de Salas).
  if text_ ~* '(\d[\s.\-]?){7,}|[[:alnum:]._%+\-]+@[[:alnum:].\-]+\.[a-z]{2,}|https?://|www\.|\.(com|ar|net|org|io|me)(\W|$)|(^|\s)@[[:alnum:]_.]{2,}' then
    raise exception 'Acá no se comparten teléfonos, mails, links ni usuarios. Es para cuidarse las dos.' using errcode = 'P0001';
  end if;
  -- Tope suave: hasta 6 mensajes seguidos sin respuesta, y no más de 10 por minuto.
  select count(*) into in_a_row from (
    select sender from public.letters where conversation_id = conv order by created_at desc limit 6
  ) last6 where last6.sender = me;
  if in_a_row >= 6 and not exists (
    select 1 from (select sender from public.letters where conversation_id = conv order by created_at desc limit 6) x where x.sender <> me
  ) then
    raise exception 'Ya le escribiste varios mensajes. Dale un rato para que conteste.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.letters where sender = me and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Despacio. Esperá un momento antes de seguir.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.letters where sender = me and created_at > now() - interval '1 day') >= 200 then
    raise exception 'Por hoy ya escribiste mucho. Mañana pueden seguir.' using errcode = 'P0001';
  end if;
  insert into public.letters (conversation_id, sender, body, deliver_at) values (conv, me, text_, now());
end $$;

-- Aviso (opcional): con mensajes al instante, un aviso por chat cada 10 minutos como mucho,
-- así una charla no se vuelve una catarata de avisos.
create or replace function public.take_due_letter_pushes()
returns table (endpoint text, p256dh text, auth text)
language sql security definer set search_path = ''
as $$
  with due as (
    update public.letters l set notified_at = now()
     where l.notified_at is null and l.deliver_at <= now()
     returning l.id, l.conversation_id, l.sender
  ), recipients as (
    select distinct case when c.a = d.sender then c.b else c.a end as user_id
      from due d join public.conversations c on c.id = d.conversation_id
     where c.status = 'open'
       and not exists (
         select 1 from public.letters p
          where p.conversation_id = d.conversation_id and p.sender = d.sender
            and p.id not in (select id from due)
            and p.notified_at > now() - interval '10 minutes'
       )
  )
  select s.endpoint, s.p256dh, s.auth
    from recipients r join public.push_subscriptions s on s.user_id = r.user_id
$$;
revoke all on function public.take_due_letter_pushes() from public, anon, authenticated;
grant execute on function public.take_due_letter_pushes() to service_role;
