-- Zal Lenti — verilənlər bazası sxemi (Neon Postgres üçün)
-- Bunu Neon konsolunun "SQL Editor" bölməsində bir dəfə işə salın.
--
-- ⚠️ ÖNƏMLİ: Bu versiya əvvəlki "anonim + ad-yalnız giriş" modelini ƏSL HESAB sisteminə
-- (istifadəçi adı + şifrə) dəyişir. Əvvəlki versiyadan keçirsinizsə və köhnə datanı
-- saxlamağa ehtiyac yoxdursa, ən sadə yol budur — köhnə cədvəlləri silib yenidən qurun:
--
--   drop table if exists comments, likes, follows, posts, users cascade;
--
-- (Köhnə anonim istifadəçilərin şifrəsi olmadığı üçün onları avtomatik köçürmək mümkün
-- deyil — hər kəs yenidən "Qeydiyyat" edib öz hesabını yaratmalıdır.)

create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  password_hash text not null,
  avatar_url text,
  is_private boolean not null default false,
  is_verified boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- İstifadəçi adı böyük/kiçik hərfə həssas olmadan unikal olmalıdır (Nihad = nihad).
create unique index if not exists idx_users_username_lower on users (lower(username));

create table if not exists posts (
  id bigserial primary key,
  author_id uuid not null references users(id) on delete cascade,
  caption text,
  image_url text,
  created_at timestamptz not null default now(),
  constraint post_has_content check (caption is not null or image_url is not null)
);

create index if not exists idx_posts_created_at on posts (created_at desc);
create index if not exists idx_posts_author_id on posts (author_id, created_at desc);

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

-- İlk admini təyin etmək üçün (mavi tik vermək səlahiyyəti), qeydiyyatdan keçdikdən sonra
-- öz istifadəçi adınızla bunu bir dəfə işə salın:
--   update users set is_admin = true where lower(username) = lower('sizin-adınız');
