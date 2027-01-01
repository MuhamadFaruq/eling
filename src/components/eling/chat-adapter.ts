import type {
  ElingChatRequest,
  ElingChatResult,
  ElingMood,
  ElingSendHandler,
} from "./types";

/**
 * Adapter chat Eling.
 *
 * Prinsip: satu otak. Panel ini memakai Meet Eling yang sudah ada,
 * bukan AI kedua. Kunci API tidak pernah ditaruh di frontend;
 * browser hanya memanggil endpoint server milik Anda sendiri.
 *
 * Kontrak endpoint (POST JSON):
 *   request : { message, history, context, locale }
 *   response: JSON { reply | text | message, mood? }
 *             atau stream teks biasa / text/event-stream (token mengalir,
 *             pose Eling berubah thinking -> talk saat token pertama tiba).
 */

function moodOf(value: unknown): ElingMood | undefined {
  return value === "talk" || value === "happy" || value === "confused" || value === "sleep"
    ? value
    : undefined;
}

async function readStream(
  body: ReadableStream<Uint8Array>,
  onToken?: (delta: string) => void,
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let buffer = "";
  let sse: boolean | null = null;

  const emit = (piece: string) => {
    if (!piece) return;
    text += piece;
    onToken?.(piece);
  };
  const emitSseLine = (line: string) => {
    if (!line.startsWith("data:")) return;
    const delta = line.slice(5).trim();
    if (!delta || delta === "[DONE]") return;
    // SSE boleh berisi JSON per baris: { "delta" | "content" | "reply": "..." }
    if (delta.startsWith("{")) {
      try {
        const parsed = JSON.parse(delta) as Record<string, unknown>;
        emit(String(parsed.delta ?? parsed.content ?? parsed.reply ?? ""));
        return;
      } catch {
        /* bukan JSON utuh: perlakukan sebagai teks */
      }
    }
    emit(delta);
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (sse === null) {
      sse = chunk.trimStart().startsWith("data:") || chunk.includes("\ndata:");
    }
    if (!sse) {
      // Stream teks mentah: pertahankan apa adanya, termasuk baris baru.
      emit(chunk);
      continue;
    }
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? ""; // baris terakhir mungkin belum utuh
    for (const line of lines) emitSseLine(line.trimEnd());
  }
  if (sse && buffer.trim()) emitSseLine(buffer.trim());
  return text;
}

/** Handler bawaan: POST ke endpoint server Anda (default /api/eling/chat). */
export function createFetchChatHandler(endpoint = "/api/eling/chat"): ElingSendHandler {
  return async (request, callbacks) => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      throw new Error(`Eling chat endpoint ${response.status}`);
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const data = (await response.json()) as Record<string, unknown>;
      const text = String(data.reply ?? data.text ?? data.message ?? "");
      if (!text) throw new Error("Eling chat endpoint returned no reply");
      callbacks.onToken?.(text);
      return { text, mood: moodOf(data.mood) ?? "talk" };
    }
    if (!response.body) throw new Error("Eling chat endpoint returned no body");
    const text = await readStream(response.body, callbacks.onToken);
    return { text, mood: "talk" };
  };
}

/* ------------------------------------------------------------------ */
/* DEMO SAJA — jawaban rule-based dari prototype staging.              */
/* Ini BUKAN AI sungguhan. Pakai hanya untuk mencoba tampilan/animasi  */
/* sebelum endpoint Meet Eling tersambung (prop demoMode).             */
/* ------------------------------------------------------------------ */

