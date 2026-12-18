-- Chuyển video ở mục "Video lắp đặt thực tế" (bảng videos) sang mục "360° / 3D / ảnh thực tế"
-- (bảng immersive_scenes, loại video, đã xuất bản), gắn vào đúng đời xe (series) của từng video.
--
-- Chạy được nhiều lần: video nào đã có trong mục 360° của cùng đời xe (cùng link) thì bỏ qua.
-- KHÔNG xoá gì trong bảng videos: dữ liệu cũ vẫn còn để đối chiếu.
--
-- Cách chạy: Supabase → SQL Editor → dán toàn bộ file → Run.

begin;

with src as (
  select
    m.series_id,
    btrim(v.url) as url,
    coalesce(nullif(btrim(v.title), ''), 'Video') as title,
    row_number() over (partition by m.series_id order by m.sort, v.sort, v.created_at, v.id) as rn
  from public.videos v
  join public.models m on m.id = v.model_id
  where m.series_id is not null
    and btrim(coalesce(v.url, '')) <> ''
    and not exists (
      select 1 from public.immersive_scenes s
      where s.series_id = m.series_id
        and s.kind = 'video'
        and btrim(coalesce(s.video_url, '')) = btrim(v.url)
    )
),
base as (
  select series_id, coalesce(max(sort), -1) as max_sort
  from public.immersive_scenes
  where series_id is not null
  group by series_id
)
insert into public.immersive_scenes (series_id, kind, status, title, video_url, sort)
select src.series_id, 'video', 'published', src.title, src.url,
       coalesce(base.max_sort, -1) + src.rn
from src
left join base on base.series_id = src.series_id;

-- Kiểm tra: số video đã nằm trong mục 360° so với số video gốc (hai cột phải bằng nhau).
select
  (select count(*) from public.videos v join public.models m on m.id = v.model_id
     where m.series_id is not null and btrim(coalesce(v.url, '')) <> '') as video_goc,
  (select count(*) from public.immersive_scenes where kind = 'video'
     and video_url in (select btrim(url) from public.videos)) as da_chuyen;

commit;
