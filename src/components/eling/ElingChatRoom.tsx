"use client";

import {
  forwardRef,
  useEffect,
  useRef,
  type FormEvent,
  type RefObject,
} from "react";
import type { ElingChatMessage } from "./types";

export interface ElingChatRoomProps {
  open: boolean;
  messages: ElingChatMessage[];
  /** Pesan "Eling is thinking…" yang sedang tampil, bila ada. */
  thinking: boolean;
  status: string;
  input: string;
  sending: boolean;
  assessment: boolean;
  demoMode: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onInputChange: (value: string, caretRatio: number, deleted: boolean) => void;
  onCaretMove: (caretRatio: number) => void;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
  onClose: () => void;
  onChip: (question: string) => void;
}

const CHIPS: Array<[string, string]> = [
  ["Choose Program", "Which English program fits me best?"],
  ["TOEFL & Work", "I want to prepare for TOEFL and workplace English"],
  ["QR Certificate", "How can I verify an official QR certificate?"],
  ["Pricing", "How does program pricing work?"],
];

let caretCanvas: CanvasRenderingContext2D | null = null;

/** Rasio posisi karet ketikan (0..1) di dalam kolom input. */
function caretRatio(input: HTMLInputElement): number {
  if (typeof document === "undefined") return 0;
  caretCanvas ??= document.createElement("canvas").getContext("2d");
  if (!caretCanvas) return 0;
  const style = window.getComputedStyle(input);
  caretCanvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const caret = input.selectionStart ?? input.value.length;
  const textWidth = caretCanvas.measureText(input.value.slice(0, caret)).width;
  const innerWidth = Math.max(
    40,
    input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
  );
  return Math.max(0, Math.min(1, (textWidth - input.scrollLeft) / innerWidth));
}

/**
 * Panel AI room chat. Presentasional: state & pose maskot diatur
 * ElingAssistant. Header memberi ruang kiri 114px (desktop) / 92px (HP)
 * supaya maskot yang bertengger di atas panel tidak menutupi judul
 * "Meet Eling" dan statusnya.
 */
export const ElingChatRoom = forwardRef<HTMLDivElement, ElingChatRoomProps>(
  function ElingChatRoom(props, ref) {
    const {
      open, messages, thinking, status, input, sending, assessment,
      demoMode, inputRef, onInputChange, onCaretMove, onFocus, onBlur,
      onSubmit, onClose, onChip,
    } = props;
    const logRef = useRef<HTMLDivElement | null>(null);
    const prevLengthRef = useRef(0);

    useEffect(() => {
      const log = logRef.current;
      if (log) log.scrollTop = log.scrollHeight;
    }, [messages, thinking, open]);

    if (!open) return null;

    const submit = (event: FormEvent) => {
      event.preventDefault();
      prevLengthRef.current = 0;
      onSubmit();
    };

    return (
      <div
        ref={ref}
        className="eling-chat eling-chat-open"
        role="dialog"
        aria-label="Chat dengan Eling"
        data-eling-root
      >
        <div className="eling-chat-head">
          <div>
            <b>Meet Eling</b>
            <span aria-live="polite">
              {assessment
                ? "Sleeping during your assessment"
                : demoMode
                  ? `${status} · demo replies`
                  : status}
            </span>
          </div>
          <button
            type="button"
            className="eling-chat-close"
            aria-label="Tutup chat"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="eling-chat-log" ref={logRef}>
          {messages.map((message, index) => (
            <div
              key={index}
              className={`eling-msg ${message.role === "user" ? "eling-msg-me" : "eling-msg-bot"}`}
            >
              {message.content}
            </div>
          ))}
          {thinking && <div className="eling-msg eling-msg-bot eling-msg-typing">Eling is thinking…</div>}
        </div>

        <div className="eling-chat-chips">
          {CHIPS.map(([label, question]) => (
            <button key={label} type="button" onClick={() => onChip(question)}>
              {label}
            </button>
          ))}
        </div>

        <form className="eling-chat-form" onSubmit={submit}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            placeholder="Ask Eling anything… (ID / EN)"
            aria-label="Tulis pertanyaan untuk Eling"
            autoComplete="off"
            onChange={(event) => {
              const value = event.target.value;
              const deleted = value.length < prevLengthRef.current;
              prevLengthRef.current = value.length;
              onInputChange(value, caretRatio(event.target), deleted);
            }}
            onKeyUp={(event) => onCaretMove(caretRatio(event.currentTarget))}
            onClick={(event) => onCaretMove(caretRatio(event.currentTarget))}
            onFocus={onFocus}
            onBlur={onBlur}
          />
          <button type="submit" aria-label="Kirim" disabled={sending || !input.trim()}>
            ➤
          </button>
        </form>
      </div>
    );
  },
);
