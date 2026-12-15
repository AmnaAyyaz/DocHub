create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Untitled document' check (char_length(trim(title)) between 1 and 160),
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}',
  plain_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_collaborators (
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('viewer', 'editor')),
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);
create index if not exists documents_owner_updated_idx on public.documents(owner_id, updated_at desc);
create index if not exists collaborators_user_idx on public.document_collaborators(user_id);
create index if not exists collaborators_document_idx on public.document_collaborators(document_id);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at before update on public.documents for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_collaborators enable row level security;

create or replace function public.can_access_document(p_document_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documents d where d.id = p_document_id and d.owner_id = (select auth.uid()))
    or exists (select 1 from public.document_collaborators dc where dc.document_id = p_document_id and dc.user_id = (select auth.uid()));
$$;
create or replace function public.can_edit_document(p_document_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documents d where d.id = p_document_id and d.owner_id = (select auth.uid()))
    or exists (select 1 from public.document_collaborators dc where dc.document_id = p_document_id and dc.user_id = (select auth.uid()) and dc.role = 'editor');
$$;

drop policy if exists profiles_select_self_or_member on public.profiles;
create policy profiles_select_self_or_member on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (
    select 1 from public.document_collaborators dc
    join public.documents d on d.id = dc.document_id
    where dc.user_id = profiles.id and (d.owner_id = (select auth.uid()) or exists (select 1 from public.document_collaborators access_dc where access_dc.document_id = d.id and access_dc.user_id = (select auth.uid())))
  )
);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists documents_select_authorized on public.documents;
create policy documents_select_authorized on public.documents for select to authenticated using (
  public.can_access_document(id)
);
drop policy if exists documents_insert_owner on public.documents;
create policy documents_insert_owner on public.documents for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists documents_update_owner_or_editor on public.documents;
create policy documents_update_owner_or_editor on public.documents for update to authenticated using (
  public.can_edit_document(id)
) with check (owner_id = (select auth.uid()));
drop policy if exists documents_delete_owner on public.documents;
create policy documents_delete_owner on public.documents for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists collaborators_select_authorized on public.document_collaborators;
create policy collaborators_select_authorized on public.document_collaborators for select to authenticated using (
  public.can_access_document(document_id)
);
drop policy if exists collaborators_owner_manage on public.document_collaborators;
create policy collaborators_owner_manage on public.document_collaborators for all to authenticated using (
  exists (select 1 from public.documents d where d.id = document_collaborators.document_id and d.owner_id = (select auth.uid()))
) with check (
  exists (select 1 from public.documents d where d.id = document_collaborators.document_id and d.owner_id = (select auth.uid()))
);

create or replace function public.list_document_collaborators(p_document_id uuid)
returns table(user_id uuid, email text, display_name text, role text)
language sql security definer set search_path = public as $$
  select p.id, p.email, p.display_name, 'owner'::text
  from public.documents d join public.profiles p on p.id = d.owner_id
  where d.id = p_document_id and (d.owner_id = (select auth.uid()) or exists (select 1 from public.document_collaborators access_dc where access_dc.document_id = d.id and access_dc.user_id = (select auth.uid())))
  union all
  select p.id, p.email, p.display_name, dc.role
  from public.document_collaborators dc join public.profiles p on p.id = dc.user_id
  join public.documents d on d.id = dc.document_id
  where dc.document_id = p_document_id and (d.owner_id = (select auth.uid()) or exists (select 1 from public.document_collaborators access_dc where access_dc.document_id = d.id and access_dc.user_id = (select auth.uid())));
$$;

create or replace function public.share_document(p_document_id uuid, p_email text, p_role text)
returns table(user_id uuid, email text, display_name text, role text)
language plpgsql security definer set search_path = public as $$
declare target public.profiles;
begin
  if not exists (select 1 from public.documents where id = p_document_id and owner_id = (select auth.uid())) then raise exception 'Only the document owner can share this document'; end if;
  if p_role not in ('viewer', 'editor') then raise exception 'Invalid document role'; end if;
  select * into target from public.profiles where lower(profiles.email) = lower(trim(p_email));
  if target.id is null then raise exception 'No DocHub account exists for this email'; end if;
  if target.id = (select owner_id from public.documents where id = p_document_id) then raise exception 'The owner already has access'; end if;
  insert into public.document_collaborators(document_id, user_id, role) values (p_document_id, target.id, p_role)
  on conflict on constraint document_collaborators_pkey do update set role = excluded.role;
  return query select target.id, target.email, target.display_name, p_role;
end;
$$;
revoke all on function public.share_document(uuid, text, text) from public;
grant execute on function public.share_document(uuid, text, text) to authenticated;
revoke all on function public.list_document_collaborators(uuid) from public;
grant execute on function public.list_document_collaborators(uuid) to authenticated;

create or replace function public.create_document(p_title text, p_content jsonb, p_plain_text text)
returns public.documents
language plpgsql security definer set search_path = public as $$
declare created_document public.documents;
begin
  if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
  insert into public.documents (owner_id, title, content, plain_text)
  values ((select auth.uid()), coalesce(nullif(trim(p_title), ''), 'Untitled document'), p_content, coalesce(p_plain_text, ''))
  returning * into created_document;
  return created_document;
end;
$$;
revoke all on function public.create_document(text, jsonb, text) from public;
grant execute on function public.create_document(text, jsonb, text) to authenticated;
