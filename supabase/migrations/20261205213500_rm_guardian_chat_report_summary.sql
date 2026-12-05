create or replace function bot_private.rm_messenger_publish_guardian()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='bot_guardian_security_reports' then
    insert into bot_private.messenger_messages(bot,direction,body)
      values ('guardian','bot',format(
        'Relatório automático (%s BRT)%sSlots analisados: %s%sIDs repetidos: %s%sAumentos sem origem registrada: %s',
        to_char(new.generated_at at time zone 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),
        chr(10),coalesce(new.summary->>'scannedSlots','indisponível'),
        chr(10),coalesce(new.summary->>'duplicateIdCount','indisponível'),
        chr(10),coalesce(new.summary->>'unexplainedIncreaseCount','indisponível')));
  else
    insert into bot_private.messenger_messages(bot,direction,body)
      values ('guardian','bot',format(
        'Irregularidade %s · %s · conta %s · personagem %s · slot %s · %s BRT · %s',
        new.severity,new.finding_type,new.account_id,coalesce(new.reported_character_id,'indisponível'),
        new.character_slot,to_char(new.observed_at at time zone 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),
        left(new.evidence::text,8000)));
  end if;
  return new;
end $$;
