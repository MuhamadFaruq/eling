"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createFetchChatHandler, demoChatHandler } from "./chat-adapter";
import { ElingChatRoom } from "./ElingChatRoom";
import { ElingMascot } from "./ElingMascot";
import type {
  ElingContext,
  ElingLocale,
  ElingMode,
  ElingSendHandler,
} from "./types";
import { isElingIdleBlocked, useElingIdle } from "./useElingIdle";

export interface ElingAssistantProps {
  /** Feature flag utama. false = tidak render sama sekali. */
  enabled?: boolean;
  /** Mode awal; pilihan user sesudahnya diingat (localStorage). */
  defaultMode?: ElingMode;
  /** Ingat pilihan Diam/Sembunyikan antar kunjungan. Default true. */
  persistMode?: boolean;
  /** true selama Assessment: Eling tidur, menolak membantu soal. */
  assessment?: boolean;
  /** Konteks halaman/program/unit yang dikirim ke Meet Eling. */
  context?: ElingContext;
  /** Bahasa sapaan & pop-up. Default "en" (sesuai staging). */
  locale?: ElingLocale;
  /** Folder aset di public/, default "/eling". */
  assetBasePath?: string;
  /** Endpoint server Meet Eling Anda. Default "/api/eling/chat". */
  chatEndpoint?: string;
  /**
   * Handler chat kustom (mengalahkan chatEndpoint).
   * Sambungkan ke Meet Eling yang sudah ada, jangan buat AI kedua.
   */
  onSendMessage?: ElingSendHandler;
  /**
   * Jawaban rule-based DEMO untuk mencoba tampilan/animasi.
   * Bukan AI sungguhan; matikan begitu endpoint tersambung.
   */
  demoMode?: boolean;
  /** Jeda sapaan awal. Default 750ms. */
  greetDelayMs?: number;
  /** Sapaan maksimal sekali per sesi browser. Default false (sekali per muat halaman). */
  greetOncePerSession?: boolean;
  /** Aktifkan mode tengah saat idle. Default true. */
  enableIdleCenter?: boolean;
  /** Diam berapa lama sebelum ke tengah. Default 30000ms. */
  idleTimeoutMs?: number;
  /** Diabaikan berapa lama di tengah sebelum pulang. Default 7000ms. */
  idleReturnMs?: number;
  /** Mode tengah maksimal sekali per sesi. Default true. */
  idleOncePerSession?: boolean;
  /** z-index dasar maskot (chat +100, bertengger +200). */
  zIndex?: number;
  onModeChange?: (mode: ElingMode) => void;
  onChatOpenChange?: (open: boolean) => void;
}

type Pose =
  | "idle" | "wave" | "move" | "land" | "watch" | "think" | "talk"
  | "happy" | "confused" | "sleep" | "hover" | "look" | "tap"
  | "stretch" | "delete";
type Location = "corner" | "center" | "perch";

interface BubbleAction {
  label: string;
  primary?: boolean;
  onClick?: () => void;
}
interface Bubble {
  content: ReactNode;
  actions: BubbleAction[];
  center: boolean;
}

const MODE_STORAGE_KEY = "eling:mode";
const GREET_SESSION_KEY = "eling:greeted";

/**
 * Eling melayang untuk Next.js/React (App Router & Pages Router).
 *
 * Alur staging yang dipertahankan persis:
 * diam di pojok kanan bawah -> say hello (tangan melambai + pop-up EN)
 * -> klik: AI room chat muncul, Eling terbang naik ke atas panel
 * (putaran hadap di tengah penerbangan, tidak menutupi judul/status)
 * -> pupil memperhatikan ketikan, berpikir, berbicara/senang
 * -> tutup: turun lagi ke pojok. Idle 30 detik: terbang ke tepat
 * tengah viewport sambil membesar menawarkan bantuan (sekali per sesi,
 * mundur saat ada aktivitas, diblokir form/video/modal/chat/Assessment).
 *
 * Pasang sekali di root layout. CSS diimpor terpisah di layout/_app:
 *   import "@/components/eling/eling.css";
 */
