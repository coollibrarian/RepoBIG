<div align="center">

<table align="center">
  <tr>
    <td align="center" width="180">
      <img src="src/assets/branding/logo-big.png" alt="Logo Badan Informasi Geospasial" height="72" />
    </td>
    <td align="center" width="180">
      <img src="src/assets/branding/logo-ppkig.jpg" alt="Logo Pusat Pengembangan Kompetensi Informasi Geospasial" height="72" />
    </td>
    <td align="center" width="180">
      <img src="src/assets/branding/logo-lib-big.jpg" alt="Logo Perpustakaan Badan Informasi Geospasial" height="72" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub><strong>Badan Informasi Geospasial</strong><br/>(BIG)</sub></td>
    <td align="center"><sub><strong>Pusat Pengembangan Kompetensi Informasi Geospasial</strong><br/>(PPKIG)</sub></td>
    <td align="center"><sub><strong>Perpustakaan Badan Informasi Geospasial</strong><br/>(Perpustakaan BIG)</sub></td>
  </tr>
</table>

# RepoBIG

Repositori Informasi Geospasial

Aplikasi desktop katalogisasi dan manajemen repositori digital hasil kolaborasi
Badan Informasi Geospasial, Pusat Pengembangan Kompetensi Informasi Geospasial (PPKIG),
dan Perpustakaan Badan Informasi Geospasial.

</div>

---

## Tentang Aplikasi

RepoBIG adalah aplikasi desktop berbasis Electron, React, dan TypeScript yang dibuat untuk mendukung operasional Perpustakaan BIG di Badan Informasi Geospasial (BIG). Aplikasi ini menggunakan database SQLite lokal (`better-sqlite3`) dan menyimpan berkas digital langsung di disk lokal (bukan sebagai BLOB di database). Untuk fitur autentikasi, profil, dan manajemen akun pengguna, aplikasi terhubung dengan Supabase.

Target sistem operasi utama adalah Windows 10/11 (64-bit).

## Fitur Utama

### Katalogisasi dan Koleksi Digital
- Formulir katalog dinamis untuk 4 jenis koleksi:
  1. Peta Kartografi
  2. Terbitan Berseri BIG
  3. Karya Tulis / Tesis & Disertasi Staf
  4. E-Book Open Access
- Validasi data menggunakan `zod` dan `react-hook-form`, dilengkapi pilihan wilayah Indonesia.
- Pencarian cepat, filter daftar koleksi, duplikasi entri, dan manajemen lampiran file lokal.
- Pratinjau PDF dan gambar peta langsung di dalam aplikasi (Built-in Viewer).

### Utilitas Pustakawan
- Label Studio: generator nomor panggil, editor kanvas label, barcode Code 39, QR Code, dan ekspor batch label ke PDF A4.
- PDF Studio: pengolahan file PDF secara lokal menggunakan `pdf-lib` dan `pdfjs-dist` (gabung, pisah, kompresi, konversi, atur halaman, gambar, dan metadata).
- DDC Explorer: penjelajah klasifikasi Dewey Decimal Classification (000-999) lengkap dengan referensi file PDF di folder `DDC/` serta pemilihan DDC langsung dari formulir katalog.

### Akun, Portal Pembaca, dan Keamanan
- Pemisahan mode Admin (pustakawan) dan Portal Pembaca untuk akses baca-saja.
- Integrasi Supabase untuk login, profil pengguna, manajemen user, serta pengelolaan permintaan reset kata sandi / OTP.
- Pengawasan sesi aktif (Session Guard), pencatatan aktivitas (Audit Log), dan pengelolaan kredensial.

### Penyimpanan, Backup, dan Ekspor
- Pengaturan folder penyimpanan lokal (`storage_root_path`) dengan indikator kapasitas disk pada Dashboard.
- Backup dan restore penuh satu klik dalam format `.zip` (mencakup database SQLite dan seluruh berkas digital) menggunakan `archiver` dan `adm-zip`.
- Ekspor metadata katalog ke format Excel (`.xlsx`) dan CSV (`.csv`).
- Halaman pemeliharaan sistem (System Maintenance) untuk pengecekan dan perawatan data lokal.

## Arsitektur Singkat

RepoBIG memisahkan kode menjadi tiga bagian sesuai arsitektur Electron:

