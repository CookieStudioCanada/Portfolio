create table if not exists voyage_section_icons (
  section_key text primary key,
  icon_emoji text not null,
  updated_at timestamptz not null default now()
);