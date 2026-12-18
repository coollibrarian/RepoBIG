# ARCHITECTURE — RepoIG v1.0

> Dokumen ini menjelaskan bagaimana sistem **RepoIG** dibangun secara teknis dengan pendekatan *offline-first* di atas Electron dan SQLite.

> **Version:** v1.0.0
> **Last Updated:** 2026-12-17

---

## 1. System Overview

RepoIG menggunakan arsitektur **Local Monolithic Desktop (Electron Main + Preload + React Renderer)**. Seluruh data metadata tersimpan di satu berkas SQLite (`repoig.db`), sementara berkas digital (PDF/JPG/PNG/WebP) disimpan sebagai file biasa di folder penyimpanan lokal yang dipilih pengguna (*Separated Storage Pattern*).

```text
+---------------------------------------------------------------+
|                Renderer Process (React + Vite)                |
|  Dashboard | CatalogList | CatalogForm | LabelStudio | Settings|
+-------------------------------+-------------------------------+
                                | window.repoig.* (IPC Bridge)
+-------------------------------v-------------------------------+
|               Preload Script (contextBridge)                  |
+-------------------------------+-------------------------------+
                                | ipcMain.handle(...)
+-------------------------------v-------------------------------+
|                   Main Process (Node.js)                      |
|  +------------------+  +------------------+  +--------------+ |
|  | SQLite Service   |  | Storage Service  |  | Backup/Export| |
|  | (better-sqlite3) |  | (fs, disk check) |  | (zip, xlsx)  | |
|  +--------+---------+  +--------+---------+  +------+-------+ |
+-----------|---------------------|-------------------|---------+
            v                     v                   v
     [ repoig.db ]      [ <storage_root_path>/ ]   [ Backup.zip ]
                        ├── PETA/YYYY/
                        ├── SERI_BIG/YYYY/
                        ├── KARYA_STAF/YYYY/
                        └── EBOOK_OA/YYYY/
```

---

## 2. Architecture Layers

- **Presentation Layer (`src/`):** React + TypeScript + Tailwind CSS. Bertanggung jawab atas tampilan UI, validasi form (Zod), rendering *preview* PDF/gambar, dan pembuatan PDF label A4. Tidak memiliki akses langsung ke Node.js/filesystem.
- **Bridge Layer (`electron/preload.ts`):** Mengekspos API IPC yang terbatas dan terketik ketat melalui `contextBridge.exposeInMainWorld('repoig', ...)`.
- **Application & System Layer (`electron/services/`):** Menangani operasi sistem operasi Windows (dialog pilih folder, penyalinan file yang aman, pengecekan kapasitas disk, kompresi `.zip` backup/restore, dan ekspor Excel/CSV).
- **Data Access Layer (`electron/db/`):** `better-sqlite3` dalam mode sinkron berkecepatan tinggi dengan WAL (*Write-Ahead Logging*) aktif untuk menjaga integritas data.

---

## 3. Directory Structure

```text
repo-ig/
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN.md
│   ├── TASK_INSTRUCTION.md
│   ├── SECURITY.md
│   ├── DEPLOYMENT.md
│   └── TESTING.md
├── electron/
│   ├── main.ts
│   ├── preload.ts
│   ├── db/
│   │   ├── database.ts
│   │   └── queries.ts
│   └── services/
│       ├── storageService.ts
│       ├── backupService.ts
│       └── exportService.ts
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── forms/
│   │   ├── viewer/
│   │   └── labels/
│   ├── pages/
│   ├── schemas/
│   ├── types/
│   └── utils/
└── package.json
```

---

## 4. Database Schema (SQLite)

Menggunakan 2 tabel inti di v1.0 agar sederhana, cepat, dan mudah dikembangkan di v2.0 (tinggal tambah tabel `members` dan `circulations` tanpa mengubah tabel `collections`).

