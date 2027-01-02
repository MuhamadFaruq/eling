import { Router } from 'express';
import { z } from 'zod';
import authRoutes from './authRoutes.ts';
import adminRoutes from './adminRoutes.ts';
import teacherRoutes from './teacherRoutes.ts';
import studentRoutes from './studentRoutes.ts';
import superadminRoutes from './superadminRoutes.ts';
import fileRoutes from './fileRoutes.ts';
import learnspaceUnitRoutes from './learnspaceUnitRoutes.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { superadminController } from '../controllers/superadminController.ts';
import { enforceMaintenanceMode } from '../middlewares/maintenanceMode.ts';
import { authIpLimiter } from '../middlewares/rateLimiter.ts';
import { optionalAuth } from '../middlewares/auth.ts';
import { reportCertificateService } from '../services/reportCertificateService.ts';
import { auditService } from '../services/auditService.ts';
import { aiTutorService } from '../services/aiTutorService.ts';
import { pool } from '../config/db.ts';

const partnershipInquirySchema = z.object({
  organizationName: z.string().trim().min(2, 'Institution or company name is required').max(180),
  email: z.string().trim().email('Valid official email is required').max(180),
  organizationType: z.string().trim().min(2).max(100).default('University / Higher Education'),
  phone: z.string().trim().max(50).optional().default(''),
  notes: z.string().trim().max(1500).optional().default(''),
});

const router = Router();

// Mount modules
router.use('/auth', authRoutes);
router.use('/admin', enforceMaintenanceMode, adminRoutes);
router.use('/teacher', enforceMaintenanceMode, teacherRoutes);
router.use('/student', enforceMaintenanceMode, studentRoutes);
router.use('/superadmin', superadminRoutes);
router.use('/files', fileRoutes);
router.use('/learnspace-units', enforceMaintenanceMode, learnspaceUnitRoutes);
router.get('/catalog/categories', superadminController.getCatalogCategories);

const publicAiChatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(400, 'Message is too long'),
  history: z
    .array(
      z.object({
        sender: z.enum(['visitor', 'eling']),
        text: z.string().max(600),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

function extractInteractionsText(interJson: any): string {
  // 1. Standard Gemini Interactions API v1beta schema: steps[].content[].text
  const steps = Array.isArray(interJson?.steps) ? interJson.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'thought') continue;
    if (Array.isArray(step?.content)) {
      const joined = step.content
        .map((c: any) => (typeof c?.text === 'string' ? c.text : ''))
        .join('\n')
        .trim();
      if (joined) return joined;
    }
    if (typeof step?.text === 'string' && step.text.trim()) return step.text.trim();
  }

  // 2. Alternate outputs[] schema
  const outputs = Array.isArray(interJson?.outputs) ? interJson.outputs : [];
  const textOutputs = outputs.filter((o: any) => o?.type !== 'thought');
  for (let i = textOutputs.length - 1; i >= 0; i--) {
    const out = textOutputs[i];
    if (typeof out?.text === 'string' && out.text.trim()) return out.text.trim();
    if (Array.isArray(out?.parts)) {
      const joined = out.parts
        .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
        .join(' ')
        .trim();
      if (joined) return joined;
    }
    if (Array.isArray(out?.content)) {
      const joined = out.content
        .map((c: any) => (typeof c?.text === 'string' ? c.text : ''))
        .join(' ')
        .trim();
      if (joined) return joined;
    }
  }
  if (typeof interJson?.output?.text === 'string' && interJson.output.text.trim()) {
    return interJson.output.text.trim();
  }
  if (typeof interJson?.text === 'string' && interJson.text.trim()) {
    return interJson.text.trim();
  }
  return '';
}

interface PublicLiveRagData {
  programs: Array<{
    code: string;
    name: string;
    tag: string;
    description: string;
    price: number;
    discountPrice: number | null;
    billingCycle: string;
  }>;
  courses: Array<{ title: string; program: string; category: string }>;
  institutions: Array<{ name: string; type: string }>;
  fetchedAt: number;
}

let cachedPublicRag: PublicLiveRagData | null = null;
const PUBLIC_RAG_TTL_MS = 60_000;

function formatIdr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

async function retrievePublicLiveRag(): Promise<PublicLiveRagData> {
  if (cachedPublicRag && Date.now() - cachedPublicRag.fetchedAt < PUBLIC_RAG_TTL_MS) {
    return cachedPublicRag;
  }

  const data: PublicLiveRagData = {
    programs: [],
    courses: [],
    institutions: [],
    fetchedAt: Date.now(),
  };

  try {
    const [progRes, courseRes, instRes] = await Promise.all([
      pool
        .query(
          `SELECT code, name, tag, description, price, discount_price, billing_cycle
           FROM programs
           WHERE status = 'Active'
           ORDER BY id ASC LIMIT 24`
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT title, program, category
           FROM courses
           WHERE status = 'Published'
           ORDER BY id DESC LIMIT 15`
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT DISTINCT institution_name, institution_type
           FROM institution_profile
           WHERE institution_name IS NOT NULL AND TRIM(institution_name) != ''
           ORDER BY id ASC LIMIT 12`
        )
        .catch(() => [[]]),
    ]);

    const seenCodes = new Set<string>();
    for (const r of (progRes as any[])[0] || []) {
      const code = String(r.code || '').trim().toUpperCase();
      if (!code || seenCodes.has(code)) continue;
      seenCodes.add(code);
      data.programs.push({
        code,
        name: String(r.name || code),
        tag: String(r.tag || ''),
        description: String(r.description || '').slice(0, 180),
        price: Number(r.price || 0),
        discountPrice: r.discount_price !== null && r.discount_price !== undefined ? Number(r.discount_price) : null,
        billingCycle: String(r.billing_cycle || 'Per Program'),
      });
    }

    for (const c of (courseRes as any[])[0] || []) {
      if (!c?.title) continue;
      data.courses.push({
        title: String(c.title),
        program: String(c.program || ''),
        category: String(c.category || ''),
      });
    }

    for (const inst of (instRes as any[])[0] || []) {
      if (!inst?.institution_name) continue;
      data.institutions.push({
        name: String(inst.institution_name),
        type: String(inst.institution_type || 'Institution'),
      });
    }
  } catch {
    // Gracefully return empty live snapshot; static facts remain available
  }

  cachedPublicRag = data;
  return data;
}

function humanizeAiReply(text: string): string {
  return String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildPublicFallbackReply(message: string, live: PublicLiveRagData): string {
  const q = message.toLowerCase();
  const isId =
    /\b(halo|hai|apa|bagaimana|gimana|berapa|harga|biaya|daftar|cara|kampus|sekolah|sertifikat|program|perusahaan|bisa|tolong|terima kasih|makasih|info|saya|aku|anda|kamu|yang|untuk|buat|mana|bahasa|inggris|rekomendasi|cocok|pilih|terbaik|s1|s2|kuliah|mahasiswa|sma|smk|pemula|dasar|belajar|mau|ingin|sedang|menjalani|dong|kak|min|online|offline|hp|jadwal|durasi|beda|keunggulan|mitra|partner)\b/i.test(
      q
    );

  // 1. Mahasiswa S1 / Kuliah / Akademik
  if (/\b(s1|s2|kuliah|mahasiswa|skripsi|semester|universitas|undergraduate|college)\b/i.test(q)) {
    return isId
      ? 'Untuk mahasiswa S1, biasanya ada 2 pilihan yang paling pas:\n- SHINE: cocok kalau mau melatih speaking, writing, dan komunikasi akademik sehari-hari.\n- TRIUMPH: pas kalau lagi mengejar skor TOEFL ITP/IELTS untuk syarat wisuda, magang, atau beasiswa.\n\nSaat ini fokus utamanya lebih ke lancar bicara di kuliah atau ngejar skor TOEFL/IELTS?'
      : 'For undergraduate students, two tracks usually fit best:\n- SHINE: great if you want stronger academic speaking, writing, and everyday fluency.\n- TRIUMPH: ideal if you need a TOEFL ITP or IELTS score for graduation, internships, or scholarships.\n\nAre you focusing more on daily fluency or test scores right now?';
  }

  // 2. Harga / Biaya / Diskon (menggunakan data LIVE dari tabel programs)
  if (/\b(harga|biaya|price|pricing|cost|bayar|fee|gratis|promo|diskon|discount|tarif)\b/i.test(q)) {
    const priced = live.programs.filter((p) => p.price > 0);
    if (priced.length > 0) {
      const priceLines = priced.slice(0, 4).map((p) => {
        const hasDiscount = p.discountPrice !== null && p.discountPrice > 0 && p.discountPrice < p.price;
        const priceLabel = hasDiscount
          ? `${formatIdr(p.discountPrice!)} (normal ${formatIdr(p.price)})`
          : formatIdr(p.price);
        return `• ${p.code} (${p.name}): ${priceLabel} / ${p.billingCycle}`;
      });
      return isId
        ? `Berikut informasi biaya program aktif di ELINGWAY saat ini:\n${priceLines.join('\n')}\n\nUntuk paket institusi kampus/perusahaan dengan harga khusus, Anda bisa klik "Partner with Elingway" untuk konsultasi & demo gratis!`
        : `Here is our current live program pricing on ELINGWAY:\n${priceLines.join('\n')}\n\nFor campus or corporate group pricing, click "Partner with Elingway" for a tailored proposal and live demo!`;
    }
    return isId
      ? 'Biaya program ELINGWAY sangat fleksibel sesuai jalur yang dipilih (SHINE, GLORY, TRIUMPH, atau EXCLUSIVE) dan jumlah peserta untuk institusi. Klik tombol "Partner with Elingway" di atas untuk konsultasi & penawaran terbaik dari tim kami!'
      : 'ELINGWAY pricing is flexible based on your chosen track (SHINE, GLORY, TRIUMPH, or EXCLUSIVE) and cohort size. Click "Partner with Elingway" above to get a custom quote and live demo!';
  }

  // 3. Partner / Kampus yang sudah pakai (menggunakan data LIVE dari institution_profile)
  if (/\b(mitra|partner|kampus mana|siapa saja|institusi|terpercaya|trusted|clients|universities)\b/i.test(q)) {
    if (live.institutions.length > 0) {
      const names = live.institutions.slice(0, 5).map((i) => i.name).join(', ');
      return isId
        ? `Saat ini ELINGWAY telah dipercaya oleh institusi pendidikan seperti ${names}${live.institutions.length > 5 ? ', dan lainnya' : ''}. Setiap kampus mendapatkan workspace terisolasi, monitoring SMF, dan sertifikat co-branding resmi. Ingin jadwalkan demo untuk institusi Anda?`
        : `ELINGWAY is currently trusted by institutions including ${names}${live.institutions.length > 5 ? ', and more' : ''}. Each institution gets an isolated campus workspace, SMF analytics, and co-branded QR certificates. Would you like to schedule a demo?`;
    }
  }

  // 4. Sistem belajar Online/Offline, HP, Durasi
  if (/\b(online|offline|hp|handphone|mobile|durasi|lama|berapa kali|jadwal|fleksibel|schedule)\b/i.test(q)) {
    return isId
      ? 'ELINGWAY bisa diakses 100% online maupun blended (hybrid bersama kelas kampus) melalui laptop maupun HP! Materi LearnSpace dan AI Eling aktif 24/7, dilengkapi sesi kelas terjadwal bersama tutor asli sesuai jadwal kampus Anda.'
      : 'ELINGWAY works 100% online or blended with campus classes on both desktop and mobile! LearnSpace materials and Eling AI are available 24/7, complemented by scheduled live sessions with real tutors.';
  }

  // 5. Perbedaan / Keunggulan dibanding kursus lain
  if (/\b(beda|keunggulan|kelebihan|duolingo|kursus lain|kenapa|mengapa|why elingway|advantage)\b/i.test(q)) {
    return isId
      ? 'Berbeda dari aplikasi bahasa biasa, ELINGWAY menggabungkan 4 hal dalam satu platform: AI Tutor 24/7 (Meet Eling), pendampingan Tutor asli (MasterFeedback), sistem peringatan dini SMF untuk kampus, serta Raport 6-Skill & Sertifikat resmi ber-QR Code.'
      : 'Unlike standalone language apps, ELINGWAY unites 24/7 AI tutoring (Meet Eling), real human tutor coaching (MasterFeedback), SMF early-warning analytics for institutions, and official QR-verified 6-skill certificates.';
  }

  // 6. Pemula / Dasar
  if (/\b(pemula|dasar|nol|baru mulai|beginner|basic|starter)\b/i.test(q)) {
    return isId
      ? 'Kalau baru mulai dari dasar, saya rekomendasikan program SHINE (General English)! Materinya disusun bertahap lewat video interaktif, kuis seru, dan latihan ngobrol santai bersama AI Eling tanpa perlu takut salah. Mau saya jelaskan alur belajarnya?'
      : 'If you are starting from the basics, I recommend SHINE (General English)! You will learn step by step through interactive videos, fun games, and pressure-free speaking practice with Eling AI. Would you like to know how classes work?';
  }

  // 7. TOEFL / IELTS / TOEIC / TRIUMPH
  if (/\b(toefl|ielts|toeic|triumph|ujian|test|cat|beasiswa|wisuda)\b/i.test(q)) {
    return isId
      ? 'Untuk persiapan TOEFL ITP/iBT, IELTS, atau TOEIC, pilihan terbaiknya adalah program TRIUMPH. Di sana ada simulasi ujian ber-timer, tes adaptif (Adaptive CAT), dan analisis kelemahan per skill supaya skornya naik lebih terarah.'
      : 'For TOEFL ITP/iBT, IELTS, or TOEIC preparation, TRIUMPH is our best track, with timed simulations, Adaptive CAT exams, and skill-by-skill diagnostics to raise your score faster.';
  }

  // 8. Corporate / Kerja / GLORY
  if (/\b(corp|perusahaan|kantor|business|glory|kerja|karyawan|hrd|profesional|interview|wawancara)\b/i.test(q)) {
    return isId
      ? 'Untuk kebutuhan kerja, interview, atau tim perusahaan, program GLORY (Business & Professional English) paling cocok. Fokusnya di presentasi, email bisnis, meeting, dan negosiasi, lengkap dengan laporan progres untuk HRD.'
      : 'For career growth, interviews, or corporate teams, GLORY (Business & Professional English) is ideal, covering presentations, meetings, business writing, and progress reports for HR.';
  }

  // 9. Rekomendasi Program / Daftar Course (menggunakan data LIVE jika ada)
  if (/\b(rekomendasi|rekomendasikan|cocok|pilih|terbaik|program mana|program|materi|course|kursus|recommend|which program|best track|courses)\b/i.test(q)) {
    if (live.programs.length > 0) {
      const list = live.programs
        .slice(0, 4)
        .map((p) => `- ${p.code}: ${p.name}${p.tag ? ` (${p.tag})` : ''}`)
        .join('\n');
      return isId
        ? `Ini program aktif di ELINGWAY saat ini:\n${list}\n\nKalau boleh tahu, sekarang lagi sekolah, kuliah, atau sudah kerja? Biar saya bantu pilihkan yang paling cocok.`
        : `Here are our active programs on ELINGWAY:\n${list}\n\nAre you a school student, university undergraduate, or working professional? I can help narrow down the best fit.`;
    }
    return isId
      ? 'Di ELINGWAY ada 4 program utama sesuai kebutuhan:\n- SHINE: bahasa Inggris umum dan akademik (pemula sampai mahir)\n- GLORY: bahasa Inggris bisnis dan dunia kerja\n- TRIUMPH: persiapan intensif TOEFL, IELTS, dan TOEIC\n- EXCLUSIVE: program khusus untuk kampus atau instansi\n\nSekarang lagi kuliah, sekolah, atau sudah kerja? Biar saya bantu arahkan yang paling pas.'
      : 'ELINGWAY offers 4 main tracks depending on your goal:\n- SHINE: General and Academic English (Beginner to Advanced)\n- GLORY: Business and Workplace English\n- TRIUMPH: TOEFL, IELTS, and TOEIC Test Preparation\n- EXCLUSIVE: Custom institutional programs\n\nAre you a student, university undergraduate, or working professional? I can help pick the right one.';
  }

  // 10. Sertifikat / QR / Raport
  if (/\b(sertifikat|certificate|qr|raport|verify|verifikasi)\b/i.test(q)) {
    return isId
      ? 'Setiap lulusan ELINGWAY mendapatkan Raport Akademik 6-Skill dan Sertifikat Resmi ber-QR Code yang bisa dicek keasliannya secara instan oleh kampus maupun HRD melalui tombol "Verify Certificate".'
      : 'Every ELINGWAY graduate earns a 6-Skill Academic Report and an Official QR-Verified Certificate that universities and employers can verify instantly via "Verify Certificate".';
  }

  // 11. Cara Daftar / Gabung
  if (/\b(daftar|register|enroll|gabung|join|onboarding|cara|mulai)\b/i.test(q)) {
    return isId
      ? 'Cara mulainya gampang:\n• Untuk mahasiswa/peserta terdaftar, langsung klik "Log in" dengan akun dari kampus.\n• Untuk kampus, sekolah, atau perusahaan, klik "Partner with Elingway" dan tim kami akan menyiapkan workspace dalam 1 hari kerja.'
      : 'Getting started is easy:\n• Enrolled learners & tutors can sign in directly via "Log in".\n• Universities, schools, or companies can click "Partner with Elingway" to launch a dedicated campus workspace within 1 business day.';
  }

  // 12. SMF / Monitoring / Analytics
  if (/\b(smf|monitoring|analytics|moelas|fuspoel|osel|do|risiko)\b/i.test(q)) {
    return isId
      ? 'SMF (Standardized Monitoring Framework) memadukan MOELAS (asesmen), FUSPOEL (persepsi feedback), dan OSEL-OSE (keterlibatan belajar) untuk mendeteksi mahasiswa berisiko lebih dini dan membantu kampus menjaga kualitas kelas.'
      : 'Our Standardized Monitoring Framework (SMF) unites MOELAS (assessment), FUSPOEL (feedback perception), and OSEL-OSE (engagement) to flag at-risk learners early and maintain teaching quality.';
  }

  // 13. Belajar / Fitur / AI / Speaking
  if (/\b(belajar|fitur|speaking|grammar|writing|listening|reading|learnspace|ai|tutor)\b/i.test(q)) {
    return isId
      ? 'Belajar di ELINGWAY tidak membosankan karena menggabungkan LearnSpace (video interaktif, mini-game, SmartBook), Meet Eling AI untuk latihan speaking & writing 24/7, serta MasterFeedback langsung dari tutor asli!'
      : 'Learning on ELINGWAY combines LearnSpace (interactive videos, gamified quizzes, SmartBook), Meet Eling AI for 24/7 speaking & writing practice, and MasterFeedback from real tutors!';
  }

  // 14. Greeting
  if (/\b(halo|hai|hello|hi|hey|selamat|pagi|siang|sore|malam)\b/i.test(q)) {
    return isId
      ? 'Halo, saya Eling. Ada yang bisa saya bantu soal pilihan program bahasa Inggris, biaya, sertifikat QR, atau kerja sama kampus?'
      : 'Hi there, I am Eling. Happy to help you pick an English program, check pricing, explain QR certificates, or discuss campus partnerships. What are you looking for today?';
  }

  return isId
    ? 'Terima kasih sudah bertanya! Supaya saya bisa kasih saran yang tepat, boleh ceritakan sedikit tujuan Anda? Misalnya: sedang kuliah S1, persiapan TOEFL/IELTS, ingin lancar speaking untuk kerja, atau mencari platform untuk kampus/sekolah?'
    : 'Thanks for asking! To give you the most helpful answer, could you share a bit about your goal? For example: university study, TOEFL/IELTS prep, workplace English, or a platform for your school or company?';
}

async function generatePublicMeetElingReply(
  message: string,
  history: Array<{ sender: 'visitor' | 'eling'; text: string }>
): Promise<{ reply: string; provider: 'gemini' | 'concierge-fallback' }> {
  const liveRag = await retrievePublicLiveRag();
  let reply = buildPublicFallbackReply(message, liveRag);
  let provider: 'gemini' | 'concierge-fallback' = 'concierge-fallback';

  const geminiKey = process.env.GEMINI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
  if (geminiKey) {
    const liveProgramsBlock =
      liveRag.programs.length > 0
        ? liveRag.programs
            .map((p) => {
              const priceInfo =
                p.discountPrice && p.discountPrice > 0 && p.discountPrice < p.price
                  ? `Price: ${formatIdr(p.discountPrice)} (promo from ${formatIdr(p.price)}, ${p.billingCycle})`
                  : p.price > 0
                    ? `Price: ${formatIdr(p.price)} (${p.billingCycle})`
                    : 'Price: Custom institutional quote';
              return `- ${p.code} (${p.name}${p.tag ? ` / ${p.tag}` : ''}): ${p.description || 'Structured English track'}. ${priceInfo}`;
            })
            .join('\n')
        : `- SHINE (General & Academic English)\n- GLORY (Business & Professional English)\n- TRIUMPH (TOEFL/IELTS/TOEIC Prep)\n- EXCLUSIVE (Custom Institutional Programs)`;

    const liveInstitutionsBlock =
      liveRag.institutions.length > 0
        ? liveRag.institutions.map((i) => `${i.name} (${i.type})`).join(', ')
        : 'Universitas Sugeng Hartono, SMAK Pelita Nusantara Kasih';

    const liveCoursesBlock =
      liveRag.courses.length > 0
        ? liveRag.courses
            .slice(0, 8)
            .map((c) => `${c.title} [${c.program}]`)
            .join('; ')
        : '';

    const historyBlock =
      history.length > 0
        ? `\nRecent conversation:\n${history
            .slice(-6)
            .map((h) => `${h.sender === 'visitor' ? 'Visitor' : 'Eling'}: ${h.text}`)
            .join('\n')}\n`
        : '';

    const prompt = `You are Eling, a friendly human academic advisor at ELINGWAY.

LIVE DATABASE KNOWLEDGE (Always prioritize these real, up-to-date facts):
- Partner Institutions: ${liveInstitutionsBlock}
- Active Programs & Pricing:
${liveProgramsBlock}${liveCoursesBlock ? `\n- Published Courses: ${liveCoursesBlock}` : ''}
- Learning Model: 100% online or blended with campus classes, accessible on desktop & mobile (HP). 24/7 LearnSpace (Watch & Explore, Gamified Comprehension, SmartBook) + 24/7 Meet Eling + Real Human Tutors (MasterFeedback) + 5 Assessment Types & Adaptive CAT + SMF Early Warning (MOELAS, FUSPOEL, OSEL-OSE) + Official 6-Skill Raport & QR-Verified Certificates.
- Onboarding: Enrolled learners sign in via "Log in"; institutions request a demo/quote via "Partner with Elingway"; anyone can verify certificates via "Verify Certificate".

Writing Style (STRICT):
- Sound like a real, natural human counselor chatting casually and clearly. Avoid robotic AI phrases like "Tentu!", "Sebagai asisten AI", or overly formal templates.
- NEVER use emojis of any kind.
- NEVER use long dashes (— or –). Use commas, periods, or colons instead.
- NEVER use markdown bold (**asterisks**). Write clean plain text.
- Directly answer the visitor's specific question using the LIVE DATABASE KNOWLEDGE above (quote real prices/programs/partners when asked).
- If the visitor asks something unrelated to English learning or ELINGWAY, politely clarify in 1 relaxed sentence that you only handle questions around ELINGWAY and English learning, then ask what they'd like to explore.
- Default to natural English unless the visitor clearly writes in Bahasa Indonesia, in which case reply in natural, casual-polite Indonesian.
- Keep it brief (2-4 short sentences, or a short list using "- "), and end with 1 simple follow-up question.${historyBlock}
Visitor message: ${message}`;

    const candidateModels = Array.from(
      new Set(['gemini-3.5-flash-lite', geminiModel].filter(Boolean))
    );

    for (const modelName of candidateModels) {
      if (provider === 'gemini') break;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        const interRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({ model: modelName, input: prompt }),
        });
        clearTimeout(timer);
        if (interRes.ok) {
          const interJson: any = await interRes.json();
          const candidate = extractInteractionsText(interJson);
          if (candidate.length > 5) {
            reply = candidate;
            provider = 'gemini';
            break;
          }
        } else {
          console.warn(`[Public AI] Gemini interactions (${modelName}) HTTP ${interRes.status}`);
        }
      } catch (err: any) {
        console.warn(`[Public AI] Gemini interactions (${modelName}) error:`, err?.name || err?.message);
      }
    }
  }

  return { reply: humanizeAiReply(reply), provider };
}

