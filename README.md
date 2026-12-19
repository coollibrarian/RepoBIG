<div align="center">

# RepoBIG

**Repositori Informasi Geospasial — Perpustakaan PKIG, Badan Informasi Geospasial (BIG)**

Aplikasi desktop katalogisasi dan manajemen repositori digital untuk perpustakaan PKIG BIG dengan penyimpanan berkas lokal (SQLite + filesystem), portal pengguna, studio label & PDF, penjelajah klasifikasi DDC, serta manajemen akun dan keamanan.

![Version](https://img.shields.io/badge/version-1.0.0-1E3A8A?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0F172A?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003B57?style=flat-square&logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/license-ISC-64748B?style=flat-square)

</div>

---

## Ringkasan

**RepoBIG** (Repositori Informasi Geospasial) adalah *workbench* desktop berbasis **Electron + React + TypeScript** yang dirancang khusus untuk operasional Perpustakaan Pusat Pengembangan Kompetensi Informasi Geospasial (PKIG) di Badan Informasi Geospasial (BIG).

Aplikasi ini menggabungkan katalogisasi lokal yang andal menggunakan **SQLite (`better-sqlite3`)** dan penyimpanan berkas digital di disk lokal (tanpa BLOB di database) dengan antarmuka institusional yang bersih dalam Bahasa Indonesia, serta dukungan autentikasi dan manajemen pengguna terintegrasi dengan **Supabase**.

---

## Fitur Utama

### Katalogisasi & Repositori Digital
- **4 Pilar Koleksi BIG**: Formulir katalog dinamis untuk:
  1. **Peta Kartografi** (*Cartographic Maps*)
  2. **Terbitan Berseri BIG** (*BIG Serial Publications*)
  3. **Karya Tulis / Tesis & Disertasi Staf**
  4. **E-Book Open Access**
- **Validasi Skema Ketat**: Validasi berbasis `zod` + `react-hook-form` dan metadata wilayah Indonesia.
- **Daftar Koleksi & Pencarian Instan**: Filter cepat lintas kolom, duplikasi entri katalog, serta pengelolaan lampiran digital lokal.
- **Built-in Viewer**: Pratinjau PDF dan gambar peta langsung di dalam aplikasi.

### Produktivitas Pustakawan
- **Label Studio**: Pembuatan nomor panggil (*call number*), kanvas editor label, pratinjau barcode **Code 39** dan **QR Code**, serta ekspor batch label ke PDF ukuran A4.
- **PDF Studio**: Utilitas pengolahan dokumen PDF lokal berbasis `pdf-lib` dan `pdfjs-dist` (gabung/pisah, kompresi, konversi, atur halaman, gambar & metadata).
- **DDC Explorer**: Penjelajah klasifikasi *Dewey Decimal Classification* (000–999) lengkap dengan referensi dokumen PDF lokal di folder `DDC/` dan modal pemilih DDC langsung dari formulir katalog.

### Keamanan, Pengguna & Portal
- **Portal Pengguna & Admin Mode**: Pemisahan tampilan antara pustakawan (Admin) dan pengguna baca-saja (*User Portal*).
- **Autentikasi & Manajemen Akun (Supabase)**: Halaman login, profil pengguna, manajemen user, dan penanganan permintaan reset kata sandi / OTP.
- **Keamanan Sesi & Audit**: Pemantauan sesi aktif (*Session Guard*), pencatatan log aktivitas (*Audit Log*), dan pengelolaan kredensial.

### Penyimpanan, Backup & Ekspor
- **Custom Storage Path**: Pengaturan direktori penyimpanan berkas digital lokal dengan pemantauan kapasitas disk di *Dashboard*.
- **1-Click Full Backup & Restore**: Kompresi seluruh database SQLite dan berkas digital ke `.zip` (`archiver`) serta pemulihan satu klik (`adm-zip`).
- **Ekspor Standar Terbuka**: Ekspor data katalog ke **Excel (`.xlsx`)** dan **CSV (`.csv`)**.
- **Pemeliharaan Sistem**: Diagnostik dan utilitas pemeliharaan repositori melalui halaman *System Maintenance*.

---

## Arsitektur & Teknologi

RepoBIG menerapkan pemisahan ketat antara **Electron Main Process**, **Preload Script (`contextBridge`)**, dan **Renderer Process**:

- Seluruh akses database (`better-sqlite3`) dan sistem berkas (`fs`, `path`) berjalan eksklusif di proses utama (`electron/`).
- Komunikasi IPC menggunakan amplop respons standar `IpcResponse<T>` yang diketik penuh di `src/types/ipc.ts`.
- Berkas biner (PDF/JPG/PNG) disimpan di disk lokal di bawah `storage_root_path`, sementara SQLite hanya menyimpan *relative path*.

| Lapisan | Teknologi |
| --- | --- |
| Desktop Runtime | Electron 45, `electron-builder` (Windows x64) |
| Frontend | React 19, TypeScript 6 (`strict: true`), Vite 8 |
| Styling & Ikon | Tailwind CSS 4, `clsx`, `tailwind-merge`, `lucide-react` |
| Database Lokal | SQLite via `better-sqlite3` |
| Backend Pengguna / Auth | Supabase (`@supabase/supabase-js` + Edge Functions) |
| Validasi & Form | `zod`, `react-hook-form`, `@hookform/resolvers` |
| PDF, Barcode & Ekspor | `jspdf`, `pdf-lib`, `pdfjs-dist`, `qrcode`, `xlsx` |
| Backup / Arsip | `archiver` (zip), `adm-zip` (unzip/restore) |
| Pengujian & Kualitas | Vitest, ESLint, Prettier |

---

## Struktur Proyek

```text
RepoBIG/
├── build/                      # Ikon aplikasi Windows (.ico, .png)
├── DDC/                        # Referensi PDF klasifikasi DDC 000–999
├── electron/
│   ├── main.ts                 # Lifecycle Electron, BrowserWindow, registrasi IPC
│   ├── preload.ts              # Safe contextBridge API (window.repoig)
│   ├── db/                     # Koneksi SQLite & query terparameterisasi
│   └── services/               # storage, backup, export, audit, credential,
│                               # collection, maintenance, sessionGuard
├── src/
│   ├── assets/branding/        # Aset logo institusional BIG / PKIG
│   ├── components/             # UI, layout, forms, labels, pdf, viewer, portal, auth, charts
│   ├── contexts/               # AuthContext
│   ├── data/                   # Data DDC lokal (ddcData.json)
│   ├── lib/                    # Konfigurasi Supabase client
│   ├── pages/                  # Dashboard, CatalogList, CatalogForm, LabelStudio,
│   │                           # PdfStudio, DdcExplorer, UserPortal, Settings, dll.
│   ├── schemas/                # Skema validasi Zod
│   ├── services/               # authService, regionService
│   ├── types/                  # Tipe TypeScript & kontrak IPC
│   └── utils/                  # Helper (Code 39, PDF engine/ranges, analytics, dll.)
├── supabase/
│   ├── schema.sql              # Skema database Supabase
│   └── functions/              # Edge Functions (admin-delete-user, admin-reset-password)
├── eslint.config.mjs
├── package.json
└── README.md
```

---

## Memulai (Development)

### Prasyarat
- **Node.js** (disarankan versi LTS) & **npm**
- **Windows 10/11 (64-bit)** untuk build dan packaging target desktop
- Proyek **Supabase** (opsional/diperlukan untuk fitur autentikasi & manajemen pengguna daring)

### 1. Instalasi Dependensi

```bash
npm install
```

### 2. Konfigurasi Environment

Buat berkas `.env` di root proyek (mengacu pada `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Catatan keamanan:** Jangan pernah meng-commit berkas `.env` ke Git. Berkas tersebut sudah terdaftar di `.gitignore`.

### 3. Setup Supabase (Opsional untuk Auth & Manajemen User)

1. Jalankan skrip SQL di `supabase/schema.sql` pada proyek Supabase Anda.
2. Deploy Edge Functions yang berada di `supabase/functions/` (`admin-delete-user` dan `admin-reset-password`) sesuai konfigurasi proyek Anda.

### 4. Jalankan Mode Pengembangan

```bash
npm run dev
```

Perintah ini menjalankan Vite dev server dan proses Electron secara bersamaan.

---

## Perintah Tersedia

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Menjalankan renderer Vite + Electron main dalam mode dev |
| `npm run build` | Type-check (`tsc`) + build renderer & proses Electron |
| `npm run test` | Menjalankan unit test dengan Vitest |
| `npm run lint` | Pemeriksaan kode dengan ESLint |
| `npm run format` | Format kode dengan Prettier |
| `npm run rebuild:native` | Rebuild modul native `better-sqlite3` untuk Electron |
| `npm run dist:portable` | Build paket portabel `.zip` (Windows x64) |
| `npm run dist:portable:exe` | Build executable portabel `.exe` (Windows x64) |
| `npm run dist:exe` | Build installer NSIS `.exe` (Windows x64) |

---

## Keamanan & Konvensi

- `contextIsolation` aktif dan `nodeIntegration` dinonaktifkan di `BrowserWindow`.
- Seluruh query SQLite menggunakan *parameterized queries* untuk mencegah SQL injection.
- Berkas lokal tidak pernah disimpan sebagai BLOB di dalam SQLite.
- Standar antarmuka pengguna menggunakan Bahasa Indonesia dengan palet warna institusional terang (`#F8FAFC`, `#FFFFFF`, `#0F172A`, aksen utama `#1E3A8A`).

---

## Lisensi

Proyek ini menggunakan lisensi **ISC**. Dikembangkan untuk kebutuhan internal Perpustakaan PKIG — Badan Informasi Geospasial (BIG).
