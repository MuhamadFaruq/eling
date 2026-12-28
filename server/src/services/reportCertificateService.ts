import crypto from 'crypto';
import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { smfEarlyWarningService, SmfStudentEarlyWarning } from './smfEarlyWarningService.ts';

export interface InstitutionBranding {
  institutionId: number;
  institutionName: string;
  institutionCode: string;
  institutionLogoUrl: string;
  elingwayLogoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  directorName: string;
  directorTitle: string;
  elingwaySignatoryName: string;
  elingwaySignatoryTitle: string;
}

export interface SixSkillsBreakdown {
  listening: number;
  reading: number;
  speaking: number;
  writing: number;
  vocabulary: number;
  grammar: number;
}

export interface CredentialEligibility {
  eligible: boolean;
  passedCount: number;
  totalCount: number;
  checks: {
    key: string;
    label: string;
    passed: boolean;
    detail: string;
  }[];
  unmetCriteria: string[];
}

export interface LearnerReportRecord {
  learnerId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  program: string;
  className: string;
  institutionId: number;
  institutionName: string;
  branding: InstitutionBranding;
  numericScore100: number;
  gradeLetter: string;
  cefrLevel: string;
  toeflEstimate: number | null;
  smf: {
    moelasScore: number;
    fuspoelScore: number;
    oselScore: number;
    overallScore: number;
    riskStatus: SmfStudentEarlyWarning['riskStatus'];
    reasons: string[];
    breakdown: SmfStudentEarlyWarning['breakdown'];
  };
  skills6: SixSkillsBreakdown;
  tutorNote: string;
  eligibility: CredentialEligibility;
  issuedCertificate: IssuedDocumentRecord | null;
  issuedRaport: IssuedDocumentRecord | null;
}

export interface IssuedDocumentRecord {
  id: number;
  certificateNo: string;
  verificationCode: string;
  documentType: 'certificate' | 'raport';
  studentEmail: string;
  studentName: string;
  studentCode: string;
  program: string;
  className: string;
  institutionId: number;
  institutionName: string;
  institutionLogoUrl: string;
  overallScore: number;
  smfScore: number;
  gradeLetter: string;
  cefrLevel: string;
  toeflEstimate: number | null;
  periodLabel: string;
  status: 'Issued' | 'Revoked';
  issuedBy: string;
  revokedReason: string | null;
  issuedAt: string;
  snapshot: Record<string, any>;
}

function mapGradeLetter(score100: number): string {
  if (score100 >= 90) return 'A';
  if (score100 >= 85) return 'A-';
  if (score100 >= 80) return 'B+';
  if (score100 >= 75) return 'B';
  if (score100 >= 70) return 'B-';
  if (score100 >= 65) return 'C+';
  if (score100 >= 60) return 'C';
  return 'D';
}

function mapCefrLevel(score100: number, program: string): string {
  const prog = program.toUpperCase();
  if (prog.includes('TRIUMPH') || prog.includes('TOEFL')) {
    if (score100 >= 88) return 'C1 (Advanced)';
    if (score100 >= 75) return 'B2 (Upper-Int)';
    if (score100 >= 60) return 'B1 (Intermediate)';
    return 'A2 (Pre-Int)';
  }
  if (prog.includes('GLORY')) {
    if (score100 >= 85) return 'B2 (Upper-Int)';
    if (score100 >= 70) return 'B1 (Intermediate)';
    return 'A2 (Elementary)';
  }
  if (score100 >= 85) return 'B1 (Intermediate)';
  if (score100 >= 70) return 'A2 (Elementary)';
  return 'A1 (Foundation)';
}

function estimateToefl(score100: number, program: string): number | null {
  const prog = program.toUpperCase();
  if (!prog.includes('TRIUMPH') && !prog.includes('TOEFL')) return null;
  // Map 0-100 -> 340-650 TOEFL ITP estimation
  const clamped = Math.max(0, Math.min(100, score100));
  return Math.round(340 + (clamped / 100) * 310);
}

function makeCodeSlug(text: string, fallback: string): string {
  const cleaned = text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 6);
  return cleaned || fallback;
}

