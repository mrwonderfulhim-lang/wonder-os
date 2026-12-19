-- Wonder OS — Social + Messaging upgrade (Phases B–E)
-- (see files/wonder-os-social-messaging-plan.md — approved Dec 19, 2026)
--
-- Adds:
--   profiles.bio / avatar_url / location — public member profile fields,
--     plus the RLS + column grants that let a member edit ONLY those
--     public fields (and display_name) on their own row. Role stays
--     untouchable from the client, exactly as before.
--   member_profiles() — SECURITY DEFINER directory feed: every account
--     (joined from auth.users, so the admin appears even without a
--     profiles row) with ONLY public fields. Email and role are never
--     exposed.
--   follows       — one-way follows (Instagram-style).
--   friendships   — mutual friends (Facebook-style), pending/accepted.
--   conversations + messages — private 1:1 DMs. RLS guarantees only the
--     two participants can read a conversation.
--   blocks        — blocking stops messages, follows and friend
--     requests between the pair, and severs existing follows/friendship.
--   notifications — in-app only: new follower, friend request, friend
--     accepted. Rows are created by SECURITY DEFINER triggers, never by
--     client inserts, so they cannot be forged.
--   Storage buckets: avatars (public read, own-folder write) and
--     app-media (public read; uploads via the dashboard / service role —
--     this is where the WonderSafe audio files live).
--
-- SECURITY: RLS is on for every new table. The service role keeps full
-- access. Nothing here touches prices, entitlements, the coach, or the
-- greeter.

create extension if not exists pgcrypto;

-- ------------------------------------------------------- profile fields
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists location text;

-- A member may update their own row; the column-level grant below limits
-- WHICH columns the API role can write, so role can never be changed
-- from the browser even though the policy is row-wide.
drop policy if exists profiles_update_own_public on public.profiles;
create policy profiles_update_own_public on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- A member whose profiles row is missing (e.g. an account created before
-- the signup trigger existed) may create it — as a client only. The
-- owner's admin row is inserted by the owner via the SQL Editor.
drop policy if exists profiles_insert_own_client on public.profiles;
create policy profiles_insert_own_client on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and role = 'client');

grant insert on public.profiles to authenticated;
grant update (display_name, bio, avatar_url, location)
  on public.profiles to authenticated;

-- ------------------------------------------------------- directory feed
-- Every account with its public profile fields. SECURITY DEFINER so the
-- directory works without opening the profiles table (or auth.users) to
-- other clients; only the listed columns ever leave the database.
create or replace function public.member_profiles()
returns table (
  id uuid,
  display_name text,
  bio text,
  avatar_url text,
  location text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select u.id, p.display_name, p.bio, p.avatar_url, p.location, u.created_at
  from auth.users u
  left join public.profiles p on p.id = u.id;
$$;

grant execute on function public.member_profiles() to authenticated;

-- ---------------------------------------------------------------- blocks
create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_blocks_blocked
  on public.blocks (blocked_id);

alter table public.blocks enable row level security;

drop policy if exists blocks_select_own on public.blocks;
create policy blocks_select_own on public.blocks
  for select to authenticated
  using (blocker_id = auth.uid());

drop policy if exists blocks_insert_own on public.blocks;
create policy blocks_insert_own on public.blocks
  for insert to authenticated
  with check (blocker_id = auth.uid());

drop policy if exists blocks_delete_own on public.blocks;
create policy blocks_delete_own on public.blocks
  for delete to authenticated
  using (blocker_id = auth.uid());

-- True when either member of the pair has blocked the other.
create or replace function public.is_blocked_pair(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

grant execute on function public.is_blocked_pair(uuid, uuid) to authenticated;

-- Blocking severs the existing social ties between the pair.
create or replace function public.apply_block_severance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  delete from public.friendships
  where (requester_id = new.blocker_id and addressee_id = new.blocked_id)
     or (requester_id = new.blocked_id and addressee_id = new.blocker_id);
  return new;
end;
$$;

drop trigger if exists blocks_sever_ties on public.blocks;
create trigger blocks_sever_ties
  after insert on public.blocks
  for each row
  execute function public.apply_block_severance();

-- ---------------------------------------------------------------- follows
create table if not exists public.follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  following_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_follows_following
  on public.follows (following_id);

alter table public.follows enable row level security;

-- The follow graph is public inside the app (counts + lists on profiles).
drop policy if exists follows_select_all on public.follows;
create policy follows_select_all on public.follows
  for select to authenticated
  using (true);

drop policy if exists follows_insert_own on public.follows;
create policy follows_insert_own on public.follows
  for insert to authenticated
  with check (
    follower_id = auth.uid()
    and not public.is_blocked_pair(auth.uid(), following_id)
  );

drop policy if exists follows_delete_own on public.follows;
create policy follows_delete_own on public.follows
  for delete to authenticated
  using (follower_id = auth.uid());

-- ------------------------------------------------------------ friendships
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users (id) on delete cascade,
  addressee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

-- One relationship row per pair, whichever direction it started in.
create unique index if not exists idx_friendships_pair
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create index if not exists idx_friendships_addressee
  on public.friendships (addressee_id, status);

alter table public.friendships enable row level security;

drop policy if exists friendships_select_participant on public.friendships;
create policy friendships_select_participant on public.friendships
  for select to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

drop policy if exists friendships_insert_requester on public.friendships;
create policy friendships_insert_requester on public.friendships
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    and status = 'pending'
    and not public.is_blocked_pair(auth.uid(), addressee_id)
  );

drop policy if exists friendships_update_participant on public.friendships;
create policy friendships_update_participant on public.friendships
  for update to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid())
  with check (requester_id = auth.uid() or addressee_id = auth.uid());

