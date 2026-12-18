# DESIGN — RepoIG v1.0

> Panduan sistem desain UI/UX (*Design System*) untuk menjaga tampilan **RepoIG** tetap bersih, formal, ramah mata, dan bebas dari gaya visual generik (*AI-slop*).

> **Version:** v1.0.0
> **Last Updated:** 2026-12-17

---

## 1. Design Philosophy

**Clean Institutional Light Mode** — Mengutamakan keterbacaan data bibliografi dan geospasial dalam penggunaan kerja harian (8 jam di kantor). Tampilan tenang, terstruktur, kontras jelas, tanpa gradasi mencolok, tanpa *glassmorphism*, dan tanpa animasi dekoratif yang memperlambat PC kantor.

---

## 2. Color System

- **Brand / Primary Colors:**
  - Primary Navy (Institusional BIG): `#1E3A8A` (Hover: `#1E40AF`)
  - Primary Soft (Active Nav / Highlight): `#EFF6FF` (Teks: `#1E3A8A`)
  - Secondary Slate: `#475569`
- **Backgrounds & Surfaces (Light Mode):**
  - App Canvas Background: `#F8FAFC` (Off-white lembut, tidak menyilaukan)
  - Card / Panel Surface: `#FFFFFF`
  - Border / Divider: `#E2E8F0`
  - Input Background: `#FFFFFF` (Focus ring: `#1E3A8A`)
- **Text Hierarchy:**
  - Primary Text: `#0F172A`
  - Secondary / Muted Text: `#64748B`
- **Semantic Colors (Khusus Status & Monitor Penyimpanan):**
  - Success (Aman < 65%): `#15803D` (Bg: `#F0FDF4`)
  - Warning (Perhatian 65%–80%): `#B45309` (Bg: `#FFFBEB`)
  - Destructive / Critical (Penuh > 80% & Hapus): `#B91C1C` (Bg: `#FEF2F2`)
- **Badge Warna 4 Pilar Koleksi (Lembut/Muted):**
  - `PETA`: Biru Muda (`#DBEAFE` / `#1E40AF`)
  - `SERI_BIG`: Hijau Zamrud (`#D1FAE5` / `#065F46`)
  - `KARYA_STAF`: Ungu Lembut (`#EDE9FE` / `#5B21B6`)
  - `EBOOK_OA`: Amber Lembut (`#FEF3C7` / `#92400E`)

---

## 3. Typography

- **Primary Font:** `Inter` (atau fallback sistem `Segoe UI, system-ui, sans-serif` agar 100% *offline* tanpa bergantung Google Fonts).
- **Monospace Font:** `JetBrains Mono` / `Consolas` (khusus untuk Nomor Panggil, NLP, Skala, Koordinat, dan Path Folder).

| Level | Ukuran | Ketebalan | Penggunaan |
| :--- | :--- | :--- | :--- |
| H1 (Page Title) | `24px` (`text-2xl`) | `600` (Semibold) | Judul halaman utama |
| H2 (Section) | `18px` (`text-lg`) | `600` (Semibold) | Judul panel/kartu & grup form |
| Body | `14px` (`text-sm`) | `400` (Regular) | Isi tabel, input form, deskripsi |
| Label / Caption | `12px` (`text-xs`) | `500` (Medium) | Label input, badge, metadata kecil |

---

## 4. Layout System

- **Target Resolusi Utama:** Desktop Windows (`1280x720` hingga `1920x1080`).
- **Struktur Halaman:**
  - **Sidebar Kiri (Fixed `240px`):** Logo teks minimalis **RepoIG** + subjudul *PKIG BIG*, 5 menu utama (*Dashboard, Katalog Koleksi, Tambah Koleksi, Label Studio, Pengaturan*), dan indikator Mode (*Admin* vs *Mode Baca*) di bagian bawah.
  - **Topbar (`56px`):** Judul halaman aktif, kotak pencarian cepat, dan tombol *toggle* **Mode Baca (*Read-Only*)**.
  - **Main Content Area:** Padding lega (`24px`), maks lebar form `960px` dengan tata letak 2 kolom yang sejajar rapi.

---

## 5. Component Design Standards

- **Buttons:** Sudut `rounded-md` (`6px`), tinggi konsisten `36px` (`h-9`), ikon `16px` (`lucide-react`) di kiri teks.
- **Cards:** Latar `#FFFFFF`, border `1px solid #E2E8F0`, sudut `rounded-lg`, tanpa bayangan tebal (cukup `shadow-xs` tipis).
- **Forms:** Label jelas di atas input, tanda `*` merah untuk kolom wajib, *placeholder* contoh nyata (misal `1:25.000`, `1209-143`, `SRGI 2013 / WGS 84`), pesan error validasi tampil langsung di bawah kolom terkait.
- **Tables:** Header berlatar `#F1F5F9` dengan teks uppercase `12px`, *zebra striping* sangat tipis pada hover (`hover:bg-slate-50`), aksi cepat berupa ikon jelas (*Lihat, Edit, Duplikat, Hapus*).
- **Storage Monitor Widget:** Menampilkan progress bar horizontal terukur, rincian teks (DB vs Berkas Digital vs Sisa Drive), dan banner peringatan otomatis jika penggunaan *drive* > 80%.

---

## 6. Animation & Interactions

- Transisi mikro cepat dan fungsional (`150ms ease-out`) untuk hover tombol dan buka/tutup modal.
- Gunakan *loading state* yang jelas (tombol *disabled* + teks *"Menyimpan..."* / *"Membuat Backup..."*) pada semua operasi file dan backup `.zip`.
