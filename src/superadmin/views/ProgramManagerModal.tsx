import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Layers,
  BookOpen,
  Plus,
  Trash2,
  FileText,
  Video,
  ClipboardCheck,
  Sparkles,
  Settings,
} from 'lucide-react';
import {
  CatalogueProgram,
  ProgramLevel,
  ProgramStatus,
  ProgramType,
} from '../models/superadminModel';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';
import { Tone } from './ui/tones';

export interface CourseModuleItem {
  id?: string;
  title: string;
  type?: string;
  duration?: string;
  status?: 'Published' | 'Pending Approval' | 'Draft' | 'Archived';
  views?: number;
}

interface ProgramManagerModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  program: CatalogueProgram | null;
  onClose: () => void;
  onSave: (
    programData: {
      title: string;
      description: string;
      type: ProgramType;
      typeTone: Tone;
      level: ProgramLevel;
      levelTone: Tone;
      institutions: number;
      enrolled: number;
      status: ProgramStatus;
      price: number;
      discountPrice: number | null;
      discountPercent: number | null;
      currency: string;
      billingCycle: string;
    },
    courses?: CourseModuleItem[]
  ) => void;
}

const PROGRAM_TYPES: { label: ProgramType; tone: Tone }[] = [
  { label: 'SHINE', tone: 'green' },
  { label: 'GLORY', tone: 'blue' },
  { label: 'TRIUMPH', tone: 'purple' },
  { label: 'EXCLUSIVE', tone: 'red' },
];

const PROGRAM_LEVELS: { label: ProgramLevel; tone: Tone }[] = [
  { label: 'Beginner - Intermediate', tone: 'green' },
  { label: 'Intermediate', tone: 'blue' },
  { label: 'Intermediate - Advanced', tone: 'amber' },
  { label: 'Advanced', tone: 'red' },
  { label: 'All Levels', tone: 'slate' },
];


const PRICE_MAX_DIGITS = 12; // matches DECIMAL(12,2)
const PROMO_MIN = 0;
const PROMO_MAX = 100;

/** Digits-only price; never keep sticky leading zeros (0213... => 213...). */
function sanitizePriceInput(raw: string, allowDecimal: boolean): string {
  let value = String(raw ?? '');

  if (allowDecimal) {
    value = value.replace(/[^0-9.]/g, '');
    const firstDot = value.indexOf('.');
    if (firstDot !== -1) {
      value =
        value.slice(0, firstDot + 1) +
        value.slice(firstDot + 1).replace(/\./g, '');
    }
    const [intPartRaw = '', decPartRaw = ''] = value.split('.');
    // Strip leading zeros from integer part, keep single 0 if needed before decimal.
    let intPart = intPartRaw.replace(/^0+(?=\d)/, '');
    if (intPartRaw !== '' && intPart === '') intPart = '0';
    if (intPart.length > PRICE_MAX_DIGITS) intPart = intPart.slice(0, PRICE_MAX_DIGITS);
    const decPart = decPartRaw.replace(/\D/g, '').slice(0, 2);
    if (value.endsWith('.') || value.includes('.')) {
      return `${intPart || '0'}.${decPart}`;
    }
    return intPart;
  }

  // Integer currencies (IDR): digits only.
  value = value.replace(/\D/g, '');
  if (value === '') return '';
  // 0, 00, 000 => 0 ; 02131253671 => 2131253671
  value = value.replace(/^0+(?=\d)/, '');
  if (value.length > PRICE_MAX_DIGITS) value = value.slice(0, PRICE_MAX_DIGITS);
  return value;
}

function normalizePriceOnBlur(raw: string, allowDecimal: boolean): string {
  const cleaned = sanitizePriceInput(raw, allowDecimal);
  if (cleaned.trim() === '' || cleaned === '.') return '0';
  if (allowDecimal) {
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) return '0';
    return String(num);
  }
  return cleaned;
}

