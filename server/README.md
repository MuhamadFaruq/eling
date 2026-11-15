# Elingways Backend API (Admin Module)

Backend REST API untuk sistem administrasi **ELINGWAY** (*AI-powered Digital English Village*) yang dibangun menggunakan **Node.js**, **Express**, **TypeScript**, dan **MySQL** (kompatibel langsung dengan **XAMPP MySQL**).

---

## 🚀 Fitur & Kemampuan
1. **Auto Database & Migration**: Otomatis membuat database `db_elingwaynew` dan seluruh tabel relasional jika belum tersedia saat server dinyalakan.
2. **Auto Seed Data**: Mengisi data awal (Programs, Courses, Learners, Tutors, Classes, Assessments, Feedbacks, SMF Monitoring, Reports, Announcements, Settings, Support Tickets) yang sinkron dengan UI Frontend.
3. **CORS & Vite Proxy**: Terintegrasi langsung dengan Frontend Vite melalui proxy `/api` (port 5000).

---

## ⚙️ Persyaratan
- **Node.js** (v18 atau lebih baru)
- **XAMPP** dengan modul **MySQL** aktif (port default 3306)

---

## 🛠️ Konfigurasi `.env`
Buat file `server/.env` (sudah disediakan contoh di `server/.env.example`):
```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=db_elingwaynew
```

---

## 🏃 Cara Menjalankan

### Dari Root Project:
```bash
# Menjalankan backend server dalam mode watch (development)
npm run server

# Menjalankan frontend Vite
npm run dev
```

### Atau dari folder `server/`:
```bash
cd server
npm install
npm run dev
```

---

## 📡 Daftar Endpoint API Admin (`/api/admin/*`)

| Modul | Method | Endpoint | Deskripsi |
|---|---|---|---|
| **Health Check** | `GET` | `/api/health` | Status server & koneksi database |
| **Overview** | `GET` | `/api/admin/overview` | Stat cards, programs list, milestones, recent activities |
| **Programs** | `GET`, `POST` | `/api/admin/programs` | Daftar & tambah program studi |
| **Courses** | `GET`, `POST` | `/api/admin/courses` | Daftar kursus & kurikulum materi |
| **Learners** | `GET`, `POST` | `/api/admin/learners` | Data mahasiswa, filter pencarian, tambah peserta |
| **Tutors** | `GET`, `POST` | `/api/admin/tutors` | Data pengajar, spesialisasi, jam mengajar |
| **Classes & Schedule** | `GET`, `POST` | `/api/admin/classes` | Jadwal kelas, room booking, kapasitas |
| **Assessments** | `GET`, `POST` | `/api/admin/assessments` | Kuis, tugas esai, speaking, due date |
| **MasterFeedback** | `GET`, `PUT` | `/api/admin/feedbacks` | Review feedback tugas, skor & status follow-up |
| **SMF Monitoring** | `GET` | `/api/admin/smf` | Indikator MOELAS, FUSPOEL, OSEL-OSE & 4 tahapan fase |
| **Reports & Analytics** | `GET` | `/api/admin/reports` | Metrik retensi & performa kelas tertinggi |
| **Announcements** | `GET`, `POST` | `/api/admin/announcements` | Pengumuman broadcast kampus & audiens target |
| **Settings** | `GET`, `PUT` | `/api/admin/settings` | Profil institusi, kontak, branding color, timezone |
| **Help & Support** | `GET`, `POST` | `/api/admin/support` | Tiket bantuan helpdesk & artikel panduan |
