# PRD — RepoIG (Repositori Informasi Geospasial)

> Dokumen ini mendefinisikan **apa** yang dibangun, **untuk siapa**, dan batasan rilis **v1.0 (MVP)** serta *roadmap* **v2.0**.

> **Version:** v1.0.0-dev
> **Last Updated:** 2026-12-17
> **Status:** Draft (Menunggu Persetujuan Mentor PKIG BIG)
> **Author:** Peserta Magang – Pustakawan Terampil, PKIG BIG

---

## 1. Executive Summary

**RepoIG** (*Repositori Informasi Geospasial*) adalah aplikasi *desktop* berbasis lokal (*offline-first / local PC only*) untuk katalogisasi, pengelolaan berkas digital, pencetakan label, dan pencadangan data koleksi internal Perpustakaan Pusat Pengembangan Kompetensi Informasi Geospasial (PKIG) – Badan Informasi Geospasial (BIG).

- **Vision Statement:** Mewujudkan repositori koleksi internal dan kartografi BIG yang mandiri, aman dari peretasan web publik, terstandar secara bibliografi dan geospasial, serta mudah dirawat oleh pustakawan PKIG tanpa ketergantungan pada server SLiMS publik.
- **Business Objectives:**

| Tujuan | Metrik Keberhasilan |
| :--- | :--- |
| Memulai katalogisasi koleksi peta BIG yang sebelumnya belum tersedia | 100% ruas inti RDA/MARC 21 (Tag 255) & SNI ISO 19115 tersedia di form input |
| Menghimpun 4 pilar koleksi internal BIG dalam satu wadah | Pustakawan mampu menginput, mencari, dan membuka file PDF/peta dalam < 3 detik |
| Menghilangkan risiko peretasan web (judol) & hambatan Super Admin TI | Aplikasi berjalan 100% lokal di PC perpustakaan tanpa eksposur internet publik |
| Mencegah kepenuhan disk & kehilangan data | Tersedia pengaturan lokasi penyimpanan (Drive D:/HDD Eksternal), monitor kapasitas, dan *Full Backup/Restore* 1-klik |

---

## 2. Target Users & Personas

- **Pustakawan PKIG (Admin Mode):** Mengelola inventarisasi, katalogisasi dinamis 4 pilar koleksi, unggah berkas digital, cetak label/QR, ekspor laporan Excel/CSV, mengatur lokasi folder penyimpanan, dan melakukan *backup* rutin.
- **Pegawai Internal BIG & Peserta Pelatihan PKIG (Read-Only Mode):** Mencari koleksi dan membaca *preview* PDF/peta langsung di PC perpustakaan (saat aplikasi diaktifkan dalam Mode Baca / *Read-Only* agar data tidak terhapus atau berubah tidak sengaja).

---

## 3. Feature Specifications (v1.0 MVP)

### 3.1 Katalogisasi Dinamis 4 Pilar Koleksi
- **Deskripsi:** Satu form input terpadu dengan pilihan *Jenis Koleksi* yang otomatis menyesuaikan ruas metadata khusus.
  1. **Peta / Kartografi (`PETA`):** Skala, Proyeksi, Datum (`SRGI 2013` / `WGS 84`), Koordinat (*Bounding Box*), Nomor Lembar Peta (NLP), Tahun Survei/Pemotretan, serta *Auto-fill* standar RDA (`cartographic image`, `unmediated`, `sheet`).
  2. **Terbitan Seri BIG (`SERI_BIG`):** Nama Seri, Volume/Nomor Edisi, ISSN, Unit Penerbit di BIG.
  3. **Karya Ilmiah Staf (`KARYA_STAF`):** Jenjang (`S1`/`S2`/`S3`), Nama Universitas, Unit Kerja Staf di BIG.
  4. **E-Book Open Access (`EBOOK_OA`):** Tautan Sumber Web BIG (URL), Status Akses (`Open Access`), pilihan mode simpan (`Salinan PDF Lokal` atau `Link-Only`).
- **User Stories:**

| ID | User Story | Priority |
| :--- | :--- | :--- |
| US-01 | Sebagai pustakawan, saya ingin memilih jenis koleksi agar kolom metadata yang tampil hanya yang relevan. | P0 |
| US-02 | Sebagai pustakawan, saya ingin menduplikat entri peta seri agar tidak perlu mengetik ulang metadata yang sama (tinggal ganti NLP & judul lembar). | P0 |
| US-03 | Sebagai pustakawan, saya ingin sistem memvalidasi kolom wajib sebelum data disimpan agar kualitas katalog seragam. | P0 |

### 3.2 Manajemen Berkas Digital & *Built-in Viewer*
- **Deskripsi:** Unggah berkas `PDF`, `JPG`, `PNG`, atau `WebP` yang otomatis disalin ke subfolder terstruktur di lokasi penyimpanan yang dipilih. Dilengkapi penampil dokumen bawaan untuk membuka PDF dan *zoom* gambar peta langsung di aplikasi.
- **User Stories:**

| ID | User Story | Priority |
| :--- | :--- | :--- |
| US-04 | Sebagai pustakawan, saya ingin file PDF/peta yang diunggah otomatis rapi penamaan dan foldernya. | P0 |
| US-05 | Sebagai pengunjung (Mode Baca), saya ingin langsung membaca PDF atau melihat *preview* peta di layar tanpa mencari file manual di Windows Explorer. | P0 |