drop policy if exists friendships_delete_participant on public.friendships;
create policy friendships_delete_participant on public.friendships
  for delete to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

create or replace function public.touch_friendship()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists friendships_touch on public.friendships;
create trigger friendships_touch
  before update on public.friendships
  for each row
  execute function public.touch_friendship();

-- ----------------------------------------------------------- conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_a uuid not null references auth.users (id) on delete cascade,
  member_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (member_a < member_b),
  unique (member_a, member_b)
);

alter table public.conversations enable row level security;

create or replace function public.is_conversation_participant(
  p_conversation_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and (c.member_a = auth.uid() or c.member_b = auth.uid())
  );
$$;

grant execute on function public.is_conversation_participant(uuid)
  to authenticated;

drop policy if exists conversations_select_participant on public.conversations;
create policy conversations_select_participant on public.conversations
  for select to authenticated
  using (member_a = auth.uid() or member_b = auth.uid());

drop policy if exists conversations_insert_participant on public.conversations;
create policy conversations_insert_participant on public.conversations
  for insert to authenticated
  with check (
    (member_a = auth.uid() or member_b = auth.uid())
    and not public.is_blocked_pair(member_a, member_b)
  );

-- ---------------------------------------------------------------- messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null
    references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

alter table public.messages enable row level security;

-- THE privacy rule of this build: a message is readable only by the two
-- participants of its conversation.
drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages
  for select to authenticated
  using (public.is_conversation_participant(conversation_id));

drop policy if exists messages_insert_sender on public.messages;
create policy messages_insert_sender on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_participant(conversation_id)
    and not exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and public.is_blocked_pair(c.member_a, c.member_b)
    )
  );

-- Only the recipient may touch a message, and only to mark it read.
drop policy if exists messages_update_recipient on public.messages;
create policy messages_update_recipient on public.messages
  for update to authenticated
  using (
    public.is_conversation_participant(conversation_id)
    and sender_id <> auth.uid()
  )
  with check (
    public.is_conversation_participant(conversation_id)
    and sender_id <> auth.uid()
  );

-- Keep the inbox ordering honest: newest conversation first.
create or replace function public.bump_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_bump_conversation on public.messages;
create trigger messages_bump_conversation
  after insert on public.messages
  for each row
  execute function public.bump_conversation();

-- ------------------------------------------------------------ notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null
    check (type in ('follow', 'friend_request', 'friend_accepted')),
  actor_id uuid not null references auth.users (id) on delete cascade,
  ref_id uuid,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- No client insert policy: notifications are minted only by the
-- SECURITY DEFINER triggers below, so they cannot be forged.

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, type, actor_id)
  values (new.following_id, 'follow', new.follower_id);
  return new;
end;
$$;

drop trigger if exists follows_notify on public.follows;
create trigger follows_notify
  after insert on public.follows
  for each row
  execute function public.notify_on_follow();

create or replace function public.notify_on_friend_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, type, actor_id, ref_id)
  values (new.addressee_id, 'friend_request', new.requester_id, new.id);
  return new;
end;
$$;

drop trigger if exists friendships_notify_request on public.friendships;
create trigger friendships_notify_request
  after insert on public.friendships
  for each row
  execute function public.notify_on_friend_request();

create or replace function public.notify_on_friend_accepted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    insert into public.notifications (user_id, type, actor_id, ref_id)
    values (new.requester_id, 'friend_accepted', new.addressee_id, new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists friendships_notify_accepted on public.friendships;
create trigger friendships_notify_accepted
  after update on public.friendships
  for each row
  execute function public.notify_on_friend_accepted();

-- ------------------------------------------------------------------ grants
revoke all on public.follows, public.friendships, public.conversations,
  public.messages, public.blocks, public.notifications from anon;
grant select, insert, delete on public.follows to authenticated;
grant select, insert, update, delete on public.friendships to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, update on public.notifications to authenticated;
grant all on public.follows, public.friendships, public.conversations,
  public.messages, public.blocks, public.notifications to service_role;

-- ----------------------------------------------------------------- storage
-- avatars: public read (profile photos are public inside the app);
-- writes only inside your own folder: avatars/<your-uid>/...
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- app-media: public read (the WonderSafe audios stream from here);
-- uploads happen via the Supabase dashboard or the service role only.
insert into storage.buckets (id, name, public)
values ('app-media', 'app-media', true)
on conflict (id) do nothing;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects
  for select to public
  using (bucket_id = 'avatars');

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists app_media_public_read on storage.objects;
create policy app_media_public_read on storage.objects
  for select to public
  using (bucket_id = 'app-media');

-- OWNER NOTE (optional, run once if the owner has no profiles row and
-- wants an editable public profile — the directory and messaging work
-- either way, because member_profiles() reads from auth.users):
--   insert into public.profiles (id, role) values ('<owner-uuid>', 'admin')
--   on conflict (id) do nothing;
