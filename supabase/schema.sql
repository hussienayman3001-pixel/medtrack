-- المستخدمون (يُدارون عبر Supabase Auth، وهذه جدول الملفات الشخصية)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_active boolean default true,
  created_at timestamptz default now()
);

-- تقدم المحاضرات
create table lecture_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  module_code text not null,
  lecture_id text not null,
  completed boolean default false,
  difficult boolean default false,
  needs_review boolean default false,
  reviewed boolean default false,
  updated_at timestamptz default now(),
  unique(user_id, lecture_id)
);

-- الأهداف
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  module_codes text[] not null,
  start_date date not null,
  end_date date not null,
  target_lectures int not null,
  completed boolean default false,
  created_at timestamptz default now()
);

-- جلسات المؤقت
create table pomodoro_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  duration_minutes int not null,
  completed boolean default false,
  started_at timestamptz default now(),
  ended_at timestamptz
);

-- النقاط (تُحتسب من الجلسات المكتملة)
create table points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  points int not null,
  reason text not null,
  reference_id text, -- Idempotency: يمنع احتساب نفس الجلسة مرتين
  created_at timestamptz default now(),
  unique(user_id, reference_id)
);

-- الاختبارات
create table quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  module_code text not null,
  description text,
  questions jsonb not null,
  published boolean default false,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- نتائج الاختبارات
create table quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  quiz_id uuid references quizzes(id) on delete cascade,
  answers jsonb not null,
  score int not null,
  wrong_questions jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- إعدادات المستخدم
create table user_settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  theme text default 'light',
  hide_online boolean default false,
  notifications_enabled boolean default true,
  updated_at timestamptz default now()
);
