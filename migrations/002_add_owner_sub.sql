alter table trip_photos add column if not exists owner_sub text not null default 'legacy';

create index if not exists trip_photos_owner_created_idx on trip_photos (owner_sub, created_at desc);