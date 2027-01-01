/**
 * Tipe publik paket Eling.
 * Tidak ada dependensi tambahan: hanya React bawaan proyek Next.js Anda.
 */

/** Mode tampilan yang bisa dipilih user. */
export type ElingMode = "active" | "quiet" | "hidden";

/** Bahasa sapaan/pop-up. Isi chat tetap boleh campur ID/EN. */
export type ElingLocale = "en" | "id";

/** Mood hasil jawaban chat; menggerakkan pose maskot. */
export type ElingMood = "talk" | "happy" | "confused" | "sleep";

/**
 * Konteks halaman yang dikirim ke Meet Eling yang sudah ada.
 * `assessment: true` membuat Eling tidur dan menolak membantu soal
 * (guard di client + wajib diverifikasi lagi di server).
 */
export interface ElingContext {
  /** Route/halaman saat ini, mis. "/programs" atau "/learnspace/unit-3". */
  page?: string;
  /** Program yang sedang dibuka, mis. "TRIUMPH". */
  program?: string;
  /** Unit LearnSpace yang sedang dibuka, bila ada. */
  unit?: string;
  /** true selama Assessment Tasks berjalan. */
  assessment?: boolean;
  /** Konteks tambahan bebas dari aplikasi Anda. */
  [key: string]: unknown;
}

export interface ElingChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ElingChatRequest {
  message: string;
  history: ElingChatMessage[];
  context: ElingContext;
  locale: ElingLocale;
}

export interface ElingChatResult {
  text: string;
  mood?: ElingMood;
}

/** Callback streaming: dipanggil tiap potongan jawaban tiba. */
export interface ElingStreamCallbacks {
  /** Potongan teks baru (delta), bukan teks kumulatif. */
  onToken?: (delta: string) => void;
  /** Status bebas untuk header chat, mis. "Eling is thinking…". */
  onStatus?: (status: string) => void;
}

/**
 * Handler chat kustom. Sambungkan ke Meet Eling yang sudah ada
 * (endpoint/fungsi yang sama dengan panel hero), jangan buat AI kedua.
 * Kunci API tidak pernah boleh ada di handler client ini.
 */
export type ElingSendHandler = (
  request: ElingChatRequest,
  callbacks: ElingStreamCallbacks,
) => Promise<ElingChatResult>;
