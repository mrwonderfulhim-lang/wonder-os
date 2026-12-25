-- Wonder OS — Wondrissa goes active (approved Dec 25, 2026)
--
-- One schema change: the notifications type check from migration 015
-- only allows 'follow' / 'friend_request' / 'friend_accepted'. Agent
-- direct messages (Wondrissa's welcome DM, profile nudges and
-- re-engagement nudges) mint 'message' notifications so the member's
-- bell lights up. Rows are inserted server-side by the service role
-- (src/lib/greeter.ts), never by clients — the "no client insert"
-- rule from migration 015 is unchanged.
--
-- Nothing else changes: no new tables, no RLS changes, no price or
-- entitlement changes.

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.notifications'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%friend_accepted%'
  loop
    execute format(
      'alter table public.notifications drop constraint %I', c.conname
    );
  end loop;
end $$;

alter table public.notifications
  add constraint notifications_type_check
  check (type in ('follow', 'friend_request', 'friend_accepted', 'message'));
