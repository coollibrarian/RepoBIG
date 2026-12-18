# TASK INSTRUCTION — RepoIG v1.0

> Panduan implementasi langkah demi langkah (*checklist*) untuk dikerjakan secara bertahap di **Antigravity IDE**. Kerjakan satu fase sampai benar-benar berjalan tanpa error, lalu lakukan `git commit` sebelum lanjut ke fase berikutnya.

> **Purpose:** Step-by-step implementation guide for RepoIG v1.0 (MVP).
> **Last Updated:** 2026-12-17

---

## 0. Prerequisite Reading

**WAJIB BACA sebelum menulis kode:**
1. `AGENTS.md` (Aturan koding, stack, IPC, dan larangan)
2. `docs/ARCHITECTURE.md` (Struktur folder & skema SQLite)
3. `docs/DESIGN.md` (Panduan Clean Institutional Light Mode)
4. `docs/PRD.md` (Detail fitur 4 pilar koleksi)

---

## Phase 1: Pondasi, Layout & Pengaturan Penyimpanan

- [ ] **Task 1.1:** Inisialisasi proyek Electron + Vite + React (TypeScript strict) + Tailwind CSS + `lucide-react` menggunakan `npm`.
- [ ] **Task 1.2:** Konfigurasi `electron/main.ts` dan `electron/preload.ts` dengan `contextIsolation: true` dan `nodeIntegration: false`.
- [ ] **Task 1.3:** Setup `better-sqlite3` di `electron/db/database.ts` dengan inisialisasi otomatis tabel `collections` dan `app_settings` (serta nilai default `storage_root_path`).
- [ ] **Task 1.4:** Bangun Layout Utama (`Sidebar` + `Topbar`) sesuai `docs/DESIGN.md` dengan 5 menu navigasi (Dashboard, Katalog Koleksi, Tambah Koleksi, Label Studio, Pengaturan).
- [ ] **Task 1.5:** Bangun `storageService.ts` dan halaman **Pengaturan Lokasi Penyimpanan** (tombol pilih folder Windows via `dialog.showOpenDialog`, simpan path ke `app_settings`).
- [ ] **Task 1.6:** Bangun **Widget Monitor Penyimpanan** di halaman `Dashboard.tsx` (tampilkan total koleksi per pilar, ukuran `repoig.db`, total ukuran berkas digital, sisa kapasitas *drive* Windows, serta indikator peringatan > 80%).
- [ ] **Checkpoint:** Tes jalankan `npm run dev`, ubah folder penyimpanan ke Drive D:/folder tes, pastikan statistik penyimpanan tampil akurat → `git commit -m "feat: phase 1 foundation and storage monitor"`.

---

## Phase 2: Form Katalogisasi Dinamis (4 Pilar Koleksi)

- [ ] **Task 2.1:** Buat tipe TypeScript (`src/types/collection.ts`) dan skema validasi Zod (`src/schemas/collectionSchema.ts`) untuk 4 pilar (`PETA`, `SERI_BIG`, `KARYA_STAF`, `EBOOK_OA`).
- [ ] **Task 2.2:** Bangun `CatalogForm.tsx` dengan *dropdown* Jenis Koleksi yang otomatis mengganti sub-komponen ruas khusus.
- [ ] **Task 2.3:** Tambahkan *Auto-fill* standar RDA untuk jenis `PETA` (`cartographic image`, `unmediated`, `sheet`) dan *placeholder* contoh pengisian (Skala, Proyeksi, Datum SRGI 2013/WGS 84, NLP).
- [ ] **Task 2.4:** Implementasikan IPC `collections:create` & `collections:update` di `queries.ts` dan sambungkan dengan form.
- [ ] **Task 2.5:** Tambahkan fitur **Duplikat Entri** (membuka form terisi data entri lama dengan judul/NLP siap diubah untuk mempercepat katalogisasi peta seri).
- [ ] **Checkpoint:** Tes tambah, edit, dan duplikat 1 data dari masing-masing 4 pilar koleksi → `git commit -m "feat: phase 2 dynamic 4-pillar catalog form"`.

---

## Phase 3: Daftar Koleksi, File Manager, Mode Baca & *Built-in Viewer*

