# TESTING — RepoIG v1.0

> Panduan pengujian kualitas (QA) untuk memastikan akurasi metadata, keamanan berkas lokal, serta keutuhan fitur *Full Backup/Restore*.

> **Version:** v1.0.0
> **Last Updated:** 2026-12-17

---

## 1. Testing Strategy

- **Unit Testing Framework:** `Vitest`
- **Manual E2E Checklist:** Pengujian langsung pada *build* Windows portabel sebelum diserahkan ke mentor PKIG.
- **Target Fokus:** Logika bisnis perpustakaan (Nomor Panggil, validasi 4 pilar), kalkulasi ukuran penyimpanan, sanitasi path berkas, dan siklus *Backup → Hapus → Restore*.

---

## 2. File Structure & Naming

Letakkan file unit test berdampingan dengan file sumber atau di folder `__tests__/` dengan pola `*.test.ts`:
- `src/utils/callNumber.test.ts`
- `src/schemas/collectionSchema.test.ts`
- `electron/services/storageService.test.ts`

---

## 3. Unit Tests (Prioritas Utama)

1. **Generator Nomor Panggil (`callNumber.test.ts`):**
   - Memastikan kode DDC + 3 huruf tajuk/wilayah + 1 huruf judul terbentuk benar.
   - Memastikan kata sandang awal bahasa Inggris (`a`, `an`, `the`) dilewati dengan benar saat mengambil huruf pertama judul.
2. **Validasi Skema 4 Pilar (`collectionSchema.test.ts`):**
   - Menolak input `PETA` jika Judul atau Skala/NLP wajib belum diisi.
   - Menerima `EBOOK_OA` dengan mode `link_only` tanpa wajib melampirkan file PDF lokal, namun mewajibkan format URL valid.
3. **Utilitas Berkas & Penyimpanan (`storageService.test.ts`):**
   - Memastikan sanitasi nama file membuang karakter berbahaya (`../`, `:`, `*`, `?`).
   - Memastikan fungsi format ukuran byte (`B`, `KB`, `MB`, `GB`) dan ambang peringatan `> 80%` akurat.

---

## 4. Integration & Manual E2E Checklist (Pra-Rilis v1.0)

| No | Skenario Uji | Ekspektasi Hasil |
| :--- | :--- | :--- |
| 1 | Ubah lokasi penyimpanan ke folder baru di Drive D: | Path tersimpan di `app_settings`; unggahan baru masuk ke Drive D: |
| 2 | Input 4 jenis koleksi (1 Peta, 1 Seri BIG, 1 Skripsi Staf, 1 E-Book OA) | Semua tersimpan rapi; *auto-fill* RDA aktif di Peta; file PDF/JPG tampil di *Built-in Viewer* |
| 3 | Duplikat entri Peta | Form terbuka dengan data tersalin, ganti NLP & simpan menjadi entri baru tanpa menimpa yang lama |
| 4 | Aktifkan Mode Baca (*Read-Only*) | Tombol Tambah, Edit, Duplikat, Hapus, dan Pengaturan tersembunyi; pencarian & viewer tetap berjalan |
| 5 | Cetak massal 4 label di Label Studio | Menghasilkan 1 file PDF A4 rapi dengan Nomor Panggil dan QR Code terbaca |
| 6 | Ekspor Excel (`.xlsx`) & CSV (`.csv`) | File terbuka bersih di Excel tanpa karakter rusak; kolom khusus peta ikut terekspor |
| 7 | **Siklus Full Backup & Restore** | Buat backup `.zip` → hapus 2 entri → Restore `.zip` → 2 entri beserta file PDF/petanya kembali 100% utuh |
