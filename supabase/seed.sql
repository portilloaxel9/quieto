-- Notas de la casa: firmadas por quieto, nunca presentadas como de personas reales. Escritas como las escribiría alguien.
insert into public.notes (body, author) values
  ('No hace falta estar bien todo el tiempo. En serio.', 'bajar'),
  ('Si no podés dormir, quedate un rato acá. No hay apuro.', 'bajar'),
  ('Respirar ya es hacer algo, aunque no lo parezca.', 'bajar'),
  ('Lo de hoy pesa mucho, ya sé. No siempre va a pesar igual.', 'bajar');

-- Para hacerte moderador, después de entrar una vez a la app:
-- insert into public.moderators (user_id) values ('<tu auth.uid()>');
