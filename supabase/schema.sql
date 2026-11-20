-- txtPrepare — Singapore O-Level / 2027 SEC G3 Exam Readiness Schema
-- Supabase / PostgreSQL Migration with Row Level Security (RLS)

create extension if not exists "pgcrypto";

create table if not exists public.marked_papers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  subject text not null check (
    subject in (
      'E-Math',
      'A-Math',
      'Pure Physics',
      'Pure Chemistry',
      'Pure Biology'
    )
  ),
  paper_type text not null default 'Standard Prelim',
  difficulty_weight numeric(4, 2) not null default 1.00 check (difficulty_weight between 0.50 and 1.50),
  questions_correct integer not null check (questions_correct >= 0),
  questions_wrong integer not null check (questions_wrong >= 0),
  marks_awarded numeric(6, 2) not null check (marks_awarded >= 0),
  max_marks numeric(6, 2) not null check (max_marks > 0),
  percentage numeric(5, 2) not null check (percentage between 0 and 100),
  weak_chapters text[] not null default '{}',
  strict_feedback text not null default '',
  question_breakdown jsonb not null default '[]'::jsonb,
  context_notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_marked_papers_user_created
  on public.marked_papers (user_id, created_at desc);

create index if not exists idx_marked_papers_user_subject
  on public.marked_papers (user_id, subject);

-- Enable Row Level Security
alter table public.marked_papers enable row level security;

-- Strictly scope all operations to auth.uid() = user_id
create policy "Users can view their own marked papers"
  on public.marked_papers
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own marked papers"
  on public.marked_papers
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own marked papers"
  on public.marked_papers
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own marked papers"
  on public.marked_papers
  for delete
  using (auth.uid() = user_id);
