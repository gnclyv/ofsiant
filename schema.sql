-- Zal Lenti — verilənlər bazası sxemi (Neon Postgres üçün)
-- Bunu Neon konsolunun "SQL Editor" bölməsində bir dəfə işə salın.

create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_private boolean not null default false,
  created_at timestamptz not null default now()
);

-- Mövcud verilənlər bazasını yeniləyirsinizsə (users artıq varsa), bu sətri ayrıca işə salın:
alter table users add column if not exists is_private boolean not null default false;

create table if not exists follows (
  follower_id uuid not null references users(id) on delete cascade,
  followee_id uuid not null references users(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create index if not exists idx_follows_followee on follows (followee_id, status);
create index if not exists idx_follows_follower on follows (follower_id, status);

create table if not exists posts (
  id bigserial primary key,
  author_id uuid not null references users(id) on delete cascade,
  caption text,
  image_url text,
  created_at timestamptz not null default now(),
  constraint post_has_content check (caption is not null or image_url is not null)
);

create index if not exists idx_posts_created_at on posts (created_at desc);

create table if not exists likes (
  post_id bigint not null references posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists idx_likes_post_id on likes (post_id);

create table if not exists comments (
  id bigserial primary key,
  post_id bigint not null references posts(id) on delete cascade,
  author_id uuid not null references users(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_post_id_created_at on comments (post_id, created_at);
