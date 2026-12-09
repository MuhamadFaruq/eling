import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Megaphone,
  Monitor,
  Pencil,
  PlusCircle,
  Save,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { TutorItem, TutorStatus } from '../../../models/tutorsModel';
import { CampusOption, EditTutorInput, NewTutorInput } from '../../../controllers/useTutors';
import {
  isAvailabilityValid,
  WeeklyAvailabilityPicker,
} from './WeeklyAvailabilityPicker';

interface AddTutorModalProps {
  isOpen: boolean;
  isSuperadmin: boolean;
  campusOptions: CampusOption[];
  onClose: () => void;
  onAdd: (
    input: NewTutorInput
  ) => Promise<{ success: boolean; tempPassword?: string; email?: string; message?: string }>;
  programOptions: string[];
}

export const AddTutorModal: React.FC<AddTutorModalProps> = ({
  isOpen,
  isSuperadmin,
  campusOptions,
  onClose,
  onAdd,
  programOptions,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [expertisePrimary, setExpertisePrimary] = useState('Speaking');
  const [expertiseSecondary, setExpertiseSecondary] = useState('IELTS');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'SHINE Program'
  );
  const [availability, setAvailability] = useState('Mon–Fri, 09:00–17:00');
  const [status, setStatus] = useState<TutorStatus>('Active');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showCreatedPassword, setShowCreatedPassword] = useState(false);
  const [institutionId, setInstitutionId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{ email: string; tempPassword: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCreatedCreds(null);
      setCopied(false);
      setShowPassword(false);
      setShowCreatedPassword(false);
      if (isSuperadmin && campusOptions.length > 0 && !institutionId) {
        setInstitutionId(String(campusOptions[0]!.id));
      }
    }
  }, [isOpen, isSuperadmin, campusOptions, institutionId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanPassword = password.trim();
    const cleanAvailability = availability.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError('Full Name must be between 2 and 100 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || cleanEmail.length > 120) {
      setError('Please enter a valid email address (max 120 characters).');
      return;
    }
    if (cleanPhone) {
      const digits = cleanPhone.replace(/\D/g, '');
      if (digits.length < 8 || digits.length > 15) {
        setError('Phone number must contain 8–15 digits (or leave blank).');
        return;
      }
    }
    if (cleanPassword && (cleanPassword.length < 6 || cleanPassword.length > 64)) {
      setError('Custom initial password must be between 6 and 64 characters.');
      return;
    }
    if (cleanAvailability.length > 80) {
      setError('Weekly availability must be 80 characters or fewer.');
      return;
    }
    if (!isAvailabilityValid(cleanAvailability)) {
      setError('Weekly availability end time must be later than start time.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await onAdd({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        expertisePrimary,
        expertiseSecondary,
        program,
        availability: cleanAvailability || 'Mon–Fri, 09:00–17:00',
        status,
        password: cleanPassword || undefined,
        institutionId:
          isSuperadmin && Number(institutionId) > 0 ? Number(institutionId) : undefined,
      });
      if (!res.success) {
        setError(res.message || 'Failed to add tutor.');
        return;
      }
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowPassword(false);
      setShowCreatedPassword(false);
      setCreatedCreds({
        email: res.email || cleanEmail,
        tempPassword: res.tempPassword || 'elingway123',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Add New Tutor</h3>
              <p className="text-[11px] text-slate-400">
                Creates tutor roster profile and active login credentials together
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close add tutor modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdCreds ? (
          <div className="p-5 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <ShieldCheck className="w-4 h-4" />
                <span>Tutor created &amp; ready to sign in</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-emerald-200">
                  <span className="text-slate-500">Login Email</span>
                  <span className="font-bold text-slate-800">{createdCreds.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 block">Initial Password</span>
                    <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide">
                      {showCreatedPassword ? createdCreds.tempPassword : '••••••••••••'}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCreatedPassword((s) => !s)}
                      aria-label={showCreatedPassword ? 'Hide password' : 'Show password'}
                      title={showCreatedPassword ? 'Hide password' : 'Show password'}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-bold cursor-pointer"
                    >
                      {showCreatedPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(createdCreds.tempPassword);
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
            {isSuperadmin && campusOptions.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Target Campus *
                </label>
                <select
                  required
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  {campusOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Full Name &amp; Title *
                  </label>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {name.length}/100
                  </span>
                </div>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => {
                    setError(null);
                    setName(e.target.value);
                  }}
                  placeholder="e.g. Raka Mahendra, M.A."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Email Address *
                  </label>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {email.length}/120
                  </span>
                </div>
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => {
                    setError(null);
                    setEmail(e.target.value);
                  }}
                  placeholder="e.g. raka.m@elingway.id"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Phone Number
                  </label>
                  <span className="text-[10px] text-slate-400">8–15 digits</span>
                </div>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => {
                    setError(null);
                    setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''));
                  }}
                  placeholder="Optional (e.g. +62 812...)"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Initial Password <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <span className="text-[10px] text-slate-400">6–64 chars</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={64}
                    value={password}
                    onChange={(e) => {
                      setError(null);
                      setPassword(e.target.value);
                    }}
                    placeholder="Leave blank for system default"
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Primary Expertise
                </label>
                <select
                  value={expertisePrimary}
                  onChange={(e) => setExpertisePrimary(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Speaking">Speaking</option>
                  <option value="Writing">Writing</option>
                  <option value="Listening">Listening</option>
                  <option value="Grammar">Grammar</option>
                  <option value="TOEFL ITP">TOEFL ITP</option>
                  <option value="Business English">Business English</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Secondary Expertise
                </label>
                <select
                  value={expertiseSecondary}
                  onChange={(e) => setExpertiseSecondary(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="IELTS">IELTS</option>
                  <option value="Academic English">Academic English</option>
                  <option value="Conversation">Conversation</option>
                  <option value="Test Preparation">Test Preparation</option>
                  <option value="Pronunciation">Pronunciation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Assigned Program
                </label>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {programOptions
                    .filter((p) => p !== 'All Programs')
                    .map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Initial Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TutorStatus)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Weekly Availability
              </label>
              <WeeklyAvailabilityPicker
                value={availability}
                accent="emerald"
                onChange={(nextVal) => {
                  setError(null);
                  setAvailability(nextVal);
                }}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Creating…' : 'Add Tutor'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const EditTutorModal: React.FC<{
  tutor: TutorItem | null;
  onClose: () => void;
  onSave: (id: string, input: EditTutorInput) => Promise<{ success: boolean; message?: string }>;
}> = ({ tutor, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [availability, setAvailability] = useState('');
  const [status, setStatus] = useState<TutorStatus>('Active');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tutor) {
      setName(tutor.name);
      setEmail(tutor.email);
      setPhone(tutor.phone || '');
      setSpecialization(
        tutor.specialization || tutor.expertise.map((e) => e.label).join(' & ')
      );
      setAvailability(tutor.availability || 'Mon–Fri, 09:00–17:00');
      setStatus(tutor.status);
      setError(null);
    }
  }, [tutor]);

  useEffect(() => {
    if (!tutor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutor, submitting, onClose]);

  if (!tutor) return null;

  const willRevoke =
    email.trim().toLowerCase() !== tutor.email.trim().toLowerCase() || status === 'Inactive';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !specialization.trim() || submitting) return;
    if (!isAvailabilityValid(availability)) {
      setError('Weekly availability end time must be later than start time.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await onSave(tutor.id, {
        name,
        email,
        phone,
        specialization,
        availability,
        status,
      });
      if (!res.success) {
        setError(res.message || 'Failed to save tutor profile.');
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Edit Tutor Profile</h3>
              <p className="text-[11px] text-slate-400">
                Updates roster, login account, and assigned class labels together
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close edit tutor modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
          {tutor.institutionName && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">
              <Building2 className="w-3.5 h-3.5" />
              <span>{tutor.institutionName}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Full Name &amp; Title *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Login Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Specialization / Expertise *
            </label>
            <input
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="e.g. Speaking & IELTS"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Account Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TutorStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive (revokes login)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Weekly Availability
            </label>
            <WeeklyAvailabilityPicker
              value={availability}
              accent="blue"
              onChange={(nextVal) => {
                setError(null);
                setAvailability(nextVal);
              }}
            />
          </div>

          {willRevoke && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Changing email or setting status to <strong>Inactive</strong> will immediately sign
                out active sessions for this tutor.
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ResetTutorPasswordModal: React.FC<{
  target: TutorItem | null;
  onClose: () => void;
  onReset: (
    email: string,
    mode: 'default' | 'custom',
    newPassword?: string,
    institutionId?: number
  ) => Promise<{ success: boolean; tempPassword?: string; message?: string }>;
}> = ({ target, onClose, onReset }) => {
  const [mode, setMode] = useState<'default' | 'custom'>('default');
  const [customPassword, setCustomPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showIssuedPassword, setShowIssuedPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (target) {
      setMode('default');
      setCustomPassword('');
      setShowPassword(false);
      setShowIssuedPassword(false);
      setError(null);
      setIssuedPassword(null);
      setCopied(false);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, isSubmitting, onClose]);

  if (!target) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (mode === 'custom' && customPassword.trim().length < 6) {
      setError('Custom password must be at least 6 characters.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await onReset(
        target.email,
        mode,
        mode === 'custom' ? customPassword.trim() : undefined,
        target.institutionId
      );
      if (!res.success) {
        setError(res.message || 'Failed to reset tutor password.');
        return;
      }
      setIssuedPassword(res.tempPassword || customPassword.trim() || 'elingway123');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-amber-100 shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Reset Tutor Password</h3>
              <p className="text-[11px] text-slate-400">
                Revokes active sessions and issues a new tutor password
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close reset tutor password modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <p className="font-bold text-slate-800">{target.name}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {target.email}
              {target.institutionName ? ` · ${target.institutionName}` : ''}
            </p>
          </div>

          {issuedPassword ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Password reset complete (shown once)</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                  <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide">
                    {showIssuedPassword ? issuedPassword : '••••••••••••'}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowIssuedPassword((s) => !s)}
                      aria-label={showIssuedPassword ? 'Hide password' : 'Show password'}
                      title={showIssuedPassword ? 'Hide password' : 'Show password'}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-bold cursor-pointer"
                    >
                      {showIssuedPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(issuedPassword);
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[10.5px] text-emerald-800/80">
                  All previous login sessions for this tutor have been revoked immediately.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleConfirm(e)} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('default');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    mode === 'default'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Default (elingway123)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('custom');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    mode === 'custom'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Set Custom Password
                </button>
              </div>

              {mode === 'default' ? (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5">
                  Resets this tutor&apos;s password to the system default (
                  <code className="font-mono font-bold text-slate-700">elingway123</code>) and
                  immediately signs out active devices.
                </p>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    New Password (min. 6 characters)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={customPassword}
                      onChange={(e) => {
                        setError(null);
                        setCustomPassword(e.target.value);
                      }}
                      placeholder="Enter temporary password…"
                      className="w-full pl-3 pr-9 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Resetting…' : 'Confirm Reset'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const ConfirmDeleteTutorModal: React.FC<{
  tutor: TutorItem | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
}> = ({ tutor, onClose, onConfirm }) => {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!tutor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutor, submitting, onClose]);

  if (!tutor) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-md p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Remove Tutor Permanently?</h3>
              <p className="text-[11px] text-rose-600 font-semibold">This action cannot be undone</p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close delete tutor modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
          <p className="font-bold text-slate-800">{tutor.name}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {tutor.email}
            {tutor.institutionName ? ` · ${tutor.institutionName}` : ''}
          </p>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Removing <strong>{tutor.name}</strong> permanently deletes both their tutor roster record
          and platform login account, revoking all active sessions immediately.
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                const ok = await onConfirm(tutor.id);
                if (ok) onClose();
              } finally {
                setSubmitting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? 'Removing…' : 'Remove Permanently'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SendAnnouncementModal: React.FC<{
  isOpen: boolean;
  isSuperadmin: boolean;
  campusOptions: CampusOption[];
  onClose: () => void;
  onSend: (title: string, message: string, institutionId?: number) => Promise<void>;
}> = ({ isOpen, isSuperadmin, campusOptions, onClose, onSend }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [institutionId, setInstitutionId] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isOpen && isSuperadmin && campusOptions.length > 0 && !institutionId) {
      setInstitutionId(String(campusOptions[0]!.id));
    }
  }, [isOpen, isSuperadmin, campusOptions, institutionId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, sending, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || sending) return;
    setSending(true);
    try {
      await onSend(
        title.trim(),
        message.trim(),
        isSuperadmin && Number(institutionId) > 0 ? Number(institutionId) : undefined
      );
      setTitle('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Send Announcement to Tutors
              </h3>
              <p className="text-[11px] text-slate-400">Audience: All Tutors</p>
            </div>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            aria-label="Close announcement modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {isSuperadmin && campusOptions.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Target Campus
              </label>
              <select
                value={institutionId}
                onChange={(e) => setInstitutionId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {campusOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title…"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Details for all active tutors…"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{sending ? 'Sending…' : 'Broadcast'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface AssignableClassItem {
  id: string;
  name: string;
  program: string;
  tutor: string;
  institutionId?: number;
  scheduleDay?: string;
  scheduleTime?: string;
  mode?: string;
  enrolled?: number;
  capacity?: number;
  status?: string;
}

export const AssignTutorClassModal: React.FC<{
  isOpen: boolean;
  preselectedTutorId?: string | null;
  onClose: () => void;
  tutors: TutorItem[];
  classes: AssignableClassItem[];
  onAssign: (tutorId: string, classId: string, note?: string) => Promise<void>;
}> = ({ isOpen, preselectedTutorId, onClose, tutors, classes, onAssign }) => {
  const [programFilter, setProgramFilter] = useState('All');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedTutorId, setSelectedTutorId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (preselectedTutorId && tutors.some((t) => t.id === preselectedTutorId)) {
      setSelectedTutorId(preselectedTutorId);
    } else if (tutors.length > 0 && !tutors.some((t) => t.id === selectedTutorId)) {
      const firstActive = tutors.find((t) => t.status === 'Active') || tutors[0];
      if (firstActive) setSelectedTutorId(firstActive.id);
    }
  }, [isOpen, preselectedTutorId, tutors, selectedTutorId]);

  const selectedTutor = useMemo(
    () => tutors.find((t) => t.id === selectedTutorId) || null,
    [tutors, selectedTutorId]
  );

  // Scope classes strictly to the selected tutor's campus to prevent cross-campus assignment
  const campusScopedClasses = useMemo(() => {
    if (!selectedTutor?.institutionId) return classes;
    return classes.filter(
      (c) => !c.institutionId || c.institutionId === selectedTutor.institutionId
    );
  }, [classes, selectedTutor]);

  const programOptions = useMemo(() => {
    const progs = Array.from(
      new Set(campusScopedClasses.map((c) => c.program).filter(Boolean))
    );
    return ['All', ...progs];
  }, [campusScopedClasses]);

  const filteredClasses = useMemo(() => {
    const list =
      programFilter === 'All'
        ? campusScopedClasses
        : campusScopedClasses.filter((c) => c.program === programFilter);
    return [...list].sort((a, b) => {
      const aPend = !a.tutor || a.tutor.toLowerCase().includes('pending') ? 0 : 1;
      const bPend = !b.tutor || b.tutor.toLowerCase().includes('pending') ? 0 : 1;
      return aPend - bPend;
    });
  }, [campusScopedClasses, programFilter]);

  useEffect(() => {
    if (!isOpen) return;
    if (filteredClasses.length > 0 && !filteredClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(filteredClasses[0]!.id);
    } else if (filteredClasses.length === 0) {
      setSelectedClassId('');
    }
  }, [isOpen, filteredClasses, selectedClassId]);

  if (!isOpen) return null;

  const selectedClass = filteredClasses.find((c) => c.id === selectedClassId) || null;
  const isReplacingOther =
    Boolean(selectedClass?.tutor) &&
    !selectedClass!.tutor.toLowerCase().includes('pending') &&
    selectedTutor &&
    selectedClass!.tutor.trim().toLowerCase() !== selectedTutor.name.trim().toLowerCase();
  const isSameTutor =
    Boolean(selectedClass?.tutor) &&
    Boolean(selectedTutor) &&
    selectedClass!.tutor.trim().toLowerCase() === selectedTutor!.name.trim().toLowerCase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTutorId || !selectedClassId || isSameTutor || submitting) return;
    setSubmitting(true);
    try {
      await onAssign(selectedTutorId, selectedClassId, note.trim() || undefined);
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Assign Tutor to Class</h3>
              <p className="text-[11px] text-slate-400">
                Classes are filtered to match the selected tutor&apos;s campus
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close assign tutor modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          {/* 1. Select Tutor */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Select Tutor
            </label>
            <select
              value={selectedTutorId}
              onChange={(e) => {
                setSelectedTutorId(e.target.value);
                setProgramFilter('All');
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
            >
              {tutors.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.institutionName ? ` · ${t.institutionName}` : ''} ({t.status})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Program Filter + Class Select */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {programOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Target Class ({filteredClasses.length})
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                disabled={filteredClasses.length === 0}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-50"
              >
                {filteredClasses.length === 0 ? (
                  <option value="">No classes available in this campus</option>
                ) : (
                  filteredClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.tutor || 'Unassigned'}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {selectedClass && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-600">
                <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{selectedClass.program || 'General'}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {selectedClass.scheduleDay} {selectedClass.scheduleTime}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Monitor className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {selectedClass.mode || 'Online'} ({selectedClass.enrolled ?? 0}/
                  {selectedClass.capacity ?? 20})
                </span>
              </div>
            </div>
          )}

          {isReplacingOther && selectedClass && selectedTutor && (
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-2 text-[11px] text-indigo-800">
              <AlertTriangle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                This class is currently led by <strong>{selectedClass.tutor}</strong>. Saving will
                reassign the class to <strong>{selectedTutor.name}</strong>.
              </span>
            </div>
          )}

          {isSameTutor && selectedTutor && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{selectedTutor.name}</strong> is already assigned to this class.
              </span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Assignment Note <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Effective next week / focus on Mid-Term preparation"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedTutorId || !selectedClassId || isSameTutor || submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isReplacingOther ? 'Replace Teacher' : 'Save Assignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ManageAvailabilityModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tutors: TutorItem[];
  onSaveAvailability: (
    id: string,
    availability: string
  ) => Promise<{ success: boolean; message?: string }>;
}> = ({ isOpen, onClose, tutors, onSaveAvailability }) => {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const next: Record<string, string> = {};
      for (const t of tutors) {
        next[t.id] = t.availability || 'Mon–Fri, 09:00–17:00';
      }
      setDrafts(next);
      setSavedId(null);
    }
  }, [isOpen, tutors]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingId) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, savingId, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingId) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Tutor Weekly Availability</h3>
              <p className="text-[11px] text-slate-400">
                Edit weekly teaching hours and save directly to MySQL
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(savingId)}
            onClick={onClose}
            aria-label="Close availability modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 pr-1">
          {tutors.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No tutors found.</p>
          ) : (
            tutors.map((t) => {
              const currentDraft = drafts[t.id] ?? t.availability;
              const isDirty = currentDraft.trim() !== (t.availability || '').trim();
              const isValid = isAvailabilityValid(currentDraft);
              const isSaving = savingId === t.id;
              const isJustSaved = savedId === t.id && !isDirty;
              return (
                <div key={t.id} className="py-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{t.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {t.institutionName || t.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!isDirty || !isValid || isSaving}
                      onClick={async () => {
                        setSavingId(t.id);
                        try {
                          const res = await onSaveAvailability(t.id, currentDraft);
                          if (res.success) {
                            setSavedId(t.id);
                            window.setTimeout(() => {
                              setSavedId((prev) => (prev === t.id ? null : prev));
                            }, 2000);
                          }
                        } finally {
                          setSavingId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500 hover:bg-amber-600 disabled:bg-slate-100 disabled:text-slate-400 text-white cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isJustSaved ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Save className="w-3 h-3" />
                      )}
                      <span>{isSaving ? 'Saving' : isJustSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                  <WeeklyAvailabilityPicker
                    compact
                    accent="amber"
                    value={currentDraft}
                    onChange={(nextVal) =>
                      setDrafts((prev) => ({ ...prev, [t.id]: nextVal }))
                    }
                  />
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={Boolean(savingId)}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
