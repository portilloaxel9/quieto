-- Panel: números de cómo anda quieto, solo para quien modera.
-- Todo es agregado (conteos), nunca quién ni qué: ni mails, ni ids, ni textos de notas, respuestas o cartas.
-- Lo que se escribe en Soltar no existe en la base, así que tampoco aparece acá.

create or replace function public.panel_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  ar constant text := 'America/Argentina/Buenos_Aires';
  result jsonb;
begin
  if not public.is_moderator() then
    raise exception 'solo para quien modera' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'generado', now(),

    'personas', (
      select jsonb_build_object(
        'google', count(*) filter (where is_anonymous is not true),
        'sin_cuenta', count(*) filter (where is_anonymous),
        'nuevas_7d', count(*) filter (where is_anonymous is not true and created_at > now() - interval '7 days'),
        'nuevas_sin_cuenta_7d', count(*) filter (where is_anonymous and created_at > now() - interval '7 days'),
        -- Activas: personas con una sesión que se renovó en ese tiempo (la app la renueva sola al abrirse).
        'activas_24h', (select count(distinct user_id) from auth.sessions where greatest(updated_at, coalesce(refreshed_at, updated_at)) > now() - interval '24 hours'),
        'activas_7d', (select count(distinct user_id) from auth.sessions where greatest(updated_at, coalesce(refreshed_at, updated_at)) > now() - interval '7 days')
      ) from auth.users
    ),

    -- Entradas por día de los últimos 30 días (con Google y sin cuenta), en hora de Argentina.
    'por_dia', (
      select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'google', d.google, 'sin_cuenta', d.anon) order by d.dia), '[]'::jsonb)
      from (
        select g.dia::date as dia,
          (select count(*) from auth.users u where (u.created_at at time zone ar)::date = g.dia::date and u.is_anonymous is not true) as google,
          (select count(*) from auth.users u where (u.created_at at time zone ar)::date = g.dia::date and u.is_anonymous) as anon
        from generate_series((now() at time zone ar)::date - 29, (now() at time zone ar)::date, interval '1 day') as g(dia)
      ) d
    ),

    'notas', jsonb_build_object(
      'de_personas', (select count(*) from notes where author = 'alguien'),
      'de_quieto', (select count(*) from notes where author = 'bajar'),
      'nuevas_7d', (select count(*) from notes where author = 'alguien' and created_at > now() - interval '7 days'),
      'pendientes', (select count(*) from pending_notes),
      'ocultas', (select count(*) from notes where report_count >= 3),
      'por_sala', (
        select coalesce(jsonb_object_agg(coalesce(topic, 'todas'), n), '{}'::jsonb)
        from (select topic, count(*) as n from notes where author = 'alguien' group by topic) t
      )
    ),

    'respuestas', jsonb_build_object(
      'total', (select count(*) from note_replies),
      'nuevas_7d', (select count(*) from note_replies where created_at > now() - interval '7 days'),
      'ocultas', (select count(*) from note_replies where report_count >= 2)
    ),

    'cartas', jsonb_build_object(
      'invitaciones', (select count(*) from conversations where status = 'invited'),
      'abiertas', (select count(*) from conversations where status = 'open'),
      'cerradas', (select count(*) from conversations where status = 'closed'),
      'cartas_7d', (select count(*) from letters where created_at > now() - interval '7 days'),
      'avisos_activos', (select count(distinct user_id) from push_subscriptions)
    ),

    'reportes', jsonb_build_object(
      'notas', (select count(*) from reports),
      'respuestas', (select count(*) from reply_reports),
      'respuestas_hacerse_dano', (select count(*) from reply_reports where reason = 'self_harm'),
      'cartas', (select count(*) from letter_reports)
    ),

    'personalizar', jsonb_build_object(
      'con_temas', (select count(*) from situations where cardinality(topics) > 0)
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.panel_stats() from public, anon;
grant execute on function public.panel_stats() to authenticated;