// Public AI Concierge for Landing Page (Rate-limited, Live DB RAG + Gemini Interactions API + Flash fallback + smart bilingual concierge)
router.post('/public/ai-chat', authIpLimiter, async (req, res, next) => {
  try {
    const parsed = publicAiChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please enter a message.',
      });
      return;
    }

    const { message, history } = parsed.data;
    const { reply, provider } = await generatePublicMeetElingReply(message, history);
    res.json(ApiResponse.ok({ reply, provider }, 'Public AI concierge reply'));
  } catch (err) {
    next(err);
  }
});

const elingChatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(4000, 'Message is too long'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
  context: z
    .object({
      page: z.string().max(200).optional(),
      program: z.string().max(120).optional(),
      unit: z.string().max(200).optional(),
      assessment: z.boolean().optional(),
    })
    .passthrough()
    .optional()
    .default({}),
  locale: z.enum(['en', 'id']).optional().default('en'),
});

// Unified Floating Eling Assistant Chat Endpoint (One Brain: Student aiTutorService + Public Meet Eling Concierge + Server-Side Assessment Guard)
router.post('/eling/chat', authIpLimiter, optionalAuth, async (req, res, next) => {
  try {
    const parsed = elingChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'invalid_message',
        message: parsed.error.issues[0]?.message || 'Invalid message payload.',
      });
      return;
    }

    const { message, history, context } = parsed.data;

    // Server-side Assessment verification from DB (never trust client flag alone)
    let assessmentVerifiedByServer = false;
    if (req.user?.role === 'student' && req.user.email) {
      try {
        const [activeDrafts]: any = await pool.query(
          `SELECT id FROM student_exam_drafts
           WHERE student_email = ?
             AND status = 'draft'
             AND started_at IS NOT NULL
             AND (expires_at IS NULL OR expires_at > NOW())
           LIMIT 1`,
          [req.user.email]
        );
        assessmentVerifiedByServer = Array.isArray(activeDrafts) && activeDrafts.length > 0;
      } catch {
        // Non-blocking fallback if table is unavailable
      }
    }

    if (assessmentVerifiedByServer || context.assessment === true) {
      res.json({
        reply:
          'I am resting during your assessment. Finish the test first, and I will gladly help you review the results afterward.',
        mood: 'sleep',
      });
      return;
    }

    // Authenticated Student -> reuse existing Meet Eling AI Tutor brain (aiTutorService)
    if (req.user?.role === 'student' && req.user.email) {
      const email = req.user.email;
      const institutionId = Number(req.user.institutionId || 1);
      const [classRows]: any = await pool
        .query(
          `SELECT class_code, program FROM teacher_students
           WHERE institution_id = ? AND email = ? ORDER BY id ASC LIMIT 1`,
          [institutionId, email]
        )
        .catch(() => [[]]);
      const [pendingRows]: any = await pool
        .query(
          `SELECT task_title FROM student_submissions
           WHERE institution_id = ? AND student_email = ? AND status = 'Pending'
           ORDER BY id DESC LIMIT 1`,
          [institutionId, email]
        )
        .catch(() => [[]]);

      const classCode = classRows[0]?.class_code || 'your class';
      const program = context.program || classRows[0]?.program || 'your program';
      const pendingTask = pendingRows[0]?.task_title || 'no pending assignment';

      const aiResult = await aiTutorService.generateReply({
        studentEmail: email,
        institutionId,
        program,
        classCode,
        pendingTask,
        contextModule: context.page || 'meet-eling',
        unitTitle: context.unit,
        message,
        history: history.slice(-6),
      });

      await pool
        .query(
          `INSERT INTO student_ai_chats (student_email, institution_id, context_module, user_message, ai_reply)
           VALUES (?, ?, ?, ?, ?)`,
          [email, institutionId, context.page || 'meet-eling', message, aiResult.reply]
        )
        .catch(() => {});

      res.json({
        reply: aiResult.reply,
        mood: 'talk',
        provider: aiResult.provider,
      });
      return;
    }

    // Public visitor or non-student role -> reuse existing Public Meet Eling Concierge
    const mappedHistory = history.slice(-8).map((h) => ({
      sender: (h.role === 'user' ? 'visitor' : 'eling') as 'visitor' | 'eling',
      text: h.content.slice(0, 600),
    }));
    const { reply, provider } = await generatePublicMeetElingReply(message.slice(0, 400), mappedHistory);
    res.json({
      reply,
      mood: 'talk',
      provider,
    });
  } catch (err) {
    next(err);
  }
});