### 3.3 Pencarian Instan, Filter & Mode Baca (*Read-Only*)
- **Deskripsi:** Pencarian teks cepat (Judul, NLP, Penulis/Penerbit, Wilayah/Subjek) serta filter berdasarkan Jenis Koleksi, Skala (untuk peta), dan Tahun Terbit. Tersedia saklar **Mode Baca (*Read-Only*)** yang menyembunyikan tombol Tambah/Edit/Hapus/Pengaturan.
- **User Stories:**

| ID | User Story | Priority |
| :--- | :--- | :--- |
| US-06 | Sebagai pengguna, saya ingin mencari peta berdasarkan NLP atau wilayah dan langsung menemukan lokasinya. | P0 |
| US-07 | Sebagai pustakawan, saya ingin mengaktifkan Mode Baca saat PC dipakai pengunjung agar data aman dari perubahan tak sengaja. | P1 |

### 3.4 Generator Nomor Panggil & Label Studio
- **Deskripsi:** Membantu menyusun Nomor Panggil (*Call Number*) sesuai standar DDC (contoh peta: `912` + 3 huruf tajuk/wilayah + 1 huruf judul) dan mencetak label + QR Code secara massal ke format PDF ukuran A4 siap potong/stiker.
- **User Stories:**

| ID | User Story | Priority |
| :--- | :--- | :--- |
| US-08 | Sebagai pustakawan, saya ingin memilih beberapa koleksi sekaligus lalu mencetak label + QR ke PDF A4. | P0 |

### 3.5 Lokasi Penyimpanan Kustom, Monitor Penyimpanan & *Full Backup/Restore*
- **Deskripsi:**
  - **Pilih Lokasi Penyimpanan:** Pustakawan dapat mengarahkan folder penyimpanan berkas digital ke **Drive D:** atau **Harddisk Eksternal** agar Drive C: tidak penuh.
  - **Tampilan Monitor Penyimpanan:** Widget di Dashboard menampilkan total koleksi, ukuran database SQLite, total ukuran berkas digital per pilar, sisa ruang *drive*, dan peringatan otomatis jika pemakaian *drive* > 80%.
  - **Backup & Restore Keseluruhan:** 1-klik mengemas `repoig.db` + seluruh folder berkas digital ke 1 file `.zip` bertanggal, serta fitur *Restore* 1-klik untuk migrasi ke PC lain.
  - **Ekspor Terbuka:** Ekspor seluruh metadata ke Excel (`.xlsx`) dan CSV (`.csv`).
- **User Stories:**

| ID | User Story | Priority |
| :--- | :--- | :--- |
| US-09 | Sebagai pustakawan, saya ingin memilih Drive D: atau HDD eksternal sebagai lokasi penyimpanan koleksi digital. | P0 |
| US-10 | Sebagai pustakawan, saya ingin melihat sisa kapasitas penyimpanan langsung di Dashboard agar bisa antisipasi sebelum disk penuh. | P0 |
| US-11 | Sebagai pustakawan, saya ingin mem-*backup* seluruh database dan file PDF/peta dalam 1 klik untuk disimpan di flashdisk/HDD cadangan. | P0 |

---

## 4. Non-Functional Requirements

- **Performance:** Waktu muat aplikasi < 3 detik; pencarian pada 10.000 entri SQLite < 200 ms.
- **Offline Reliability:** 100% fitur inti bekerja tanpa koneksi internet (kecuali membuka tautan URL eksternal pada mode *Link-Only* E-Book OA).
- **Portability:** Dapat didistribusikan sebagai versi portabel (`.zip`) tanpa memerlukan hak akses *Administrator* Windows.
- **Data Openness:** Tidak mengunci data; ekspor Excel/CSV selalu tersedia sewaktu-waktu.

---

## 5. Release Phases

- **Phase 1 — RepoIG v1.0 (MVP):** Katalogisasi 4 pilar koleksi, manajemen berkas lokal & *viewer*, pencarian/filter + Mode Baca, Label Studio A4, lokasi penyimpanan kustom, monitor penyimpanan, *Full Backup/Restore*, dan ekspor Excel/CSV.
- **Phase 2 — RepoIG v2.0 (Lanjutan, pasca v1.0 stabil):** Modul sirkulasi sederhana (pinjam-kembali koleksi fisik), manajemen anggota internal (NIP/Unit Kerja), dashboard statistik kinerja PKIG, impor CSV massal (data lama SLiMS), dan opsi perluasan akses OPAC *read-only* via Wi-Fi/LAN internal BIG.

---

## 6. Assumptions & Constraints

- **Asumsi:** Aplikasi dipasang di PC Windows 10/11 (64-bit) di ruang Perpustakaan PKIG BIG; berkas peta yang diunggah adalah versi *preview* terkompresi (target 2–5 MB), bukan file *master* GIS ratusan MB.
- **Batasan:** RepoIG tidak menangani *e-book* komersial berlisensi/DRM penerbit luar (tetap dipisahkan untuk layanan vendor seperti Kubuku jika dianggarkan).