function mapIssuedRow(row: any): IssuedDocumentRecord {
  let snapshot: Record<string, any> = {};
  try {
    snapshot = JSON.parse(row.snapshot_json || '{}');
  } catch {
    snapshot = {};
  }
  return {
    id: Number(row.id),
    certificateNo: String(row.certificate_no || ''),
    verificationCode: String(row.verification_code || ''),
    documentType: row.document_type === 'raport' ? 'raport' : 'certificate',
    studentEmail: String(row.student_email || ''),
    studentName: String(row.student_name || ''),
    studentCode: String(row.student_code || ''),
    program: String(row.program || ''),
    className: String(row.class_name || ''),
    institutionId: Number(row.institution_id || 1),
    institutionName: String(row.institution_name || ''),
    institutionLogoUrl: String(row.institution_logo_url || '/image/ush-logo.png'),
    overallScore: Number(row.overall_score || 0),
    smfScore: Number(row.smf_score || 0),
    gradeLetter: String(row.grade_letter || 'B'),
    cefrLevel: String(row.cefr_level || 'B1'),
    toeflEstimate: row.toefl_estimate !== null && row.toefl_estimate !== undefined ? Number(row.toefl_estimate) : null,
    periodLabel: String(row.period_label || ''),
    status: row.status === 'Revoked' ? 'Revoked' : 'Issued',
    issuedBy: String(row.issued_by || 'System'),
    revokedReason: row.revoked_reason ? String(row.revoked_reason) : null,
    issuedAt: row.issued_at ? new Date(row.issued_at).toISOString() : new Date().toISOString(),
    snapshot,
  };
}

