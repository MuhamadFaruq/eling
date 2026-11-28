import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { teacherApi } from '../../services/teacherApi';

interface StudentGroupItem {
  id: string;
  classCode: string;
  groupName: string;
  members: { name: string; email: string }[];
}

export const TeacherGroupsSection: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroupItem[]>([]);
  const [classCode, setClassCode] = useState('TOEFL-01');
  const [groupName, setGroupName] = useState('');
  const [membersRaw, setMembersRaw] = useState('Rina Wijaya <rina@student.ush.ac.id>, Alya Rahmawati <alya@student.ush.ac.id>');
  const [saving, setSaving] = useState(false);

  const load = () => {
    teacherApi
      .getGroups()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setGroups(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const members = membersRaw
      .split(',')
      .map((entry) => {
        const match = entry.trim().match(/^(.+?)\s*<([^>]+)>$/);
        if (match) return { name: match[1]!.trim(), email: match[2]!.trim() };
        const email = entry.trim();
        return email.includes('@') ? { name: email.split('@')[0]!, email } : null;
      })
      .filter((m): m is { name: string; email: string } => m !== null);
    if (members.length === 0) return;

    setSaving(true);
    try {
      const res = await teacherApi.createGroup({
        classCode: classCode.trim(),
        groupName: groupName.trim(),
        members,
      });
      if (res?.success) {
        setGroupName('');
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
          <Users className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Student Group Allocation (Group Assignment)
          </h3>
          <p className="text-xs text-slate-500">
            Organize study groups per class for collaborative Group Assignment submissions.
          </p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
        <input
          type="text"
          value={classCode}
          onChange={(e) => setClassCode(e.target.value)}
          placeholder="Class (TOEFL-01)"
          className="md:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <input
          type="text"
          required
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="Group Name (e.g. Group Alpha)"
          className="md:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <input
          type="text"
          required
          value={membersRaw}
          onChange={(e) => setMembersRaw(e.target.value)}
          placeholder="Members: Name <email>, ..."
          className="md:col-span-5 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="md:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Create Group'}</span>
        </button>
      </form>

      {groups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {groups.map((g) => (
            <div
              key={g.id}
              className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-start justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-extrabold text-slate-800">
                  {g.groupName}{' '}
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px]">
                    {g.classCode}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {g.members.map((m) => m.name).join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await teacherApi.deleteGroup(g.id);
                  load();
                }}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                title="Delete group"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
