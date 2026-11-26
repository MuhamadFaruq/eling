# 🛡️ ELINGWAY Enterprise Backend API Engine

Enterprise-grade REST API backend untuk sistem administrasi **ELINGWAY** (*AI-powered Digital English Village*) yang dibangun dengan arsitektur profesional berbasis **Node.js**, **Express**, **TypeScript**, dan **MySQL** (kompatibel penuh dengan **XAMPP MySQL**).

---

## 🌟 Arsitektur & Keunggulan Profesional

### 1. Keamanan Berlapis (Defense in Depth)
- **Helmet**: Perlindungan HTTP headers tingkat lanjut (Content Security Policy, X-Frame-Options, HSTS).
- **Rate Limiting**:
  - `apiLimiter`: Membatasi trafik API reguler (maksimal 200 request/menit) mencegah scraping dan DoS.
  - `authLimiter`: Membatasi percobaan login (maksimal 20 percobaan/15 menit) mencegah serangan brute-force.
- **Autentikasi & Autorisasi (RBAC)**: JSON Web Token (JWT) dengan *Role-Based Access Control* (`admin`, `program_manager`, `tutor`, `superadmin`).
- **Enkripsi Password**: Menggunakan `bcryptjs` dengan salt round 10.
- **Validasi Skema Zod**: Setiap input (body, query, params) divalidasi dan disanitasi ketat sebelum menyentuh database.

### 2. Arsitektur Berlapis (Layered Enterprise Architecture)
```
server/src/
├── config/           # Database pool, Environment variables & safe typing
├── utils/            # ApiResponse envelope, ApiError, AsyncHandler, Logger, Pagination
├── middlewares/      # JWT Auth, Zod Validator, Rate Limiter, Centralized Error Interceptor
├── validators/       # Skema Zod untuk sanitasi input
├── services/         # Business logic, query SQL, agregasi data, audit logging
├── controllers/      # HTTP request/response handler
├── routes/           # Endpoint routing modular (/auth, /admin, /docs)
├── db/               # Auto-migration, Indexing, dan Seeding data awal
└── index.ts          # Server bootstrap & Graceful Shutdown
```

### 3. Fitur Bisnis Tingkat Lanjut
- **Pagination, Search & Sorting**:
  Dukungan query parameter `?page=1&limit=10&search=Alya&sortBy=name&sortOrder=ASC` dengan proteksi SQL injection (whitelist column sorting).
- **Audit Logging System**:
  Setiap aktivitas administratif (create, update, delete, login, export) otomatis tercatat ke tabel `audit_logs` lengkap dengan timestamp, username, role, dan IP.
- **Export Data ke CSV**:
  Endpoint native streaming CSV untuk data peserta (`GET /api/admin/learners/export/csv`).
- **Aggregated Real-time KPIs**:
  Kalkulasi metrik dashboard dihitung dinamis dari data relasional aktual (total learners, active programs, completion rate, ongoing classes).
- **Graceful Shutdown**:
  Menutup koneksi HTTP dan men-drain MySQL connection pool secara aman saat sinyal `SIGINT` atau `SIGTERM` diterima.

---

## 🔑 Kredensial Default Administrator (Telah di-seed)

| Nama | Email | Role | Password |
|---|---|---|---|
| **Karin Sari Saputra** | `karin@ush.ac.id` | Program Manager / Admin | `password123` |
| **Super Administrator** | `superadmin@elingway.id` | Superadmin | `admin123` |

---

## 🏃 Cara Menjalankan

### Dari Root Workspace:
```powershell
# 1. Jalankan Backend Server (Port 5001)
npm run server

# 2. Jalankan Frontend Vite (Port 5173)
npm run dev
```

---

## 📡 Daftar Endpoint API

### 🔐 Autentikasi (`/api/auth/*`)
- `POST /api/auth/login`: Login admin (menerima `email` & `password`, menghasilkan JWT token).
- `GET /api/auth/me`: Mengambil profil admin terautentikasi (memerlukan header `Authorization: Bearer <token>`).
- `POST /api/auth/logout`: Menghapus sesi.

### 📊 Modul Admin (`/api/admin/*`)
- `GET /api/admin/overview`: Metrik dinamis, program status, milestone timeline, recent activities.
- `GET /api/admin/learners`: Data mahasiswa berhalaman (`page`, `limit`, `search`, `program`, `status`, `sortBy`, `sortOrder`).
- `GET /api/admin/learners/export/csv`: Export data mahasiswa langsung ke file `.csv`.
- `POST /api/admin/learners`: Tambah peserta baru (divalidasi Zod).
- `PUT /api/admin/learners/:id`: Update data peserta.
- `DELETE /api/admin/learners/:id`: Hapus data peserta.
- `POST /api/admin/learners/bulk-assign`: Alokasi massal peserta ke kelas baru.
- `GET /api/admin/tutors`: Data pengajar, jam mengajar, spesialisasi, rating.
- `GET /api/admin/classes`: Jadwal kelas, room booking, kapasitas.
- `POST /api/admin/classes`: Tambah jadwal kelas baru.
- `DELETE /api/admin/classes/:id`: Hapus jadwal kelas.
- `GET /api/admin/courses`: Kurikulum kursus, unit materi, status publikasi.
- `GET /api/admin/assessments`: Kuis, tugas, speaking practice, average scores.
- `GET /api/admin/feedbacks`: Data MasterFeedback penugasan.
- `PUT /api/admin/feedbacks/:id`: Berikan feedback & input skor tugas.
- `GET /api/admin/smf`: Metrik kerangka monitoring SMF (MOELAS, FUSPOEL, OSEL-OSE).
- `GET /api/admin/reports`: Laporan peringkat kelas tertinggi & retensi belajar.
- `GET /api/admin/announcements`: Daftar broadcast pengumuman.
- `POST /api/admin/announcements`: Buat pengumuman baru.
- `GET /api/admin/settings`: Pengaturan profil institusi USH, warna tema, timezone.
- `PUT /api/admin/settings`: Simpan perubahan pengaturan profil.
- `GET /api/admin/audit-logs`: Audit trail aktivitas sistem terbaru.
- `GET /api/admin/support`: Tiket helpdesk & artikel basis pengetahuan.

### 📋 Dokumentasi & Health Check
- `GET /api/health`: Health status server & konektivitas MySQL XAMPP.
- `GET /api/docs`: Ringkasan spesifikasi OpenAPI & kapabilitas sistem.
