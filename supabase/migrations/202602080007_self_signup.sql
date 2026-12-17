-- Self sign-up support (Dec 17, 2026, at the owner's request).
--
-- Every new Supabase Auth user automatically gets a profiles row with
-- role 'client', so self-registered users land in the client portal and
-- can never fall through to the admin fallback in resolveUserRole.
-- The owner's existing row (role 'admin') is untouched: the insert is
-- ON CONFLICT DO NOTHING.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'client')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
