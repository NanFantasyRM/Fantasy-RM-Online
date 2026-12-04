BEGIN;
DO $$
DECLARE a uuid:=gen_random_uuid(); g uuid; t timestamptz:='2000-01-01';
BEGIN
 INSERT INTO auth.users(id) VALUES(a);
 INSERT INTO public.rm_monthly_grants(account_id,slot,claim_day,kind,amount,delivered_at)
   VALUES(a,1,current_date,'gold',10,statement_timestamp()) RETURNING id INTO g;
 INSERT INTO public.bot_resource_transactions(character_id,resource,amount,source_type,source_ref)
   VALUES('account:'||a||':slot:1','gold',999,'reward','rm_monthly_delivery:'||g);
 INSERT INTO public.bot_guardian_security_reports(report_period,summary)
   VALUES(t,'{"duplicateIds":[],"unexplainedIncreases":[]}');
 IF NOT EXISTS(SELECT 1 FROM public.bot_guardian_security_findings
   WHERE report_period=t AND account_id=a AND subject=g::text AND severity='crítico'
     AND evidence @> '{"ledger_amount":999,"grant_amount":10}') THEN
   RAISE EXCEPTION 'Trusted ledger mismatch was not classified';
 END IF;
END $$;
ROLLBACK;