/** Promo percent 0-100 only. */
function sanitizePromoPercentInput(raw: string): string {
  let value = String(raw ?? '').replace(/\D/g, '');
  if (value === '') return '';
  if (value.length > 3) value = value.slice(0, 3);
  // Strip sticky zeros while typing (01 => 1), keep bare 0 and 100.
  if (value !== '0' && value !== '100') {
    value = value.replace(/^0+(?=\d)/, '');
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  if (num > PROMO_MAX) return String(PROMO_MAX);
  if (num < PROMO_MIN) return String(PROMO_MIN);
  return String(num);
}


function formatPriceAsCurrency(
  raw: string,
  currencyCode: string,
  allowDecimal: boolean
): string {
  const cleaned = String(raw ?? '').trim();
  if (cleaned === '' || cleaned === '.') return cleaned === '.' ? '0.' : '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  try {
    if (allowDecimal) {
      const hasTrailingDot = cleaned.endsWith('.');
      const decLen = cleaned.includes('.') ? cleaned.split('.')[1]?.length ?? 0 : 0;
      const formatted = new Intl.NumberFormat(currencyCode === 'IDR' ? 'id-ID' : 'en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(num);
      // Preserve in-progress decimal typing like "12."
      if (hasTrailingDot && !formatted.includes('.') && !formatted.includes(',')) {
        return `${formatted}.`;
      }
      if (currencyCode !== 'IDR' && cleaned.includes('.') && decLen === 0) {
        return `${formatted}${formatted.includes('.') ? '' : '.'}`;
      }
      return formatted;
    }
    return new Intl.NumberFormat(currencyCode === 'IDR' ? 'id-ID' : 'en-US', {
      maximumFractionDigits: 0,
    }).format(Math.trunc(num));
  } catch {
    return cleaned;
  }
}

function countDigitsBefore(value: string, caret: number): number {
  let count = 0;
  const end = Math.max(0, Math.min(caret, value.length));
  for (let i = 0; i < end; i++) {
    if (/\d/.test(value[i]!)) count += 1;
  }
  return count;
}

function caretFromDigitCount(value: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (/\d/.test(value[i]!)) {
      seen += 1;
      if (seen >= digitCount) return i + 1;
    }
  }
  return value.length;
}

type CurrencyOption = { code: string; label: string; symbol?: string; stepValue?: number };

const FALLBACK_CURRENCIES: CurrencyOption[] = [
  { code: 'IDR', label: 'IDR (Rp)', symbol: 'Rp', stepValue: 1 },
  { code: 'USD', label: 'USD ($)', symbol: '$', stepValue: 0.01 },
];

const LEARNSPACE_TYPES = [
  'Watch & Explore',
  'Gamified Comprehension',
  'SmartBook',
] as const;

const ASSESSMENT_TASK_TYPES = [
  'Form-focused Task',
  'Quiz',
  'Individual Assignment',
  'Group Assignment',
  'Achievement Test',
] as const;

function getSyllabusCategory(type?: string): 'LearnSpace' | 'Assessment Tasks' {
  if (type && (ASSESSMENT_TASK_TYPES as readonly string[]).includes(type)) {
    return 'Assessment Tasks';
  }
  return 'LearnSpace';
}

