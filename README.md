# Winzxshop

Starter full-stack Next.js + Supabase untuk toko produk digital. Tampilan toko, autentikasi, katalog, pembuatan pesanan awal, dashboard admin, pengajuan reseller, leaderboard periode, dan adapter provider sudah disiapkan.

## Status integrasi yang perlu diketahui
- Provider Winzxiter: base URL dikonfigurasi ke `https://www.winzxiter.my.id/api/v1`. Adapter memakai endpoint GET `/products`, GET `/balance`, dan POST `/orders` sesuai informasi API yang diberikan sebelumnya. Verifikasi ulang field response di dokumentasi provider sebelum transaksi live.
- Payment gateway: base URL `https://api-pg.autogopay.site` disimpan sesuai alamat yang diberikan. Endpoint pembayaran dan format signature BELUM diimplementasikan karena dokumentasi khusus host tersebut belum tersedia. Checkout saat ini membuat pesanan `awaiting_payment` dan tidak mengklaim pembayaran berhasil.
- `PAYMENT_MODE=sandbox` tidak otomatis menjadikan gateway sandbox. Jangan aktifkan transaksi live sebelum gateway memberikan endpoint sandbox, payload, status callback, dan aturan signature.

## Instalasi
1. Buat project Supabase.
2. Jalankan `supabase/schema.sql` di SQL Editor.
3. Buat bucket Storage bernama `product-images` (public untuk gambar katalog).
4. Salin `.env.example` menjadi `.env.local`, isi URL dan anon key Supabase.
5. `npm install`
6. `npm run dev`
7. Buka `http://localhost:3000`.

## Admin pertama
Daftar akun melalui halaman `/register`. Di Supabase SQL Editor jalankan:
```sql
update public.profiles set role = 'admin' where email = 'EMAIL_ADMIN_KAMU';
```
Ganti dengan email akun yang kamu daftarkan. Jangan berikan akses admin kepada akun lain.

## Deploy Vercel
- Push repository ke GitHub.
- Import repository di Vercel.
- Tambahkan environment variables dari `.env.example` di Project Settings → Environment Variables.
- Deploy.
- Tambahkan URL Vercel ke `NEXT_PUBLIC_APP_URL`.
- Pastikan Supabase Auth → URL Configuration memuat URL Vercel dan localhost.

## Keamanan
- Service role key dan API key hanya digunakan di server.
- Aktifkan RLS; schema menyediakan policy dasar.
- Untuk produksi, tambahkan rate limiting, verifikasi email, CAPTCHA, monitoring, backup, serta audit review.
- Jangan pernah percaya harga dari browser. Endpoint order membaca harga dari database.
