# UPTOGROW — Cloudflare Pages + Supabase

Starter website: landing page, login/register email, Google OAuth, dashboard, persistent session, profile database, dan RLS.

## A. Supabase dan database
1. Buat project di https://supabase.com/dashboard
2. Ambil Project URL dan publishable/anon key dari Project Settings → API.
3. Isi `config.js` dengan URL dan key tersebut. Jangan pernah masukkan `service_role` key di frontend.
4. Buka SQL Editor dan jalankan seluruh `schema.sql`.
5. Supabase Auth menyimpan akun/email/provider/password hash. Tabel `profiles` menyimpan profil dan dibuat otomatis oleh trigger saat akun baru terdaftar.

## B. Google OAuth (wajib disiapkan sebelum tombol Google berfungsi)
1. Buka https://console.cloud.google.com/ lalu buat/pilih project.
2. Masuk Google Auth Platform → Branding, lengkapi nama aplikasi dan email dukungan.
3. Masuk Google Auth Platform → Clients → Create client → Web application.
4. Pada Authorized redirect URIs, masukkan callback URL yang tampil di Supabase Dashboard → Authentication → Sign In / Providers → Google. Biasanya formatnya `https://PROJECT_REF.supabase.co/auth/v1/callback`. Salin URL persis dari project Supabase kamu.
5. Simpan, salin Google Client ID dan Client Secret.
6. Kembali ke Supabase → Authentication → Sign In / Providers → Google. Aktifkan dan masukkan Client ID serta Client Secret. Save.
7. Google akan callback ke Supabase dahulu. Supabase kemudian redirect ke URL website Cloudflare.

## C. URL redirect Supabase
Di Supabase → Authentication → URL Configuration:
- Site URL: URL production, misalnya `https://uptogrow.pages.dev`
- Redirect URLs: tambahkan `https://uptogrow.pages.dev`
- Tambahkan domain custom (misalnya `https://uptogrow.com`) jika dipakai.
- Untuk development bisa tambahkan `http://localhost:8788`.
Jangan gunakan wildcard yang terlalu luas pada production.

## D. Deploy Cloudflare Pages
1. Upload isi folder project ke root GitHub repository.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Pilih repository.
4. Framework preset: None. Build command: kosong. Build output directory: `/` (root).
5. Deploy, lalu buka alamat `*.pages.dev`.
6. Pastikan URL production itu juga sudah ada di Supabase URL Configuration.

## E. Uji
Register email, verifikasi email jika diaktifkan, login, login Google, refresh untuk memastikan session tetap ada, lalu logout. Cek Authentication → Users dan Table Editor → profiles di Supabase.

## Keamanan
- Frontend hanya boleh menggunakan publishable/anon key. Jangan expose service_role key.
- `profiles` memakai Row Level Security sehingga user hanya bisa akses baris dengan id miliknya.
- Jangan simpan password mentah. Supabase Auth mengelola kredensial dan session.
- Lengkapi Privacy Policy/Terms dan konfigurasi consent Google sebelum peluncuran publik.
- Dashboard saat ini fondasi awal; fitur produk lain dapat ditambahkan setelah scope ditentukan.
