# SECURITY — RepoIG v1.0

> Standar keamanan untuk aplikasi desktop *offline-first* berbasis Electron agar aman dari ancaman lokal, kerusakan data, dan celah konfigurasi.

> **Version:** v1.0.0
> **Last Updated:** 2026-12-17

---

## 1. Security Architecture

**Isolated Local-First Defense:**
- Tidak membuka *listening port* jaringan ke internet publik (menutup 100% vektor serangan peretasan web/judol dari luar).
- Memisahkan total *Renderer Process* (UI React) dari akses sistem operasi (*Main Process*) melalui Electron `contextIsolation`.

---

## 2. Electron Process Hardening

Konfigurasi wajib pada setiap `BrowserWindow`:
```ts
webPreferences: {
  preload: path.join(__dirname, 'preload.js'),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
}
```
- Jangan pernah mengekspos `ipcRenderer` mentah ke `window`; hanya ekspos fungsi spesifik per fitur melalui `contextBridge`.
- Blokir navigasi eksternal tidak terduga; tautan URL (`external_url` pada E-Book OA) hanya dibuka menggunakan `shell.openExternal()` setelah divalidasi berawalan `http://` atau `https://`.

---

## 3. Mode Baca (*Read-Only*) & Integritas Operasional

- **Admin Mode:** Mode default untuk pustakawan PKIG.
- **Mode Baca (*Read-Only*):** Mengunci antarmuka agar pengunjung yang memakai PC perpustakaan tidak dapat mengubah, menghapus data, atau mengubah lokasi penyimpanan. *(Opsional: dapat ditambahkan PIN 4 digit lokal sederhana di `app_settings` untuk keluar dari Mode Baca).*

---

## 4. Input & File Validation

- **Validasi Metadata:** Validasi ganda menggunakan skema **Zod** di sisi UI (`src/schemas/`) dan pengecekan ulang di sisi Main Process sebelum masuk SQLite.
- **Pencegahan SQL Injection:** Seluruh query di `electron/db/queries.ts` wajib menggunakan *prepared statements* (`better-sqlite3`).
- **Keamanan Berkas Lokal (*Anti Path-Traversal*):**
  - Batasi ekstensi file unggahan hanya pada daftar putih: `.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`.
  - Sanitasi nama file (hapus karakter `..`, `/`, `\`, dan karakter ilegal Windows) sebelum menyalin ke `storage_root_path`.
  - Saat membaca file untuk *Built-in Viewer*, verifikasi bahwa `path.resolve(storageRoot, relativePath)` tetap berada di dalam `storageRoot`.

---

## 5. Data Safety & Backup Integrity

- **WAL Mode & Safe Copy:** Gunakan metode backup bawaan SQLite (`db.backup()`) sebelum memasukkan `repoig.db` ke dalam arsip `.zip` agar file database tidak korup saat di-*backup* selagi aplikasi terbuka.
- **Validasi Restore:** Sebelum menimpa database aktif saat *Restore*, verifikasi struktur file `.zip` mengandung `repoig.db` yang valid dan buat cadangan sementara otomatis (*pre-restore snapshot*) untuk mencegah kehilangan data jika proses gagal di tengah jalan.
