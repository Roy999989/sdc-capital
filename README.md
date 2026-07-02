# Arus Kas SDC Group — versi deploy (Next.js + Firebase)

Ini versi lanjutan dari prototipe yang sudah dicoba di Claude, sekarang dengan:
- **Login & role** (Owner vs Finance)
- **Data di Firestore** (bukan lagi di dalam Claude — bisa diakses dari HP/laptop mana saja lewat link sendiri)
- **Jejak sederhana**: tiap transaksi mencatat siapa yang menginput/mengubah (`createdBy`, `updatedBy`)
- Semua fitur dari prototipe: Dashboard, Alokasi Modal, Rencana vs Realisasi, Transaksi (cari, filter, edit, berulang), Struktur, export Excel, cetak PDF

Roy tetap perlu melakukan proses deploy sendiri (buat akun Firebase & Vercel, hubungkan) — saya tidak bisa melakukan ini secara otomatis dari Claude. Ikuti langkah di bawah, semua bisa lewat browser tanpa perlu jago coding.

---

## 1. Buat project Firebase (gratis)

1. Buka https://console.firebase.google.com → **Add project** → beri nama misalnya `sdc-arus-kas` → lanjutkan (Google Analytics boleh dimatikan).
2. Di project baru, klik ikon **Web (`</>`)** untuk mendaftarkan aplikasi web → beri nickname → **Register app**.
3. Firebase akan menampilkan `firebaseConfig` (apiKey, authDomain, dst). **Simpan nilai-nilai ini**, akan dipakai di langkah 4.
4. Di menu kiri:
   - **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**.
   - **Build → Authentication → Users → Add user** — buat akun pertama untuk Roy sendiri (email + password). Ini akan jadi akun **Owner**.
   - **Build → Firestore Database → Create database** → pilih lokasi (misal `asia-southeast2 (Jakarta)`) → mulai dalam **production mode**.

## 2. Jadikan akun pertama sebagai Owner

Akun yang pertama kali login otomatis mendapat role `finance`. Untuk menjadikan akun Roy sebagai **Owner**:

1. Login dulu sekali ke aplikasi (setelah deploy di langkah 4) memakai akun yang dibuat di atas — ini akan otomatis membuat dokumen di `users/{uid}` dengan role `finance`.
2. Buka **Firestore Database → Data** di Firebase Console → koleksi `users` → klik dokumen milik akun Roy → ubah field `role` dari `finance` menjadi `owner` → Save.
3. Refresh aplikasinya — sekarang akun Roy jadi Owner (bisa hapus transaksi, kelola struktur outlet, dll).

Untuk menambah akun tim finance selanjutnya: buat user baru di **Authentication → Users**, biarkan mereka login — otomatis jadi role `finance`.

## 3. Pasang aturan keamanan Firestore

1. Di Firebase Console → **Firestore Database → Rules**.
2. Salin isi file `firestore.rules` dari project ini, tempel menggantikan isi yang ada → **Publish**.

Ini memastikan hanya orang yang login yang bisa akses data, dan hanya Owner yang bisa menghapus transaksi atau mengubah struktur outlet.

## 4. Deploy ke Vercel (gratis)

1. Upload folder project ini ke GitHub (buat repo baru di https://github.com/new, lalu upload semua file — atau kalau familiar, `git init && git add . && git commit -m "init" && git push`).
2. Buka https://vercel.com → **Add New → Project** → import repo GitHub tadi.
3. Sebelum klik Deploy, buka **Environment Variables**, isi 6 nilai berikut dari `firebaseConfig` di langkah 1.3 (nama variabel harus persis sama):

   ```
   NEXT_PUBLIC_FIREBASE_API_KEY
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
   NEXT_PUBLIC_FIREBASE_PROJECT_ID
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
   NEXT_PUBLIC_FIREBASE_APP_ID
   ```

4. Klik **Deploy**. Setelah selesai, Vercel akan memberi link seperti `sdc-arus-kas.vercel.app` — ini link yang bisa dibuka tim finance dan Roy dari HP/laptop mana saja.
5. Kembali ke Firebase Console → **Authentication → Settings → Authorized domains** → tambahkan domain Vercel tadi (mis. `sdc-arus-kas.vercel.app`), supaya login berfungsi di domain itu.

## 5. Coba jalankan di komputer sendiri dulu (opsional)

Kalau mau coba dulu sebelum deploy:

```bash
npm install
cp .env.local.example .env.local
# isi .env.local dengan firebaseConfig dari langkah 1.3
npm run dev
```

Buka http://localhost:3000

---

## Struktur project

```
pages/          → tiap halaman (Dashboard, Alokasi, Rencana, Transaksi, Struktur, Login)
components/      → bagian UI yang dipakai berulang (form transaksi, layout, dsb)
lib/             → koneksi Firebase, logika perhitungan saldo, hook data real-time
firestore.rules  → aturan keamanan database
```

## Yang berbeda dari versi prototipe di Claude

| Fitur | Prototipe (Claude artifact) | Versi ini |
|---|---|---|
| Akses | Hanya lewat chat Claude | Link sendiri, bisa dibuka siapa saja yang diberi akun |
| Login | Tidak ada | Email/password, role Owner vs Finance |
| Hapus transaksi / kelola outlet | Semua orang bisa | Hanya Owner |
| Jejak input | Tidak ada | Tiap transaksi mencatat siapa yang input/edit |
| Penyimpanan | Key-value sederhana di Claude | Firestore (database sungguhan Google) |

## Masih belum ada (bisa dikembangkan lagi nanti)

- Upload bukti/struk transaksi (butuh Firebase Storage — bisa ditambahkan)
- Approval sebelum transaksi final tercatat
- Notifikasi otomatis (misal saldo minus)
- Riwayat perubahan lengkap per transaksi (saat ini hanya mencatat siapa yang terakhir mengedit, bukan histori penuh)

Kalau ada bagian yang error saat setup atau mau ditambah fitur di atas, tinggal kembali ke chat ini dan kirim pesan errornya.
