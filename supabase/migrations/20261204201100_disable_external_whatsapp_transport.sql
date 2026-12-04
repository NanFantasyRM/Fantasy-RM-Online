SELECT cron.alter_job(job_id := jobid, active := false) FROM cron.job WHERE jobname='bot-whatsapp-worker';
REVOKE EXECUTE ON FUNCTION public.bot_whatsapp_claim(), public.bot_whatsapp_enqueue(jsonb), public.bot_whatsapp_finish(text,text) FROM PUBLIC,anon,authenticated,service_role;
