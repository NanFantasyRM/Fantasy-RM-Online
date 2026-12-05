-- The dispatcher is private and redeems each ticket once. Keep the net schema
-- outside the exposed Data API schemas because HTTP jobs hold transient tickets.
select cron.schedule('rm-test-evidence-retention','17 6 * * *',
  'select bot_private.rm_evidence_cleanup_dispatch(false);');
