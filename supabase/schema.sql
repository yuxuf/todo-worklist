-- =============================================================
-- 待办工作清单 · 数据库结构
-- 在 Supabase 控制台 → SQL Editor → 新建查询 → 粘贴本文件 → Run
-- 可重复执行，不会重复建表
-- =============================================================

create table if not exists public.todos (
  id          uuid        primary key default gen_random_uuid(),
  seq         integer     not null default 1,
  title       text        not null,
  content     text,
  due_date    date,
  progress    smallint    not null default 0,
  source      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint todos_progress_check check (progress >= 0 and progress <= 100 and progress % 10 = 0)
);

comment on table public.todos is '日常工作待办清单';

create table if not exists public.work_logs (
  id          uuid        primary key default gen_random_uuid(),
  work_date   date        not null default current_date,
  todo_id     uuid        references public.todos (id) on delete set null,
  content     text        not null,
  hours       numeric(4, 1) not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint work_logs_hours_check check (hours > 0 and hours <= 24)
);

comment on table public.work_logs is '每日工作日志';
comment on column public.work_logs.todo_id is '关联任务；任务删除后自动置空';

create index if not exists todos_seq_idx on public.todos (seq);
create index if not exists todos_due_date_idx on public.todos (due_date);
create index if not exists work_logs_work_date_idx on public.work_logs (work_date);
create index if not exists work_logs_todo_id_idx on public.work_logs (todo_id);

-- 更新时间自动维护
create or replace function public.set_todos_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists todos_set_updated_at on public.todos;
create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_todos_updated_at();

create or replace function public.set_work_logs_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists work_logs_set_updated_at on public.work_logs;
create trigger work_logs_set_updated_at
  before update on public.work_logs
  for each row execute function public.set_work_logs_updated_at();

-- ---------- 权限 ----------
-- 本工具按需求不做登录，因此对 anon 开放读写。
-- 注意：任何拿到 anon key 的人都能读写数据，请勿公开传播站点地址。
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.todos to anon, authenticated;
grant select, insert, update, delete on table public.work_logs to anon, authenticated;

-- ---------- 行级安全 ----------
alter table public.todos enable row level security;

drop policy if exists "todos_public_access" on public.todos;
create policy "todos_public_access"
  on public.todos
  for all
  to anon, authenticated
  using (true)
  with check (true);

alter table public.work_logs enable row level security;

drop policy if exists "work_logs_public_access" on public.work_logs;
create policy "work_logs_public_access"
  on public.work_logs
  for all
  to anon, authenticated
  using (true)
  with check (true);
