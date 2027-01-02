import { pool } from '../config/db.ts';

export interface AiTutorContext {
  studentEmail: string;
  institutionId: number;
  program: string;
  classCode: string;
  pendingTask: string;
  contextModule?: string;
  unitTitle?: string;
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface RagSource {
  title: string;
  unitLabel: string;
  type: string;
}

export interface AiTutorResult {
  reply: string;
  provider: 'gemini' | 'openai' | 'pedagogical-fallback';
  quotaRemaining: number;
  dailyLimit: number;
  sources: RagSource[];
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'what', 'how', 'can', 'you', 'your',
  'help', 'please', 'about', 'yang', 'dan', 'untuk', 'dengan', 'ini', 'itu', 'apa', 'bagaimana',
  'bisa', 'tolong', 'saya', 'aku', 'kamu', 'dari', 'pada', 'atau', 'adalah', 'dalam', 'ke', 'di',
]);

const ID_EN_SYNONYMS: Record<string, string[]> = {
  perkenalan: ['introduction', 'greeting', 'introduce', 'self'],
  kenalan: ['introduction', 'greeting', 'introduce'],
  sapaan: ['greeting', 'hello', 'introduction'],
  bicara: ['speaking', 'conversation', 'pronunciation', 'fluency'],
  ngomong: ['speaking', 'conversation', 'fluency'],
  percakapan: ['conversation', 'speaking', 'dialogue'],
  menulis: ['writing', 'essay', 'paragraph', 'academic'],
  tulisan: ['writing', 'essay', 'paragraph'],
  esai: ['essay', 'writing', 'academic'],
  paragraf: ['paragraph', 'writing'],
  membaca: ['reading', 'comprehension', 'passage'],
  mendengarkan: ['listening', 'audio', 'comprehension'],
  kosakata: ['vocabulary', 'words', 'idiom'],
  tata: ['grammar', 'tense', 'syntax', 'sentence'],
  kalimat: ['sentence', 'grammar', 'tense'],
  bisnis: ['business', 'workplace', 'corporate', 'glory'],
  kerja: ['workplace', 'business', 'career', 'interview'],
  presentasi: ['presentation', 'speaking', 'academic'],
  wawancara: ['interview', 'speaking', 'career'],
  kampus: ['campus', 'university', 'academic'],
  kuliah: ['academic', 'university', 'campus'],
  ujian: ['exam', 'test', 'toefl', 'ielts', 'quiz'],
  kuis: ['quiz', 'assessment', 'test'],
  jadwal: ['schedule', 'class', 'live', 'session'],
  nilai: ['score', 'grade', 'progress', 'feedback'],
  skor: ['score', 'grade', 'progress'],
  pengumuman: ['announcement', 'notice', 'update'],
};

function extractKeywords(text: string): string[] {
  const baseWords = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  const expanded = new Set<string>(baseWords);
  for (const w of baseWords) {
    const mapped = ID_EN_SYNONYMS[w];
    if (mapped) {
      for (const syn of mapped) expanded.add(syn);
    }
  }
  return Array.from(expanded).slice(0, 18);
}

interface RetrievedChunk {
  source: RagSource;
  snippet: string;
  score: number;
}

