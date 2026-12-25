-- Ritmo: accounts and private fitness data. Run in the SQL editor of your own Supabase project.
begin;
create table if not exists public.ritmo_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (char_length(display_name)<=80),
 role text not null default 'member' check (role in ('member','manager')),
 enabled boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.ritmo_user_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null,
 revision bigint not null default 1 check (revision>0),
 updated_at timestamptz not null default now()
);
create table if not exists public.ritmo_admin_audit (
 id bigint generated always as identity primary key,
 actor uuid references auth.users(id) on delete set null,
 action text not null,
 target uuid,
 created_at timestamptz not null default now()
);
alter table public.ritmo_accounts enable row level security;
alter table public.ritmo_user_state enable row level security;
alter table public.ritmo_admin_audit enable row level security;
revoke all on public.ritmo_accounts,public.ritmo_user_state,public.ritmo_admin_audit from public,anon,authenticated;
grant select on public.ritmo_accounts,public.ritmo_user_state to authenticated;
create or replace function public.ritmo_new_account() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.ritmo_accounts(user_id,display_name) values
 (new.id,left(coalesce(new.raw_user_meta_data->>'display_name',''),80))
 on conflict(user_id) do nothing;
 return new;
end
$$;
revoke all on function public.ritmo_new_account() from public,anon,authenticated;
drop trigger if exists ritmo_new_account on auth.users;
create trigger ritmo_new_account after insert on auth.users
for each row execute function public.ritmo_new_account();
insert into public.ritmo_accounts(user_id,display_name,created_at)
select id,left(coalesce(raw_user_meta_data->>'display_name',''),80),created_at from auth.users
on conflict(user_id) do nothing;

-- Checks rely only on database-managed role/status, never user-editable metadata.
create or replace function public.ritmo_access_status() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce((
  select jsonb_build_object(
   'role',a.role,'enabled',a.enabled,'display_name',a.display_name,
   'confirmed',u.email_confirmed_at is not null,
   'mfa_required',a.role='manager' or exists(
      select 1 from auth.mfa_factors f where f.user_id=a.user_id and f.status::text='verified'),
   'aal',coalesce(auth.jwt()->>'aal','aal1')
  ) from public.ritmo_accounts a join auth.users u on u.id=a.user_id
  where a.user_id=auth.uid()
 ),'{}'::jsonb)
$$;
create or replace function public.ritmo_can_access() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ritmo_accounts a join auth.users u on u.id=a.user_id
  where a.user_id=auth.uid() and a.enabled and u.email_confirmed_at is not null
  and (auth.jwt()->>'aal'='aal2' or (a.role='member' and not exists(
    select 1 from auth.mfa_factors f where f.user_id=a.user_id and f.status::text='verified'))))
$$;
create or replace function public.ritmo_is_manager() returns boolean
language sql stable security definer set search_path='' as $$
 select public.ritmo_can_access() and auth.jwt()->>'aal'='aal2'
  and exists(select 1 from public.ritmo_accounts a where a.user_id=auth.uid() and a.role='manager' and a.enabled)
$$;
revoke all on function public.ritmo_access_status(),public.ritmo_can_access(),public.ritmo_is_manager() from public,anon,authenticated;
grant execute on function public.ritmo_access_status(),public.ritmo_can_access(),public.ritmo_is_manager() to authenticated;

