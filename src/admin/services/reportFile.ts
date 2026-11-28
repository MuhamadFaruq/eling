import { adminApi } from './adminApi';

type SkillScore = { skill: string; percentage: number };

type GradeRow = {
  studentName: string;
  className: string;
  program: string;
  classSkillFocus: string | null;
  assignmentAvg: number | null;
  examAvg: number | null;
  overall: number | null;
  submissionCount: number;
  gradedCount: number;
  examCount: number;
  skills: SkillScore[];
};

function score(value: number | null) {
  return value == null ? '-' : String(value);
}

function pdfText(value: string) {
  return value
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function reportLines(title: string, rows: GradeRow[]) {
  const stamp = new Date().toLocaleString('en-GB');
  const header = [title, `Generated ${stamp} from live student records`, `${rows.length} students`, ''];
  const name = title.toLowerCase();

  if (rows.length === 0) {
    return [...header, 'No student records are stored yet.'];
  }

  if (name.includes('engagement')) {
    return [
      ...header,
      'Student | Class | Submissions | Graded | Exams',
      ...rows.map(
        (row) =>
          `${row.studentName} | ${row.className || '-'} | ${row.submissionCount} | ${row.gradedCount} | ${row.examCount}`
      ),
    ];
  }

  if (name.includes('program')) {
    const grouped = new Map<string, { students: number; total: number; scored: number }>();
    for (const row of rows) {
      const key = row.program || 'Unassigned';
      const current = grouped.get(key) || { students: 0, total: 0, scored: 0 };
      current.students += 1;
      if (row.overall != null) {
        current.total += row.overall;
        current.scored += 1;
      }
      grouped.set(key, current);
    }
    return [
      ...header,
      'Program | Students | Average overall',
      ...[...grouped.entries()].map(([program, stats]) => {
        const average = stats.scored ? String(Math.round(stats.total / stats.scored)) : '-';
        return `${program} | ${stats.students} | ${average}`;
      }),
    ];
  }

  if (name.includes('assessment')) {
    return [
      ...header,
      'Student | Class | Assignment | Exam | Overall',
      ...rows.map(
        (row) =>
          `${row.studentName} | ${row.className || '-'} | ${score(row.assignmentAvg)} | ${score(row.examAvg)} | ${score(row.overall)}`
      ),
    ];
  }

  return [
    ...header,
    'Student | Class | Skill focus | Overall | Assignment | Exam',
    ...rows.map(
      (row) =>
        `${row.studentName} | ${row.className || '-'} | ${row.classSkillFocus || 'Not set'} | ${score(row.overall)} | ${score(row.assignmentAvg)} | ${score(row.examAvg)}`
    ),
  ];
}

export function buildPdf(lines: string[]) {
  const pageSize = 46;
  const chunks: string[][] = [];
  const body = lines.length ? lines : ['Empty report'];
  for (let index = 0; index < body.length; index += pageSize) {
    chunks.push(body.slice(index, index + pageSize));
  }

  const fontId = 3 + chunks.length * 2;
  const objects: string[] = [];
  const pageIds: number[] = [];

  chunks.forEach((chunk, index) => {
    const pageId = 3 + index * 2;
    const contentId = pageId + 1;
    pageIds.push(pageId);
    const commands = ['BT', '/F1 11 Tf', '40 760 Td'];
    chunk.forEach((line, lineIndex) => {
      if (lineIndex === 0) commands.push(`(${pdfText(line)}) Tj`);
      else commands.push(`0 -14 Td (${pdfText(line)}) Tj`);
    });
    commands.push('ET');
    const stream = commands.join('\n');
    objects[pageId - 1] =
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >> endobj\n`;
    objects[contentId - 1] =
      `${contentId} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`;
  });

  objects[0] = '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n';
  objects[1] = `2 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >> endobj\n`;
  objects[fontId - 1] =
    `${fontId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    if (!object) continue;
    offsets.push(pdf.length);
    pdf += object;
  }
  const xrefAt = pdf.length;
  const size = objects.length + 1;
  pdf += `xref\n0 ${size}\n`;
  pdf += '0000000000 65535 f \n';
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${size} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return pdf;
}

function csvFor(title: string, lines: string[]) {
  return ['Report', `"${title.replace(/"/g, '""')}"`, '', ...lines.map((line) => `"${line.replace(/"/g, '""')}"`)].join('\n');
}

function saveBlob(filename: string, blob: Blob) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadNamedReport(title: string, format: 'PDF' | 'CSV' | 'XLSX' = 'PDF') {
  const response = await adminApi.getGradeReports();
  if (!response?.success || !Array.isArray(response.data)) {
    throw new Error('Grade report unavailable');
  }
  const lines = reportLines(title, response.data);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
  if (format === 'PDF') {
    saveBlob(`${slug}.pdf`, new Blob([buildPdf(lines)], { type: 'application/pdf' }));
    return;
  }
  saveBlob(`${slug}.csv`, new Blob([csvFor(title, lines)], { type: 'text/csv;charset=utf-8;' }));
}