const DEMO_ANSWERS: Array<[RegExp, string]> = [
  [/terkunci|locked|kapan terbuka/i, "Assessment Tasks terbuka setelah Watch & Explore, Gamified Comprehension, dan SmartBook di unit yang sama selesai. Itu yang dinilai dan masuk raport."],
  [/assessment|ujian|soal|quiz|test/i, "Untuk Assessment saya tidak boleh membantu menjawab soal — itu bagian dari penilaianmu. Tapi saya bisa menjelaskan cara membuka unitnya atau urutan belajarnya."],
  [/toefl|ielts|toeic|triumph/i, "Untuk TOEFL/IELTS/TOEIC ambil TRIUMPH: latihan terstruktur, sesi berwaktu seperti ujian asli, dan evaluasi skor berkala. Target skormu berapa?"],
  [/shine|pemula|dasar|beginner/i, "SHINE untuk fondasi bahasa Inggris umum, dari pemula sampai lanjut — cocok untuk mahasiswa dan kebutuhan sehari-hari."],
  [/glory|kerja|kantor|business|profesional/i, "GLORY fokus bahasa Inggris dunia kerja: rapat, email, presentasi, wawancara. Kalau sekalian butuh skor TOEFL untuk melamar, kombinasikan dengan TRIUMPH."],
  [/exclusive|khusus|custom/i, "EXCLUSIVE program rancangan khusus untuk institusi dengan kebutuhan spesifik. Biasanya dimulai dari konsultasi dengan tim partnership."],
  [/program|pilih|cocok|mulai/i, "Boleh saya bantu pilihkan. Kamu mahasiswa, sudah kerja, atau mengejar skor TOEFL? Singkatnya: SHINE umum, GLORY kerja, TRIUMPH TOEFL/IELTS, EXCLUSIVE khusus institusi."],
  [/sertifikat|certificate|qr|verifikasi|verify/i, "Sertifikat Elingway bisa diverifikasi publik lewat QR/kode di sertifikatnya, tanpa login. Di halaman ini ada kolom Verify Certificate."],
  [/biaya|harga|bayar|cost|price/i, "Biaya ditentukan per kampus/institusi mitra, jadi saya tidak berani menyebut angka pasti. Tim partnership bisa memberi rincian resminya."],
  [/smf|moelas|fuspoel|osel|monitoring/i, "SMF kerangka pemantauannya: MOELAS memantau nilai, FUSPOEL pengalaman belajar, OSEL-OSE keterlibatan."],
  [/watch|video/i, "Watch & Explore langkah pertama tiap unit: tonton videonya, jawab pertanyaan pemantik, baru lanjut ke latihan."],
  [/gamified|game|permainan/i, "Gamified Comprehension latihan pemahaman berbentuk permainan. Dapat poin, bukan nilai akhir — tempat aman untuk mencoba dan salah."],
  [/smartbook|buku/i, "SmartBook buku digital tiap unit: materi, kosakata kunci, dan contoh kalimat yang selaras dengan video dan latihannya."],
  [/login|portal|akun|daftar/i, "Akun portal dibuatkan lewat kampus/sekolah mitra, bukan pendaftaran umum. Sudah terdaftar? Pakai tombol Log in / Access Portal."],
  [/partner|kampus|sekolah|perusahaan|kerja sama/i, "Untuk kampus, sekolah, dan perusahaan ada jalur Partner with Elingway: onboarding tenant, bulk enrollment, sampai sertifikat QR."],
  [/halo|hai|hello|hi\b/i, "Hello! Mau dibantu pilih program, persiapan TOEFL, atau cek sertifikat?"],
];

export function demoAnswer(question: string): ElingChatResult {
  for (const [pattern, text] of DEMO_ANSWERS) {
    if (pattern.test(question)) return { text, mood: "talk" };
  }
  return {
    text: "Hmm, itu di luar yang saya tahu pasti. Saya bisa bantu soal program (SHINE–EXCLUSIVE), TOEFL, sertifikat QR, SMF, dan portal. Untuk hal lain, tim Elingway lebih tepat. (Jawaban demo rule-based, bukan AI sungguhan.)",
    mood: "confused",
  };
}

/** Handler demo dengan jeda berpikir; hanya untuk prop demoMode. */
export const demoChatHandler: ElingSendHandler = async (request, callbacks) => {
  const thinkMs = Math.max(800, Math.min(1600, 750 + request.message.length * 14));
  await new Promise((resolve) => setTimeout(resolve, thinkMs));
  const result = demoAnswer(request.message);
  callbacks.onToken?.(result.text);
  return result;
};

export type { ElingChatRequest, ElingChatResult };