drop policy if exists ritmo_account_self on public.ritmo_accounts;
create policy ritmo_account_self on public.ritmo_accounts for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists ritmo_state_self on public.ritmo_user_state;
create policy ritmo_state_self on public.ritmo_user_state for select to authenticated
using (user_id=(select auth.uid()) and (select public.ritmo_can_access()));
-- No direct write grant/policy: the RPC enforces ownership, MFA and optimistic concurrency.
create or replace function public.ritmo_save_state(p_expected bigint,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_revision bigint;
begin
 if not coalesce(public.ritmo_can_access(),false) then
  raise exception 'Acesso negado' using errcode='42501';
 end if;
 if p_expected is null or p_expected<0 or p_data is null or jsonb_typeof(p_data) is distinct from 'object'
  or jsonb_typeof(p_data->'records') is distinct from 'array'
  or jsonb_typeof(p_data->'profile') is distinct from 'object'
  or octet_length(p_data::text)>4194304 then
  raise exception 'Dados ou tamanho inválidos' using errcode='22023';
 end if;
 if p_expected=0 then
  insert into public.ritmo_user_state(user_id,data) values(v_user,p_data)
  on conflict(user_id) do nothing returning revision into v_revision;
 else
  update public.ritmo_user_state set data=p_data,revision=revision+1,updated_at=now()
  where user_id=v_user and revision=p_expected returning revision into v_revision;
 end if;
 if v_revision is null then
  select revision into v_revision from public.ritmo_user_state where user_id=v_user;
  return jsonb_build_object('ok',false,'conflict',true,'revision',coalesce(v_revision,0));
 end if;
 update public.ritmo_accounts set display_name=left(trim(coalesce(p_data->'profile'->>'name',display_name)),80)
 where user_id=v_user;
 return jsonb_build_object('ok',true,'revision',v_revision);
end $$;
revoke all on function public.ritmo_save_state(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ritmo_save_state(bigint,jsonb) to authenticated;

-- Manager RPCs: only account metadata, no fitness data or authentication secrets.
create or replace function public.ritmo_manager_list(p_search text default '',p_offset integer default 0)
returns table(user_id uuid,email text,display_name text,role text,enabled boolean,created_at timestamptz,last_sign_in_at timestamptz,mfa_verified boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(public.ritmo_is_manager(),false) then raise exception 'Acesso negado' using errcode='42501'; end if;
 return query select a.user_id,u.email::text,a.display_name,a.role,a.enabled,a.created_at,u.last_sign_in_at,
  exists(select 1 from auth.mfa_factors f where f.user_id=a.user_id and f.status::text='verified')
 from public.ritmo_accounts a join auth.users u on u.id=a.user_id
 where a.display_name ilike '%'||left(coalesce(p_search,''),100)||'%' or u.email ilike '%'||left(coalesce(p_search,''),100)||'%'
 order by a.created_at desc,a.user_id limit 50 offset greatest(0,least(coalesce(p_offset,0),100000));
end $$;
create or replace function public.ritmo_manager_set_enabled(p_target uuid,p_enabled boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.ritmo_is_manager(),false) or p_target=auth.uid() or p_enabled is null then
  raise exception 'Acesso negado' using errcode='42501';
 end if;
 update public.ritmo_accounts set enabled=p_enabled where user_id=p_target and role='member';
 if not found then raise exception 'Usuário inexistente ou gestor protegido' using errcode='22023'; end if;
 insert into public.ritmo_admin_audit(actor,action,target) values(auth.uid(),case when p_enabled then 'enable' else 'suspend' end,p_target);
 return true;
end $$;
-- Edge function asks this RPC before using its server-only service role. Rate limit by manager.
create or replace function public.ritmo_manager_invite_allowed() returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.ritmo_is_manager(),false) then raise exception 'Acesso negado' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from public.ritmo_admin_audit where actor=auth.uid() and action='invite_attempt' and created_at>now()-interval '1 hour')>=10 then
  raise exception 'Limite de convites atingido' using errcode='22023';
 end if;
 insert into public.ritmo_admin_audit(actor,action) values(auth.uid(),'invite_attempt');
 return true;
end $$;
revoke all on function public.ritmo_manager_list(text,integer),public.ritmo_manager_set_enabled(uuid,boolean),public.ritmo_manager_invite_allowed() from public,anon,authenticated;
grant execute on function public.ritmo_manager_list(text,integer),public.ritmo_manager_set_enabled(uuid,boolean),public.ritmo_manager_invite_allowed() to authenticated;
commit;

-- Bootstrap: after Bruno confirms his email, execute privately in SQL Editor,
-- replacing YOUR_CONFIRMED_EMAIL. No admin credentials go in the repository.
-- update public.ritmo_accounts a set role='manager'
-- from auth.users u where a.user_id=u.id and lower(u.email)=lower('YOUR_CONFIRMED_EMAIL')
-- and u.email_confirmed_at is not null;
