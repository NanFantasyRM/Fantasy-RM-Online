create function public.rm_automation_orphan_factor_removable(p_bot text,p_factor uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.rm_messenger_access(true),false) and exists (
   select 1 from bot_private.rm_automation_bots b
   join public.bot_auth_accounts a on a.bot_id=b.bot
   join auth.mfa_factors f on f.user_id=a.auth_user_id
   where b.bot=p_bot and b.state='disabled' and not b.media_queue_enabled and not b.game_service_enabled
     and f.id=p_factor and f.factor_type='totp' and f.friendly_name='Executor Windows '||b.bot
     and not exists(select 1 from bot_private.rm_automation_credentials c where c.bot=b.bot)
     and exists(select 1 from auth.mfa_factors m where m.user_id=f.user_id and m.id<>f.id
       and m.factor_type='totp' and m.status='verified' and m.friendly_name is distinct from f.friendly_name)
 );
$$;
revoke all on function public.rm_automation_orphan_factor_removable(text,uuid) from public,anon,authenticated;
grant execute on function public.rm_automation_orphan_factor_removable(text,uuid) to authenticated;
notify pgrst,'reload schema';