export function ElingAssistant(props: ElingAssistantProps) {
  const {
    enabled = true,
    defaultMode = "active",
    persistMode = true,
    context,
    locale = "en",
    assetBasePath = "/eling",
    chatEndpoint = "/api/eling/chat",
    onSendMessage,
    demoMode = false,
    greetDelayMs = 750,
    greetOncePerSession = false,
    enableIdleCenter = true,
    idleTimeoutMs = 30000,
    idleReturnMs = 7000,
    idleOncePerSession = true,
    zIndex,
    onModeChange,
    onChatOpenChange,
  } = props;
  const assessment = props.assessment ?? context?.assessment ?? false;

  const [mode, setMode] = useState<ElingMode>(defaultMode);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [location, setLocation] = useState<Location>("corner");
  const [pose, setPose] = useState<Pose>("idle");
  const [faceLeft, setFaceLeft] = useState(true);
  const [flipping, setFlipping] = useState(false);
  const [anticipating, setAnticipating] = useState(false);
  const [perched, setPerched] = useState(false);
  const [noAnim, setNoAnim] = useState(true);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [eyes, setEyes] = useState<{ x: number; y: number } | null>(null);
  const [hovering, setHovering] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [reduced, setReduced] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("Ready when you are");
  const [sending, setSending] = useState(false);
  const [thinking, setThinking] = useState(false);

  const effectiveMode: ElingMode = assessment ? "active" : mode;
  const big = location === "center";

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const chatRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const movingRef = useRef(false);
  const chatOpenedRef = useRef(false);
  const centerArrivedAtRef = useRef(0);
  const safeBottomRef = useRef<number | null>(null);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const poseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stateRef = useRef({
    mode: effectiveMode, assessment, chatOpen, location, pose,
    faceLeft, hovering, bubbleOpen: bubble !== null, reduced,
    input, messages, pos, enabled, sending,
  });
  stateRef.current = {
    mode: effectiveMode, assessment, chatOpen, location, pose,
    faceLeft, hovering, bubbleOpen: bubble !== null, reduced,
    input, messages, pos, enabled, sending,
  };

  const later = useCallback((fn: () => void, ms: number) => {
    const timer = setTimeout(fn, ms);
    timersRef.current.push(timer);
    return timer;
  }, []);

  useEffect(() => () => {
    for (const timer of timersRef.current) clearTimeout(timer);
    if (poseTimerRef.current) clearTimeout(poseTimerRef.current);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, []);

  /* ---------------- geometri posisi ---------------- */
  const wrapDims = useCallback((isBig: boolean) => {
    const mobile = window.innerWidth <= 560;
    return isBig
      ? mobile ? { w: 147, h: 166 } : { w: 212, h: 230 }
      : mobile ? { w: 92, h: 144 } : { w: 118, h: 168 };
  }, []);

  const safeBottom = useCallback(() => {
    if (safeBottomRef.current !== null) return safeBottomRef.current;
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom,0px)";
    document.body.appendChild(probe);
    safeBottomRef.current = probe.offsetHeight || 0;
    probe.remove();
    return safeBottomRef.current;
  }, []);

  const homePos = useCallback(() => {
    const d = wrapDims(false);
    return {
      x: window.innerWidth - d.w - 18,
      y: window.innerHeight - d.h - 18 - safeBottom(),
    };
  }, [safeBottom, wrapDims]);

  const centerPos = useCallback(() => {
    const d = wrapDims(true);
    return {
      x: Math.round((window.innerWidth - d.w) / 2),
      y: Math.round((window.innerHeight - d.h) / 2),
    };
  }, [wrapDims]);

  const perchPos = useCallback(() => {
    const btnH = window.innerWidth <= 560 ? 104 : 128;
    const rect = chatRef.current?.getBoundingClientRect();
    if (rect) {
      // Geser kiri-atas dari sudut panel: badan/tangan/sepatu berhenti
      // sebelum judul "Meet Eling" dan status di header chat.
      return { x: rect.left - 18, y: rect.top - btnH + 6 };
    }
    const panelW = Math.min(380, window.innerWidth - 24);
    const panelH = Math.max(340, Math.min(540, window.innerHeight - 196));
    const left = window.innerWidth - 18 - panelW;
    const top = window.innerHeight - safeBottom() - 18 - panelH;
    return { x: left - 18, y: top - btnH + 6 };
  }, [safeBottom]);

  const setEyesVisual = useCallback((vx: number, vy: number) => {
    // Arah visual di layar -> arah internal layer (terbalik saat face-left).
    setEyes({ x: stateRef.current.faceLeft ? -vx : vx, y: vy });
  }, []);

  /* ---------------- terbang melengkung + flip di udara ---------------- */
  const flyTo = useCallback((
    x: number,
    y: number,
    opts: {
      faceLeft?: boolean;
      duration?: number;
      arc?: number;
      anticipate?: boolean;
      onDone?: () => void;
    } = {},
  ) => {
    const wrap = wrapRef.current;
    const current = stateRef.current.pos ?? homePos();
    const needFlip =
      opts.faceLeft !== undefined && opts.faceLeft !== stateRef.current.faceLeft;
    const dx = x - current.x;
    setEyesVisual(dx > 12 ? 3.2 : dx < -12 ? -3.2 : 0, -1.6);

    if (stateRef.current.reduced || !wrap?.animate) {
      if (opts.faceLeft !== undefined) setFaceLeft(opts.faceLeft);
      setPos({ x, y });
      opts.onDone?.();
      return;
    }
    movingRef.current = true;
    const duration = opts.duration ?? 1120;
    const startFlight = () => {
      setAnticipating(false);
      const midX = (current.x + x) / 2 - (x < current.x ? 42 : -42);
      const midY = (current.y + y) / 2 - (opts.arc ?? 56);
      setPos({ x, y });
      const anim = wrap.animate(
        [
          { transform: `translate(${current.x}px, ${current.y}px)` },
          { transform: `translate(${midX}px, ${midY}px)`, offset: 0.55 },
          { transform: `translate(${x}px, ${y}px)` },
        ],
        { duration, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" },
      );
      if (needFlip) {
        later(() => {
          setFlipping(true);
          setFaceLeft(opts.faceLeft as boolean);
          later(() => setFlipping(false), 520);
        }, Math.round(duration * 0.42));
      }
      anim.onfinish = () => {
        anim.cancel();
        movingRef.current = false;
        opts.onDone?.();
      };
    };
    if (needFlip || opts.anticipate) {
      setAnticipating(true);
      later(startFlight, 240);
    } else {
      startFlight();
    }
  }, [homePos, later, setEyesVisual]);

  const turnInPlace = useCallback((nextFaceLeft: boolean, onDone?: () => void) => {
    if (nextFaceLeft === stateRef.current.faceLeft || stateRef.current.reduced) {
      setFaceLeft(nextFaceLeft);
      onDone?.();
      return;
    }
    setEyesVisual(nextFaceLeft ? -3.2 : 3.2, -1.2);
    setFlipping(true);
    setFaceLeft(nextFaceLeft);
    later(() => {
      setFlipping(false);
      onDone?.();
    }, 520);
  }, [later, setEyesVisual]);

  /* ---------------- pose & pop-up ---------------- */
  const settlePose = useCallback(() => {
    const s = stateRef.current;
    if (s.assessment) setPose("sleep");
    else if (s.chatOpen && s.input.trim()) setPose("watch");
    else setPose("idle");
  }, []);

  const poseFor = useCallback((ms: number, next: Pose, after?: () => void) => {
    if (poseTimerRef.current) clearTimeout(poseTimerRef.current);
    setPose(next);
    poseTimerRef.current = setTimeout(() => {
      settlePose();
      after?.();
    }, ms);
  }, [settlePose]);

  const hideBubble = useCallback(() => {
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    setBubble(null);
  }, []);

  const say = useCallback((
    content: ReactNode,
    actions: BubbleAction[],
    ms = 10000,
    center = false,
  ) => {
    setBubble({ content, actions, center });
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubble(null), ms);
  }, []);

  const idleResetRef = useRef<(() => void) | null>(null);
  // Diisi ulang tiap render agar timer selalu memanggil versi terbaru.
  const apiRef = useRef<{
    openChat: (question?: string) => void;
    closeChat: (after?: () => void) => void;
    greet: () => void;
    ask: (question: string) => void;
  }>({
    openChat: () => {},
    closeChat: () => {},
    greet: () => {},
    ask: () => {},
  });

  const returnToCorner = useCallback((after?: () => void) => {
    if (stateRef.current.location !== "center") {
      after?.();
      return;
    }
    if (movingRef.current) {
      later(() => returnToCorner(after), 320);
      return;
    }
    setLocation("corner");
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    hideBubble();
    setEyes(null);
    setPose("move");
    const home = homePos();
    flyTo(home.x, home.y, {
      faceLeft: true,
      duration: 1250,
      arc: 64,
      onDone: () => {
        poseFor(600, "land");
        idleResetRef.current?.();
        after?.();
      },
    });
  }, [flyTo, hideBubble, homePos, later, poseFor]);

  const scheduleReturn = useCallback((delay: number) => {
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    returnTimerRef.current = setTimeout(() => {
      if (stateRef.current.location !== "center") return;
      if (stateRef.current.hovering) scheduleReturn(4000);
      else returnToCorner();
    }, delay);
  }, [returnToCorner]);

  const triggerCenter = useCallback(() => {
    const s = stateRef.current;
    if (
      !s.enabled || s.mode !== "active" || s.assessment || s.chatOpen ||
      s.location === "center" || movingRef.current || document.hidden
    ) return;
    setLocation("center");
    hideBubble();
    setMenuOpen(false);
    setPose("move");
    const target = centerPos();
    // Berangkat menghadap arah jalan (kiri), berputar menyapa setibanya.
    flyTo(target.x, target.y, {
      faceLeft: true,
      anticipate: true,
      duration: 1350,
      arc: 74,
      onDone: () => {
        if (stateRef.current.location !== "center") return;
        centerArrivedAtRef.current = Date.now();
        poseFor(620, "land");
        later(() => {
          if (stateRef.current.location !== "center") return;
          turnInPlace(false, () => {
            if (stateRef.current.location !== "center") return;
            poseFor(3000, "wave");
            say(
              locale === "id" ? (
                <>Masih menjelajah? Saya bisa bantu menemukan <b>program yang tepat</b>.</>
              ) : (
                <>Still exploring? I can help you find the <b>right program</b>.</>
              ),
              [
                { label: "Chat", primary: true, onClick: () => apiRef.current.openChat() },
                { label: locale === "id" ? "Nanti saja" : "Not now", onClick: () => returnToCorner() },
              ],
              60000,
              true,
            );
            scheduleReturn(idleReturnMs);
          });
        }, stateRef.current.reduced ? 60 : 640);
      },
    });
  }, [centerPos, flyTo, hideBubble, idleReturnMs, later, locale, poseFor, returnToCorner, say, scheduleReturn, turnInPlace]);

  const noteActivity = useCallback((event: Event) => {
    if (stateRef.current.location !== "center") return;
    const grace = Date.now() - centerArrivedAtRef.current < 1300;
    if (event.type === "mousemove") {
      const mouse = event as MouseEvent;
      const current = stateRef.current.pos ?? centerPos();
      const d = wrapDims(true);
      const near =
        Math.hypot(mouse.clientX - (current.x + d.w / 2), mouse.clientY - (current.y + d.h / 2)) < 320;
      // Kursor mendekati/meng-hover Eling: jangan kabur dari user yang mau klik.
      if (stateRef.current.hovering || near || grace) return;
    } else if (grace && event.type === "pointerdown") {
      return;
    }
    returnToCorner();
  }, [centerPos, returnToCorner, wrapDims]);

  const greet = useCallback(() => {
    const s = stateRef.current;
    if (
      !s.enabled || s.mode !== "active" || s.assessment || s.chatOpen ||
      s.location !== "corner"
    ) return;
    if (greetOncePerSession) {
      try {
        if (window.sessionStorage.getItem(GREET_SESSION_KEY) === "1") return;
        window.sessionStorage.setItem(GREET_SESSION_KEY, "1");
      } catch { /* abaikan */ }
    }
    setLocation("corner");
    setPos(homePos());
    setFaceLeft(true);
    setEyes(null);
    poseFor(3400, "wave");
    say(
      locale === "id" ? (
        <>Halo! Saya <b>Eling</b>, teman belajar AI kamu. Ketuk saya dan mari ngobrol — program, TOEFL, sertifikat, apa saja!</>
      ) : (
        <>Hi there! I’m <b>Eling</b>, your AI learning buddy. Tap me and let’s chat — programs, TOEFL, certificates, anything!</>
      ),
      [
        { label: locale === "id" ? "Chat dengan Eling" : "Chat with Eling", primary: true, onClick: () => apiRef.current.openChat() },
        { label: locale === "id" ? "Nanti" : "Later" },
      ],
    );
  }, [greetOncePerSession, homePos, locale, poseFor, say]);

  /* ---------------- chat ---------------- */
  const fetchHandler = useMemo(
    () => createFetchChatHandler(chatEndpoint),
    [chatEndpoint],
  );

  const ask = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q || stateRef.current.sending) return;
    const history = stateRef.current.messages;
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setEyes(null);

    if (stateRef.current.assessment) {
      // Guard client: adapter/AI tidak dipanggil sama sekali.
      setPose("sleep");
      setStatus("Sleeping during your assessment");
      setThinking(true);
      later(() => {
        setThinking(false);
        setMessages((prev) => [...prev, {
          role: "assistant",
          content: "Saya lagi tidur selama Assessment 💤 Selesaikan dulu ujiannya — setelah itu saya bantu bahas hasilnya. Saya tidak membantu menjawab soal ujian.",
        }]);
        setPose("sleep");
      }, 700);
      return;
    }

    setSending(true);
    setThinking(true);
    setPose("think");
    setStatus("Eling is thinking…");
    const handler = onSendMessage ?? (demoMode ? demoChatHandler : fetchHandler);
    let streamed = "";
    let placeholderAdded = false;
    try {
      const result = await handler(
        {
          message: q,
          history,
          context: { ...context, assessment: false },
          locale,
        },
        {
          onStatus: (next) => setStatus(next),
          onToken: (delta) => {
            if (!delta) return;
            streamed += delta;
            const snapshot = streamed;
            const isFirstToken = !placeholderAdded;
            placeholderAdded = true;
            setThinking(false);
            setPose("talk");
            setStatus("Here’s my answer!");
            setMessages((prev) => {
              if (isFirstToken) {
                return [...prev, { role: "assistant", content: snapshot }];
              }
              const next = [...prev];
              next[next.length - 1] = { role: "assistant", content: snapshot };
              return next;
            });
          },
        },
      );
      const finalText = result.text || streamed;
      if (!placeholderAdded) {
        placeholderAdded = true;
        setMessages((prev) => [...prev, { role: "assistant", content: finalText }]);
      } else if (finalText !== streamed) {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: finalText };
          return next;
        });
      }
      // Durasi berbicara mengikuti panjang jawaban, bukan waktu tetap.
      const talkMs = Math.max(1800, Math.min(5200, 1300 + finalText.length * 24));
      if (result.mood === "confused") {
        poseFor(2600, "confused");
        setStatus("Hmm, let me point you to the team");
      } else if (result.mood === "happy") {
        poseFor(talkMs, "happy");
        setStatus("Here’s my answer!");
      } else if (result.mood === "sleep") {
        setPose("sleep");
      } else {
        poseFor(talkMs, "talk");
        setStatus("Here’s my answer!");
      }
    } catch {
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: demoMode
          ? "Demo chat sedang bermasalah. Coba lagi sebentar ya."
          : "I couldn’t reach Meet Eling just now. Please try again in a moment — if it keeps happening, the chat endpoint may not be connected yet.",
      }]);
      poseFor(2600, "confused");
      setStatus("Hmm, let me point you to the team");
    } finally {
      setSending(false);
      setThinking(false);
    }
  }, [context, demoMode, fetchHandler, later, locale, onSendMessage, poseFor]);

  const openChat = useCallback((question?: string) => {
    const s = stateRef.current;
    if (!s.enabled) return;
    if (s.mode === "hidden" && !s.assessment) {
      setMode("active");
      onModeChange?.("active");
      if (persistMode) {
        try { window.localStorage.setItem(MODE_STORAGE_KEY, "active"); } catch { /* abaikan */ }
      }
    }
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    hideBubble();
    setMenuOpen(false);
    if (s.chatOpen) {
      if (question) void ask(question);
      return;
    }
    setChatOpen(true);
    onChatOpenChange?.(true);
    if (!chatOpenedRef.current) {
      chatOpenedRef.current = true;
      setMessages([{
        role: "assistant",
        content: "Hi! I’m Eling 👋 Ask me anything in Bahasa Indonesia or English — programs, TOEFL prep, QR certificates, or how SMF monitoring works.",
      }]);
    }
    if (s.assessment) {
      setLocation("corner");
      setPose("sleep");
      setStatus("Sleeping during your assessment");
      if (question) void ask(question);
      return;
    }
    setLocation("perch");
    setPose("move");
    setStatus("Eling is climbing up…");
    requestAnimationFrame(() => {
      const target = perchPos();
      flyTo(target.x, target.y, {
        faceLeft: false,
        onDone: () => {
          if (!stateRef.current.chatOpen) return;
          setPerched(true);
          poseFor(650, "land");
          later(() => {
            if (!stateRef.current.chatOpen) return;
            poseFor(1500, "wave");
            setStatus("I’m here! Ask me anything");
            if (question) void ask(question);
            else if (window.innerWidth > 560) inputRef.current?.focus();
          }, stateRef.current.reduced ? 60 : 680);
        },
      });
    });
  }, [ask, flyTo, hideBubble, later, onChatOpenChange, onModeChange, perchPos, persistMode, poseFor]);

  const closeChat = useCallback((after?: () => void) => {
    if (!stateRef.current.chatOpen) {
      after?.();
      return;
    }
    setChatOpen(false);
    onChatOpenChange?.(false);
    setPerched(false);
    setEyes(null);
    setLocation("corner");
    if (stateRef.current.assessment) {
      setPose("sleep");
      setPos(homePos());
      setFaceLeft(true);
      after?.();
      return;
    }
    setPose("move");
    const home = homePos();
    flyTo(home.x, home.y, {
      faceLeft: true,
      onDone: () => {
        poseFor(600, "land");
        after?.();
      },
    });
  }, [flyTo, homePos, onChatOpenChange, poseFor]);

  const applyMode = useCallback((next: ElingMode) => {
    setMode(next);
    setMenuOpen(false);
    onModeChange?.(next);
    if (persistMode) {
      try { window.localStorage.setItem(MODE_STORAGE_KEY, next); } catch { /* abaikan */ }
    }
    hideBubble();
    if (next === "active") {
      setPos(homePos());
      setFaceLeft(true);
      if (!stateRef.current.assessment) later(() => greet(), 60);
      return;
    }
    const finish = () => {
      setPose("idle");
      setPos(homePos());
      setFaceLeft(true);
      if (next === "quiet" && !stateRef.current.assessment) {
        say(
          locale === "id"
            ? "Oke, saya diam di pojok sini. Ketuk saya kapan pun butuh bantuan."
            : "Okay, I’ll stay quietly down here. Tap me anytime you need help.",
          [{ label: locale === "id" ? "Siap" : "Got it", primary: true }],
          5200,
        );
      }
    };
    if (stateRef.current.location === "center") returnToCorner(finish);
    else if (stateRef.current.chatOpen) closeChat(finish);
    else finish();
  }, [closeChat, greet, hideBubble, homePos, later, locale, onModeChange, persistMode, returnToCorner, say]);

  apiRef.current = { openChat, closeChat, greet, ask };

  /* ---------------- mode tengah saat idle ---------------- */
  const idle = useElingIdle({
    enabled:
      enabled && enableIdleCenter && effectiveMode === "active" &&
      !assessment && !chatOpen,
    timeoutMs: idleTimeoutMs,
    oncePerSession: idleOncePerSession,
    isBlocked: () =>
      stateRef.current.location === "center" ||
      movingRef.current ||
      stateRef.current.bubbleOpen ||
      isElingIdleBlocked(),
    onIdle: () => triggerCenter(),
    onActivity: (event) => noteActivity(event),
  });
  idleResetRef.current = idle.reset;

  /* ---------------- inisialisasi ---------------- */
  useEffect(() => {
    if (!enabled) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(motion.matches);
    const onMotion = (event: MediaQueryListEvent) => setReduced(event.matches);
    motion.addEventListener("change", onMotion);

    let initialMode = defaultMode;
    if (persistMode) {
      try {
        const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
        if (saved === "active" || saved === "quiet" || saved === "hidden") {
          initialMode = saved;
          setMode(saved);
        }
      } catch { /* abaikan */ }
    }
    setFaceLeft(true);
    setPos(homePos());
    requestAnimationFrame(() => setNoAnim(false));
    if (stateRef.current.assessment) {
      setPose("sleep");
    } else if (initialMode === "active") {
      later(() => greet(), greetDelayMs);
    }
    return () => motion.removeEventListener("change", onMotion);
    // Sekali saat mount; perubahan prop berikutnya ditangani efek lain.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  /* ---------------- Assessment mulai/berakhir ---------------- */
  const prevAssessmentRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const prev = prevAssessmentRef.current;
    prevAssessmentRef.current = assessment;
    if (prev === null || prev === assessment) {
      if (assessment) setPose("sleep");
      return;
    }
    hideBubble();
    setMenuOpen(false);
    if (assessment) {
      const sleep = () => {
        setPose("sleep");
        setPos(homePos());
        setFaceLeft(true);
        say(
          "Assessment mode: I’ll sleep down here and won’t help with the questions. Good luck! 💤",
          [{ label: "Got it", primary: true }],
          6000,
        );
      };
      if (stateRef.current.location === "center") returnToCorner(sleep);
      else if (stateRef.current.chatOpen) closeChat(sleep);
      else sleep();
    } else {
      later(() => greet(), 60);
    }
  }, [assessment, closeChat, enabled, greet, hideBubble, homePos, later, returnToCorner, say]);

  /* ---------------- variasi idle pojok (8-14 detik) ---------------- */
  useEffect(() => {
    if (!enabled) return;
    const onExternalOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ question?: string }>).detail;
      apiRef.current.openChat(detail?.question);
    };
    window.addEventListener("eling:open-chat", onExternalOpen);
    return () => window.removeEventListener("eling:open-chat", onExternalOpen);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const eligible = () => {
      const s = stateRef.current;
      return (
        s.mode === "active" && !s.assessment && !s.chatOpen &&
        s.location === "corner" && !movingRef.current &&
        !s.hovering && !s.bubbleOpen && !document.hidden
      );
    };
    const schedule = () => {
      timer = setTimeout(() => {
        if (eligible()) {
          const pick = (["look", "tap", "stretch"] as const)[Math.floor(Math.random() * 3)];
          if (pick === "look") {
            poseFor(2300, "look");
            setEyesVisual(-3.4, -0.6);
            later(() => { if (eligible()) setEyesVisual(3.4, -1.4); }, 750);
            later(() => { if (eligible()) setEyes(null); }, 1650);
          } else if (pick === "tap") {
            poseFor(1900, "tap");
          } else {
            poseFor(1400, "stretch");
          }
        }
        schedule();
      }, 8000 + Math.random() * 6000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [enabled, later, poseFor, setEyesVisual]);

  /* ---------------- pupil mengikuti kursor di sekitar pojok ---------------- */
  useEffect(() => {
    if (!enabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = false;
    const onMove = (event: MouseEvent) => {
      if (raf) return;
      raf = true;
      requestAnimationFrame(() => {
        raf = false;
        const s = stateRef.current;
        if (
          s.mode !== "active" || s.assessment || s.chatOpen ||
          s.location !== "corner" || movingRef.current || s.hovering ||
          s.pose === "wave"
        ) return;
        const current = s.pos ?? homePos();
        const d = wrapDims(false);
        const dx = event.clientX - (current.x + d.w / 2);
        const dy = event.clientY - (current.y + d.h / 2 - 14);
        const dist = Math.hypot(dx, dy);
        if (dist < 360 && dist > 4) {
          setEyesVisual(
            Math.max(-3.6, Math.min(3.6, (dx / dist) * 3.6)),
            Math.max(-2.6, Math.min(2.8, (dy / dist) * 2.8)),
          );
        } else {
          setEyes(null);
        }
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled, homePos, setEyesVisual, wrapDims]);

  /* ---------------- resize & Escape ---------------- */
  useEffect(() => {
    if (!enabled) return;
    const onResize = () => {
      if (movingRef.current) return;
      const s = stateRef.current;
      if (s.location === "center") setPos(centerPos());
      else if (s.chatOpen && !s.assessment) setPos(perchPos());
      else setPos(homePos());
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) setMenuOpen(false);
      else if (stateRef.current.chatOpen) closeChat();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [centerPos, closeChat, enabled, homePos, menuOpen, perchPos]);

  /* ---------------- handler ketikan: pupil memperhatikan ---------------- */
  const handleInputChange = useCallback((value: string, caret: number, deleted: boolean) => {
    setInput(value);
    const s = stateRef.current;
    if (s.assessment || !s.chatOpen) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    const caretX = -2.8 + caret * 6.4;
    if (deleted) {
      poseFor(680, "delete");
      setStatus("Oops, rewriting? I’m watching");
      setEyes({ x: caretX, y: 3.2 });
      typingTimerRef.current = setTimeout(() => {
        if (!stateRef.current.chatOpen || stateRef.current.assessment) return;
        if (stateRef.current.input.trim()) setStatus("Eling is watching you type…");
        else {
          setPose("idle");
          setStatus("I’m listening…");
        }
      }, 720);
      return;
    }
    if (poseTimerRef.current) clearTimeout(poseTimerRef.current);
    if (value.trim()) {
      setPose("watch");
      setStatus("Eling is watching you type…");
      setEyes({ x: caretX, y: 3.4 });
      typingTimerRef.current = setTimeout(() => {
        if (!stateRef.current.chatOpen || stateRef.current.assessment) return;
        setEyes({ x: 0.5, y: -1.2 });
        setStatus("Take your time — I’m listening");
      }, 1500);
    } else {
      setEyes({ x: 0, y: 1.5 });
      setPose("idle");
      setStatus("I’m listening…");
    }
  }, [poseFor]);

  const handleCaretMove = useCallback((caret: number) => {
    const s = stateRef.current;
    if (s.assessment || !s.chatOpen || !s.input.trim()) return;
    if (s.pose === "watch") setEyes({ x: -2.8 + caret * 6.4, y: 3.4 });
  }, []);

  if (!enabled) return null;

  const wrapClass = [
    "eling-wrap",
    faceLeft ? "eling-face-left" : "",
    chatOpen ? "eling-chat-open" : "",
    perched ? "eling-perched" : "",
    big ? "eling-idle-big" : "",
    effectiveMode === "hidden" ? "eling-hidden-mode" : "",
    flipping ? "eling-flipping" : "",
    anticipating ? "eling-anticipating" : "",
    noAnim ? "eling-no-anim" : "",
    pose !== "idle" ? `eling-st-${pose}` : "",
  ].filter(Boolean).join(" ");

  const wrapStyle = {
    ...(pos ? { transform: `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)` } : {}),
    ...(eyes && pose !== "think" && pose !== "confused" && pose !== "sleep"
      ? { "--eling-eye-x": `${eyes.x}px`, "--eling-eye-y": `${eyes.y}px` }
      : {}),
    ...(zIndex !== undefined
      ? {
          "--eling-z": zIndex,
          "--eling-z-chat": zIndex + 100,
          "--eling-z-perch": zIndex + 200,
        }
      : {}),
  } as CSSProperties;

  const hoverProps = {
    onMouseEnter: () => {
      setHovering(true);
      const s = stateRef.current;
      if (
        s.mode === "active" && !s.assessment && !s.chatOpen &&
        s.location === "corner" && !movingRef.current
      ) {
        if (poseTimerRef.current) clearTimeout(poseTimerRef.current);
        setPose("hover");
        setEyesVisual(0, -2.2);
      }
    },
    onMouseLeave: () => {
      setHovering(false);
      const s = stateRef.current;
      if (s.location === "center") {
        returnToCorner();
        return;
      }
      if (s.mode === "active" && !s.assessment && !s.chatOpen && s.location === "corner") {
        setPose("idle");
        setEyes(null);
      }
    },
  };

  const modeLabels: Array<[ElingMode, string]> = locale === "id"
    ? [["active", "Aktif menyapa"], ["quiet", "Diam di pojok"], ["hidden", "Sembunyikan"]]
    : [["active", "Active greetings"], ["quiet", "Stay quietly"], ["hidden", "Hide Eling"]];

  return (
    <>
      <div
        ref={wrapRef}
        className={wrapClass}
        style={wrapStyle}
        data-eling-root
        aria-live="polite"
      >
        {bubble && (
          <div
            className={`eling-bubble${bubble.center ? " eling-bubble-center" : ""}`}
            role="status"
          >
            <button
              type="button"
              className="eling-bubble-x"
              aria-label={locale === "id" ? "Tutup balon Eling" : "Close Eling bubble"}
              onClick={() => {
                if (stateRef.current.location === "center") returnToCorner();
                else hideBubble();
              }}
            >
              ✕
            </button>
            <p>{bubble.content}</p>
            {bubble.actions.length > 0 && (
              <div className="eling-bubble-actions">
                {bubble.actions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    className={action.primary ? "eling-primary" : undefined}
                    onClick={() => {
                      hideBubble();
                      action.onClick?.();
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          className="eling-btn"
          aria-label="Eling, asisten Elingway. Klik untuk chat"
          aria-expanded={chatOpen}
          onClick={() => (chatOpen ? closeChat() : openChat())}
          {...hoverProps}
        >
          <ElingMascot assetBasePath={assetBasePath} />
        </button>

        <button
          type="button"
          className="eling-ask-pill"
          aria-expanded={chatOpen}
          onClick={() => openChat()}
          {...hoverProps}
        >
          💬 Ask Eling
        </button>

        <button
          type="button"
          className="eling-menu-btn"
          aria-label={locale === "id" ? "Pengaturan Eling" : "Eling settings"}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          •••
        </button>
        {menuOpen && (
          <div className="eling-menu" role="menu">
            {modeLabels.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={mode === value}
                onClick={() => applyMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className="eling-peek"
          aria-label={locale === "id" ? "Tampilkan Eling lagi" : "Show Eling again"}
          onClick={() => applyMode("active")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- tab tepi maskot utuh */}
          <img src={`${assetBasePath}/mascot-elingway.png`} alt="" draggable={false} />
        </button>
      </div>

      <ElingChatRoom
        ref={chatRef}
        open={chatOpen}
        messages={messages}
        thinking={thinking}
        status={status}
        input={input}
        sending={sending}
        assessment={assessment}
        demoMode={demoMode}
        inputRef={inputRef}
        onInputChange={handleInputChange}
        onCaretMove={handleCaretMove}
        onFocus={() => {
          if (assessment || !chatOpen) return;
          if (input.trim()) {
            setPose("watch");
            setStatus("Eling is watching you type…");
          } else {
            setStatus("I’m listening…");
          }
        }}
        onBlur={() => {
          if (assessment || !chatOpen) return;
          setEyes(null);
          if (!input.trim()) {
            setPose("idle");
            setStatus("Ready when you are");
          }
        }}
        onSubmit={() => {
          const question = input;
          setInput("");
          void ask(question);
        }}
        onClose={() => closeChat()}
        onChip={(question) => void ask(question)}
      />
    </>
  );
}
