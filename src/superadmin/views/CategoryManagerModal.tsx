import React, { useState } from 'react';
import { Plus, Trash2, X, Tag } from 'lucide-react';
import { CatalogCategoryItem, CategoryTone } from '../../config/catalogDefaults';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  items: CatalogCategoryItem[];
  onSave: (nextItems: CatalogCategoryItem[]) => void;
}

const TONES: CategoryTone[] = ['emerald', 'indigo', 'purple', 'rose', 'amber', 'blue', 'teal', 'slate'];

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  items,
  onSave,
}) => {
  const [draftItems, setDraftItems] = useState<CatalogCategoryItem[]>(items);
  const [newLabel, setNewLabel] = useState('');
  const [newTone, setNewTone] = useState<CategoryTone>('blue');

  React.useEffect(() => {
    if (isOpen) {
      setDraftItems(items);
      setNewLabel('');
    }
  }, [isOpen, items]);

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    if (draftItems.some((i) => i.label.toLowerCase() === trimmed.toLowerCase())) return;
    setDraftItems((prev) => [...prev, { label: trimmed, tone: newTone }]);
    setNewLabel('');
  };

  const handleRemove = (label: string) => {
    if (draftItems.length <= 1) return;
    setDraftItems((prev) => prev.filter((i) => i.label !== label));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">{title}</h3>
              <p className="text-[11px] text-slate-500">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="New category name..."
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <select
              value={newTone}
              onChange={(e) => setNewTone(e.target.value as CategoryTone)}
              className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <ul className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {draftItems.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between px-3 py-2 text-xs text-slate-700"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{item.label}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                    {item.tone}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={draftItems.length <= 1}
                  onClick={() => handleRemove(item.label)}
                  className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                  title="Remove category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draftItems);
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
            >
              Save to Database
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
