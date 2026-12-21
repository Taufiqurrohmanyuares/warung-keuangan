-- =========================================
-- Tambah kolom foto produk (opsional)
-- Jalankan sekali di Supabase Dashboard > SQL Editor
-- =========================================
alter table products
  add column if not exists image_url text;
