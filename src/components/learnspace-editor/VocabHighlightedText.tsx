import React, { useMemo, useState } from 'react';
import { StickyNote, Volume2, X } from 'lucide-react';
import type { StudentBookAnnotation, UnitVocabItem } from '../../lib/learnspaceUnitApi';

export type ReaderPaperTheme = 'light' | 'sepia' | 'dark';
export type ReaderFontScale = 'sm' | 'base' | 'lg' | 'xl';

interface VocabHighlightedTextProps {
  text: string;
  vocabulary: UnitVocabItem[];
  onWordClick?: (vocab: UnitVocabItem) => void;
  format?: 'paragraph' | 'bullets' | 'numbered' | 'dialogue' | 'quote';
  readerTheme?: ReaderPaperTheme;
  fontScale?: ReaderFontScale;
  studentHighlights?: StudentBookAnnotation[];
  onAnnotationClick?: (ann: StudentBookAnnotation) => void;
}

const HIGHLIGHT_BG: Record<StudentBookAnnotation['color'], string> = {
  yellow: 'bg-yellow-200/85 text-slate-900 decoration-yellow-500',
  green: 'bg-emerald-200/85 text-slate-900 decoration-emerald-600',
  sky: 'bg-sky-200/85 text-slate-900 decoration-sky-600',
  pink: 'bg-pink-200/85 text-slate-900 decoration-pink-600',
};

const FONT_SCALE_CLASS: Record<ReaderFontScale, string> = {
  sm: 'text-xs leading-relaxed',
  base: 'text-[13.5px] leading-relaxed',
  lg: 'text-[15.5px] leading-7',
  xl: 'text-[17.5px] leading-8',
};

const THEME_TEXT_CLASS: Record<ReaderPaperTheme, string> = {
  light: 'text-slate-700',
  sepia: 'text-[#2D2216]',
  dark: 'text-slate-200',
};