export const ProgramManagerModal: React.FC<ProgramManagerModalProps> = ({
  isOpen,
  mode,
  program,
  onClose,
  onSave,
}) => {
  const { contentRecords } = useSuperadminStore();

  const [activeTab, setActiveTab] = useState<'general' | 'syllabus'>('general');

  // General Program Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ProgramType>('SHINE');
  const [level, setLevel] = useState<ProgramLevel>('Intermediate');
  const [status, setStatus] = useState<ProgramStatus>('Active');
  const [institutions, setInstitutions] = useState(1);
  const [enrolled, setEnrolled] = useState(0);
  const [price, setPrice] = useState<string>('0');
  const [discountPercent, setDiscountPercent] = useState<string>('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [currency, setCurrency] = useState('IDR');
  const [billingCycle, setBillingCycle] = useState('Per Program');
  const [currencyOptions, setCurrencyOptions] = useState<CurrencyOption[]>(FALLBACK_CURRENCIES);

  // Course Syllabus / Modules
  const [courses, setCourses] = useState<CourseModuleItem[]>([]);

  // New Course inline form
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseType, setNewCourseType] = useState<string>('Watch & Explore');
  const [newCourseDuration, setNewCourseDuration] = useState('8 units');
  const [newCourseStatus, setNewCourseStatus] = useState<'Published' | 'Draft'>('Published');

  useEffect(() => {
    setActiveTab('general');
    if (mode === 'edit' && program) {
      setTitle(program.title || '');
      setDescription(program.description || '');
      setType(program.type || 'SHINE');
      setLevel(program.level || 'Intermediate');
      setStatus(program.status || 'Active');
      setInstitutions(Number(program.institutions || 1));
      setEnrolled(Number(program.enrolled || 0));
      setPrice(String(Number(program.price ?? 0) || 0));
      if (program.discountPercent !== undefined && program.discountPercent !== null) {
        setDiscountPercent(String(program.discountPercent));
      } else if (
        program.discountPrice !== undefined &&
        program.discountPrice !== null &&
        Number(program.price || 0) > 0
      ) {
        const pct = Math.round((1 - Number(program.discountPrice) / Number(program.price)) * 10000) / 100;
        setDiscountPercent(pct > 0 ? String(pct) : '');
      } else {
        setDiscountPercent('');
      }
      setCurrency(program.currency || 'IDR');
      setBillingCycle(program.billingCycle || 'Per Program');

      // Find initial related courses from store
      const related = contentRecords
        .filter(
          (c) =>
            c.program.toLowerCase().includes(program.title.toLowerCase()) ||
            program.title.toLowerCase().includes(c.program.toLowerCase()) ||
            (program.title.includes('SHINE') && (c.program.includes('General') || c.program.includes('SHINE'))) ||
            (program.title.includes('GLORY') && (c.program.includes('Academic') || c.program.includes('GLORY'))) ||
            (program.title.includes('TRIUMPH') && (c.program.includes('TOEFL') || c.program.includes('TRIUMPH'))) ||
            (program.title.includes('EXCLUSIVE') && (c.program.includes('Lecturers') || c.program.includes('EXCLUSIVE')))
        )
        .map((c) => ({
          id: c.id,
          title: c.title,
          type: c.type || 'Watch & Explore',
          duration: c.duration || '8 units',
          status: c.status || 'Published',
          views: c.views || 0,
        }));
      setCourses(related);
    } else {
      setTitle('');
      setDescription('');
      setType('SHINE');
      setLevel('Intermediate');
      setStatus('Active');
      setInstitutions(1);
      setEnrolled(0);
      setPrice('0');
      setDiscountPercent('');
      setCurrency('IDR');
      setBillingCycle('Per Program');
      setCourses([]);
    }
  }, [mode, program, isOpen, contentRecords]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    superadminApi
      .getCurrencies()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data) || res.data.length === 0) return;
        const mapped = res.data.map((c: any) => ({
          code: String(c.code || '').toUpperCase(),
          label: String(c.label || c.code || ''),
          symbol: String(c.symbol || ''),
          stepValue: Number(c.stepValue ?? 1) || 1,
        }));
        setCurrencyOptions(mapped);
        setCurrency((prev) => (mapped.some((m: CurrencyOption) => m.code === prev) ? prev : mapped[0]!.code));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedCurrency =
    currencyOptions.find((c) => c.code === currency) || currencyOptions[0] || FALLBACK_CURRENCIES[0];
  const allowDecimalPrice = Number(selectedCurrency?.stepValue ?? 1) < 1;
  const priceDisplay = formatPriceAsCurrency(price, currency, allowDecimalPrice);
  const previewPromoPrice =
    discountPercent.trim() !== '' && Number(discountPercent) > 0
      ? Math.round(((Math.max(0, Number(price) || 0) * (100 - Math.min(100, Math.max(0, Number(discountPercent) || 0)))) / 100) * 100) / 100
      : null;
  const previewPromoFormatted =
    previewPromoPrice === null
      ? null
      : `${selectedCurrency?.symbol || ''}${formatPriceAsCurrency(String(previewPromoPrice), currency, allowDecimalPrice)}`;


  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) return;

    const newItem: CourseModuleItem = {
      id: `cnt-temp-${Date.now()}`,
      title: newCourseTitle.trim(),
      type: newCourseType,
      duration: newCourseDuration.trim() || '8 units',
      status: newCourseStatus,
      views: 0,
    };
    setCourses((prev) => [...prev, newItem]);
    setNewCourseTitle('');
    setNewCourseDuration('8 units');
  };

  const handleRemoveCourse = (index: number) => {
    setCourses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const selectedType = PROGRAM_TYPES.find((t) => t.label === type);
    const selectedLevel = PROGRAM_LEVELS.find((l) => l.label === level);
    const regularPrice = Math.max(0, Number(price) || 0);
    const parsedPercentRaw =
      discountPercent.trim() !== '' ? Number(discountPercent) : null;
    const parsedPercent =
      parsedPercentRaw === null || !Number.isFinite(parsedPercentRaw)
        ? null
        : Math.min(100, Math.max(0, parsedPercentRaw));
    if (parsedPercent !== null && (parsedPercent < PROMO_MIN || parsedPercent > PROMO_MAX)) {
      setPromoError(`Promo discount must be between ${PROMO_MIN}% and ${PROMO_MAX}%.`);
      return;
    }
    setPromoError(null);
    // 0% or empty => no promo; 100% => final price 0
    const effectivePercent = parsedPercent !== null && parsedPercent > 0 ? parsedPercent : null;
    const computedDiscountPrice =
      effectivePercent !== null
        ? Math.round(((regularPrice * (100 - effectivePercent)) / 100) * 100) / 100
        : null;

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        type,
        typeTone: selectedType?.tone || 'blue',
        level,
        levelTone: selectedLevel?.tone || 'blue',
        institutions: Math.max(1, Number(institutions) || 1),
        enrolled: Math.max(0, Number(enrolled) || 0),
        status,
        price: regularPrice,
        discountPrice: computedDiscountPrice,
        discountPercent: effectivePercent,
        currency,
        billingCycle,
      },
      courses
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-scale-in border border-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">
                {mode === 'create' ? 'Add New Learning Program' : `Edit Program: ${program?.title}`}
              </h3>
              <p className="text-xs text-slate-400">
                {mode === 'create'
                  ? 'Define program settings, track, and syllabus modules'
                  : 'Update program settings, status, and course syllabus'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'general'
                ? 'bg-white text-slate-800 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>General Info</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('syllabus')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'syllabus'
                ? 'bg-white text-purple-700 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Course Syllabus &amp; Modules</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                courses.length > 0
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {courses.length}
            </span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeTab === 'general' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Program Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. TOEFL, TOEIC, TKA, etc."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Comprehensive details about curriculum goals and target learners..."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Program Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ProgramType)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
                  >
                    {PROGRAM_TYPES.map((t) => (
                      <option key={t.label} value={t.label}>
                        {t.label}
                      </option>
                    ))}
                    {!PROGRAM_TYPES.some((t) => t.label === type) && type ? (
                      <option value={type}>{type}</option>
                    ) : null}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Proficiency Level
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as ProgramLevel)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
                  >
                    {PROGRAM_LEVELS.map((l) => (
                      <option key={l.label} value={l.label}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProgramStatus)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Institutions</label>
                  <input
                    type="number"
                    min={1}
                    value={institutions}
                    onChange={(e) => setInstitutions(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Enrolled Learners
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={enrolled}
                    onChange={(e) => setEnrolled(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Pricing & Offer Management */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-3">
                <p className="text-xs font-extrabold text-emerald-900">
                  Program Pricing &amp; Offer
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Regular Price
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-slate-500">
                        {selectedCurrency?.symbol || currency}
                      </span>
                      <input
                        type="text"
                        inputMode={allowDecimalPrice ? 'decimal' : 'numeric'}
                        pattern={allowDecimalPrice ? '[0-9.,]*' : '[0-9.]*'}
                        value={priceDisplay}
                        onFocus={(e) => {
                          if (price === '0') {
                            setPrice('');
                            requestAnimationFrame(() => e.target.select());
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => {
                          const el = e.target;
                          const digitsBefore = countDigitsBefore(
                            el.value,
                            el.selectionStart ?? el.value.length
                          );
                          const next = sanitizePriceInput(el.value, allowDecimalPrice);
                          setPrice(next);
                          const formatted = formatPriceAsCurrency(next, currency, allowDecimalPrice);
                          requestAnimationFrame(() => {
                            const pos = caretFromDigitCount(formatted, digitsBefore);
                            try {
                              el.setSelectionRange(pos, pos);
                            } catch {
                              /* input may be unmounted */
                            }
                          });
                        }}
                        onBlur={() => {
                          setPrice(normalizePriceOnBlur(price, allowDecimalPrice));
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          setPrice(sanitizePriceInput(e.clipboardData.getData('text'), allowDecimalPrice));
                        }}
                        maxLength={PRICE_MAX_DIGITS + 8}
                        placeholder={allowDecimalPrice ? '0.00' : '0'}
                        className="w-full pl-10 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500 tabular-nums"
                        aria-describedby="regular-price-hint"
                      />
                    </div>
                    <p id="regular-price-hint" className="text-[10px] text-slate-400 mt-1">
                      Format mata uang {currency}. 0 = Free.
                    </p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Promo / Discount (0–100%)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={discountPercent}
                        onChange={(e) => {
                          setDiscountPercent(sanitizePromoPercentInput(e.target.value));
                          if (promoError) setPromoError(null);
                        }}
                        onBlur={() => {
                          if (discountPercent.trim() === '') return;
                          setDiscountPercent(sanitizePromoPercentInput(discountPercent));
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          setDiscountPercent(sanitizePromoPercentInput(e.clipboardData.getData('text')));
                        }}
                        placeholder="0 - 100"
                        maxLength={3}
                        className="w-full px-3 py-2 pr-8 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                        aria-describedby="promo-percent-hint"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                        %
                      </span>
                    </div>
                    {promoError ? (
                      <p role="alert" className="text-[11px] font-semibold text-rose-600 mt-1">
                        {promoError}
                      </p>
                    ) : (
                      <p id="promo-percent-hint" className="text-[10px] text-slate-400 mt-1">
                        {previewPromoFormatted !== null
                          ? `Harga setelah promo: ${previewPromoFormatted}`
                          : 'Opsional. Hanya 0–100%. Kosong atau 0 = tanpa promo.'}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                    >
                      {currencyOptions.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Loaded dynamically from Superadmin currency catalogue.
                    </p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Billing Cycle
                    </label>
                    <select
                      value={billingCycle}
                      onChange={(e) => setBillingCycle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Per Program">Per Program (One-time)</option>
                      <option value="Per Semester">Per Semester</option>
                      <option value="Per Month">Per Month</option>
                      <option value="Annual">Annual</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Course Syllabus &amp; Modules for {title || 'this Program'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Manage the courses, units, LearnSpace modules, and Assessment Tasks that learners access in this track.
                </p>
              </div>

              {/* Existing Courses List */}
              <div className="space-y-2">
                {courses.length === 0 ? (
                  <div className="py-6 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-1">
                    <Sparkles className="w-5 h-5 text-purple-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No courses added yet</p>
                    <p className="text-[11px] text-slate-400">
                      Add a syllabus course or module for this program below.
                    </p>
                  </div>
                ) : (
                  courses.map((c, idx) => (
                    <div
                      key={c.id || idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-purple-600 flex items-center justify-center shrink-0">
                          {c.type === 'Video' || c.type === 'Watch & Explore' ? (
                            <Video className="w-3.5 h-3.5" />
                          ) : getSyllabusCategory(c.type) === 'Assessment Tasks' ? (
                            <ClipboardCheck className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{c.title}</p>
                          <p className="text-[10px] text-slate-400">
                            {getSyllabusCategory(c.type)} • {c.type} • {c.duration}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                            c.status === 'Draft'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {c.status || 'Published'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Remove from syllabus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add New Course Inline Section */}
              <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-2.5">
                <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-purple-600" />
                  <span>Add Course / Module to this Program:</span>
                </span>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={newCourseTitle}
                    onChange={(e) => setNewCourseTitle(e.target.value)}
                    placeholder="e.g. Unit 2: Academic Presentation & Oratory"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 bg-white"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={newCourseType}
                      onChange={(e) => setNewCourseType(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 bg-white"
                    >
                      <optgroup label="LearnSpace">
                        {LEARNSPACE_TYPES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Assessment Tasks">
                        {ASSESSMENT_TASK_TYPES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    <input
                      type="text"
                      value={newCourseDuration}
                      onChange={(e) => setNewCourseDuration(e.target.value)}
                      placeholder="e.g. 8 units / 45 min"
                      className="px-2.5 py-1.5 text-xs rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 bg-white"
                    />

                    <select
                      value={newCourseStatus}
                      onChange={(e) =>
                        setNewCourseStatus(e.target.value as 'Published' | 'Draft')
                      }
                      className="px-2.5 py-1.5 text-xs rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 bg-white"
                    >
                      <option value="Published">Published</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddCourse}
                      disabled={!newCourseTitle.trim()}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Module</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            {activeTab === 'general' ? (
              <button
                type="button"
                onClick={() => setActiveTab('syllabus')}
                className="text-xs font-bold text-purple-600 hover:text-purple-700 cursor-pointer flex items-center gap-1"
              >
                <span>Edit Syllabus &amp; Modules ({courses.length})</span>
                <span>&rarr;</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className="text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer flex items-center gap-1"
              >
                <span>&larr;</span>
                <span>Back to General Info</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{mode === 'create' ? 'Create Program' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