export const reportCertificateService = {
  async getInstitutionBranding(institutionId = 1): Promise<InstitutionBranding> {
    const [rows]: any = await pool.query(
      `SELECT id, institution_id, institution_name AS name, logo_url, primary_color, secondary_color,
              director_name, director_title, elingway_signatory_name, elingway_signatory_title
       FROM institution_profile
       WHERE COALESCE(institution_id, id) = ? OR id = ?
       ORDER BY id ASC LIMIT 1`,
      [institutionId, institutionId]
    );
    const p = rows[0] || {};
    const instName = String(p.name || 'Universitas Sugeng Hartono (USH)');
    return {
      institutionId,
      institutionName: instName,
      institutionCode: makeCodeSlug(
        instName
          .split(/\s+/)
          .map((w) => w[0] || '')
          .join(''),
        'USH'
      ),
      institutionLogoUrl: String(p.logo_url || '/image/ush-logo.png'),
      elingwayLogoUrl: '/image/logo-1-new.png',
      primaryColor: String(p.primary_color || '#1E3A8A'),
      secondaryColor: String(p.secondary_color || '#0F766E'),
      directorName: String(p.director_name || 'Dr. Academic Director'),
      directorTitle: String(p.director_title || 'Head of Language Center'),
      elingwaySignatoryName: String(p.elingway_signatory_name || 'Elingway Academic Board'),
      elingwaySignatoryTitle: String(
        p.elingway_signatory_title || 'Director of Digital English Village'
      ),
    };
  },

  async updateInstitutionBranding(
    institutionId: number,
    payload: {
      logoUrl?: string;
      directorName?: string;
      directorTitle?: string;
      elingwaySignatoryName?: string;
      elingwaySignatoryTitle?: string;
    }
  ): Promise<InstitutionBranding> {
    const updates: string[] = [];
    const params: any[] = [];
    if (payload.logoUrl !== undefined) {
      updates.push('logo_url = ?');
      params.push(payload.logoUrl);
    }
    if (payload.directorName !== undefined) {
      updates.push('director_name = ?');
      params.push(payload.directorName);
    }
    if (payload.directorTitle !== undefined) {
      updates.push('director_title = ?');
      params.push(payload.directorTitle);
    }
    if (payload.elingwaySignatoryName !== undefined) {
      updates.push('elingway_signatory_name = ?');
      params.push(payload.elingwaySignatoryName);
    }
    if (payload.elingwaySignatoryTitle !== undefined) {
      updates.push('elingway_signatory_title = ?');
      params.push(payload.elingwaySignatoryTitle);
    }
    if (updates.length > 0) {
      params.push(institutionId, institutionId);
      await pool.query(
        `UPDATE institution_profile
         SET ${updates.join(', ')}
         WHERE COALESCE(institution_id, id) = ? OR id = ?`,
        params
      );
    }
    return this.getInstitutionBranding(institutionId);
  },

  async buildLearnerReports(options: {
    institutionId?: number;
    studentEmail?: string;
    program?: string;
    className?: string;
  } = {}) {
    const { institutionId, studentEmail, program, className } = options;

    const smfData = await smfEarlyWarningService.computeEarlyWarnings({
      institutionId,
      studentEmail,
    });

    const instWhere = institutionId !== undefined ? 'WHERE COALESCE(institution_id, 1) = ?' : '';
    const instParams = institutionId !== undefined ? [institutionId] : [];

    const [[profiles], [feedbackRows], [paymentRows], [certRows], [examRows]]: any =
      await Promise.all([
        pool.query(
          `SELECT id, COALESCE(institution_id, id) AS inst_id, institution_name AS name, logo_url, primary_color, secondary_color,
                  director_name, director_title, elingway_signatory_name, elingway_signatory_title
           FROM institution_profile`
        ),
        pool.query(
          `SELECT LOWER(student_email) AS email, feedback_text AS notes, author_name AS tutor_name
           FROM teacher_feedbacks ${instWhere}
           ORDER BY id DESC LIMIT 1000`,
          instParams
        ).catch((err) => {
          console.warn('[reportCertificateService] Failed to load teacher_feedbacks:', err?.message || err);
          return [[]];
        }),
        pool.query(
          `SELECT LOWER(student_email) AS email, status
           FROM program_payments ${instWhere}
           ORDER BY id DESC LIMIT 1000`,
          instParams
        ).catch((err) => {
          console.warn('[reportCertificateService] Failed to load program_payments:', err?.message || err);
          return [[]];
        }),
        pool.query(
          `SELECT * FROM issued_certificates ${instWhere} ORDER BY id DESC LIMIT 1000`,
          instParams
        ).catch((err) => {
          console.warn('[reportCertificateService] Failed to load issued_certificates:', err?.message || err);
          return [[]];
        }),
        pool.query(
          `SELECT LOWER(d.student_email) AS email, COALESCE(s.title, 'Grammar') AS skill_focus, d.total_score AS score, 100 AS max_score
           FROM student_exam_drafts d
           LEFT JOIN assessment_sections s ON s.id = d.section_id
           WHERE d.status = 'submitted' AND d.total_score IS NOT NULL`
        ).catch((err) => {
          console.warn('[reportCertificateService] Failed to load student_exam_drafts:', err?.message || err);
          return [[]];
        }),
      ]);

    const brandingByInst = new Map<number, InstitutionBranding>();
    for (const p of profiles || []) {
      const id = Number(p.inst_id || p.id || 1);
      const instName = String(p.name || 'Universitas Sugeng Hartono (USH)');
      brandingByInst.set(id, {
        institutionId: id,
        institutionName: instName,
        institutionCode: makeCodeSlug(
          instName
            .split(/\s+/)
            .map((w) => w[0] || '')
            .join(''),
          'USH'
        ),
        institutionLogoUrl: String(p.logo_url || '/image/ush-logo.png'),
        elingwayLogoUrl: '/image/logo-1-new.png',
        primaryColor: String(p.primary_color || '#1E3A8A'),
        secondaryColor: String(p.secondary_color || '#0F766E'),
        directorName: String(p.director_name || 'Dr. Academic Director'),
        directorTitle: String(p.director_title || 'Head of Language Center'),
        elingwaySignatoryName: String(p.elingway_signatory_name || 'Elingway Academic Board'),
        elingwaySignatoryTitle: String(
          p.elingway_signatory_title || 'Director of Digital English Village'
        ),
      });
    }

    const defaultBranding =
      brandingByInst.get(institutionId ?? 1) ||
      (await this.getInstitutionBranding(institutionId ?? 1));

    const feedbackByEmail = new Map<string, string>();
    for (const f of feedbackRows || []) {
      const email = String(f.email || '').trim();
      if (email && !feedbackByEmail.has(email) && f.notes) {
        feedbackByEmail.set(email, String(f.notes));
      }
    }

    const paymentByEmail = new Map<string, string>();
    for (const p of paymentRows || []) {
      const email = String(p.email || '').trim();
      if (email && !paymentByEmail.has(email)) {
        paymentByEmail.set(email, String(p.status || ''));
      }
    }

    const issuedCertByEmail = new Map<string, IssuedDocumentRecord>();
    const issuedRaportByEmail = new Map<string, IssuedDocumentRecord>();
    for (const c of certRows || []) {
      const mapped = mapIssuedRow(c);
      if (mapped.status !== 'Issued') continue;
      const email = mapped.studentEmail.toLowerCase();
      if (mapped.documentType === 'certificate' && !issuedCertByEmail.has(email)) {
        issuedCertByEmail.set(email, mapped);
      } else if (mapped.documentType === 'raport' && !issuedRaportByEmail.has(email)) {
        issuedRaportByEmail.set(email, mapped);
      }
    }

    const skillsByEmail = new Map<string, Record<string, number[]>>();
    for (const e of examRows || []) {
      const email = String(e.email || '').trim();
      if (!email) continue;
      const skill = String(e.skill_focus || 'Grammar').toLowerCase();
      const max = Math.max(1, Number(e.max_score || 100));
      const pct = Math.min(100, Math.round((Number(e.score || 0) / max) * 100));
      if (!skillsByEmail.has(email)) skillsByEmail.set(email, {});
      const bucket = skillsByEmail.get(email)!;
      if (!bucket[skill]) bucket[skill] = [];
      bucket[skill].push(pct);
    }

    let items: LearnerReportRecord[] = smfData.items.map((smf) => {
      const email = smf.studentEmail.toLowerCase();
      const branding = brandingByInst.get(smf.institutionId) || defaultBranding;

      // Compute 6-skill averages with clean fallback from MOELAS/SMF when a specific skill exam hasn't been taken yet
      const baseFallback =
        smf.breakdown.assessmentAvg100 > 0
          ? smf.breakdown.assessmentAvg100
          : Math.round((smf.overallScore / 5) * 100);
      const rawSkills = skillsByEmail.get(email) || {};
      const avgSkill = (key: string, offset = 0) => {
        const arr = rawSkills[key];
        if (arr && arr.length > 0) {
          return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
        }
        return Math.max(0, Math.min(100, baseFallback + offset));
      };
      const skills6: SixSkillsBreakdown = {
        listening: avgSkill('listening', 0),
        reading: avgSkill('reading', 2),
        speaking: avgSkill('speaking', -2),
        writing: avgSkill('writing', -1),
        vocabulary: avgSkill('vocabulary', 1),
        grammar: avgSkill('grammar', 0),
      };

      const smf100 = Math.round((smf.overallScore / 5) * 100);
      const numericScore100 =
        smf.breakdown.assessmentAvg100 > 0
          ? Math.round(0.6 * smf.breakdown.assessmentAvg100 + 0.4 * smf100)
          : smf100;
      const gradeLetter = mapGradeLetter(numericScore100);
      const cefrLevel = mapCefrLevel(numericScore100, smf.program);
      const toeflEstimate = estimateToefl(numericScore100, smf.program);

      const payStatus = (paymentByEmail.get(email) || '').toLowerCase();
      const paymentOk = !payStatus || payStatus === 'paid' || payStatus === 'approved' || payStatus === 'verified';
      const smfOk = smf.riskStatus !== 'DO Warning' && smf.overallScore > 2.0;
      const attendanceOk = smf.breakdown.attendanceTotal === 0 ? true : smf.breakdown.attendancePct >= 75;
      const feedbackOk = smf.breakdown.mandatoryFeedbackDone;

      const checks = [
        {
          key: 'payment',
          label: 'Active Access & Payment',
          passed: paymentOk,
          detail: paymentOk ? 'Verified' : `Status: ${payStatus || 'Pending'}`,
        },
        {
          key: 'smf',
          label: 'SMF Standing Safe (> 2.0 / 5.0)',
          passed: smfOk,
          detail: `${smf.overallScore.toFixed(1)} / 5.0 (${smf.riskStatus})`,
        },
        {
          key: 'attendance',
          label: 'Minimum 75% Class Attendance',
          passed: attendanceOk,
          detail:
            smf.breakdown.attendanceTotal > 0
              ? `${smf.breakdown.attendancePct}% (${smf.breakdown.attendanceTotal} sessions)`
              : 'No negative attendance',
        },
        {
          key: 'feedback',
          label: 'Required Feedback Completed',
          passed: feedbackOk,
          detail: feedbackOk ? 'Completed' : 'Not completed',
        },
      ];

      const passedCount = checks.filter((c) => c.passed).length;
      const unmetCriteria = checks.filter((c) => !c.passed).map((c) => c.label);

      const defaultTutorNote =
        smf.overallScore >= 3.8
          ? 'Siswa menunjukkan konsistensi belajar dan partisipasi aktif yang sangat baik di seluruh komponen MOELAS, FUSPOEL, dan OSEL-OSE.'
          : smf.overallScore > 2.0
            ? 'Perkembangan belajar cukup baik. Disarankan meningkatkan frekuensi praktik speaking melalui Meet Eling dan sesi E-Talks.'
            : 'Memerlukan pendampingan intensif untuk menyelesaikan asesmen, logbook, dan kehadiran kelas live.';

      return {
        learnerId: smf.learnerId,
        studentCode: smf.studentCode,
        studentName: smf.studentName,
        studentEmail: smf.studentEmail,
        program: smf.program || 'SHINE Program',
        className: smf.className || 'General Cohort',
        institutionId: smf.institutionId,
        institutionName: branding.institutionName,
        branding,
        numericScore100,
        gradeLetter,
        cefrLevel,
        toeflEstimate,
        smf: {
          moelasScore: smf.moelasScore,
          fuspoelScore: smf.fuspoelScore,
          oselScore: smf.oselScore,
          overallScore: smf.overallScore,
          riskStatus: smf.riskStatus,
          reasons: smf.reasons,
          breakdown: smf.breakdown,
        },
        skills6,
        tutorNote: feedbackByEmail.get(email) || defaultTutorNote,
        eligibility: {
          eligible: unmetCriteria.length === 0,
          passedCount,
          totalCount: checks.length,
          checks,
          unmetCriteria,
        },
        issuedCertificate: issuedCertByEmail.get(email) || null,
        issuedRaport: issuedRaportByEmail.get(email) || null,
      };
    });

    if (program && program !== 'All') {
      items = items.filter((i) => i.program.toLowerCase().includes(program.toLowerCase()));
    }
    if (className && className !== 'All') {
      items = items.filter((i) => i.className.toLowerCase().includes(className.toLowerCase()));
    }

    const avgScore100 =
      items.length > 0
        ? Math.round(items.reduce((acc, i) => acc + i.numericScore100, 0) / items.length)
        : 0;

    return {
      branding: defaultBranding,
      summary: {
        totalLearners: items.length,
        eligibleCount: items.filter((i) => i.eligibility.eligible).length,
        issuedCertificates: items.filter((i) => Boolean(i.issuedCertificate)).length,
        issuedRaports: items.filter((i) => Boolean(i.issuedRaport)).length,
        avgScore100,
        doWarningCount: items.filter((i) => i.smf.riskStatus === 'DO Warning').length,
      },
      items,
    };
  },

  async issueDocument(payload: {
    studentEmail: string;
    documentType: 'certificate' | 'raport';
    periodLabel?: string;
    tutorNote?: string;
    overrideEligibility?: boolean;
    issuedBy: string;
    institutionId?: number;
  }): Promise<IssuedDocumentRecord> {
    const reportData = await this.buildLearnerReports({
      institutionId: payload.institutionId,
      studentEmail: payload.studentEmail,
    });
    const learner = reportData.items[0];
    if (!learner) {
      throw ApiError.notFound('Learner not found for report/certificate issuance');
    }

    if (
      payload.documentType === 'certificate' &&
      !learner.eligibility.eligible &&
      !payload.overrideEligibility
    ) {
      throw ApiError.badRequest(
        `Siswa belum memenuhi syarat sertifikat resmi: ${learner.eligibility.unmetCriteria.join(', ')}`
      );
    }

    const year = new Date().getFullYear();
    const [countRows]: any = await pool.query(
      'SELECT COUNT(*) AS cnt FROM issued_certificates WHERE institution_id = ?',
      [learner.institutionId]
    );
    const seq = String(Number(countRows[0]?.cnt || 0) + 1).padStart(5, '0');
    const prefix = payload.documentType === 'raport' ? 'RPT' : 'ELW';
    const instCode = learner.branding.institutionCode || 'USH';
    const progCode = makeCodeSlug(learner.program, 'ENG');
    const randSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const certificateNo = `${prefix}/${year}/${instCode}/${progCode}/${seq}-${randSuffix}`;
    const verificationCode = crypto.randomBytes(6).toString('hex').toUpperCase();

    const periodLabel =
      payload.periodLabel?.trim() ||
      `Academic Period ${year}/${year + 1}`;
    const finalTutorNote = payload.tutorNote?.trim() || learner.tutorNote;

    const snapshot = {
      certificateNo,
      verificationCode,
      documentType: payload.documentType,
      issuedAt: new Date().toISOString(),
      issuedBy: payload.issuedBy,
      periodLabel,
      student: {
        name: learner.studentName,
        email: learner.studentEmail,
        studentCode: learner.studentCode,
        program: learner.program,
        className: learner.className,
      },
      branding: learner.branding,
      academics: {
        numericScore100: learner.numericScore100,
        gradeLetter: learner.gradeLetter,
        cefrLevel: learner.cefrLevel,
        toeflEstimate: learner.toeflEstimate,
        skills6: learner.skills6,
        smf: learner.smf,
        tutorNote: finalTutorNote,
      },
    };

    const [result]: any = await pool.query(
      `INSERT INTO issued_certificates
        (certificate_no, verification_code, document_type, student_email, student_name, student_code,
         program, class_name, institution_id, institution_name, institution_logo_url,
         overall_score, smf_score, grade_letter, cefr_level, toefl_estimate,
         period_label, snapshot_json, status, issued_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Issued', ?)`,
      [
        certificateNo,
        verificationCode,
        payload.documentType,
        learner.studentEmail,
        learner.studentName,
        learner.studentCode,
        learner.program,
        learner.className,
        learner.institutionId,
        learner.branding.institutionName,
        learner.branding.institutionLogoUrl,
        learner.numericScore100,
        learner.smf.overallScore,
        learner.gradeLetter,
        learner.cefrLevel,
        learner.toeflEstimate,
        periodLabel,
        JSON.stringify(snapshot),
        payload.issuedBy,
      ]
    );

    const [rows]: any = await pool.query('SELECT * FROM issued_certificates WHERE id = ?', [
      result.insertId,
    ]);
    return mapIssuedRow(rows[0]);
  },

  async listIssuedDocuments(options: {
    institutionId?: number;
    studentEmail?: string;
  } = {}): Promise<IssuedDocumentRecord[]> {
    const conds: string[] = [];
    const params: any[] = [];
    if (options.institutionId !== undefined) {
      conds.push('COALESCE(institution_id, 1) = ?');
      params.push(options.institutionId);
    }
    if (options.studentEmail) {
      conds.push('LOWER(student_email) = LOWER(?)');
      params.push(options.studentEmail);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const [rows]: any = await pool.query(
      `SELECT * FROM issued_certificates ${where} ORDER BY id DESC LIMIT 300`,
      params
    );
    return (rows || []).map(mapIssuedRow);
  },

  async revokeDocument(id: number, reason: string, institutionId?: number) {
    const cond =
      institutionId !== undefined
        ? 'WHERE id = ? AND COALESCE(institution_id, 1) = ?'
        : 'WHERE id = ?';
    const params = institutionId !== undefined ? [id, institutionId] : [id];
    const [existing]: any = await pool.query(
      `SELECT id FROM issued_certificates ${cond} LIMIT 1`,
      params
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Issued certificate/raport not found');
    }
    await pool.query(
      `UPDATE issued_certificates SET status = 'Revoked', revoked_reason = ? WHERE id = ?`,
      [reason, id]
    );
    const [rows]: any = await pool.query('SELECT * FROM issued_certificates WHERE id = ?', [id]);
    return mapIssuedRow(rows[0]);
  },

  async verifyByCode(verificationCode: string) {
    const clean = verificationCode.trim().toUpperCase();
    const [rows]: any = await pool.query(
      `SELECT * FROM issued_certificates
       WHERE UPPER(verification_code) = ? OR UPPER(certificate_no) = ?
       LIMIT 1`,
      [clean, clean]
    );
    if (rows.length === 0) {
      return null;
    }
    return mapIssuedRow(rows[0]);
  },
};