- [ ] **Task 3.1:** Implementasikan unggah berkas lokal (`PDF`, `JPG`, `PNG`, `WebP`) pada form; salin otomatis file ke `<storage_root_path>/<TYPE>/<YEAR>/<sanitized_filename>` dan simpan hanya path relatif + ukuran byte ke SQLite.
- [ ] **Task 3.2:** Tambahkan opsi *Mode Simpan* khusus `EBOOK_OA` (`Salinan PDF Lokal` atau `Link-Only` URL).
- [ ] **Task 3.3:** Bangun `CatalogList.tsx` dengan pencarian instan (Judul, NLP, Penulis/Penerbit, Wilayah) dan filter (Jenis Koleksi, Skala, Tahun Terbit).
- [ ] **Task 3.4:** Bangun modal **Built-in Viewer** (`src/components/viewer/`) untuk membaca PDF dan melihat/zoom gambar peta langsung di dalam aplikasi.
- [ ] **Task 3.5:** Implementasikan tombol **Mode Baca (*Read-Only*)** di Topbar/Sidebar yang menyembunyikan tombol Tambah, Edit, Duplikat, Hapus, dan menu Pengaturan.
- [ ] **Checkpoint:** Tes unggah PDF & gambar peta, cari via filter, buka di viewer, lalu uji Mode Baca → `git commit -m "feat: phase 3 catalog list, file manager, and built-in viewer"`.

---

## Phase 4: Generator Nomor Panggil & Label Studio

- [ ] **Task 4.1:** Buat fungsi utilitas `src/utils/callNumber.ts` untuk membantu menyusun Nomor Panggil otomatis (mendukung format DDC + 3 huruf tajuk/wilayah + 1 huruf judul, dengan melewati kata sandang awal *a, an, the*).
- [ ] **Task 4.2:** Integrasikan tombol **"Buat Nomor Panggil"** di `CatalogForm.tsx`.
- [ ] **Task 4.3:** Bangun halaman `LabelStudio.tsx`: daftar koleksi dengan *checkbox* pilih massal, *preview* kotak label (Nomor Panggil, Kode/NLP, QR Code), dan tombol **Ekspor PDF (A4)** menggunakan `jspdf` + `qrcode`.
- [ ] **Checkpoint:** Pilih 4–8 koleksi dan ekspor ke PDF A4, verifikasi kerapian tata letak dan QR Code → `git commit -m "feat: phase 4 call number generator and A4 label studio"`.

---

## Phase 5: *Full Backup/Restore* & Ekspor Terbuka

- [ ] **Task 5.1:** Bangun `backupService.ts` dengan `archiver` untuk **Full Backup 1-Klik** (menyalin aman `repoig.db` + seluruh folder `storage_root_path` ke file `RepoIG_Backup_YYYYMMDD_HHmm.zip`, lalu perbarui `last_backup_date`).
- [ ] **Task 5.2:** Implementasikan fitur **Restore 1-Klik** dengan `adm-zip` (validasi isi zip memiliki `repoig.db`, tampilkan dialog konfirmasi sebelum menimpa data, lalu muat ulang aplikasi).
- [ ] **Task 5.3:** Bangun `exportService.ts` untuk mengekspor seluruh tabel metadata (termasuk kolom `extra_metadata` yang diratakan) ke **Excel (`.xlsx`)** dan **CSV (`.csv`)**.
- [ ] **Task 5.4:** Sambungkan seluruh kontrol di atas ke halaman `Settings.tsx` dengan indikator progres yang jelas.
- [ ] **Checkpoint:** Uji Full Backup → hapus 1 data tes → jalankan Restore → pastikan data & berkas kembali 100% utuh → `git commit -m "feat: phase 5 full backup, restore, and open export"`.

---

## Phase 6: Testing, Polish & Windows Packaging

- [ ] **Task 6.1:** Tulis unit test (`Vitest`) untuk generator Nomor Panggil, validasi skema Zod 4 pilar, dan utilitas sanitasi nama file.
- [ ] **Task 6.2:** Lakukan *audit* UI (pastikan tidak ada teks terpotong, semua pesan error dalam Bahasa Indonesia yang sopan, dan tidak ada console error).
- [ ] **Task 6.3:** Konfigurasi `electron-builder` di `package.json` untuk target Windows **Portable (`.zip`)** dan **NSIS Installer (`.exe`)**.
- [ ] **Task 6.4:** Jalankan `npm run dist:portable` dan uji jalankan aplikasi hasil *build* di folder terpisah.
- [ ] **Checkpoint:** `git commit -m "chore: phase 6 tests and windows packaging"`.
