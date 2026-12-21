import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';

export type SmfRiskStatus = 'DO Warning' | 'Watchlist' | 'On Track' | 'Evaluating';

export interface SmfStudentEarlyWarning {
  learnerId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  program: string;
  className: string;
  institutionId: number;
  moelasScore: number; // 0.0 - 5.0 (Assessments)
  fuspoelScore: number; // 0.0 - 5.0 (Feedback + Attendance + Tasks + Logbook)
  oselScore: number; // 0.0 - 5.0 (E-Talks + Meet Eling + Live Proof)
  overallScore: number; // 0.0 - 5.0
  riskStatus: SmfRiskStatus;
  reasons: string[];
  breakdown: {
    assessmentAvg100: number;
    assessmentCount: number;
    attendancePct: number;
    attendanceTotal: number;
    tasksSubmitted: number;
    logbooksSubmitted: number;
    mandatoryFeedbackDone: boolean;
    meetElingCount: number;
    etalksCount: number;
    liveProofsVerified: number;
    liveProofsPending: number;
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function toFiveScale(pct100: number): number {
  const clamped = Math.max(0, Math.min(100, pct100));
  return round1((clamped / 100) * 5);
}

function parseSurveyAvg5(scoresJson: string): number {
  try {
    const obj = JSON.parse(scoresJson || '{}');
    const nums = Object.values(obj)
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v) && v >= 0 && v <= 5);
    if (nums.length === 0) return 0;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  } catch {
    return 0;
  }
}

