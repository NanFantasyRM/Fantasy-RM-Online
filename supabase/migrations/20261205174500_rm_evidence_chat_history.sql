create table bot_private.rm_evidence_chat_history (
  path text primary key,
  captured_at timestamptz not null
);
alter table bot_private.rm_evidence_chat_history enable row level security;
revoke all on bot_private.rm_evidence_chat_history from public, anon, authenticated;

create function bot_private.rm_evidence_chat_record()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.bucket_id='rm-bot-evidence'
     and new.name ~ '^(sentinel|tester)/[0-9]+/[0-9]+/entry\.(png|webm)$' then
    insert into bot_private.rm_evidence_chat_history(path,captured_at)
    values(new.name,new.created_at) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function bot_private.rm_evidence_chat_record() from public, anon, authenticated;
create trigger rm_evidence_chat_record after insert on storage.objects
for each row when (new.bucket_id='rm-bot-evidence') execute function bot_private.rm_evidence_chat_record();

insert into bot_private.rm_evidence_chat_history(path,captured_at)
select name,created_at from storage.objects where bucket_id='rm-bot-evidence'
and name ~ '^(sentinel|tester)/[0-9]+/[0-9]+/entry\.(png|webm)$' on conflict do nothing;

create function public.rm_evidence_chat_list(p_bot text)
returns table(path text,captured_at timestamptz,media_type text,available boolean)
language sql stable security definer set search_path='' as $$
 select h.path,h.captured_at,
 case when right(h.path,4)='.png' then 'image/png' else 'video/webm' end,
 h.captured_at>now()-interval '7 days' and exists (
   select 1 from storage.objects o where o.bucket_id='rm-bot-evidence' and o.name=h.path
 )
 from bot_private.rm_evidence_chat_history h
 where public.rm_messenger_access(true)
 and p_bot in ('sentinel','tester') and split_part(h.path,'/',1)=p_bot
 order by h.captured_at desc,h.path limit 100;
$$;
revoke all on function public.rm_evidence_chat_list(text) from public,anon;
grant execute on function public.rm_evidence_chat_list(text) to authenticated;
notify pgrst,'reload schema';
