import React from 'react';
import {
  Edit3,
  MapPin,
  Link2,
  Mail,
  Phone,
  Upload,
  Image as ImageIcon,
  Download,
  AlertTriangle,
} from 'lucide-react';
import { InstitutionProfileData } from '../../../models/settingsModel';

interface InstitutionProfileSectionProps {
  profile: InstitutionProfileData;
  onUpdateField: <K extends keyof InstitutionProfileData>(
    key: K,
    value: InstitutionProfileData[K]
  ) => void;
  onSave: () => void;
  onCancel: () => void;
  onOpenDeactivate: () => void;
  onToast: (msg: string) => void;
}

export const InstitutionProfileSection: React.FC<
  InstitutionProfileSectionProps
> = ({
  profile,
  onUpdateField,
  onSave,
  onCancel,
  onOpenDeactivate,
  onToast,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Top Institution Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
              Institution Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your institution&apos;s information and branding.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToast('Editing mode ready below.')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer self-start sm:self-auto"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit Profile</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
          {/* Left Identity Summary */}
          <div className="flex items-start sm:items-center gap-4">
            <img
              src="/image/ush-logo.png"
              alt="USH Logo"
              className="w-16 h-16 rounded-full object-contain border border-slate-200 bg-slate-900 p-1 shrink-0 shadow-2xs"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-800">
                  {profile.name}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-bold">
                  Active
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {profile.type}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 font-medium pt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Solo, Jawa Tengah, Indonesia
                </span>
                <span className="flex items-center gap-1 text-blue-600">
                  <Link2 className="w-3.5 h-3.5 text-slate-400" />
                  {profile.website}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {profile.contactEmail}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {profile.phone}
                </span>
              </div>
            </div>
          </div>

          {/* Right Institution Logo Upload Mini Card */}
          <div className="bg-slate-50/70 rounded-2xl border border-slate-100 p-3.5 flex items-center gap-3.5 shrink-0">
            <img
              src="/image/ush-logo.png"
              alt="Institution Logo Preview"
              className="w-12 h-12 rounded-full object-contain border border-slate-200 bg-slate-900 p-1 shrink-0"
            />
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold text-slate-800">
                Institution Logo
              </p>
              <p className="text-[9.5px] text-slate-400 leading-tight">
                Recommended size: 512 &times; 512 px
                <br />
                Format: PNG or JPG (max 2 MB)
              </p>
              <button
                type="button"
                onClick={() => onToast('Logo selector opened.')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10.5px] font-bold text-slate-700 cursor-pointer mt-0.5"
              >
                <Upload className="w-3 h-3 text-slate-500" />
                <span>Change Logo</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Middle 2-Column Section: Institution Details & Branding */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Institution Details */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3.5">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Institution Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Institution Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => onUpdateField('name', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Institution Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={profile.type}
                onChange={(e) => onUpdateField('type', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="Higher Education Institution">
                  Higher Education Institution
                </option>
                <option value="High School (SMA/SMK)">
                  High School (SMA/SMK)
                </option>
                <option value="Language Center">Language Center</option>
                <option value="Corporate Training">Corporate Training</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Address
              </label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => onUpdateField('address', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Website
              </label>
              <input
                type="text"
                value={profile.website}
                onChange={(e) => onUpdateField('website', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={profile.contactEmail}
                onChange={(e) => onUpdateField('contactEmail', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => onUpdateField('phone', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={profile.description}
              onChange={(e) => onUpdateField('description', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
            />
            <p className="text-[10px] text-slate-400 text-right mt-0.5">
              {profile.description.length}/500
            </p>
          </div>
        </div>

        {/* Right: Branding & Appearance */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3.5 flex flex-col justify-between">
          <div className="space-y-3.5">
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Branding &amp; Appearance
            </h3>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Platform Name
              </label>
              <input
                type="text"
                value={profile.platformName}
                onChange={(e) => onUpdateField('platformName', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Color Pickers */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Primary Color
                </label>
                <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-slate-200/80">
                  <input
                    type="color"
                    value={profile.primaryColor}
                    onChange={(e) =>
                      onUpdateField('primaryColor', e.target.value)
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent shrink-0"
                  />
                  <span className="text-[10px] font-bold text-slate-600 uppercase truncate">
                    {profile.primaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Secondary Color
                </label>
                <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-slate-200/80">
                  <input
                    type="color"
                    value={profile.secondaryColor}
                    onChange={(e) =>
                      onUpdateField('secondaryColor', e.target.value)
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent shrink-0"
                  />
                  <span className="text-[10px] font-bold text-slate-600 uppercase truncate">
                    {profile.secondaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Accent Color
                </label>
                <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-slate-200/80">
                  <input
                    type="color"
                    value={profile.accentColor}
                    onChange={(e) =>
                      onUpdateField('accentColor', e.target.value)
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent shrink-0"
                  />
                  <span className="text-[10px] font-bold text-slate-600 uppercase truncate">
                    {profile.accentColor}
                  </span>
                </div>
              </div>
            </div>

            {/* Platform Banner Upload Zone */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Platform Banner
              </label>
              <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center bg-slate-50/50 space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-white border border-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <p className="text-[11px] font-bold text-slate-700">
                  Upload banner image
                </p>
                <p className="text-[9.5px] text-slate-400 leading-snug">
                  Recommended size: 1440 &times; 360 px
                  <br />
                  Format: PNG or JPG (max 5 MB)
                </p>
                <button
                  type="button"
                  onClick={() => onToast('Banner upload dialog opened.')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer mt-1"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-500" />
                  <span>Upload Banner</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom 3-Column Section: Contact Person, Localization, Danger Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Contact Person */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Contact Person
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Main contact person for this institution.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={profile.contactPersonName}
                onChange={(e) =>
                  onUpdateField('contactPersonName', e.target.value)
                }
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={profile.contactPersonEmail}
                onChange={(e) =>
                  onUpdateField('contactPersonEmail', e.target.value)
                }
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Position <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={profile.contactPersonPosition}
                onChange={(e) =>
                  onUpdateField('contactPersonPosition', e.target.value)
                }
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.contactPersonPhone}
                onChange={(e) =>
                  onUpdateField('contactPersonPhone', e.target.value)
                }
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Center: Localization */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Localization
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Set your preferred language, timezone, and date format.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Language
              </label>
              <select
                value={profile.language}
                onChange={(e) => onUpdateField('language', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200/80 bg-white cursor-pointer"
              >
                <option value="English">English</option>
                <option value="Bahasa Indonesia">Bahasa Indonesia</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Timezone
              </label>
              <select
                value={profile.timezone}
                onChange={(e) => onUpdateField('timezone', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200/80 bg-white cursor-pointer"
              >
                <option value="(GMT+7) Jakarta">(GMT+7) Jakarta</option>
                <option value="(GMT+8) Makassar">(GMT+8) Makassar</option>
                <option value="(GMT+9) Jayapura">(GMT+9) Jayapura</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Date Format
              </label>
              <select
                value={profile.dateFormat}
                onChange={(e) => onUpdateField('dateFormat', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200/80 bg-white cursor-pointer"
              >
                <option value="Mar 15, 2025">Mar 15, 2025</option>
                <option value="15/03/2025">15/03/2025</option>
                <option value="2025-03-15">2025-03-15</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Time Format
              </label>
              <select
                value={profile.timeFormat}
                onChange={(e) => onUpdateField('timeFormat', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200/80 bg-white cursor-pointer"
              >
                <option value="24-hour (15:30)">24-hour (15:30)</option>
                <option value="12-hour (03:30 PM)">12-hour (03:30 PM)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Danger Zone */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-rose-600 tracking-tight">
              Danger Zone
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              These actions are irreversible. Please proceed with caution.
            </p>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onToast('Preparing full institution data archive (ZIP)...')
              }
              className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All Data</span>
            </button>

            <button
              type="button"
              onClick={onOpenDeactivate}
              className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Deactivate Institution</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Bottom Action Buttons */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="px-5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
};

