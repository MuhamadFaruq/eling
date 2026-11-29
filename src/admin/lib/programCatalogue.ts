/**
 * Canonical program catalogue for Admin UI.
 * Source of truth: Superadmin-managed `programs` table via `/api/admin/programs`.
 */

export const CANONICAL_PROGRAM_FALLBACK = [
  'SHINE Program',
  'GLORY Program',
  'TRIUMPH Program',
  'EXCLUSIVE Program',
] as const;

export function mapProgramNamesFromApi(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  const names = rows
    .map((row: any) => String(row?.name || row?.title || '').trim())
    .filter(Boolean);
  return Array.from(new Set(names));
}

export function buildProgramOptions(
  programNames: string[],
  includeAll = true
): string[] {
  const unique = Array.from(
    new Set(programNames.map((p) => String(p || '').trim()).filter(Boolean))
  );
  return includeAll ? ['All Programs', ...unique] : unique;
}

export function defaultProgramName(programNames: string[]): string {
  const first = programNames.find((p) => p && p !== 'All Programs');
  return first || CANONICAL_PROGRAM_FALLBACK[0];
}