// Public Partnership Inquiry (Persisted into Superadmin Helpdesk & Audit Logs)
router.post('/public/partnership-inquiry', authIpLimiter, async (req, res, next) => {
  try {
    const parsed = partnershipInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid partnership inquiry payload.',
      });
      return;
    }

    const { organizationName, email, organizationType, phone, notes } = parsed.data;
    const ticketId = `PARTNER-${Date.now().toString().slice(-6)}`;
    const subject = `Partnership Inquiry: ${organizationName} (${organizationType})`;
    const description = [
      `Organization: ${organizationName}`,
      `Category: ${organizationType}`,
      `Official Email: ${email}`,
      phone ? `Phone / WhatsApp: ${phone}` : null,
      notes ? `Notes: ${notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    await pool.query(
      `INSERT INTO support_tickets
         (ticket_id, subject, status, last_updated, category, priority, created_by_email, description, institution_id)
       VALUES (?, ?, 'Open', 'Just now', 'Institution Setup', 'High', ?, ?, 1)`,
      [ticketId, subject.slice(0, 255), email, description]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'PARTNERSHIP_INQUIRY',
      details: `Public partnership inquiry ${ticketId} from ${organizationName} (${email})`,
      userName: organizationName,
      userRole: 'public',
      ipAddress: req.ip || '127.0.0.1',
      institutionId: 1,
    });

    res.status(201).json(
      ApiResponse.created(
        { ticketId, organizationName, email, organizationType },
        'Partnership inquiry submitted successfully'
      )
    );
  } catch (err) {
    next(err);
  }
});

// Public Certificate & Raport Verification (QR Code / Credential ID lookup)
router.get('/public/verify/:code', async (req, res, next) => {
  try {
    const record = await reportCertificateService.verifyByCode(String(req.params.code || ''));
    if (!record) {
      res.status(404).json({
        success: false,
        message: 'Credential not found. Please check the verification code or certificate number.',
      });
      return;
    }
    res.json(ApiResponse.ok(record, 'Credential verification result'));
  } catch (err) {
    next(err);
  }
});

// Interactive API Documentation endpoint
router.get('/docs', (req, res) => {
  res.json(ApiResponse.ok({
    title: 'Elingways Digital English Village REST API',
    version: '2.0.0-enterprise',
    institution: 'Universitas Sugeng Hartono (USH)',
    architecture: 'Express + TypeScript + MySQL (XAMPP)',
    authStrategy: 'JWT Bearer Authentication (Role-Based Access Control)',
    modules: [
      { prefix: '/api/auth', description: 'Authentication & Session (Login, Refresh, Change Password, Me, Logout)' },
      { prefix: '/api/admin/overview', description: 'Real-time aggregated KPIs & program timelines' },
      { prefix: '/api/admin/learners', description: 'Learner management, pagination, search, sorting & CSV export' },
      { prefix: '/api/admin/tutors', description: 'Tutor management, specialization & teaching hours' },
      { prefix: '/api/admin/classes', description: 'Timetable scheduling, room booking & capacity tracking' },
      { prefix: '/api/admin/courses', description: 'Course management, syllabus units & materials' },
      { prefix: '/api/admin/assessments', description: 'Quizzes, speaking assignments, rubrics & grading' },
      { prefix: '/api/admin/feedbacks', description: 'MasterFeedback workflow, scoring & personalized notes' },
      { prefix: '/api/admin/smf', description: 'Standardized Monitoring Framework (MOELAS, FUSPOEL, OSEL-OSE)' },
      { prefix: '/api/admin/reports', description: 'Analytics, class rankings & progress telemetry' },
      { prefix: '/api/admin/announcements', description: 'Targeted announcements & push notifications' },
      { prefix: '/api/admin/settings', description: 'Institution profile, branding color palette & timezone' },
      { prefix: '/api/admin/audit-logs', description: 'System audit trail & administrative action logs' },
      { prefix: '/api/admin/support', description: 'Helpdesk ticketing & knowledge base articles' },
      { prefix: '/api/teacher/*', description: 'Educator dashboard, classes, schedules, grading, MasterFeedback, student roster & materials' },
      { prefix: '/api/student/*', description: 'Student dashboard, learning path progress, assignment submissions, quiz progress & feedbacks' },
      { prefix: '/api/superadmin/*', description: 'Global institutions, users, catalogue, content, assessments, tickets, settings & system metrics' },
      { prefix: '/api/files/*', description: 'Secure binary file upload (magic-byte validated) & authenticated attachment download' },
    ],
  }, 'Elingways API Specification & Capabilities'));
});

export default router;
