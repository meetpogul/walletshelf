-- Supabase-hosted databases can invoke the scheduler through pg_cron and
-- pg_net. Plain PostgreSQL targets skip this optional integration cleanly.
do $$
begin
  if exists (
    select 1 from pg_available_extensions where name = 'pg_cron'
  ) then
    create extension if not exists pg_cron with schema pg_catalog;
  end if;

  if exists (
    select 1 from pg_available_extensions where name = 'pg_net'
  ) then
    create extension if not exists pg_net with schema extensions;
  end if;
end $$;

do $$
begin
  if to_regclass('cron.job') is null
    or to_regclass('vault.decrypted_secrets') is null
    or to_regnamespace('net') is null then
    return;
  end if;

  execute $function$
    create or replace function public.configure_finance_scheduler()
    returns bigint
    language plpgsql
    security definer
    set search_path = ''
    as $body$
    declare
      scheduled_job_id bigint;
      existing_job_id bigint;
    begin
      if not exists (
        select 1 from vault.decrypted_secrets where name = 'project_url'
      ) or not exists (
        select 1
        from vault.decrypted_secrets
        where name = 'finance_cron_secret'
      ) then
        raise exception
          'Vault secrets project_url and finance_cron_secret are required';
      end if;

      select jobid
      into existing_job_id
      from cron.job
      where jobname = 'process-finance-schedules-daily'
      limit 1;

      if existing_job_id is not null then
        perform cron.unschedule(existing_job_id);
      end if;

      select cron.schedule(
        'process-finance-schedules-daily',
        '30 2 * * *',
        $command$
          select net.http_post(
            url := (
              select decrypted_secret
              from vault.decrypted_secrets
              where name = 'project_url'
            ) || '/functions/v1/process-finance-schedules',
            headers := jsonb_build_object(
              'content-type', 'application/json',
              'x-cron-secret', (
                select decrypted_secret
                from vault.decrypted_secrets
                where name = 'finance_cron_secret'
              )
            ),
            body := '{}'::jsonb
          )
        $command$
      )
      into scheduled_job_id;

      return scheduled_job_id;
    end;
    $body$
  $function$;

  revoke all on function public.configure_finance_scheduler()
  from public, anon, authenticated;
  grant execute on function public.configure_finance_scheduler()
  to service_role;

  if exists (
    select 1 from vault.decrypted_secrets where name = 'project_url'
  ) and exists (
    select 1
    from vault.decrypted_secrets
    where name = 'finance_cron_secret'
  ) then
    perform public.configure_finance_scheduler();
  end if;
end $$;
