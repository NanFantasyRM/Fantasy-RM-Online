create function public.rm_automation_initial_provision(p_bot text,p_queue_digest text,p_game_digest text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.rm_messenger_access(true),false) then
    raise exception 'Access denied' using errcode='42501';
  end if;
  if not coalesce(p_queue_digest ~ '^[a-f0-9]{64}$' and p_game_digest ~ '^[a-f0-9]{64}$'
    and p_queue_digest<>p_game_digest,false) then return false; end if;
  perform 1 from bot_private.rm_automation_bots b
  where b.bot=p_bot and b.state='disabled' and not b.media_queue_enabled
    and not b.game_service_enabled for update;
  if not found or exists(select 1 from bot_private.rm_automation_credentials c
    where c.bot=p_bot and c.expires_at>clock_timestamp()) then return false; end if;
  delete from bot_private.rm_automation_credentials where bot=p_bot;
  insert into bot_private.rm_automation_credentials(bot,scope,digest,expires_at)
  values (p_bot,'messenger_queue',decode(p_queue_digest,'hex'),clock_timestamp()+interval '24 hours'),
    (p_bot,'game_login',decode(p_game_digest,'hex'),clock_timestamp()+interval '24 hours');
  insert into bot_private.rm_automation_admin_events(actor_id,bot,scope,action)
  values (auth.uid(),p_bot,'messenger_queue','initial_provision'),
    (auth.uid(),p_bot,'game_login','initial_provision');
  return true;
end $$;

revoke all on function public.rm_automation_initial_provision(text,text,text)
from public,anon,authenticated;
grant execute on function public.rm_automation_initial_provision(text,text,text) to authenticated;
notify pgrst,'reload schema';
