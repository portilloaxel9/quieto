-- Borrar la cuenta: cada persona puede borrar su luz y todo lo suyo, desde la app (Personalizar) y sin pedirle nada a nadie.
-- Se borran sus notas (las de Salas, por note_owners) y la cuenta; todo lo demás cuelga de la cuenta y se va con ella
-- (on delete cascade): notas por revisar, respuestas, chats y sus mensajes, bloqueos, reportes que hizo, temas,
-- reglas aceptadas y avisos. Un chat con otra persona también se cierra y se borra para las dos.
-- No se puede deshacer.

create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'No hay una cuenta para borrar.' using errcode = 'P0001'; end if;
  delete from public.notes where id in (select note_id from public.note_owners where user_id = me);
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