### Tabel `collections`
```sql
CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collection_type TEXT NOT NULL CHECK (collection_type IN ('PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA')),
  title TEXT NOT NULL,
  author_or_creator TEXT,
  publisher TEXT,
  publish_year INTEGER,
  call_number TEXT,
  ddc_code TEXT,
  subject_or_region TEXT,
  physical_desc TEXT,
  rda_content_type TEXT,
  rda_media_type TEXT,
  rda_carrier_type TEXT,
  file_path TEXT,                 -- Path relatif, misal: PETA/2026/NLP-1209-143.pdf
  file_size_bytes INTEGER DEFAULT 0,
  external_url TEXT,              -- Khusus EBOOK_OA mode Link-Only
  extra_metadata TEXT DEFAULT '{}', -- JSON sesuai pilar koleksi
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_collections_type ON collections(collection_type);
CREATE INDEX IF NOT EXISTS idx_collections_title ON collections(title);
CREATE INDEX IF NOT EXISTS idx_collections_year ON collections(publish_year);
```

### Struktur JSON `extra_metadata` per Pilar
- **`PETA`**: `{ "skala": "1:25.000", "proyeksi": "UTM", "datum": "SRGI 2013 / WGS 84", "koordinat": "...", "nlp": "1209-143", "tahun_survei": "2024" }`
- **`SERI_BIG`**: `{ "nama_seri": "...", "volume_edisi": "Vol. 3 No. 1", "issn": "...", "unit_penerbit": "PKIG" }`
- **`KARYA_STAF`**: `{ "jenjang": "S2", "universitas": "...", "unit_kerja_staf": "PKIG" }`
- **`EBOOK_OA`**: `{ "status_akses": "Open Access", "mode_simpan": "lokal" | "link_only" }`

### Tabel `app_settings`
```sql
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- Key default:
-- 'storage_root_path' -> path folder berkas digital (default: userData/RepoIG_Files)
-- 'last_backup_date'  -> timestamp ISO backup terakhir
```

---

## 5. IPC API Design

Format kembalian standar seluruh IPC handler:
```ts
{ success: boolean, data: T | null, message: string }
```

| Channel IPC | Deskripsi |
| :--- | :--- |
| `collections:list` | Ambil daftar koleksi dengan parameter pencarian & filter |
| `collections:getById` | Ambil detail 1 koleksi lengkap |
| `collections:create` | Simpan entri baru + salin file lampiran ke `storage_root_path` |
| `collections:update` | Perbarui entri + ganti/hapus file lampiran jika berubah |
| `collections:delete` | Hapus entri DB + bersihkan file fisik terkait |
| `storage:getStats` | Hitung ukuran `repoig.db`, total ukuran berkas per pilar, & sisa kapasitas *drive* Windows |
| `storage:selectFolder` | Buka dialog Windows untuk memilih lokasi penyimpanan baru (Drive D:/HDD Eksternal) |
| `storage:openFile` | Baca file lokal aman untuk ditampilkan di *Built-in Viewer* |
| `backup:createFull` | Kemas `repoig.db` + folder berkas digital menjadi 1 file `.zip` |
| `backup:restoreFull` | Ekstrak paket `.zip` backup dan pulihkan DB + berkas digital |
| `export:data` | Ekspor metadata ke `.xlsx` atau `.csv` |

---

## 6. Key Design Decisions

- **SQLite (`better-sqlite3`) vs. Server DB (MySQL/PostgreSQL):** SQLite hanya berupa 1 berkas lokal, tidak butuh instalasi XAMPP/service Windows, nol konfigurasi bagi pustakawan, dan sangat mudah di-*backup*.
- **File Path Relatif vs. BLOB:** Menyimpan PDF/peta di folder Windows biasa menjaga ukuran `repoig.db` tetap kecil (< 20 MB), sehingga pencarian tetap instan dan berkas tetap bisa dibuka manual jika suatu saat aplikasi tidak dipakai.
- **JSON `extra_metadata`:** Menghindari ledakan jumlah tabel *join* untuk 4 jenis koleksi sambil tetap menjaga skema rapi dan mudah divalidasi oleh Zod.

---

## 7. Constraints & Rules

1. **Dilarang menyimpan file biner ke SQLite** — Hanya simpan `file_path` relatif dan `file_size_bytes`.
2. **Dilarang *hardcode* path `C:\`** — Semua operasi berkas wajib mengacu ke `storage_root_path` di `app_settings`.
3. **Kesiapan Migrasi PC** — Karena `file_path` disimpan relatif terhadap `storage_root_path`, memindahkan folder koleksi ke komputer lain dengan *drive* berbeda tidak akan merusak tautan file.