async function retrieveCurriculumContext(ctx: AiTutorContext): Promise<RetrievedChunk[]> {
  const keywords = extractKeywords(`${ctx.message} ${ctx.unitTitle || ''} ${ctx.program}`);
  const chunks: RetrievedChunk[] = [];

  try {
    const [[lcRows], [lsuRows], [courseRows], [matRows], [schedRows], [quizRows], [fbRows], [annRows]]: any =
      await Promise.all([
        pool
          .query(
            `SELECT program_code, unit_number, unit_title, content_type, title, description, learning_objectives, body_text
             FROM learning_contents
             WHERE COALESCE(institution_id, 1) = ? AND status = 'Published'
             ORDER BY unit_number ASC, id DESC LIMIT 60`,
            [ctx.institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT program_code, course_title, unit_number, unit_title, vocabulary_json, watch_json, smartbook_json
             FROM learnspace_units
             WHERE (institution_id = ? OR institution_id = 1) AND status = 'Published'
             ORDER BY unit_number ASC, id DESC LIMIT 20`,
            [ctx.institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT title, program, description
             FROM courses
             WHERE COALESCE(institution_id, 1) = ? AND status = 'Published'
             ORDER BY id DESC LIMIT 30`,
            [ctx.institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT title, class_code, type, description
             FROM teacher_materials
             WHERE COALESCE(institution_id, 1) = ?
             ORDER BY id DESC LIMIT 30`,
            [ctx.institutionId]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT class_code, class_name, topic, day_label, time_slot, room_platform, status
             FROM teaching_schedules
             WHERE COALESCE(institution_id, 1) = ?
               AND (class_code = ? OR program LIKE ?)
               AND status IN ('Upcoming', 'Live Now')
             ORDER BY id ASC LIMIT 4`,
            [ctx.institutionId, ctx.classCode, `%${ctx.program.split(' ')[0] || ''}%`]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT quiz_key, score, attempts_used
             FROM student_quiz_attempts
             WHERE student_email = ? AND score IS NOT NULL
             ORDER BY updated_at DESC LIMIT 8`,
            [ctx.studentEmail]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT category, feedback_text, author_name, date_label
             FROM teacher_feedbacks
             WHERE student_email = ?
             ORDER BY id DESC LIMIT 3`,
            [ctx.studentEmail]
          )
          .catch(() => [[]]),
        pool
          .query(
            `SELECT title, content, publish_date, type
             FROM announcements
             WHERE COALESCE(institution_id, 1) = ? AND status = 'Published'
             ORDER BY is_pinned DESC, id DESC LIMIT 3`,
            [ctx.institutionId]
          )
          .catch(() => [[]]),
      ]);

    const scoreText = (haystack: string, titleText: string, programBoost: boolean) => {
      const h = haystack.toLowerCase();
      const t = titleText.toLowerCase();
      let score = programBoost ? 2 : 0;
      for (const kw of keywords) {
        if (t.includes(kw)) score += 4;
        else if (h.includes(kw)) score += 2;
      }
      return score;
    };

    const progLower = String(ctx.program || '').toLowerCase();

    for (const u of lsuRows || []) {
      const progMatch =
        Boolean(u.program_code) && progLower.includes(String(u.program_code).toLowerCase());
      try {
        const vocab = JSON.parse(u.vocabulary_json || '[]');
        const videos = JSON.parse(u.watch_json || '[]');
        const chapters = JSON.parse(u.smartbook_json || '[]');
        const vocabStr = Array.isArray(vocab)
          ? vocab.map((v: any) => `${v.word}: ${v.definition}`).join('; ')
          : '';
        const transcriptStr = Array.isArray(videos)
          ? videos.map((v: any) => `${v.title}: ${v.overview || ''} ${v.transcript || ''}`).join(' ')
          : '';
        const bookStr = Array.isArray(chapters)
          ? chapters
              .map((ch: any) => {
                const blocks = [
                  ...(ch.tabs?.content || []),
                  ...(ch.tabs?.key_points || []),
                  ...(ch.tabs?.examples || []),
                ];
                const blockTexts = blocks.map((b: any) => {
                  const parts = [b.heading, b.text, b.caption];
                  if (Array.isArray(b.cards)) {
                    parts.push(b.cards.map((c: any) => `${c.front}: ${c.back}`).join('; '));
                  }
                  if (Array.isArray(b.items)) {
                    parts.push(b.items.map((it: any) => `${it.title}: ${it.content}`).join('; '));
                  }
                  if (Array.isArray(b.rows)) {
                    parts.push(b.rows.map((r: any) => (Array.isArray(r) ? r.join(' | ') : '')).join('; '));
                  }
                  return parts.filter(Boolean).join(' ');
                });
                return `${ch.number} ${ch.title}: ${blockTexts.join(' ')}`;
              })
              .join(' ')
          : '';
        const combined = [u.course_title, u.unit_title, vocabStr, transcriptStr, bookStr]
          .filter(Boolean)
          .join(' — ');
        const sc = scoreText(combined, `${u.unit_title} ${vocabStr}`, progMatch);
        if (sc > 0) {
          chunks.push({
            source: {
              title: `Unit ${u.unit_number}: ${u.unit_title}`,
              unitLabel: `${u.course_title} (LearnSpace)`,
              type: 'learnspace_unit',
            },
            snippet: combined.slice(0, 420),
            score: sc + 3,
          });
        }
      } catch {
        // Ignore malformed unit JSON
      }
    }

    for (const r of lcRows || []) {
      const combined = [r.unit_title, r.title, r.description, r.learning_objectives, r.body_text]
        .filter(Boolean)
        .join(' — ');
      const progMatch =
        Boolean(r.program_code) && progLower.includes(String(r.program_code).toLowerCase());
      const sc = scoreText(combined, `${r.unit_title || ''} ${r.title || ''}`, progMatch);
      if (sc > 0) {
        const typeLabel =
          r.content_type === 'watch_explore'
            ? 'Watch & Explore'
            : r.content_type === 'gamified'
              ? 'Gamified'
              : 'SmartBook';
        chunks.push({
          source: {
            title: String(r.title || r.unit_title || 'LearnSpace Unit'),
            unitLabel: `Unit ${r.unit_number || 1} (${typeLabel})`,
            type: 'learnspace',
          },
          snippet: combined.slice(0, 360),
          score: sc + 1,
        });
      }
    }

    for (const c of courseRows || []) {
      const combined = [c.title, c.program, c.description].filter(Boolean).join(' — ');
      const progMatch = Boolean(c.program) && progLower.includes(String(c.program).toLowerCase());
      const sc = scoreText(combined, String(c.title || ''), progMatch);
      if (sc > 1) {
        chunks.push({
          source: {
            title: String(c.title || 'Course'),
            unitLabel: String(c.program || 'Course'),
            type: 'course',
          },
          snippet: combined.slice(0, 280),
          score: sc,
        });
      }
    }

    for (const m of matRows || []) {
      const combined = [m.title, m.class_code, m.description].filter(Boolean).join(' — ');
      const classMatch =
        Boolean(m.class_code) &&
        String(ctx.classCode || '').toLowerCase() === String(m.class_code).toLowerCase();
      const sc = scoreText(combined, String(m.title || ''), classMatch);
      if (sc > 1) {
        chunks.push({
          source: {
            title: String(m.title || 'Class Material'),
            unitLabel: String(m.class_code || 'Material'),
            type: 'material',
          },
          snippet: combined.slice(0, 280),
          score: sc,
        });
      }
    }
    const msgLower = String(ctx.message || '').toLowerCase();
    const asksSchedule = /\b(jadwal|schedule|kelas|class|kapan|when|zoom|live|sesi|session|tutor)\b/i.test(msgLower);
    const asksScore = /\b(nilai|skor|score|grade|kelemahan|weak|progress|hasil|feedback|evaluasi)\b/i.test(msgLower);
    const asksAnn = /\b(pengumuman|announcement|info|berita|notice|update|terbaru)\b/i.test(msgLower);

    if (Array.isArray(schedRows) && schedRows.length > 0 && asksSchedule) {
      const schedSummary = schedRows
        .map((s: any) => `${s.day_label} ${s.time_slot} — ${s.topic} (${s.room_platform || 'Online'}, ${s.status})`)
        .join(' | ');
      chunks.push({
        source: {
          title: `Jadwal Kelas ${ctx.classCode}`,
          unitLabel: 'Live Schedule',
          type: 'schedule',
        },
        snippet: schedSummary.slice(0, 320),
        score: 25,
      });
    }

    if ((Array.isArray(quizRows) && quizRows.length > 0 || Array.isArray(fbRows) && fbRows.length > 0) && asksScore) {
      const scores = (quizRows || []).map((q: any) => Number(q.score || 0));
      const avg = scores.length > 0 ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : null;
      const lowest = (quizRows || []).reduce(
        (min: any, cur: any) => (!min || Number(cur.score) < Number(min.score) ? cur : min),
        null
      );
      const latestFb = (fbRows || [])[0];
      const parts: string[] = [];
      if (avg !== null) parts.push(`Rata-rata skor kuis: ${avg}/100 (${scores.length} asesmen)`);
      if (lowest) parts.push(`Area fokus utama: ${lowest.quiz_key} (${lowest.score}/100)`);
      if (latestFb) parts.push(`Feedback terakhir dari ${latestFb.author_name}: "${String(latestFb.feedback_text || '').slice(0, 120)}"`);
      if (parts.length > 0) {
        chunks.push({
          source: {
            title: 'Ringkasan Nilai & Feedback',
            unitLabel: 'Personal Progress',
            type: 'progress',
          },
          snippet: parts.join(' — ').slice(0, 320),
          score: 26,
        });
      }
    }

    if (Array.isArray(annRows) && annRows.length > 0 && asksAnn) {
      const annSummary = annRows
        .map((a: any) => `[${a.publish_date || 'Terbaru'}] ${a.title}: ${String(a.content || '').slice(0, 90)}`)
        .join(' | ');
      chunks.push({
        source: {
          title: 'Pengumuman Kampus Terbaru',
          unitLabel: 'Announcements',
          type: 'announcement',
        },
        snippet: annSummary.slice(0, 320),
        score: 25,
      });
    }
  } catch {
    return [];
  }

  return chunks.sort((a, b) => b.score - a.score).slice(0, 3);
}

const DEFAULT_DAILY_QUOTA = Math.max(
  5,
  Number(process.env.AI_DAILY_QUOTA_PER_STUDENT || 40) || 40
);

function buildStudioGuidance(moduleName: string): string {
  const m = moduleName.toLowerCase();
  if (m.includes('writing')) {
    return 'Act as an academic English writing editor. Highlight 1 strength, 1 concrete grammar/cohesion correction, and 1 revised sample sentence.';
  }
  if (m.includes('speaking')) {
    return 'Act as an English pronunciation and fluency coach. Give specific stress/intonation guidance and 1 natural follow-up speaking prompt.';
  }
  if (m.includes('scenario') || m.includes('role')) {
    return 'Act as an interactive role-play partner. Respond naturally in character, then add one concise coaching tip in brackets.';
  }
  if (m.includes('assessment') || m.includes('quiz')) {
    return 'Act as an exam preparation tutor (TOEFL/IELTS/CEFR). Guide the learner with a clear hint without giving away direct exam answers.';
  }
  return 'Act as Eling, a friendly, concise English learning co-facilitator for university/school learners.';
}

function buildFallbackReply(ctx: AiTutorContext, retrieved: RetrievedChunk[]): string {
  const lower = ctx.message.toLowerCase();
  const isIndonesian =
    /\b(apa|bagaimana|tolong|bisa|jelaskan|contoh|belajar|materi|saya|aku|gimana|kenapa|dong)\b/i.test(
      ctx.message
    );
  const mod = String(ctx.contextModule || '').toLowerCase();

  if (retrieved.length > 0) {
    const top = retrieved[0]!;
    if (isIndonesian) {
      return `Halo! Berdasarkan ${top.source.unitLabel} — ${top.source.title} di akun kamu:\n\n${top.snippet.slice(0, 260)}\n\nAda bagian tertentu yang ingin kamu diskusikan atau latih bersama Eling sekarang?`;
    }
    return `Great question! Based on ${top.source.unitLabel} — ${top.source.title} in your account:\n\n${top.snippet.slice(0, 260)}\n\nWould you like to practice or explore any part of this together?`;
  }

  if (mod.includes('writing') || lower.includes('essay') || lower.includes('paragraph') || lower.includes('writing')) {
    return isIndonesian
      ? `Tips cepat menulis bahasa Inggris di ${ctx.program}: mulai dengan kalimat utama (*topic sentence*) yang jelas, sambungkan ide pakai *Furthermore / However*, lalu cek kesesuaian subjek-kata kerja. Kirim 2–3 kalimat draf kamu di sini, nanti Eling bantu perbaiki!`
      : `Quick writing tip for ${ctx.program}: open with a clear topic sentence, link ideas with transitions ("Furthermore", "However"), and check subject-verb agreement. Paste 2–3 sentences here and I will polish them with you!`;
  }
  if (mod.includes('speaking') || lower.includes('speaking') || lower.includes('pronunciation') || lower.includes('accent')) {
    return isIndonesian
      ? 'Supaya speaking makin lancar dan jelas: beri penekanan suku kata sebelum akhiran "-tion" dan "-ity" (contoh: com-mu-ni-CA-tion, u-ni-VER-si-ty), lalu jeda singkat di tiap koma. Mau latihan dialog singkat bareng Eling?'
      : 'For clearer, more natural speaking: stress the syllable right before "-tion" and "-ity" (com-mu-ni-CA-tion, u-ni-VER-si-ty) and pause briefly at commas. Would you like a quick 2-turn practice dialogue?';
  }
  if (lower.includes('mistake') || lower.includes('grammar') || lower.includes('tense')) {
    return isIndonesian
      ? 'Tips grammar praktis: pakai *Simple Past* untuk kejadian selesai di waktu lampau yang spesifik ("Yesterday I joined the class"), dan *Present Perfect* untuk pengalaman hingga sekarang ("I have practiced English this week"). Coba kirim 1 kalimat untuk kita cek bareng!'
      : 'Easy grammar rule: use Simple Past for finished actions at a specific time ("Yesterday I attended class") and Present Perfect for ongoing experience ("I have practiced this skill all week"). Send me one sentence and let us check it together!';
  }
  return isIndonesian
    ? `Halo, Eling siap bantu kamu di ${ctx.program}. Kamu bisa tanya penjelasan materi, minta contoh kalimat, cek grammar, atau latihan percakapan. Tulis saja pertanyaanmu di sini ya.`
    : `Hi, I am here to help with ${ctx.program}. You can ask for clear explanations, sentence examples, grammar checks, or a casual practice conversation. Just type your question anytime.`;
}

function humanizeTutorReply(text: string): string {
  return String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const aiTutorService = {
  async generateReply(ctx: AiTutorContext): Promise<AiTutorResult> {
    const dailyLimit = DEFAULT_DAILY_QUOTA;
    let usedToday = 0;

    try {
      const [rows]: any = await pool.query(
        `SELECT COUNT(*) AS cnt
         FROM student_ai_chats
         WHERE institution_id = ? AND student_email = ?
           AND created_at >= CURDATE()`,
        [ctx.institutionId, ctx.studentEmail]
      );
      usedToday = Number(rows[0]?.cnt || 0);
    } catch {
      usedToday = 0;
    }

    const quotaRemaining = Math.max(0, dailyLimit - usedToday - 1);
    const retrieved = await retrieveCurriculumContext(ctx);
    const sources = retrieved.map((r) => r.source);
    const fallbackReply = buildFallbackReply(ctx, retrieved);

    if (usedToday >= dailyLimit) {
      return {
        reply: `${fallbackReply} (Daily external AI quota reached: ${dailyLimit}/${dailyLimit}; using offline curriculum guide until tomorrow.)`,
        provider: 'pedagogical-fallback',
        quotaRemaining: 0,
        dailyLimit,
        sources,
      };
    }

    const learningContext = `Program: ${ctx.program}, Class: ${ctx.classCode}, Pending Task: ${ctx.pendingTask}${
      ctx.unitTitle ? `, Unit: ${ctx.unitTitle}` : ''
    }`;
    const ragBlock =
      retrieved.length > 0
        ? `\n\nRelevant ELINGWAY Curriculum Knowledge (prioritize these facts when answering):\n${retrieved
            .map((r, i) => `[${i + 1}] ${r.source.unitLabel} — ${r.source.title}: ${r.snippet}`)
            .join('\n')}`
        : '';
    const studioInstruction = buildStudioGuidance(ctx.contextModule || 'meet-eling');
    const historyBlock =
      Array.isArray(ctx.history) && ctx.history.length > 0
        ? `\n\nRecent conversation:\n${ctx.history
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'Student' : 'Eling'}: ${h.content.slice(0, 500)}`)
            .join('\n')}`
        : '';
    const systemPrompt = `${studioInstruction}
Tone & Writing Style (STRICT):
- Sound like a real, friendly human English tutor chatting naturally. Avoid robotic AI phrasing like "Tentu!" or "Sebagai asisten AI".
- NEVER use emojis of any kind.
- NEVER use long dashes (— or –). Use commas, periods, or colons instead.
- NEVER use markdown bold (**asterisks**). Write clean plain text.
- Default to friendly, easy-to-follow English unless the student clearly writes in Bahasa Indonesia, in which case explain naturally in Indonesian with clear English examples.
- Keep answers concise (3-5 short sentences or 2-3 brief points using "- "), include 1 practical example, and end with 1 short encouraging next step.
Learner Context: ${learningContext}.${ragBlock}${historyBlock}`;

    const extractInteractionsText = (interJson: any): string => {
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
          const partText = out.parts
            .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
            .join(' ')
            .trim();
          if (partText) return partText;
        }
        if (Array.isArray(out?.content)) {
          const contentText = out.content
            .map((c: any) => (typeof c?.text === 'string' ? c.text : ''))
            .join(' ')
            .trim();
          if (contentText) return contentText;
        }
      }
      if (typeof interJson?.output?.text === 'string' && interJson.output.text.trim()) {
        return interJson.output.text.trim();
      }
      if (typeof interJson?.text === 'string' && interJson.text.trim()) {
        return interJson.text.trim();
      }
      return '';
    };

    // 1. Primary: Google Gemini Interactions API (fast flash-lite + configured model)
    const geminiKey = process.env.GEMINI_API_KEY;
    const geminiModel = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
    if (geminiKey) {
      const candidateModels = Array.from(
        new Set(['gemini-3.5-flash-lite', geminiModel].filter(Boolean))
      );

      for (const modelName of candidateModels) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 15000);
          const interRes = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/interactions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiKey,
              },
              signal: controller.signal,
              body: JSON.stringify({
                model: modelName,
                input: `${systemPrompt}\n\nStudent message: ${ctx.message}`,
              }),
            }
          );
          clearTimeout(timer);
          if (interRes.ok) {
            const interJson: any = await interRes.json();
            const candidate = extractInteractionsText(interJson);
            if (candidate.length > 5) {
              return {
                reply: humanizeTutorReply(candidate),
                provider: 'gemini',
                quotaRemaining,
                dailyLimit,
                sources,
              };
            }
          }
        } catch {
          // Try next candidate model
        }
      }

      // Secondary Gemini fallback: standard generateContent endpoint (only for standard AIza keys)
      if (!geminiKey.startsWith('AQ.')) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 6000);
          const llmRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
              geminiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                contents: [
                  {
                    parts: [{ text: `${systemPrompt}\n\nStudent message: ${ctx.message}` }],
                  },
                ],
              }),
            }
          );
          clearTimeout(timer);
          if (llmRes.ok) {
            const llmJson: any = await llmRes.json();
            const candidate = llmJson?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (typeof candidate === 'string' && candidate.trim().length > 5) {
              return {
                reply: candidate.trim(),
                provider: 'gemini',
                quotaRemaining,
                dailyLimit,
                sources,
              };
            }
          }
        } catch {
          // Fall through to OpenAI or pedagogical fallback
        }
      }
    }

    // 2. Secondary: OpenAI API (when OPENAI_API_KEY is configured)
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const oaRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
            max_tokens: 220,
            temperature: 0.6,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: ctx.message },
            ],
          }),
        });
        clearTimeout(timer);
        if (oaRes.ok) {
          const oaJson: any = await oaRes.json();
          const candidate = oaJson?.choices?.[0]?.message?.content;
          if (typeof candidate === 'string' && candidate.trim().length > 10) {
            return {
              reply: candidate.trim(),
              provider: 'openai',
              quotaRemaining,
              dailyLimit,
              sources,
            };
          }
        }
      } catch {
        // Fall through to pedagogical fallback
      }
    }

    return {
      reply: humanizeTutorReply(fallbackReply),
      provider: 'pedagogical-fallback',
      quotaRemaining,
      dailyLimit,
      sources,
    };
  },
};