export const smfEarlyWarningService = {
  async computeEarlyWarnings(options: {
    institutionId?: number;
    studentEmail?: string;
    riskFilter?: string;
  } = {}) {
    const { institutionId, studentEmail, riskFilter } = options;

    const instWhere = institutionId !== undefined ? 'WHERE COALESCE(institution_id, 1) = ?' : '';
    const instParams = institutionId !== undefined ? [institutionId] : [];

    const learnerConditions: string[] = [];
    const learnerParams: any[] = [];
    if (institutionId !== undefined) {
      learnerConditions.push('COALESCE(institution_id, 1) = ?');
      learnerParams.push(institutionId);
    }
    if (studentEmail) {
      learnerConditions.push('LOWER(email) = LOWER(?)');
      learnerParams.push(studentEmail);
    }
    const learnerWhere = learnerConditions.length ? `WHERE ${learnerConditions.join(' AND ')}` : '';

    const [
      [learners],
      [submissions],
      [quizAttempts],
      [attendances],
      [logbooks],
      [surveys],
      [aiChats],
      [etalksRows],
      [liveProofs],
    ]: any = await Promise.all([
      pool.query(
        `SELECT id, learner_id, name, email, program, class_name, status, COALESCE(institution_id, 1) AS institution_id, created_at
         FROM learners ${learnerWhere}
         ORDER BY id DESC LIMIT 500`,
        learnerParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, status, current_score, max_score
         FROM student_submissions`
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, score, 100 AS max_score
         FROM student_quiz_attempts ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, status
         FROM attendances ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, id
         FROM student_logbooks ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, instrument, scores_json
         FROM smf_survey_responses ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, id
         FROM student_ai_chats ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, id
         FROM student_etalks_activities ${instWhere}`,
        instParams
      ),
      pool.query(
        `SELECT LOWER(student_email) AS email, status, proof_type
         FROM live_class_proofs ${instWhere}`,
        instParams
      ),
    ]);

    // Group signals by lowercase student email
    const subByEmail = new Map<string, any[]>();
    for (const row of submissions || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      if (!subByEmail.has(k)) subByEmail.set(k, []);
      subByEmail.get(k)!.push(row);
    }

    const quizByEmail = new Map<string, any[]>();
    for (const row of quizAttempts || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      if (!quizByEmail.has(k)) quizByEmail.set(k, []);
      quizByEmail.get(k)!.push(row);
    }

    const attByEmail = new Map<string, any[]>();
    for (const row of attendances || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      if (!attByEmail.has(k)) attByEmail.set(k, []);
      attByEmail.get(k)!.push(row);
    }

    const logCountByEmail = new Map<string, number>();
    for (const row of logbooks || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      logCountByEmail.set(k, (logCountByEmail.get(k) || 0) + 1);
    }

    const surveyByEmail = new Map<string, any[]>();
    for (const row of surveys || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      if (!surveyByEmail.has(k)) surveyByEmail.set(k, []);
      surveyByEmail.get(k)!.push(row);
    }

    const aiCountByEmail = new Map<string, number>();
    for (const row of aiChats || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      aiCountByEmail.set(k, (aiCountByEmail.get(k) || 0) + 1);
    }

    const etalksCountByEmail = new Map<string, number>();
    for (const row of etalksRows || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      etalksCountByEmail.set(k, (etalksCountByEmail.get(k) || 0) + 1);
    }

    const proofByEmail = new Map<
      string,
      { verified: number; pendingUpload: number; pendingAutoJoin: number }
    >();
    for (const row of liveProofs || []) {
      const k = String(row.email || '').trim();
      if (!k) continue;
      const entry = proofByEmail.get(k) || {
        verified: 0,
        pendingUpload: 0,
        pendingAutoJoin: 0,
      };
      if (row.status === 'Verified') entry.verified += 1;
      else if (row.status === 'Pending') {
        if (row.proof_type === 'auto_join') entry.pendingAutoJoin += 1;
        else entry.pendingUpload += 1;
      }
      proofByEmail.set(k, entry);
    }

    const nowMs = Date.now();
    const SEVEN_DAYS_MS = 7 * 86_400_000;

    const items: SmfStudentEarlyWarning[] = (learners || []).map((lr: any) => {
      const email = String(lr.email || '').trim().toLowerCase();
      const subs = subByEmail.get(email) || [];
      const quizzes = quizByEmail.get(email) || [];
      const atts = attByEmail.get(email) || [];
      const logbookCount = logCountByEmail.get(email) || 0;
      const survs = surveyByEmail.get(email) || [];
      const aiCount = aiCountByEmail.get(email) || 0;
      const etalksCount = etalksCountByEmail.get(email) || 0;
      const proofs = proofByEmail.get(email) || {
        verified: 0,
        pendingUpload: 0,
        pendingAutoJoin: 0,
      };
      const pendingTotal = proofs.pendingUpload + proofs.pendingAutoJoin;

      // 1. MOELAS (Assessments: graded submissions + quiz attempts -> 0-100 -> 0-5)
      const assessmentScores100: number[] = [];
      for (const s of subs) {
        if (s.current_score !== null && s.current_score !== undefined) {
          const max = Math.max(1, Number(s.max_score || 100));
          assessmentScores100.push(Math.min(100, (Number(s.current_score) / max) * 100));
        }
      }
      for (const q of quizzes) {
        if (q.score !== null && q.score !== undefined) {
          const max = Math.max(1, Number(q.max_score || 100));
          assessmentScores100.push(Math.min(100, (Number(q.score) / max) * 100));
        }
      }
      const assessmentAvg100 =
        assessmentScores100.length > 0
          ? Math.round(
              assessmentScores100.reduce((a, b) => a + b, 0) / assessmentScores100.length
            )
          : 0;
      const moelasScore = toFiveScale(assessmentAvg100);

      // 2. FUSPOEL (Attendance 35% + Tasks 25% + Logbook 20% + Mandatory Feedback 20%)
      let attendancePoints = 0;
      for (const a of atts) {
        if (a.status === 'Present') attendancePoints += 1;
        else if (a.status === 'Late') attendancePoints += 0.8;
        else if (a.status === 'Excused') attendancePoints += 0.7;
      }
      const attendancePct =
        atts.length > 0 ? Math.round((attendancePoints / atts.length) * 100) : 0;
      const taskPct = Math.min(100, Math.round((subs.length / 3) * 100));
      const logbookPct = Math.min(100, Math.round((logbookCount / 2) * 100));
      const mandatoryFeedbackDone = survs.length > 0;
      const feedbackPct = mandatoryFeedbackDone ? 100 : 0;

      const fuspoel100 =
        0.35 * attendancePct + 0.25 * taskPct + 0.2 * logbookPct + 0.2 * feedbackPct;
      const fuspoelScore = toFiveScale(fuspoel100);

      // 3. OSEL-OSE (Meet Eling 35% + E-Talks 35% + Live Class Proof 30%, plus OSEL survey bonus up to +5%)
      const meetElingPct = Math.min(100, Math.round((aiCount / 5) * 100));
      const etalksPct = Math.min(100, Math.round((etalksCount / 5) * 100));
      // auto_join clicks alone stay Pending with 0 credit until Tutor/Admin verifies or student uploads screenshot
      const liveProofPct = Math.min(
        100,
        Math.round(((proofs.verified + proofs.pendingUpload * 0.5) / 2) * 100)
      );
      const oselSurveys = survs.filter((s) => s.instrument === 'OSEL_OSE');
      const oselSurveyBonus =
        oselSurveys.length > 0 &&
        oselSurveys.reduce((acc, s) => acc + parseSurveyAvg5(s.scores_json), 0) /
          oselSurveys.length >=
          3.5
          ? 5
          : 0;

      const osel100 = Math.min(
        100,
        0.35 * meetElingPct + 0.35 * etalksPct + 0.3 * liveProofPct + oselSurveyBonus
      );
      const oselScore = toFiveScale(osel100);

      // Overall SMF score (0.0 - 5.0)
      const overallScore = round1((moelasScore + fuspoelScore + oselScore) / 3);

      // Cold-start guard: brand-new learners (< 7 days with zero activity) -> Evaluating
      const totalSignals =
        assessmentScores100.length +
        subs.length +
        atts.length +
        logbookCount +
        survs.length +
        aiCount +
        etalksCount +
        proofs.verified +
        pendingTotal;
      const createdAtMs = lr.created_at ? Date.parse(String(lr.created_at)) : 0;
      const isNewLearner =
        createdAtMs > 0 && nowMs - createdAtMs < SEVEN_DAYS_MS && totalSignals === 0;

      let riskStatus: SmfRiskStatus;
      if (isNewLearner) {
        riskStatus = 'Evaluating';
      } else if (overallScore <= 2.0) {
        riskStatus = 'DO Warning';
      } else if (overallScore <= 3.4) {
        riskStatus = 'Watchlist';
      } else {
        riskStatus = 'On Track';
      }

      const reasons: string[] = [];
      if (!isNewLearner) {
        if (!mandatoryFeedbackDone) reasons.push('Feedback wajib belum diisi');
        if (proofs.verified === 0 && proofs.pendingUpload === 0 && proofs.pendingAutoJoin > 0) {
          reasons.push('Klik Join Live tercatat — menunggu verifikasi Tutor atau unggah screenshot');
        } else if (proofs.verified === 0 && pendingTotal === 0) {
          reasons.push('Bukti ikut kelas live belum diunggah');
        }
        if (logbookCount === 0) reasons.push('Logbook belum diisi');
        if (assessmentScores100.length === 0) {
          reasons.push('Belum ada nilai asesmen (MOELAS)');
        } else if (assessmentAvg100 < 60) {
          reasons.push(`Rata-rata asesmen rendah (${assessmentAvg100}/100)`);
        }
        if (atts.length > 0 && attendancePct < 70) {
          reasons.push(`Kehadiran rendah (${attendancePct}%)`);
        }
        if (aiCount === 0) reasons.push('Belum ada aktivitas Meet Eling');
        if (etalksCount === 0) reasons.push('Belum ada aktivitas E-Talks');
      }

      return {
        learnerId: String(lr.id),
        studentCode: String(lr.learner_id || `USR-${lr.id}`),
        studentName: String(lr.name || 'Student'),
        studentEmail: email,
        program: String(lr.program || ''),
        className: String(lr.class_name || ''),
        institutionId: Number(lr.institution_id || 1),
        moelasScore,
        fuspoelScore,
        oselScore,
        overallScore,
        riskStatus,
        reasons,
        breakdown: {
          assessmentAvg100,
          assessmentCount: assessmentScores100.length,
          attendancePct,
          attendanceTotal: atts.length,
          tasksSubmitted: subs.length,
          logbooksSubmitted: logbookCount,
          mandatoryFeedbackDone,
          meetElingCount: aiCount,
          etalksCount,
          liveProofsVerified: proofs.verified,
          liveProofsPending: pendingTotal,
        },
      };
    });

    const summary = {
      totalLearners: items.length,
      doWarning: items.filter((i) => i.riskStatus === 'DO Warning').length,
      watchlist: items.filter((i) => i.riskStatus === 'Watchlist').length,
      onTrack: items.filter((i) => i.riskStatus === 'On Track').length,
      evaluating: items.filter((i) => i.riskStatus === 'Evaluating').length,
      pendingLiveProofs: items.reduce((acc, i) => acc + i.breakdown.liveProofsPending, 0),
    };

    const sorted = [...items].sort((a, b) => {
      const rank: Record<SmfRiskStatus, number> = {
        'DO Warning': 0,
        Watchlist: 1,
        Evaluating: 2,
        'On Track': 3,
      };
      return rank[a.riskStatus] - rank[b.riskStatus] || a.overallScore - b.overallScore;
    });

    const filtered =
      riskFilter && riskFilter !== 'All'
        ? sorted.filter((i) => i.riskStatus === riskFilter)
        : sorted;

    return { summary, items: filtered };
  },

  async createLogbook(payload: {
    studentEmail: string;
    studentName: string;
    classCode?: string;
    program?: string;
    sessionDate: string;
    topic: string;
    reflection: string;
    durationMinutes?: number;
    institutionId: number;
  }) {
    const [result]: any = await pool.query(
      `INSERT INTO student_logbooks
         (student_email, student_name, class_code, program, session_date, topic, reflection, duration_minutes, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.studentEmail.trim().toLowerCase(),
        payload.studentName.trim(),
        payload.classCode || '',
        payload.program || '',
        payload.sessionDate,
        payload.topic,
        payload.reflection,
        payload.durationMinutes ?? 30,
        payload.institutionId,
      ]
    );
    const [rows]: any = await pool.query('SELECT * FROM student_logbooks WHERE id = ?', [
      result.insertId,
    ]);
    return rows[0];
  },

  async listLogbooks(studentEmail: string, institutionId: number) {
    const [rows]: any = await pool.query(
      `SELECT id, student_email AS studentEmail, student_name AS studentName, class_code AS classCode,
              program, session_date AS sessionDate, topic, reflection, duration_minutes AS durationMinutes,
              created_at AS createdAt
       FROM student_logbooks
       WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = LOWER(?)
       ORDER BY id DESC LIMIT 100`,
      [institutionId, studentEmail]
    );
    return rows;
  },

  async createLiveClassProof(payload: {
    studentEmail: string;
    studentName: string;
    classCode: string;
    className?: string;
    sessionDate: string;
    proofType?: 'auto_join' | 'upload';
    fileId?: number | null;
    proofUrl?: string | null;
    note?: string;
    institutionId: number;
  }) {
    const normalizedEmail = payload.studentEmail.trim().toLowerCase();
    const proofType = payload.proofType || 'upload';

    // Deduplicate per student + class + sessionDate:
    // - Repeated auto_join clicks return the existing row without inflating counts.
    // - Uploading a screenshot upgrades an existing pending auto_join record into a full upload proof.
    const [existingRows]: any = await pool.query(
      `SELECT * FROM live_class_proofs
       WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = ?
         AND class_code = ? AND session_date = ?
       ORDER BY id DESC LIMIT 1`,
      [payload.institutionId, normalizedEmail, payload.classCode, payload.sessionDate]
    );

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      if (proofType === 'auto_join') {
        return existing;
      }
      if (existing.proof_type === 'auto_join' && existing.status === 'Pending') {
        await pool.query(
          `UPDATE live_class_proofs
           SET proof_type = 'upload', file_id = ?, proof_url = ?, note = ?, class_name = COALESCE(NULLIF(?, ''), class_name)
           WHERE id = ?`,
          [
            payload.fileId ?? existing.file_id ?? null,
            payload.proofUrl ?? existing.proof_url ?? null,
            payload.note || existing.note || '',
            payload.className || '',
            existing.id,
          ]
        );
        const [updated]: any = await pool.query('SELECT * FROM live_class_proofs WHERE id = ?', [
          existing.id,
        ]);
        return updated[0];
      }
    }

    // Never auto-verify on button click alone: all proofs start as Pending until Tutor/Admin verifies.
    const initialStatus = 'Pending';
    const [result]: any = await pool.query(
      `INSERT INTO live_class_proofs
         (student_email, student_name, class_code, class_name, session_date, proof_type, file_id, proof_url, note, status, verified_by, verified_at, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)`,
      [
        normalizedEmail,
        payload.studentName.trim(),
        payload.classCode,
        payload.className || '',
        payload.sessionDate,
        proofType,
        payload.fileId ?? null,
        payload.proofUrl ?? null,
        payload.note || '',
        initialStatus,
        payload.institutionId,
      ]
    );
    const [rows]: any = await pool.query('SELECT * FROM live_class_proofs WHERE id = ?', [
      result.insertId,
    ]);
    return rows[0];
  },

  async listLiveClassProofs(options: {
    institutionId?: number;
    studentEmail?: string;
    status?: string;
  }) {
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
    if (options.status && options.status !== 'All') {
      conds.push('status = ?');
      params.push(options.status);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const [rows]: any = await pool.query(
      `SELECT id, student_email AS studentEmail, student_name AS studentName,
              class_code AS classCode, class_name AS className, session_date AS sessionDate,
              proof_type AS proofType, file_id AS fileId, proof_url AS proofUrl,
              note, status, verified_by AS verifiedBy, verified_at AS verifiedAt,
              COALESCE(institution_id, 1) AS institutionId, created_at AS createdAt
       FROM live_class_proofs ${where}
       ORDER BY id DESC LIMIT 200`,
      params
    );
    return rows;
  },

  async verifyLiveClassProof(
    id: number,
    status: 'Verified' | 'Rejected',
    verifierName: string,
    note?: string,
    institutionId?: number
  ) {
    const cond =
      institutionId !== undefined
        ? 'WHERE id = ? AND COALESCE(institution_id, 1) = ?'
        : 'WHERE id = ?';
    const params = institutionId !== undefined ? [id, institutionId] : [id];
    const [existing]: any = await pool.query(
      `SELECT id FROM live_class_proofs ${cond} LIMIT 1`,
      params
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Live class proof not found');
    }
    await pool.query(
      `UPDATE live_class_proofs
       SET status = ?, verified_by = ?, verified_at = NOW(), note = COALESCE(NULLIF(?, ''), note)
       WHERE id = ?`,
      [status, verifierName, note || '', id]
    );
    const [rows]: any = await pool.query(
      `SELECT id, student_email AS studentEmail, student_name AS studentName,
              class_code AS classCode, class_name AS className, session_date AS sessionDate,
              proof_type AS proofType, file_id AS fileId, proof_url AS proofUrl,
              note, status, verified_by AS verifiedBy, verified_at AS verifiedAt
       FROM live_class_proofs WHERE id = ?`,
      [id]
    );
    return rows[0];
  },

  async listEtalksActivities(studentEmail: string, institutionId?: number) {
    const cond =
      institutionId !== undefined
        ? 'WHERE LOWER(student_email) = LOWER(?) AND COALESCE(institution_id, 1) = ?'
        : 'WHERE LOWER(student_email) = LOWER(?)';
    const params = institutionId !== undefined ? [studentEmail, institutionId] : [studentEmail];
    const [rows]: any = await pool.query(
      `SELECT id, student_email AS studentEmail, student_name AS studentName,
              session_id AS sessionId, session_title AS sessionTitle,
              action_type AS actionType, note, created_at AS createdAt
       FROM student_etalks_activities ${cond}
       ORDER BY id DESC LIMIT 100`,
      params
    );
    return rows || [];
  },

  async recordEtalksActivity(payload: {
    studentEmail: string;
    studentName: string;
    sessionId: string;
    sessionTitle: string;
    actionType: 'join' | 'register' | 'chat' | 'vote' | 'attend';
    note?: string;
    institutionId: number;
  }) {
    const [result]: any = await pool.query(
      `INSERT INTO student_etalks_activities
       (student_email, student_name, session_id, session_title, action_type, note, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.studentEmail,
        payload.studentName,
        payload.sessionId,
        payload.sessionTitle,
        payload.actionType,
        payload.note || null,
        payload.institutionId,
      ]
    );
    const [rows]: any = await pool.query(
      `SELECT id, student_email AS studentEmail, student_name AS studentName,
              session_id AS sessionId, session_title AS sessionTitle,
              action_type AS actionType, note, created_at AS createdAt
       FROM student_etalks_activities WHERE id = ?`,
      [result.insertId]
    );
    return rows[0];
  },
};
