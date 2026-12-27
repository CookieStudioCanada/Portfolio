create table if not exists trip_photos (
  id text primary key,
  caption text,
  location text,
  trip_name text,
  taken_on date,
  image_mime text not null,
  image_data bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists trip_photos_created_at_idx on trip_photos (created_at desc);