function renderFormattedTokens(
  rawSegment: string,
  vocabMap: Map<string, UnitVocabItem>,
  vocabRegex: RegExp | null,
  onSelectVocab: (v: UnitVocabItem) => void,
  keyPrefix: string
): React.ReactNode {
  // Split inline **bold** and *italic* markers first
  const mdParts = rawSegment.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return mdParts.map((chunk, ci) => {
    if (!chunk) return null;
    let isBold = false;
    let isItalic = false;
    let inner = chunk;
    if (chunk.startsWith('**') && chunk.endsWith('**') && chunk.length > 4) {
      isBold = true;
      inner = chunk.slice(2, -2);
    } else if (chunk.startsWith('*') && chunk.endsWith('*') && chunk.length > 2) {
      isItalic = true;
      inner = chunk.slice(1, -1);
    }

    const content =
      !vocabRegex || !inner.trim()
        ? inner
        : inner.split(vocabRegex).map((part, pi) => {
            const matched = vocabMap.get(part.toLowerCase());
            if (!matched) return <React.Fragment key={`${keyPrefix}-${ci}-${pi}`}>{part}</React.Fragment>;
            return (
              <button
                key={`${keyPrefix}-${ci}-${pi}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectVocab(matched);
                }}
                className="inline px-1 py-0.5 mx-0.5 rounded-xs bg-amber-200/95 hover:bg-amber-300 border-b-2 border-amber-600 font-bold text-slate-900 cursor-pointer transition-colors"
                title={`Klik untuk definisi "${matched.word}"`}
              >
                {part}
              </button>
            );
          });

    if (isBold) return <strong key={`${keyPrefix}-${ci}`} className="font-extrabold">{content}</strong>;
    if (isItalic) return <em key={`${keyPrefix}-${ci}`} className="italic">{content}</em>;
    return <React.Fragment key={`${keyPrefix}-${ci}`}>{content}</React.Fragment>;
  });
}

export const VocabHighlightedText: React.FC<VocabHighlightedTextProps> = ({
  text,
  vocabulary,
  onWordClick,
  format = 'paragraph',
  readerTheme = 'light',
  fontScale = 'base',
  studentHighlights = [],
  onAnnotationClick,
}) => {
  const [activeVocab, setActiveVocab] = useState<UnitVocabItem | null>(null);
  const [activeAnn, setActiveAnn] = useState<StudentBookAnnotation | null>(null);

  const vocabMap = useMemo(() => {
    const map = new Map<string, UnitVocabItem>();
    for (const item of vocabulary || []) {
      const clean = String(item?.word || '').trim().toLowerCase();
      if (clean) map.set(clean, item);
    }
    return map;
  }, [vocabulary]);

  const vocabRegex = useMemo(() => {
    const words = Array.from(vocabMap.keys()).sort((a, b) => b.length - a.length);
    if (words.length === 0) return null;
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  }, [vocabMap]);

  const annMap = useMemo(() => {
    const map = new Map<string, StudentBookAnnotation>();
    for (const a of studentHighlights || []) {
      const q = String(a.quote || '').trim();
      if (q.length >= 3) map.set(q.toLowerCase(), a);
    }
    return map;
  }, [studentHighlights]);

  const annRegex = useMemo(() => {
    const quotes = Array.from(annMap.keys()).sort((a, b) => b.length - a.length);
    if (quotes.length === 0) return null;
    const escaped = quotes.map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(${escaped.join('|')})`, 'gi');
  }, [annMap]);

  const handleSelectVocab = (v: UnitVocabItem) => {
    setActiveVocab(v);
    onWordClick?.(v);
  };

  const renderLineContent = (line: string, lineIdx: number) => {
    const cleanLine = format === 'bullets' || format === 'numbered'
      ? line.replace(/^[•\-*\d+.)]+\s*/, '')
      : line;

    if (!annRegex) {
      return renderFormattedTokens(cleanLine, vocabMap, vocabRegex, handleSelectVocab, `L${lineIdx}`);
    }

    const segments = cleanLine.split(annRegex);
    return segments.map((seg, si) => {
      const matchedAnn = annMap.get(seg.toLowerCase());
      if (!matchedAnn) {
        return (
          <React.Fragment key={`S${lineIdx}-${si}`}>
            {renderFormattedTokens(seg, vocabMap, vocabRegex, handleSelectVocab, `L${lineIdx}-${si}`)}
          </React.Fragment>
        );
      }
      return (
        <mark
          key={`S${lineIdx}-${si}`}
          onClick={(e) => {
            e.stopPropagation();
            setActiveAnn(matchedAnn);
            onAnnotationClick?.(matchedAnn);
          }}
          className={`px-1 py-0.5 rounded-xs underline decoration-2 cursor-pointer ${HIGHLIGHT_BG[matchedAnn.color] || HIGHLIGHT_BG.yellow}`}
          title={matchedAnn.note ? `Catatan: ${matchedAnn.note}` : 'Stabilo Anda (klik untuk detail)'}
        >
          {seg}
          {matchedAnn.note && <StickyNote className="inline w-3 h-3 ml-0.5 -mt-0.5 opacity-80" />}
        </mark>
      );
    });
  };

  const lines = String(text || '')
    .split('\n')
    .filter((l, _idx, arr) => l.trim().length > 0 || arr.length === 1);

  const baseTypography = `${FONT_SCALE_CLASS[fontScale]} ${THEME_TEXT_CLASS[readerTheme]}`;

  return (
    <div className="space-y-2">
      {format === 'bullets' ? (
        <ul className={`list-disc pl-5 space-y-1.5 ${baseTypography}`}>
          {lines.map((line, idx) => (
            <li key={idx}>{renderLineContent(line, idx)}</li>
          ))}
        </ul>
      ) : format === 'numbered' ? (
        <ol className={`list-decimal pl-5 space-y-1.5 ${baseTypography}`}>
          {lines.map((line, idx) => (
            <li key={idx}>{renderLineContent(line, idx)}</li>
          ))}
        </ol>
      ) : format === 'quote' ? (
        <blockquote
          className={`border-l-4 border-[#0da678] pl-3.5 py-1 italic space-y-1.5 ${baseTypography} ${
            readerTheme === 'dark'
              ? 'bg-slate-800/70 rounded-r-xl pr-3'
              : readerTheme === 'sepia'
                ? 'bg-[#F3E9D2]/80 rounded-r-xl pr-3'
                : 'bg-emerald-50/50 rounded-r-xl pr-3'
          }`}
        >
          {lines.map((line, idx) => (
            <p key={idx}>{renderLineContent(line, idx)}</p>
          ))}
        </blockquote>
      ) : format === 'dialogue' ? (
        <div className={`space-y-2 ${baseTypography}`}>
          {lines.map((line, idx) => {
            const colonIdx = line.indexOf(':');
            if (colonIdx > 0 && colonIdx < 28) {
              const speaker = line.slice(0, colonIdx).trim();
              const rest = line.slice(colonIdx + 1).trim();
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border ${
                    readerTheme === 'dark'
                      ? 'bg-slate-800/80 border-slate-700'
                      : readerTheme === 'sepia'
                        ? 'bg-[#F4EAD5] border-[#DFC9A3]'
                        : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <span className="font-black text-[#0da678] mr-2">{speaker}:</span>
                  <span>{renderLineContent(rest, idx)}</span>
                </div>
              );
            }
            return <p key={idx}>{renderLineContent(line, idx)}</p>;
          })}
        </div>
      ) : (
        <div className={`space-y-2 ${baseTypography}`}>
          {lines.map((line, lineIdx) => (
            <p key={lineIdx}>{renderLineContent(line, lineIdx)}</p>
          ))}
        </div>
      )}

      {activeVocab && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-start justify-between gap-3 text-xs text-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sky-900 text-sm">{activeVocab.word}</span>
              <button
                type="button"
                aria-label={`Dengarkan pengucapan ${activeVocab.word}`}
                onClick={() => {
                  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(activeVocab.word);
                    u.lang = 'en-US';
                    window.speechSynthesis.speak(u);
                  }
                }}
                className="p-1 rounded-md hover:bg-sky-100 text-sky-700 cursor-pointer"
                title="Dengarkan pengucapan"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white text-sky-700 border border-sky-200">
                Unit Vocab Bank
              </span>
            </div>
            <p className="text-slate-700 font-medium">{activeVocab.definition}</p>
            {activeVocab.example && (
              <p className="text-slate-500 italic">&ldquo;{activeVocab.example}&rdquo;</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup popup kosakata"
            onClick={() => setActiveVocab(null)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {activeAnn && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3 text-xs text-slate-800">
          <div className="space-y-1">
            <p className="font-extrabold text-amber-950">Stabilo &amp; Catatan Pribadi Anda</p>
            <p className="italic text-slate-700">&ldquo;{activeAnn.quote}&rdquo;</p>
            {activeAnn.note && (
              <p className="text-slate-900 font-semibold">Catatan: {activeAnn.note}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup detail stabilo"
            onClick={() => setActiveAnn(null)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
