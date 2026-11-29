import React, { useEffect, useMemo, useState } from 'react';
import ExcelJS from 'exceljs/dist/exceljs.min.js';
import {
  X,
  PlusCircle,
  UploadCloud,
  Download,
  FileSpreadsheet,
  Mail,
  Users,
  BookOpen,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  AlertTriangle,
  UserX,
  UserCheck,
  IdCard,
} from 'lucide-react';
import { LearnerItem, LearnerStatus } from '../../../models/learnersModel';
import { NewLearnerInput } from '../../../controllers/useLearners';
import { navigateTo } from '../../../../lib/navigate';

interface ClassRecordOption {
  name: string;
  program: string;
  tutor: string;
  enrolled?: number;
  capacity?: number;
  status?: string;
  unitPrice?: number;
  currency?: string;
  paymentStatus?: string;
  paymentAmount?: number;
  paymentProofUploaded?: boolean;
}

function formatLearnerMoney(amount: number, currency = 'IDR'): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Free / belum di-set';
  if (currency === 'USD') return `$${amount.toLocaleString('en-US')}`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

interface ProgramPriceOption {
  name: string;
  code: string;
  unitPrice: number;
  currency: string;
}

interface ClassPaymentOption {
  className: string;
  programCode: string;
  status: string;
  amount: number;
  currency: string;
  proofUploaded: boolean;
  studentCount: number;
}

interface AddLearnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: NewLearnerInput) => void;
  onOpenImport?: () => void;
  programOptions: string[];
  classOptions: string[];
  classRecords?: ClassRecordOption[];
  programPrices?: ProgramPriceOption[];
  classPayments?: ClassPaymentOption[];
  /** Live roster counts — preferred over stale class.enrolled */
  learnerRoster?: { classCode: string; program: string }[];
}

