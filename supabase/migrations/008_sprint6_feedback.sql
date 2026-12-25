-- SPRINT 6 — ishga-tushirish: sinov foydalanuvchilaridan fikr yig'ish kanali
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  client_id text,
  message text not null check (length(message) between 5 and 1000),
  contact text check (contact is null or length(contact) <= 120),
  page text check (page is null or length(page) <= 60),
  status text not null default 'new' check (status in ('new', 'read', 'done')),
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_created_at on public.feedback (created_at desc);
create index if not exists idx_feedback_user_id on public.feedback (user_id);

alter table public.feedback enable row level security;

-- To'g'ridan-to'g'ri yozish yopiq: faqat submit_feedback RPC orqali
revoke all on public.feedback from anon;
revoke insert, update, delete on public.feedback from authenticated;

drop policy if exists "S6: fikrlarni admin o'qiydi" on public.feedback;
create policy "S6: fikrlarni admin o'qiydi"
  on public.feedback for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "S6: fikr holatini admin yangilaydi" on public.feedback;
create policy "S6: fikr holatini admin yangilaydi"
  on public.feedback for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

grant update (status) on public.feedback to authenticated;

create or replace function public.submit_feedback(
  p_message text,
  p_contact text default null,
  p_page text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id text := case when (select auth.uid()) is null then (select private.request_client_id()) else null end;
  v_message text := left(trim(coalesce(p_message, '')), 1000);
  v_contact text := nullif(left(trim(coalesce(p_contact, '')), 120), '');
  v_page text := nullif(left(trim(coalesce(p_page, '')), 60), '');
  v_recent integer;
  v_id uuid;
begin
  if v_uid is null and v_client_id is null then
    raise exception 'Sessiya identifikatori topilmadi';
  end if;

  if length(v_message) < 5 then
    raise exception 'Iltimos, kamida 5 ta belgidan iborat fikr yozing';
  end if;

  -- Oddiy spam himoyasi: bir soatda ko'pi bilan 5 ta fikr
  select count(*) into v_recent
  from public.feedback
  where created_at > now() - interval '1 hour'
    and (
      (v_uid is not null and user_id = v_uid)
      or (v_uid is null and client_id = v_client_id)
    );

  if v_recent >= 5 then
    raise exception 'Juda ko''p fikr yuborildi. Birozdan keyin qayta urinib ko''ring';
  end if;

  insert into public.feedback (user_id, client_id, message, contact, page)
  values (v_uid, v_client_id, v_message, v_contact, v_page)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'status', 'new');
end;
$$;

revoke execute on function public.submit_feedback(text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text) to anon, authenticated;
