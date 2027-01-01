"use client";

import { useCallback, useEffect, useRef } from "react";

const ACTIVITY_EVENTS = [
  "mousemove",
  "scroll",
  "keydown",
  "touchstart",
  "wheel",
  "pointerdown",
] as const;

const SESSION_KEY = "eling:idle-center-shown";
const RETRY_MS = 8000;

/**
 * Apakah mode tengah harus diblokir sekarang?
 * - tab tidak aktif
 * - user sedang fokus di form (input/textarea/select/contentEditable)
 * - ada video yang sedang diputar
 * - ada modal/dialog terbuka ([aria-modal="true"], <dialog open>,
 *   atau elemen bertanda data-eling-block-idle yang terlihat)
 * Elemen milik Eling sendiri ([data-eling-root]) tidak ikut memblokir.
 */
export function isElingIdleBlocked(): boolean {
  if (typeof document === "undefined") return true;
  if (document.hidden) return true;

  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    !active.closest("[data-eling-root]") &&
    (active.tagName === "INPUT" ||
      active.tagName === "TEXTAREA" ||
      active.tagName === "SELECT" ||
      active.isContentEditable)
  ) {
    return true;
  }

  const videos = document.querySelectorAll("video");
  for (const video of Array.from(videos)) {
    if (!video.paused && !video.ended) return true;
  }

  const blockers = document.querySelectorAll(
    '[aria-modal="true"], dialog[open], [data-eling-block-idle]',
  );
  for (const el of Array.from(blockers)) {
    if (el.closest("[data-eling-root]")) continue;
    const rect = (el as HTMLElement).getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return true;
  }
  return false;
}

export interface UseElingIdleOptions {
  /** Matikan total (mode Diam/Sembunyikan, Assessment, chat terbuka, dll). */
  enabled: boolean;
  /** Diam berapa lama sebelum onIdle dipanggil. Default staging: 30 detik. */
  timeoutMs?: number;
  /** Maksimal sekali per sesi browser. Default true. */
  oncePerSession?: boolean;
  /** Pengecekan tambahan sesaat sebelum memicu (video/form/modal/chat). */
  isBlocked?: () => boolean;
  /** Dipanggil saat user benar-benar diam selama timeoutMs. */
  onIdle: () => void;
  /**
   * Dipanggil pada setiap aktivitas user di luar Eling.
   * Dipakai untuk memundurkan Eling dari tengah halaman.
   */
  onActivity?: (event: Event) => void;
}

/**
 * Deteksi idle untuk mode tengah Eling.
 * Timer di-reset tiap mouse/scroll/ketikan/sentuhan; bila saat jatuh
 * tempo sedang terhalang (form/video/modal/tab), dicek lagi tiap 8 detik
 * tanpa menunggu input baru. Sekali per sesi dicatat di sessionStorage.
 */
export function useElingIdle(options: UseElingIdleOptions) {
  const { enabled, timeoutMs = 30000, oncePerSession = true } = options;
  const callbacksRef = useRef(options);
  callbacksRef.current = options;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownRef = useRef(false);

  const alreadyShown = useCallback(() => {
    if (!oncePerSession) return false;
    if (shownRef.current) return true;
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      return false;
    }
  }, [oncePerSession]);

  const markShown = useCallback(() => {
    if (!oncePerSession) return;
    shownRef.current = true;
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* sessionStorage tidak tersedia: cukup ingatan komponen */
    }
  }, [oncePerSession]);

  const schedule = useCallback(
    (delay: number) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        const cb = callbacksRef.current;
        if (!cb.enabled || alreadyShown()) return;
        if (cb.isBlocked?.()) {
          schedule(RETRY_MS);
          return;
        }
        markShown();
        cb.onIdle();
      }, delay);
    },
    [alreadyShown, markShown],
  );

  /** Reset timer dari awal (mis. setelah Eling pulang ke pojok). */
  const reset = useCallback(() => {
    if (callbacksRef.current.enabled && !alreadyShown()) schedule(timeoutMs);
  }, [alreadyShown, schedule, timeoutMs]);

  useEffect(() => {
    if (!enabled || alreadyShown()) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    schedule(timeoutMs);

    const onActivity = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("[data-eling-root]")) {
        // Aktivitas di Eling/chat sendiri: jangan picu mundur,
        // tapi tetap tunda mode tengah berikutnya.
        schedule(timeoutMs);
        return;
      }
      callbacksRef.current.onActivity?.(event);
      schedule(timeoutMs);
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (timerRef.current) clearTimeout(timerRef.current);
      } else {
        schedule(timeoutMs);
      }
    };

    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, timeoutMs, alreadyShown, schedule]);

  return { reset, markShown, alreadyShown };
}