export const AddLearnerModal: React.FC<AddLearnerModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  onOpenImport,
  programOptions,
  classOptions,
  classRecords = [],
  programPrices = [],
  learnerRoster = [],
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'GLORY Program'
  );

  const matchingClasses = useMemo(() => {
    // Show all known classes — one class name can host multiple programs in roster.
    if (classRecords.length > 0) return classRecords;
    return classOptions
      .filter((c) => c !== 'All Classes')
      .map((c) => ({ name: c, program: '', tutor: '' }) as ClassRecordOption);
  }, [classRecords, classOptions]);

  const [classCode, setClassCode] = useState(
    matchingClasses[0]?.name ?? 'Unassigned'
  );
  const [status, setStatus] = useState<LearnerStatus>('Active');

  useEffect(() => {
    if (matchingClasses.length > 0) {
      if (!matchingClasses.some((c) => c.name === classCode)) {
        setClassCode(matchingClasses[0]!.name);
      }
    } else {
      setClassCode('Unassigned');
    }
  }, [matchingClasses, classCode]);

  const selectedClass = useMemo(
    () => matchingClasses.find((c) => c.name === classCode) || null,
    [matchingClasses, classCode]
  );

  const newLearnerSummary = useMemo(() => {
    // Data awal untuk SISWA BARU yang sedang diinput — bukan agregat kelas lama.
    const progLower = String(program || '').toLowerCase().trim();
    const progCode = (progLower.split(/\s+/)[0] || '').toUpperCase();
    const priceRow =
      programPrices.find((p) => p.name.toLowerCase() === progLower) ||
      programPrices.find((p) => progCode && p.code.toUpperCase() === progCode) ||
      programPrices.find(
        (p) =>
          progCode.length >= 3 &&
          (p.name.toLowerCase().includes(progCode.toLowerCase()) ||
            p.code.toUpperCase().includes(progCode))
      );
    const unitPrice = Number(priceRow?.unitPrice || 0);
    const currency = priceRow?.currency || 'IDR';

    const classLower = String(classCode || '').toLowerCase();
    const alreadyInClass = learnerRoster.filter(
      (l) => String(l.classCode || '').toLowerCase() === classLower
    ).length;

    return {
      newStudentCount: 1,
      initialStatus: status,
      unitPrice,
      currency,
      newBillAmount: unitPrice, // tagihan awal = 1 siswa baru
      paymentStatus: 'Pending' as const,
      paymentProofUploaded: false,
      programLabel: priceRow?.name || program,
      classStatus: selectedClass?.status || 'Scheduled',
      alreadyInClass,
    };
  }, [program, classCode, programPrices, learnerRoster, selectedClass, status]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAdd({ name, email, program, classCode: classCode || 'Unassigned', status });
    setName('');
    setEmail('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Add New Learner
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenImport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImport();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nadia Kusuma"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. nadia.k@elingway.id"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program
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
                Class
              </label>
              <select
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                disabled={matchingClasses.length === 0}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 disabled:text-slate-400"
              >
                {matchingClasses.length > 0 ? (
                  matchingClasses.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.tutor ? `${c.name} (${c.tutor})` : c.name}
                    </option>
                  ))
                ) : (
                  <option value="Unassigned">Belum ada kelas</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Initial Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LearnerStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Active">Active</option>
              <option value="At Risk">At Risk</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {matchingClasses.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 space-y-1.5">
              <p className="text-[11px] font-bold text-amber-900">
                Belum ada kelas untuk program ini
              </p>
              <p className="text-[10.5px] text-amber-800/90 leading-relaxed">
                Menurut RACI PRD, <span className="font-bold">Superadmin (A6)</span> membuat
                entitas kelas; <span className="font-bold">Admin (B2/B3)</span> mengisi roster
                siswa dan mengelola jadwal. Di portal institusi, buat kelas dulu lewat{' '}
                <span className="font-bold">Classes &amp; Scheduling → Schedule New Class</span>,
                lalu kembali ke sini untuk assign learner. Jangan buat nama kelas dari form ini.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigateTo('classes-scheduling');
                }}
                className="inline-flex items-center gap-1 mt-0.5 px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Buat kelas dulu
              </button>
            </div>
          ) : selectedClass || classCode !== 'Unassigned' ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-3 py-2.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700/70">
                Data awal siswa baru · {newLearnerSummary.programLabel}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                  <p className="text-[10px] font-bold text-slate-400">Jumlah siswa</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5 tabular-nums">
                    {newLearnerSummary.newStudentCount}
                  </p>
                  <p className="text-[9.5px] text-slate-400 mt-0.5">siswa baru ini</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                  <p className="text-[10px] font-bold text-slate-400">Status awal</p>
                  <p
                    className={`text-sm font-extrabold mt-0.5 ${
                      newLearnerSummary.initialStatus === 'Active'
                        ? 'text-emerald-700'
                        : newLearnerSummary.initialStatus === 'At Risk'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {newLearnerSummary.initialStatus}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                  <p className="text-[10px] font-bold text-slate-400">Tagihan awal</p>
                  <p className="text-sm font-extrabold text-blue-700 mt-0.5 tabular-nums">
                    {formatLearnerMoney(
                      newLearnerSummary.newBillAmount,
                      newLearnerSummary.currency
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-600">
                <span>
                  Status bayar:{' '}
                  <span className="font-bold text-amber-700">Pending ACC</span>
                </span>
                <span>
                  Bukti:{' '}
                  <span className="font-bold text-rose-700">Belum upload</span>
                </span>
                <span className="text-slate-400">
                  Kelas {classCode || '-'} · {newLearnerSummary.classStatus}
                  {newLearnerSummary.alreadyInClass > 0
                    ? ` · sudah ada ${newLearnerSummary.alreadyInClass} siswa`
                    : ' · kelas masih kosong'}
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
            >
              Add Learner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ImportedLearnerRow {
  name: string;
  email: string;
  program: string;
  classCode: string;
  status: string;
  batchClassName: string;
}

export const ImportCsvModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    rows: ImportedLearnerRow[],
    batchClassName?: string
  ) => Promise<void> | void;
  programOptions?: string[];
  classOptions?: string[];
}> = ({ isOpen, onClose, onConfirm, programOptions = [], classOptions = [] }) => {
  const [parsedRows, setParsedRows] = useState<ImportedLearnerRow[]>([]);
  const [batchClassName, setBatchClassName] = useState('');
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const cleanPrograms = programOptions.filter((p) => p && p !== 'All Programs');
  const cleanClasses = classOptions.filter((c) => c && c !== 'All Classes');

  const handleDownloadTemplate = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Learners');
    const lists = wb.addWorksheet('_Lists');
    lists.state = 'veryHidden';

    const progs = cleanPrograms.length > 0 ? cleanPrograms : ['GLORY Program', 'SHINE Program', 'TRIUMPH Program', 'EXCLUSIVE Program'];
    const classes = cleanClasses.length > 0 ? cleanClasses : ['Unassigned'];
    const statuses = ['Active', 'At Risk', 'Inactive'];

    progs.forEach((p, idx) => {
      lists.getCell(`A${idx + 1}`).value = p;
    });
    classes.forEach((c, idx) => {
      lists.getCell(`B${idx + 1}`).value = c;
    });
    statuses.forEach((s, idx) => {
      lists.getCell(`C${idx + 1}`).value = s;
    });

    ws.columns = [
      { header: 'Full Name', key: 'name', width: 26 },
      { header: 'Email Address', key: 'email', width: 30 },
      { header: 'Program', key: 'program', width: 22 },
      { header: 'Class', key: 'classCode', width: 22 },
      { header: 'Initial Status', key: 'status', width: 16 },
      { header: 'Batch Class Name', key: 'batchClassName', width: 26 },
    ];
    ws.getRow(1).font = { bold: true };

    ws.addRow({
      name: 'Nadia Kusuma',
      email: 'nadia.kusuma@student.ush.ac.id',
      program: progs[0],
      classCode: classes[0],
      status: 'Active',
      batchClassName: 'Angkatan 2026 - A',
    });

    for (let r = 2; r <= 200; r++) {
      ws.getCell(`C${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$A$1:$A$${progs.length}`],
      };
      ws.getCell(`D${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$B$1:$B$${classes.length}`],
      };
      ws.getCell(`E${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$C$1:$C$${statuses.length}`],
      };
    }

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'elingway-learners-template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError(null);
    if (!file) {
      setFileName('');
      setParsedRows([]);
      return;
    }
    setFileName(file.name);
    try {
      const rows: ImportedLearnerRow[] = [];
      if (/\.xlsx?$/i.test(file.name)) {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(await file.arrayBuffer());
        const ws = wb.worksheets[0];
        if (!ws) {
          setParseError('Excel worksheet is empty.');
          setParsedRows([]);
          return;
        }
        ws.eachRow((row: ExcelJS.Row, rowNumber: number) => {
          if (rows.length >= 500) return;
          const vals = [1, 2, 3, 4, 5, 6].map((idx) => {
            const v = row.getCell(idx).text ?? row.getCell(idx).value ?? '';
            return String(v).trim();
          });
          if (rowNumber === 1 && /^(full name|name|nama|learner)/i.test(vals[0] || '')) {
            return;
          }
          const [name, email, program, classCode, status, batchCol] = vals;
          if (name && email && email.includes('@')) {
            rows.push({
              name,
              email,
              program: program || cleanPrograms[0] || 'GLORY Program',
              classCode: classCode || cleanClasses[0] || 'Unassigned',
              status: status || 'Active',
              batchClassName: batchCol || '',
            });
          }
        });
      } else {
        const text = await file.text();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) {
          setParseError('File is empty.');
          setParsedRows([]);
          return;
        }
        for (let i = 0; i < lines.length && rows.length < 500; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (i === 0 && /^(full name|name|nama|learner)/i.test(cols[0] || '')) {
            continue;
          }
          const [name, email, program, classCode, status, batchCol] = cols;
          if (name && email && email.includes('@')) {
            rows.push({
              name,
              email,
              program: program || cleanPrograms[0] || 'GLORY Program',
              classCode: classCode || cleanClasses[0] || 'Unassigned',
              status: status || 'Active',
              batchClassName: batchCol || '',
            });
          }
        }
      }
      if (rows.length === 0) {
        setParseError(
          'No valid rows found (expected columns: Full Name, Email Address, Program, Class, Initial Status, Batch Class Name).'
        );
      }
      setParsedRows(rows);
    } catch {
      setParseError('Failed to read Excel / CSV file.');
      setParsedRows([]);
    }
  };

  const handleConfirm = async () => {
    if (parsedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      await onConfirm(parsedRows, batchClassName.trim() || undefined);
      setFileName('');
      setParsedRows([]);
      setBatchClassName('');
      setParseError(null);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Import Learners (Excel / CSV)
              </h3>
              <p className="text-[11px] text-slate-400">
                Template Excel sudah dilengkapi dropdown &amp; kolom nama kelas/angkatan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
          <div className="text-xs">
            <p className="font-bold text-emerald-900">Download Template Excel (.xlsx)</p>
            <p className="text-[11px] text-emerald-700">
              Berisi dropdown Program, Class, Status &amp; kolom Batch Class Name.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Template .xlsx</span>
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Nama Kelas / Angkatan (Opsional Override untuk Semua Baris)
          </label>
          <input
            type="text"
            value={batchClassName}
            onChange={(e) => setBatchClassName(e.target.value)}
            placeholder="Contoh: Angkatan 2026 - Kelas A (kosongkan jika pakai kolom Excel)"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
        </div>

        <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-5 text-center bg-slate-50/60 hover:border-blue-400 transition-colors cursor-pointer">
          <input
            type="file"
            accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFileChange}
            className="sr-only"
          />
          <UploadCloud className="w-7 h-7 text-blue-500 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700">
            {fileName || 'Pilih file Excel (.xlsx) atau CSV hasil pengisian'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {parsedRows.length > 0
              ? `${parsedRows.length} siswa siap diimport (digabung jadi 1 tagihan per kelas)`
              : 'Maksimal 500 siswa per upload'}
          </p>
        </label>

        {parseError && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {parseError}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0 || isImporting}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
          >
            {isImporting ? 'Importing...' : `Import ${parsedRows.length || ''} Learners`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SendMessageModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onSend: (subject: string, body: string) => void;
}> = ({ isOpen, onClose, selectedCount, onSend }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSend(subject.trim(), body.trim());
    setSubject('');
    setBody('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Send Message to Learners
              </h3>
              <p className="text-[10.5px] text-slate-400">
                {selectedCount > 0
                  ? `Sending to ${selectedCount} selected learner(s)`
                  : 'Sending announcement to filtered learners'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Message subject..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your support message or reminder..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
            >
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AssignClassModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  classOptions: string[];
  selectedCount: number;
  onAssign: (targetClass: string) => void;
}> = ({ isOpen, onClose, classOptions, selectedCount, onAssign }) => {
  const [targetClass, setTargetClass] = useState(
    classOptions.find((c) => c !== 'All Classes') ?? 'GE-A1'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Assign to Class
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          {selectedCount > 0
            ? `Reassign ${selectedCount} selected learner(s) to:`
            : 'Choose destination class for learner assignment:'}
        </p>

        <select
          value={targetClass}
          onChange={(e) => setTargetClass(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
        >
          {classOptions
            .filter((c) => c !== 'All Classes')
            .map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
        </select>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onAssign(targetClass)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
          >
            Confirm Assignment
          </button>
        </div>
      </div>
    </div>
  );
};

export const LearnerDetailModal: React.FC<{
  learner: LearnerItem | null;
  onClose: () => void;
  onStatusChange: (id: string, status: LearnerStatus) => void;
  onSendMessage?: () => void;
}> = ({ learner, onClose, onStatusChange, onSendMessage }) => {
  const [renderedLearner, setRenderedLearner] = useState<LearnerItem | null>(learner);
  const [isVisible, setIsVisible] = useState(false);

  React.useEffect(() => {
    if (learner) {
      setRenderedLearner(learner);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
    const timer = setTimeout(() => setRenderedLearner(null), 240);
    return () => clearTimeout(timer);
  }, [learner]);

  React.useEffect(() => {
    if (!learner) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [learner, onClose]);

  const activeLearner = learner ?? renderedLearner;
  if (!activeLearner) return null;

  const statusBadge =
    activeLearner.status === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : activeLearner.status === 'At Risk'
        ? 'bg-rose-50 text-rose-600 border-rose-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  const progressColor =
    activeLearner.progress >= 70
      ? 'bg-[#10B981]'
      : activeLearner.progress >= 40
        ? 'bg-amber-400'
        : 'bg-rose-500';

  return (
    <div
      className={`fixed inset-0 z-50 bg-transparent flex items-center justify-center p-4 transition-all duration-300 ease-out ${
        isVisible ? 'backdrop-blur-md opacity-100' : 'backdrop-blur-none opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        className={`bg-white rounded-2xl border border-slate-200/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] w-full max-w-lg overflow-hidden transition-all duration-300 ${
          isVisible
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-3'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-3 min-w-0">
            {activeLearner.avatar ? (
              <img
                src={activeLearner.avatar}
                alt={activeLearner.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold shrink-0 ${activeLearner.initialsBg}`}
              >
                {activeLearner.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-800 truncate">
                  {activeLearner.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}
                >
                  {activeLearner.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">{activeLearner.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0 transition-colors"
            aria-label="Close student detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Identity & Academic Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <IdCard className="w-3.5 h-3.5" />
                <span>Student ID</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.studentId}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Program</span>
              </div>
              <p className="font-extrabold text-slate-800 truncate">{activeLearner.program}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Users className="w-3.5 h-3.5" />
                <span>Class</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.classCode || '-'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Calendar className="w-3.5 h-3.5" />
                <span>Enrollment Date</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.enrollmentDate || '-'}</p>
            </div>
          </div>

          {/* Assigned Teacher */}
          {(() => {
            const rawTutor = activeLearner.tutorName || '';
            const isPendingTutor =
              !rawTutor || rawTutor.toLowerCase().includes('pending') || rawTutor.toLowerCase().includes('tba');
            return (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                  isPendingTutor
                    ? 'bg-amber-50/70 border-amber-200/80'
                    : 'bg-purple-50/60 border-purple-200/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isPendingTutor
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-purple-100 text-purple-700'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Assigned Class Teacher
                    </p>
                    <p
                      className={`text-xs font-extrabold truncate mt-0.5 ${
                        isPendingTutor ? 'text-amber-800' : 'text-[#111C4E]'
                      }`}
                    >
                      {isPendingTutor ? 'Pending Superadmin Assignment' : rawTutor}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    isPendingTutor
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-white text-purple-700 border border-purple-200'
                  }`}
                >
                  {isPendingTutor ? 'Pending' : 'By Superadmin'}
                </span>
              </div>
            );
          })()}

          {/* Learning Progress */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-800">Learning Progress</span>
              <span className="font-extrabold text-emerald-700">{activeLearner.progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${activeLearner.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-600">
                <Award className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>
                  Units: <strong>{activeLearner.completedUnits}/{activeLearner.totalUnits}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Engagement: <strong>{activeLearner.engagementScore}%</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{activeLearner.lastActive}</span>
              </div>
            </div>
          </div>

          {/* Quick Status Update */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Update Learner Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Active', 'At Risk', 'Inactive'] as LearnerStatus[]).map((st) => {
                const isCurrent = activeLearner.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(activeLearner.id, st)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      isCurrent
                        ? st === 'Active'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : st === 'At Risk'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-700 text-white border-slate-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st === 'Active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {st === 'At Risk' && <AlertTriangle className="w-3.5 h-3.5" />}
                    {st === 'Inactive' && <UserX className="w-3.5 h-3.5" />}
                    <span>{st}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
          {onSendMessage ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSendMessage();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold cursor-pointer transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

