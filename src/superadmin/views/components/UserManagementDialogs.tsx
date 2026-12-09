import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Power,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { uploadBinaryFile } from '../../../lib/apiClient';
import { ManagedUserRecord } from '../../models/superadminModel';
import { superadminApi } from '../../services/superadminApi';
import { Avatar, Badge, Tone } from '../ui';

export type UserRoleLabel = ManagedUserRecord['role'];

export interface CampusSelectOption {
  id: number;
  label: string;
  shortName?: string;
}

export const roleToneMap: Record<UserRoleLabel, Tone> = {
  Learner: 'blue',
  Tutor: 'purple',
  'Program Manager': 'green',
  'Institution Admin': 'amber',
  'System Admin': 'red',
};

export const ADD_USER_ROLES: UserRoleLabel[] = [
  'Learner',
  'Tutor',
  'Program Manager',
  'Institution Admin',
];

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { id: 'lower', label: 'Lowercase letter (a–z)', test: (value: string) => /[a-z]/.test(value) },
  { id: 'upper', label: 'Uppercase letter (A–Z)', test: (value: string) => /[A-Z]/.test(value) },
  { id: 'digit', label: 'Number (0–9)', test: (value: string) => /\d/.test(value) },
  {
    id: 'special',
    label: 'Special symbol (!@#$…)',
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

function getPasswordChecks(password: string) {
  return PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    ok: rule.test(password),
  }));
}

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const special = '!@#$%&*';
  const all = upper + lower + digits + special;
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(special),
    ...Array.from({ length: 4 }, () => pick(all)),
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function toDateInputValue(dob: string): string {
  if (!dob || dob === 'Not set') return '';
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return '';
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDobDisplay(iso: string): string {
  if (!iso) return 'Not set';
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ProfilePhotoField({
  name,
  avatarUrl,
  previewUrl,
  uploading,
  onPick,
  onClear,
}: {
  name: string;
  avatarUrl: string;
  previewUrl: string;
  uploading: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = previewUrl || avatarUrl;

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100">
      <Avatar
        name={name || 'User'}
        src={shown || undefined}
        size="lg"
        className="ring-1 ring-slate-200 shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-[11px] font-bold text-slate-700">Profile Photo</p>
        <p className="text-[10px] text-slate-400">PNG, JPG, or WebP up to 2 MB (optional).</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            {uploading ? 'Uploading…' : shown ? 'Change photo' : 'Upload photo'}
          </button>
          {shown ? (
            <button
              type="button"
              disabled={uploading}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-100 bg-white text-[11px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onPick(file);
          }}
        />
      </div>
    </div>
  );
}

export function EditUserDialog({
  user,
  campusOptions,
  onClose,
  onSave,
  onError,
}: {
  user: ManagedUserRecord;
  campusOptions: CampusSelectOption[];
  onClose: () => void;
  onSave: (
    updated: ManagedUserRecord,
    meta: { transferredCampus: boolean; sessionRevoked: boolean }
  ) => void;
  onError: (message: string) => void;
}) {
  const isSuperAdmin = user.role === 'System Admin';
  const initialCampusId = user.institutionId && user.institutionId > 0
    ? user.institutionId
    : campusOptions[0]?.id ?? 1;

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone === 'Not set' ? '' : user.phone);
  const [gender, setGender] = useState(user.gender === 'Not Specified' ? '' : user.gender);
  const [dateOfBirth, setDateOfBirth] = useState(toDateInputValue(user.dob));
  const [role, setRole] = useState<UserRoleLabel>(user.role);
  const [status, setStatus] = useState<'Active' | 'Inactive'>(user.status);
  const [institutionId, setInstitutionId] = useState<string>(String(initialCampusId));
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || user.largeAvatar || '');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const normalizedCampusOptions = useMemo(() => {
    const opts = [...campusOptions];
    if (initialCampusId && !opts.some((o) => o.id === initialCampusId)) {
      opts.unshift({
        id: initialCampusId,
        label: user.institutionName || `Institution #${initialCampusId}`,
        shortName: user.institutionSubName,
      });
    }
    return opts;
  }, [campusOptions, initialCampusId, user.institutionName, user.institutionSubName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, uploading, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const numericInstId = Number(institutionId);
  const willTransferCampus =
    !isSuperAdmin && Number.isFinite(numericInstId) && numericInstId !== initialCampusId;
  const willRevokeSession =
    !isSuperAdmin && (status === 'Inactive' || role !== user.role || willTransferCampus);

  const pickAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError('Profile photo must be 2 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const localPreview = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localPreview;
      });
      const uploaded = await uploadBinaryFile(file, 'avatars');
      setAvatarUrl(uploaded.downloadUrl);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      onError('Full name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload: Parameters<typeof superadminApi.updateUser>[1] = {
        name: name.trim(),
        phone: phone.trim(),
        gender: gender || '',
        dateOfBirth: dateOfBirth || '',
        avatarUrl: avatarUrl || null,
      };
      if (!isSuperAdmin) {
        payload.role = role;
        payload.status = status;
        if (Number.isFinite(numericInstId) && numericInstId >= 1) {
          payload.institutionId = numericInstId;
        }
      }

      const res = await superadminApi.updateUser(user.id, payload);
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to update user profile.');
      }
      const d = res.data || {};
      const nextRole = (d.role as UserRoleLabel) || role;
      const updatedUser: ManagedUserRecord = {
        ...user,
        name: d.name ?? name.trim(),
        phone: d.phone ?? (phone.trim() || 'Not set'),
        gender: d.gender ?? (gender || 'Not Specified'),
        dob: d.dob ?? formatDobDisplay(dateOfBirth),
        role: nextRole,
        roleTone: d.roleTone || roleToneMap[nextRole],
        status: d.status === 'Inactive' ? 'Inactive' : 'Active',
        institutionId: d.institutionId ?? numericInstId,
        institutionName: d.institutionName ?? user.institutionName,
        institutionSubName: d.institutionSubName ?? user.institutionSubName,
        institutionTypeLabel: d.institutionTypeLabel ?? user.institutionTypeLabel,
        institutionLogo: d.institutionLogo || user.institutionLogo,
        avatar: d.avatar ?? (avatarUrl || undefined),
        largeAvatar: d.largeAvatar ?? (avatarUrl || undefined),
      };
      onSave(updatedUser, {
        transferredCampus: willTransferCampus,
        sessionRevoked: Boolean(d.sessionRevoked),
      });
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Failed to update user profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !uploading) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-user-dialog-title"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="edit-user-dialog-title"
                className="text-sm font-extrabold text-slate-800 truncate"
              >
                Edit User Profile
              </h3>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploading}
            aria-label="Close edit user dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
          <ProfilePhotoField
            name={name}
            avatarUrl={avatarUrl}
            previewUrl={previewUrl}
            uploading={uploading}
            onPick={pickAvatar}
            onClear={() => {
              setAvatarUrl('');
              setPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return '';
              });
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              Full Name *
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Phone Number
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Optional"
                className="mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              Gender
              <select
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Not Specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Date of Birth
              <input
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          </div>

          <label className="block text-[11px] font-bold text-slate-700">
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Assigned Campus (Transfer Campus)
            </span>
            <select
              disabled={isSuperAdmin}
              value={institutionId}
              onChange={(event) => setInstitutionId(event.target.value)}
              className={`mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                isSuperAdmin ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'
              }`}
            >
              {normalizedCampusOptions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.label}
                  {inst.shortName && !inst.label.includes(inst.shortName)
                    ? ` (${inst.shortName})`
                    : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              Platform Role
              <select
                disabled={isSuperAdmin}
                value={role}
                onChange={(event) => setRole(event.target.value as UserRoleLabel)}
                className={`mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                  isSuperAdmin ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'
                }`}
              >
                {isSuperAdmin ? (
                  <option value="System Admin">System Admin</option>
                ) : (
                  ADD_USER_ROLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Account Status
              <select
                disabled={isSuperAdmin}
                value={status}
                onChange={(event) => setStatus(event.target.value as 'Active' | 'Inactive')}
                className={`mt-1 w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                  isSuperAdmin ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'
                }`}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </div>

          {isSuperAdmin ? (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                The platform Super Admin role, campus, and active status are locked for security.
              </span>
            </div>
          ) : willRevokeSession ? (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {willTransferCampus
                  ? 'Transferring campuses, changing role, or deactivating will sync the learner roster and sign out active sessions immediately.'
                  : 'Changing role or deactivating this account will sign out active sessions immediately.'}
              </span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddUserDialog({
  campusOptions,
  lockedInstitutionId,
  lockedInstitutionLabel,
  onClose,
  onCreated,
}: {
  campusOptions: CampusSelectOption[];
  lockedInstitutionId?: number;
  lockedInstitutionLabel?: string;
  onClose: () => void;
  onCreated: (user: ManagedUserRecord) => void;
}) {
  const institutionOptions = useMemo(() => {
    const opts = [...campusOptions];
    if (lockedInstitutionId && !opts.some((o) => o.id === lockedInstitutionId)) {
      opts.unshift({
        id: lockedInstitutionId,
        label: lockedInstitutionLabel || `Institution #${lockedInstitutionId}`,
      });
    }
    return opts;
  }, [campusOptions, lockedInstitutionId, lockedInstitutionLabel]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [institutionId, setInstitutionId] = useState(() =>
    lockedInstitutionId
      ? String(lockedInstitutionId)
      : String(institutionOptions[0]?.id || '')
  );
  const [role, setRole] = useState<UserRoleLabel>('Learner');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const passwordChecks = getPasswordChecks(password);
  const passwordValid = passwordChecks.every((check) => check.ok);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, uploading, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pickAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be 2 MB or smaller.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const localPreview = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localPreview;
      });
      const uploaded = await uploadBinaryFile(file, 'avatars');
      setAvatarUrl(uploaded.downloadUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setPasswordTouched(true);
    if (!passwordValid) {
      setError('Password does not meet all security requirements yet.');
      return;
    }
    const selectedInstitutionId = Number(institutionId);
    if (!Number.isFinite(selectedInstitutionId) || selectedInstitutionId < 1) {
      setError('Please select an institution first.');
      return;
    }
    setSaving(true);
    try {
      const res = await superadminApi.createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        phone: phone.trim(),
        institutionId: selectedInstitutionId,
        gender: gender || '',
        dateOfBirth: dateOfBirth || '',
        avatarUrl: avatarUrl || '',
      });
      if (!res?.success || !res.data) {
        setError(res?.message || 'Failed to create user account.');
        return;
      }
      onCreated(res.data as ManagedUserRecord);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create user account.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !uploading) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-title"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 id="add-user-title" className="text-sm font-extrabold text-slate-800">
                Add Platform User
              </h3>
              <p className="text-[11px] text-slate-500">
                Create a campus-scoped login account with explicit role assignment.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploading}
            aria-label="Close add user dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void submit(e)} className="p-5 space-y-3.5">
          <ProfilePhotoField
            name={name}
            avatarUrl={avatarUrl}
            previewUrl={previewUrl}
            uploading={uploading}
            onPick={pickAvatar}
            onClear={() => {
              setAvatarUrl('');
              setPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return '';
              });
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Full Name *</span>
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Nadia Kusuma"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Email *</span>
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="user@institution.ac.id"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                className="text-[11px] font-bold text-slate-700"
                htmlFor="add-user-password"
              >
                Password *
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword());
                  setShowPassword(true);
                  setPasswordTouched(true);
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Generate strong
              </button>
            </div>
            <div className="relative">
              <input
                id="add-user-password"
                required
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (!passwordTouched) setPasswordTouched(true);
                }}
                onBlur={() => setPasswordTouched(true)}
                aria-invalid={passwordTouched && !passwordValid}
                aria-describedby="add-user-password-rules"
                placeholder="Minimum 8 strong characters"
                className={`w-full px-3 py-2 pr-10 text-xs font-mono rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                  passwordTouched && !passwordValid
                    ? 'border-rose-300 focus:border-rose-400'
                    : passwordValid
                      ? 'border-emerald-300 focus:border-emerald-400'
                      : 'border-slate-200'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <ul
              id="add-user-password-rules"
              className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1"
            >
              {passwordChecks.map((check) => (
                <li
                  key={check.id}
                  className={`flex items-center gap-1.5 text-[10.5px] font-semibold ${
                    check.ok
                      ? 'text-emerald-600'
                      : passwordTouched
                        ? 'text-rose-500'
                        : 'text-slate-400'
                  }`}
                >
                  <CheckCircle2
                    className={`w-3 h-3 shrink-0 ${check.ok ? 'opacity-100' : 'opacity-40'}`}
                  />
                  {check.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Institution *</span>
              <select
                required
                disabled={Boolean(lockedInstitutionId)}
                value={institutionId}
                onChange={(event) => setInstitutionId(event.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                  lockedInstitutionId
                    ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                    : 'bg-white'
                }`}
              >
                <option value="" disabled>
                  Select institution
                </option>
                {institutionOptions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.label}
                    {inst.shortName && !inst.label.includes(inst.shortName)
                      ? ` (${inst.shortName})`
                      : ''}
                  </option>
                ))}
              </select>
              {lockedInstitutionId ? (
                <span className="block text-[10px] text-slate-500 mt-1">
                  Locked to the currently open campus.
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Role *</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as UserRoleLabel)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {ADD_USER_ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Phone</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Gender</span>
              <select
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Not Specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-[11px] font-bold text-slate-700 mb-1">Date of Birth</span>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </label>

          {error ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading || (passwordTouched && !passwordValid)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Creating…' : 'Create User'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ResetPasswordDialog({
  user,
  onClose,
  onActivateFirst,
  onSuccess,
}: {
  user: ManagedUserRecord;
  onClose: () => void;
  onActivateFirst: () => Promise<void>;
  onSuccess: (message: string) => void;
}) {
  const [mode, setMode] = useState<'default' | 'custom'>('default');
  const [customPassword, setCustomPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting && !activating) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, activating, onClose]);

  const isInactive = user.status !== 'Active';

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInactive || isSubmitting) return;
    if (mode === 'custom' && customPassword.trim().length < 6) {
      setError('Custom password must be at least 6 characters.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await superadminApi.issuePasswordReset(user.email, {
        mode,
        ...(mode === 'custom' ? { newPassword: customPassword.trim() } : {}),
      });
      if (!res?.success) {
        setError(res?.message || 'Failed to reset user password.');
        return;
      }
      const nextPwd = String(res?.data?.tempPassword || customPassword.trim() || 'elingway123');
      setIssuedPassword(nextPwd);
      onSuccess(`Password reset complete for ${user.name}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reset user password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!issuedPassword) return;
    void navigator.clipboard?.writeText(issuedPassword);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !activating) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-password-dialog-title"
        className="animate-card-enter bg-white rounded-2xl border border-amber-100 shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="reset-password-dialog-title"
                className="text-sm font-extrabold text-slate-800"
              >
                Reset User Password
              </h3>
              <p className="text-[11px] text-slate-400">
                Revokes active sessions and issues a new login password
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting || activating}
            aria-label="Close reset password modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <div className="min-w-0">
              <p className="font-bold text-slate-800 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {user.email}
                {user.institutionName ? ` · ${user.institutionName}` : ''}
              </p>
            </div>
            <Badge tone={user.roleTone}>{user.role}</Badge>
          </div>

          {isInactive ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  This account is currently <strong>Inactive</strong>. Activate it first before
                  resetting the password.
                </p>
              </div>
              <button
                type="button"
                disabled={activating}
                onClick={async () => {
                  setActivating(true);
                  setError(null);
                  try {
                    await onActivateFirst();
                  } finally {
                    setActivating(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold disabled:opacity-50 cursor-pointer"
              >
                {activating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{activating ? 'Activating…' : 'Activate Account Now'}</span>
              </button>
            </div>
          ) : issuedPassword ? (
            <div className="space-y-3">
              <div className="animate-row-enter p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Password reset complete (shown once)</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                  <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide break-all">
                    {issuedPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer shrink-0"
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
                <p className="text-[10.5px] text-emerald-800/80">
                  All previous login sessions for this user have been revoked immediately.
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
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 leading-relaxed">
                  Resets this account&apos;s password to the system default (
                  <code className="font-mono font-bold text-slate-700">elingway123</code>) and
                  immediately signs out all active devices.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-slate-700">
                      New Password (min. 6 characters)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomPassword(generateStrongPassword());
                        setShowPassword(true);
                        setError(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generate strong
                    </button>
                  </div>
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

              {error ? (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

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
}

const ROLE_DESCRIPTIONS: Record<UserRoleLabel, string> = {
  Learner: 'Access assigned courses, live sessions, assessments, and personal CEFR progress.',
  Tutor: 'Teach assigned cohorts, grade student submissions, and provide rubric feedback.',
  'Program Manager': 'Manage curriculum tracks, schedules, tutor assignments, and cohort reports.',
  'Institution Admin': 'Full campus administration: learners, tutors, classes, billing, and notices.',
  'System Admin': 'Platform-wide multi-tenant administration (locked).',
};

export function ChangeRoleDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: ManagedUserRecord;
  onClose: () => void;
  onConfirm: (nextRole: UserRoleLabel) => Promise<void>;
}) {
  const isSuperAdmin = user.role === 'System Admin';
  const [selectedRole, setSelectedRole] = useState<UserRoleLabel>(user.role);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const changed = selectedRole !== user.role;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-role-dialog-title"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
              <UserCog className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="change-role-dialog-title"
                className="text-sm font-extrabold text-slate-800"
              >
                Change Platform Role
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {user.name} · {user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close change role dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold">Current Role</span>
            <Badge tone={user.roleTone}>{user.role}</Badge>
          </div>

          {isSuperAdmin ? (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <p>
                The single platform <strong>Super Admin</strong> account is protected and cannot be
                reassigned to another role.
              </p>
            </div>
          ) : (
            <div className="space-y-2" role="radiogroup" aria-label="Select new platform role">
              {ADD_USER_ROLES.map((roleOption) => {
                const isSelected = selectedRole === roleOption;
                return (
                  <button
                    key={roleOption}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={saving}
                    onClick={() => setSelectedRole(roleOption)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="text-xs font-extrabold text-slate-800">{roleOption}</span>
                      </div>
                      <Badge tone={roleToneMap[roleOption]}>{roleOption}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 pl-6 leading-snug">
                      {ROLE_DESCRIPTIONS[roleOption]}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {!isSuperAdmin && changed ? (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Switching role to <strong>{selectedRole}</strong> will immediately sign out active
                sessions so updated permissions apply on next login.
              </span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              {isSuperAdmin ? 'Close' : 'Cancel'}
            </button>
            {!isSuperAdmin && (
              <button
                type="button"
                disabled={saving || !changed}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onConfirm(selectedRole);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? 'Updating…' : 'Apply New Role'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDeactivateDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: ManagedUserRecord;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[80] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-deactivate-title"
        className="animate-card-enter bg-white rounded-2xl border border-rose-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <Power className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="confirm-deactivate-title"
                className="text-sm font-extrabold text-slate-800"
              >
                Deactivate User?
              </h3>
              <p className="text-[11px] text-slate-400">Access will be revoked immediately</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close deactivate confirmation"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <Avatar name={user.name} src={user.avatar} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-800 truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <Badge tone={user.roleTone}>{user.role}</Badge>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          <strong>{user.name}</strong> will be signed out of all active sessions and cannot log in
          until you reactivate the account.
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                await onConfirm();
              } finally {
                setSubmitting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 active:scale-[0.98] transition-all disabled:opacity-50 text-white cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? 'Deactivating…' : 'Deactivate User'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmBulkDeactivateDialog({
  count,
  onClose,
  onConfirm,
}: {
  count: number;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[80] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-bulk-deactivate-title"
        className="animate-card-enter bg-white rounded-2xl border border-rose-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <Power className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="confirm-bulk-deactivate-title"
                className="text-sm font-extrabold text-slate-800"
              >
                Deactivate {count} Selected User{count === 1 ? '' : 's'}?
              </h3>
              <p className="text-[11px] text-slate-400">
                Active sessions will be revoked immediately
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close bulk deactivate confirmation"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          All selected accounts will be marked <strong>Inactive</strong>, synced with the learner
          roster, and signed out immediately. Protected Super Admin accounts are automatically
          skipped.
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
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
                await onConfirm();
              } finally {
                setSubmitting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? 'Deactivating…' : `Deactivate (${count})`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDeleteUserDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: ManagedUserRecord;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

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
        aria-labelledby="confirm-delete-user-title"
        className="animate-card-enter bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-md p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="confirm-delete-user-title"
                className="text-sm font-extrabold text-slate-900"
              >
                Delete User Permanently?
              </h3>
              <p className="text-[11px] text-rose-600 font-semibold">
                This action cannot be undone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close permanent delete confirmation"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <Avatar name={user.name} src={user.avatar} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-800 truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <Badge tone={user.roleTone}>{user.role}</Badge>
        </div>

        <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-[11.5px] text-rose-900 space-y-1">
          <p className="font-bold">Deleting this account permanently removes:</p>
          <ul className="list-disc pl-4 space-y-0.5 text-rose-800">
            <li>Platform login credentials &amp; active refresh sessions</li>
            <li>Pending password reset tokens &amp; announcement read receipts</li>
            <li>Matching learner roster record in {user.institutionName}</li>
          </ul>
          <p className="pt-1 text-[11px] text-rose-700">
            Tip: If you only want to block login temporarily, use <strong>Deactivate User</strong>{' '}
            instead.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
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
                await onConfirm();
              } finally {
                setSubmitting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? 'Deleting…' : 'Delete Permanently'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