- `electron/`: Main process dan preload script (`contextBridge`). Semua akses SQLite dan sistem berkas (`fs`, `path`) hanya berjalan di sini.
- `src/`: Antarmuka pengguna React yang berkomunikasi ke main process melalui `window.repoig` dengan tipe kontrak IPC di `src/types/ipc.ts`.
- `supabase/`: Skema SQL dan Edge Functions untuk manajemen akun pengguna daring.

## Teknologi yang Digunakan

| Bagian | Teknologi |
| --- | --- |
| Desktop | Electron 45, `electron-builder` (Windows x64) |
| Frontend | React 19, TypeScript 6, Vite 8 |
| Styling dan Ikon | Tailwind CSS 4, `clsx`, `tailwind-merge`, `lucide-react` |
| Database Lokal | SQLite (`better-sqlite3`) |
| Autentikasi & User | Supabase (`@supabase/supabase-js`) |
| Form & Validasi | `react-hook-form`, `zod`, `@hookform/resolvers` |
| PDF, Barcode & Ekspor | `jspdf`, `pdf-lib`, `pdfjs-dist`, `qrcode`, `xlsx` |
| Kompresi Arsip | `archiver`, `adm-zip` |
| Pengujian & Linting | Vitest, ESLint, Prettier |

## Struktur Folder

```text
RepoBIG/
├── build/                 # Ikon aplikasi Windows (.ico, .png)
├── DDC/                   # Dokumen referensi PDF DDC 000-999
├── electron/
│   ├── main.ts            # Lifecycle Electron dan registrasi IPC
│   ├── preload.ts         # Ekspos API contextBridge (window.repoig)
│   ├── db/                # Koneksi SQLite dan query terparameterisasi
│   └── services/          # storage, backup, export, audit, credential,
│                          # collection, maintenance, sessionGuard
├── src/
│   ├── assets/branding/   # Logo BIG, PPKIG, dan Perpustakaan BIG
│   ├── components/        # Komponen UI, form, label, PDF, viewer, portal, auth
│   ├── contexts/          # AuthContext
│   ├── data/              # Data klasifikasi DDC (ddcData.json)
│   ├── lib/               # Inisialisasi Supabase client
│   ├── pages/             # Halaman aplikasi (Dashboard, Katalog, Studio, dll.)
│   ├── schemas/           # Skema validasi Zod
│   ├── services/          # authService, regionService
│   ├── types/             # Tipe TypeScript dan kontrak IPC
│   └── utils/             # Fungsi bantu (Code 39, PDF engine, analytics, dll.)
├── supabase/
│   ├── schema.sql         # Skema database Supabase
│   └── functions/         # Edge Functions (admin-delete-user, admin-reset-password)
├── eslint.config.mjs
├── package.json
└── README.md
```

## Instalasi dan Menjalankan Proyek

### Kebutuhan
- Node.js (disarankan LTS) dan npm
- Windows 10/11 (64-bit) untuk build paket desktop
- Proyek Supabase (untuk fitur login dan manajemen pengguna)

### Langkah-langkah

1. Install dependensi:
   ```bash
   npm install
   ```

2. Buat file `.env` di root proyek berdasarkan `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   File `.env` sudah masuk `.gitignore` dan tidak boleh di-commit ke repositori.

3. (Opsional) Siapkan backend Supabase:
   - Jalankan `supabase/schema.sql` pada proyek Supabase Anda.
   - Deploy Edge Functions yang ada di `supabase/functions/` (`admin-delete-user` dan `admin-reset-password`).

4. Jalankan mode pengembangan:
   ```bash
   npm run dev
   ```

## Daftar Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan Vite dan Electron dalam mode pengembangan |
| `npm run build` | Type-check TypeScript lalu build renderer dan proses Electron |
| `npm run test` | Menjalankan unit test dengan Vitest |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run format` | Merapikan format kode dengan Prettier |
| `npm run rebuild:native` | Rebuild modul native `better-sqlite3` untuk Electron |
| `npm run dist:portable` | Build paket portabel `.zip` (Windows x64) |
| `npm run dist:portable:exe` | Build executable portabel `.exe` (Windows x64) |
| `npm run dist:exe` | Build installer NSIS `.exe` (Windows x64) |

## Catatan Keamanan

- `contextIsolation` diaktifkan dan `nodeIntegration` dinonaktifkan pada `BrowserWindow`.
- Query SQLite menggunakan parameterized queries.
- Berkas digital disimpan di sistem file lokal, bukan di dalam SQLite.

## Lisensi

Lisensi ISC. Dikembangkan untuk kebutuhan internal Perpustakaan BIG, Badan Informasi Geospasial (BIG).
