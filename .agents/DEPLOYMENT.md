# DEPLOYMENT — RepoIG v1.0

> Panduan *packaging*, distribusi, instalasi di PC Perpustakaan PKIG BIG, serta prosedur migrasi data antar komputer.

> **Version:** v1.0.0
> **Last Updated:** 2026-12-17

---

## 1. Distribution Architecture

Karena RepoIG bersifat *offline-first / local PC only*, distribusi tidak menggunakan server *cloud*, melainkan paket aplikasi Windows yang dihasilkan oleh `electron-builder`:
- **Versi Portabel (`.zip` / `portable .exe`) — Rekomendasi Utama:** Langsung dapat diekstrak dan dijalankan tanpa memerlukan hak akses *Administrator* Windows (aman jika PC kantor dikunci oleh kebijakan Divisi TI).
- **Versi Installer (`.exe` NSIS):** Memasang aplikasi lengkap dengan *shortcut* Desktop dan Start Menu (jika PC memiliki izin instalasi standar).

---

## 2. Build Prerequisites & Commands

- **Prerequisites:** Node.js LTS (v20+), `npm`, dan Windows 10/11 (64-bit) untuk *build* modul native `better-sqlite3`.
- **Perintah Build:**
```bash
# 1. Pastikan seluruh test & type-check lulus
npm run test
npm run build

# 2. Hasilkan paket Portabel (tanpa perlu izin Admin saat pasang)
npm run dist:portable

# 3. Hasilkan Installer Windows (.exe)
npm run dist:exe
```
Hasil paket akan tersimpan di folder `release/`.

---

## 3. Prosedur Pemasangan di PC PKIG BIG

1. Salin file paket portabel `RepoIG-v1.0.0-portable.zip` dari *flashdisk* ke folder kerja di PC perpustakaan (misal `D:\Aplikasi\RepoIG\`).
2. Ekstrak file `.zip` lalu jalankan `RepoIG.exe`.
3. Pada pemakaian pertama, buka menu **Pengaturan → Lokasi Penyimpanan** dan arahkan ke folder khusus di **Drive D:** (misal `D:\RepoIG_Koleksi\`) atau **Harddisk Eksternal** perpustakaan.
4. Uji input 1 data contoh dan uji cetak 1 label PDF untuk memastikan seluruh fungsi berjalan normal.

---

## 4. Prosedur Migrasi ke Komputer Baru

1. Di **Komputer Lama**, buka **Pengaturan → Backup Data Keseluruhan**, klik **Buat Full Backup (.zip)**.
2. Salin file `RepoIG_Backup_YYYYMMDD.zip` ke *flashdisk* atau *harddisk* eksternal.
3. Di **Komputer Baru**, pasang/ekstrak **RepoIG**, atur lokasi penyimpanan di Drive D:, lalu buka **Pengaturan → Restore Data** dan pilih file `.zip` backup tersebut.
4. Aplikasi akan memuat ulang otomatis dengan seluruh metadata dan berkas digital utuh seperti semula.

---

## 5. Rollback & Pemulihan Darurat

- Jika pembaruan versi aplikasi menimbulkan kendala, tutup aplikasi dan jalankan kembali folder versi sebelumnya.
- Data katalog (`repoig.db`) dan folder berkas digital tidak terhapus saat aplikasi diganti karena disimpan terpisah dari folder program.
- Selalu lakukan **Full Backup (.zip)** minimal 1 kali seminggu ke media penyimpanan terpisah (flashdisk / HDD eksternal / Google Drive kantor).
