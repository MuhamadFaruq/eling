import bcrypt from 'bcryptjs';
import { getRootConnection, pool, dbConfig } from '../config/db.ts';
import { seedData } from './seedData.ts';
import { logger } from '../utils/logger.ts';

export async function ensureColumn(conn: any, tableName: string, columnName: string, columnDef: string) {
  const [rows]: any = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [tableName, columnName]
  );
  if (rows.length === 0) {
    await conn.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDef}`);
  }
}

export async function ensureIndex(conn: any, tableName: string, indexName: string, columnsSql: string) {
  const [rows]: any = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, indexName]
  );
  if (rows.length === 0) {
    await conn.query(`ALTER TABLE \`${tableName}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
  }
}

export async function ensureCompositeUnique(
  conn: any,
  tableName: string,
  singleCol: string,
  compositeName: string
) {
  const [singleIndexes]: any = await conn.query(
    `SELECT INDEX_NAME
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND NON_UNIQUE = 0 AND INDEX_NAME <> 'PRIMARY'
     GROUP BY INDEX_NAME
     HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = ?`,
    [tableName, singleCol]
  );
  for (const row of singleIndexes) {
    await conn.query(`ALTER TABLE \`${tableName}\` DROP INDEX \`${row.INDEX_NAME}\``);
  }

  const [compositeRows]: any = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, compositeName]
  );
  if (compositeRows.length === 0) {
    await conn.query(
      `ALTER TABLE \`${tableName}\` ADD UNIQUE KEY \`${compositeName}\` (institution_id, \`${singleCol}\`)`
    );
  }
}

export async function ensureMultiColCompositeUnique(
  conn: any,
  tableName: string,
  oldIndexName: string,
  newIndexName: string,
  columnsSql: string
) {
  const [oldRows]: any = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, oldIndexName]
  );
  if (oldRows.length > 0) {
    await conn.query(`ALTER TABLE \`${tableName}\` DROP INDEX \`${oldIndexName}\``);
  }

  const [newRows]: any = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, newIndexName]
  );
  if (newRows.length === 0) {
    await conn.query(
      `ALTER TABLE \`${tableName}\` ADD UNIQUE KEY \`${newIndexName}\` (${columnsSql})`
    );
  }
}

export async function initializeDatabase() {
  logger.info(`Checking MySQL connection to ${dbConfig.host}:${dbConfig.port}...`);
  
  // 1. Ensure database exists
  let rootConn;
  try {
    rootConn = await getRootConnection();
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    logger.success(`Database '${dbConfig.database}' is verified.`);
  } catch (err: any) {
    logger.error(`Failed to create/verify database:`, err.message);
    throw err;
  } finally {
    if (rootConn) await rootConn.end();
  }

  // 2. Create tables and indexes
  const conn = await pool.getConnection();
  try {
    logger.info(`Verifying enterprise schemas in '${dbConfig.database}'...`);

    // users table for authentication & RBAC
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'program_manager', 'tutor', 'superadmin', 'student') DEFAULT 'student',
        avatar_url VARCHAR(500),
        phone VARCHAR(50),
        institution_id INT DEFAULT 1,
        is_active TINYINT(1) DEFAULT 1,
        last_login_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_users_email (email),
        INDEX idx_users_role (role)
      ) ENGINE=InnoDB;
    `);

    // audit_logs table for enterprise activity tracking
    await conn.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        user_name VARCHAR(255) DEFAULT 'System',
        user_role VARCHAR(50) DEFAULT 'admin',
        action VARCHAR(50) NOT NULL,
        resource VARCHAR(100) NOT NULL,
        details TEXT,
        ip_address VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_audit_created (created_at),
        INDEX idx_audit_resource (resource)
      ) ENGINE=InnoDB;
    `);

    // admin_stats
    await conn.query(`
      CREATE TABLE IF NOT EXISTS admin_stats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        label VARCHAR(255) NOT NULL,
        value VARCHAR(50) NOT NULL,
        change_text VARCHAR(100),
        is_positive TINYINT(1) DEFAULT 1,
        type VARCHAR(50) NOT NULL
      ) ENGINE=InnoDB;
    `);

    // programs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS programs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        period VARCHAR(100),
        learners INT DEFAULT 0,
        status ENUM('Active', 'Planning', 'Completed') DEFAULT 'Active',
        progress INT DEFAULT 0,
        tag VARCHAR(100),
        badge_bg VARCHAR(50),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_prog_status (status)
      ) ENGINE=InnoDB;
    `);

    // milestones
    await conn.query(`
      CREATE TABLE IF NOT EXISTS milestones (
        id INT AUTO_INCREMENT PRIMARY KEY,
        month VARCHAR(10),
        day VARCHAR(10),
        title VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        time VARCHAR(50),
        color VARCHAR(50) DEFAULT 'purple',
        status VARCHAR(50) DEFAULT 'Upcoming'
      ) ENGINE=InnoDB;
    `);

    // recent_activities
    await conn.query(`
      CREATE TABLE IF NOT EXISTS recent_activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(255),
        time VARCHAR(50),
        type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // courses
    await conn.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        category_key VARCHAR(50) NOT NULL,
        category_color VARCHAR(50) DEFAULT 'blue',
        program VARCHAR(255) NOT NULL,
        description TEXT,
        units_count INT DEFAULT 0,
        materials_count INT DEFAULT 0,
        progress INT DEFAULT 0,
        status ENUM('Published', 'Pending Approval', 'Draft', 'Archived') DEFAULT 'Pending Approval',
        thumbnail VARCHAR(500),
        updated_order INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // learners
    await conn.query(`
      CREATE TABLE IF NOT EXISTS learners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        learner_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        avatar VARCHAR(500),
        program VARCHAR(255) NOT NULL,
        class_name VARCHAR(100) NOT NULL,
        progress INT DEFAULT 0,
        attendance INT DEFAULT 0,
        avg_score INT DEFAULT 0,
        status ENUM('Active', 'At Risk', 'Inactive') DEFAULT 'Active',
        join_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_learner_program (program),
        INDEX idx_learner_status (status)
      ) ENGINE=InnoDB;
    `);

    // tutors
    await conn.query(`
      CREATE TABLE IF NOT EXISTS tutors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tutor_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        avatar VARCHAR(500),
        phone VARCHAR(50),
        specialization VARCHAR(255),
        assigned_classes INT DEFAULT 0,
        active_learners INT DEFAULT 0,
        rating DECIMAL(3,2) DEFAULT 5.00,
        hours_taught INT DEFAULT 0,
        status ENUM('Active', 'On Leave', 'Inactive') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // classes
    await conn.query(`
      CREATE TABLE IF NOT EXISTS classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        tutor VARCHAR(255) NOT NULL,
        tutor_avatar VARCHAR(500),
        schedule_day VARCHAR(100),
        schedule_time VARCHAR(100),
        mode ENUM('Online', 'Hybrid', 'Offline') DEFAULT 'Online',
        enrolled INT DEFAULT 0,
        capacity INT DEFAULT 20,
        status ENUM('Ongoing', 'Scheduled', 'Completed') DEFAULT 'Ongoing',
        room VARCHAR(100),
        class_code VARCHAR(60),
        meeting_url VARCHAR(500),
        topic VARCHAR(255),
        notes TEXT,
        cohort VARCHAR(100),
        schedule_date VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);
    for (const colDef of [
      'ADD COLUMN class_code VARCHAR(60) NULL',
      'ADD COLUMN meeting_url VARCHAR(500) NULL',
      'ADD COLUMN topic VARCHAR(255) NULL',
      'ADD COLUMN notes TEXT NULL',
      'ADD COLUMN cohort VARCHAR(100) NULL',
      'ADD COLUMN schedule_date VARCHAR(20) NULL',
      "ADD COLUMN skill_focus VARCHAR(120) DEFAULT 'Grammar'",
    ]) {
      try {
        await conn.query(`ALTER TABLE classes ${colDef}`);
      } catch {
        // Column already exists
      }
    }

    // assessments
    await conn.query(`
      CREATE TABLE IF NOT EXISTS assessments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(60) DEFAULT 'Quiz',
        program VARCHAR(255) NOT NULL,
        class_name VARCHAR(100) NOT NULL,
        due_date VARCHAR(100),
        submissions INT DEFAULT 0,
        total_submissions INT DEFAULT 20,
        avg_score INT,
        status ENUM('Active', 'Closed', 'Scheduled', 'Draft') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // feedbacks
    await conn.query(`
      CREATE TABLE IF NOT EXISTS feedbacks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        learner_name VARCHAR(255) NOT NULL,
        learner_id VARCHAR(50) NOT NULL,
        avatar VARCHAR(500),
        activity_title VARCHAR(255) NOT NULL,
        activity_type VARCHAR(50),
        program_class VARCHAR(100),
        submitted_at VARCHAR(100),
        status ENUM('Feedback Given', 'Pending', 'Needs Follow Up') DEFAULT 'Pending',
        score INT,
        max_score INT DEFAULT 100,
        feedback_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // smf_metrics
    await conn.query(`
      CREATE TABLE IF NOT EXISTS smf_metrics (
        id INT AUTO_INCREMENT PRIMARY KEY,
        metric_name VARCHAR(255) NOT NULL,
        value VARCHAR(50) NOT NULL,
        unit VARCHAR(20),
        change_text VARCHAR(100),
        is_positive TINYINT(1) DEFAULT 1
      ) ENGINE=InnoDB;
    `);

    // smf_dimensions
    await conn.query(`
      CREATE TABLE IF NOT EXISTS smf_dimensions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        score DECIMAL(3,2) NOT NULL,
        max_score DECIMAL(3,2) DEFAULT 5.00,
        change_text VARCHAR(50),
        is_positive TINYINT(1) DEFAULT 1,
        item_clarity DECIMAL(3,2),
        item_consistency DECIMAL(3,2),
        item_usefulness DECIMAL(3,2),
        item_fairness DECIMAL(3,2)
      ) ENGINE=InnoDB;
    `);

    // smf_phases
    await conn.query(`
      CREATE TABLE IF NOT EXISTS smf_phases (
        id INT AUTO_INCREMENT PRIMARY KEY,
        phase_name VARCHAR(100) NOT NULL,
        completion_rate INT NOT NULL,
        avg_score INT NOT NULL
      ) ENGINE=InnoDB;
    `);

    // top_classes
    await conn.query(`
      CREATE TABLE IF NOT EXISTS top_classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        rank_no INT NOT NULL,
        class_name VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        learners_count INT NOT NULL,
        completion_rate INT NOT NULL,
        avg_score INT NOT NULL,
        engagement ENUM('High', 'Medium', 'Low') DEFAULT 'Medium'
      ) ENGINE=InnoDB;
    `);

    // announcements
    await conn.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT,
        audience VARCHAR(255),
        type VARCHAR(100) DEFAULT 'General',
        status ENUM('Published', 'Scheduled', 'Draft', 'Archived') DEFAULT 'Published',
        publish_date VARCHAR(100),
        publish_time VARCHAR(20) NULL,
        scheduled_at DATETIME NULL,
        target_program VARCHAR(255) NULL,
        target_class VARCHAR(150) NULL,
        is_pinned TINYINT(1) NOT NULL DEFAULT 0,
        author_name VARCHAR(255) NULL,
        author_user_id INT NULL,
        views_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // announcement_reads (persistent per-user read receipts & unique view tracking)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS announcement_reads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        announcement_id INT NOT NULL,
        user_id INT NOT NULL,
        read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_ann_user_read (announcement_id, user_id),
        INDEX idx_ann_reads_user (user_id),
        INDEX idx_ann_reads_ann (announcement_id)
      ) ENGINE=InnoDB;
    `);

    // institution_profile
    await conn.query(`
      CREATE TABLE IF NOT EXISTS institution_profile (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_name VARCHAR(255) NOT NULL,
        institution_type VARCHAR(100),
        address TEXT,
        website VARCHAR(255),
        contact_email VARCHAR(255),
        contact_phone VARCHAR(50),
        description TEXT,
        logo_url VARCHAR(500),
        platform_name VARCHAR(255),
        primary_color VARCHAR(50),
        secondary_color VARCHAR(50),
        accent_color VARCHAR(50),
        contact_person_name VARCHAR(255),
        contact_person_email VARCHAR(255),
        contact_person_position VARCHAR(255),
        contact_person_phone VARCHAR(50),
        language VARCHAR(50) DEFAULT 'English',
        timezone VARCHAR(100) DEFAULT '(GMT+7) Jakarta',
        date_format VARCHAR(50) DEFAULT 'Mar 15, 2025',
        time_format VARCHAR(50) DEFAULT '24-hour (15:30)',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // support_tickets
    await conn.query(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ticket_id VARCHAR(50) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        status ENUM('Open', 'In Progress', 'Resolved', 'Closed') DEFAULT 'Open',
        last_updated VARCHAR(100),
        category VARCHAR(100),
        priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS search_documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        source VARCHAR(40) NOT NULL,
        source_key VARCHAR(80) NOT NULL,
        title VARCHAR(255) NOT NULL,
        body TEXT,
        nav_target VARCHAR(80) NOT NULL,
        rebuilt_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_search_source (source, source_key)
      ) ENGINE=InnoDB;
    `);

    // articles
    await conn.query(`
      CREATE TABLE IF NOT EXISTS articles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        reads_count INT DEFAULT 0,
        content TEXT
      ) ENGINE=InnoDB;
    `);

    // --- LMS TEACHER & STUDENT PERSISTENCE TABLES ---
    // 1. teacher_classes
    await conn.query(`
      CREATE TABLE IF NOT EXISTS teacher_classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        class_code VARCHAR(50) UNIQUE NOT NULL,
        class_name VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        tutor_email VARCHAR(255) DEFAULT 'maya@tutor.ush.ac.id',
        schedule_day VARCHAR(100),
        schedule_time VARCHAR(100),
        mode ENUM('Online', 'Hybrid', 'Offline') DEFAULT 'Online',
        enrolled_count INT DEFAULT 0,
        capacity INT DEFAULT 25,
        average_score INT DEFAULT 0,
        syllabus_progress INT DEFAULT 0,
        active_modules INT DEFAULT 4,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 2. teaching_schedules
    await conn.query(`
      CREATE TABLE IF NOT EXISTS teaching_schedules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        class_code VARCHAR(50) NOT NULL,
        class_name VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        topic VARCHAR(500) NOT NULL,
        time_slot VARCHAR(100) NOT NULL,
        day_label VARCHAR(100) NOT NULL,
        room_platform VARCHAR(100) DEFAULT 'Zoom',
        meeting_link VARCHAR(500),
        enrolled_students INT DEFAULT 20,
        status ENUM('Upcoming', 'Live Now', 'Completed') DEFAULT 'Upcoming',
        tutor_email VARCHAR(255) DEFAULT 'maya@tutor.ush.ac.id',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ts_day (day_label),
        INDEX idx_ts_class (class_code)
      ) ENGINE=InnoDB;
    `);

    // 3. student_submissions (shared between Student & Teacher)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_name VARCHAR(255) NOT NULL,
        student_email VARCHAR(255) DEFAULT 'rina@student.ush.ac.id',
        student_avatar VARCHAR(500) DEFAULT '/image/avatar-rina.png',
        student_id_code VARCHAR(50) NOT NULL,
        class_code VARCHAR(50) NOT NULL,
        task_title VARCHAR(255) NOT NULL,
        task_type VARCHAR(100) DEFAULT 'Individual Assignment',
        submitted_at_label VARCHAR(100) DEFAULT 'Baru saja',
        status ENUM('Pending', 'Graded', 'Needs Revision') DEFAULT 'Pending',
        current_score INT NULL,
        max_score INT DEFAULT 100,
        notes TEXT,
        file_attachment VARCHAR(500) NULL,
        graded_by VARCHAR(255) NULL,
        graded_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sub_status (status),
        INDEX idx_sub_class (class_code),
        INDEX idx_sub_student (student_email)
      ) ENGINE=InnoDB;
    `);

    // 4. teacher_materials
    await conn.query(`
      CREATE TABLE IF NOT EXISTS teacher_materials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        class_code VARCHAR(50) NOT NULL,
        material_type VARCHAR(100) NOT NULL,
        file_size VARCHAR(50) DEFAULT '3.2 MB',
        updated_label VARCHAR(100) DEFAULT 'Hari ini',
        icon_type ENUM('pdf', 'audio', 'worksheet', 'rubric') DEFAULT 'pdf',
        downloads INT DEFAULT 0,
        uploaded_by VARCHAR(255) DEFAULT 'Dr. Maya Lin, M.Hum.',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mat_class (class_code)
      ) ENGINE=InnoDB;
    `);

    // 5. teacher_feedbacks (shared between Teacher & Student MasterFeedback)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS teacher_feedbacks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_name VARCHAR(255) NOT NULL,
        student_email VARCHAR(255) DEFAULT 'rina@student.ush.ac.id',
        student_avatar VARCHAR(500) DEFAULT '/image/avatar-rina.png',
        class_code VARCHAR(50) NOT NULL,
        category VARCHAR(100) NOT NULL,
        feedback_text TEXT NOT NULL,
        author_name VARCHAR(255) DEFAULT 'Dr. Maya Lin, M.Hum.',
        author_role VARCHAR(100) DEFAULT 'English Tutor',
        author_avatar VARCHAR(500) DEFAULT '/image/avatar-tutor-1.png',
        date_label VARCHAR(100) DEFAULT 'Baru saja',
        status VARCHAR(50) DEFAULT 'Terkirim',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tf_student (student_email),
        INDEX idx_tf_class (class_code)
      ) ENGINE=InnoDB;
    `);

    // 6. teacher_students
    await conn.query(`
      CREATE TABLE IF NOT EXISTS teacher_students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        avatar VARCHAR(500) DEFAULT '/image/avatar-rina.png',
        class_code VARCHAR(50) NOT NULL,
        program VARCHAR(255) NOT NULL,
        attendance_rate INT DEFAULT 90,
        average_score INT DEFAULT 80,
        completed_tasks INT DEFAULT 0,
        total_tasks INT DEFAULT 12,
        last_active VARCHAR(100) DEFAULT 'Baru saja',
        status ENUM('Active', 'At Risk', 'Needs Attention') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tstud_class (class_code)
      ) ENGINE=InnoDB;
    `);

    // 7. student_learning_progress
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_learning_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        step_id INT NOT NULL,
        status ENUM('Completed', 'In Progress', 'Not Started') DEFAULT 'Not Started',
        progress INT DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_student_step (student_email, step_id)
      ) ENGINE=InnoDB;
    `);

    // 8. student_quiz_attempts
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_quiz_attempts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        quiz_key VARCHAR(100) NOT NULL,
        selected_option VARCHAR(10) NULL,
        current_question INT DEFAULT 1,
        score INT NULL,
        attempts_used INT DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_student_quiz (student_email, quiz_key)
      ) ENGINE=InnoDB;
    `);

    // 8b. student_goals
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_goals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(500) DEFAULT 'Custom Goal • Target Date: End of Semester',
        progress INT DEFAULT 0,
        target_date VARCHAR(100) DEFAULT 'End of Semester',
        status VARCHAR(50) DEFAULT 'In Progress',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_sgoals_student (student_email, institution_id)
      ) ENGINE=InnoDB;
    `);
    await ensureColumn(conn, 'student_goals', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'student_goals', 'subtitle', "VARCHAR(500) DEFAULT 'Custom Goal'");
    await ensureColumn(conn, 'student_goals', 'progress', 'INT DEFAULT 0');
    await ensureColumn(conn, 'student_goals', 'target_date', "VARCHAR(100) DEFAULT 'End of Semester'");
    await ensureColumn(conn, 'student_goals', 'status', "VARCHAR(50) DEFAULT 'In Progress'");

    // 8c. student_ai_chats (Meet Eling & LearnSpace persistent AI coaching history)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_ai_chats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        context_module VARCHAR(50) DEFAULT 'meet-eling',
        user_message TEXT NOT NULL,
        ai_reply TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_saichat_student (institution_id, student_email)
      ) ENGINE=InnoDB;
    `);

    // 9. superadmin_collections (persistent JSON collections for Superadmin Portal)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS superadmin_collections (
        collection_key VARCHAR(64) PRIMARY KEY,
        payload LONGTEXT NOT NULL,
        updated_by VARCHAR(255) DEFAULT 'Super Administrator',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 10. uploaded_files (real binary storage metadata)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS uploaded_files (
        id VARCHAR(36) PRIMARY KEY,
        stored_name VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        category VARCHAR(50) NOT NULL,
        mime_type VARCHAR(150) NOT NULL,
        size_bytes INT NOT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        uploaded_by VARCHAR(255) DEFAULT 'System',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_files_inst (institution_id),
        INDEX idx_files_category (category)
      ) ENGINE=InnoDB;
    `);

    // 11. refresh_tokens (session rotation & revocation store)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        jti VARCHAR(36) PRIMARY KEY,
        user_id INT NOT NULL,
        expires_at DATETIME NOT NULL,
        revoked_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_rt_user (user_id),
        INDEX idx_rt_exp (expires_at)
      ) ENGINE=InnoDB;
    `);

    // 12. password_reset_tokens (Forgot / Reset Password flow)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        token_hash VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        email VARCHAR(255) NOT NULL,
        expires_at DATETIME NOT NULL,
        used_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prt_email (email)
      ) ENGINE=InnoDB;
    `);
    await ensureColumn(conn, 'password_reset_tokens', 'token_hash', 'VARCHAR(64) NULL');
    await ensureColumn(conn, 'password_reset_tokens', 'user_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'password_reset_tokens', 'email', "VARCHAR(255) NOT NULL DEFAULT ''");
    await ensureColumn(conn, 'password_reset_tokens', 'expires_at', 'DATETIME NULL');
    await ensureColumn(conn, 'password_reset_tokens', 'used_at', 'DATETIME NULL');

    // 13. recurring_class_rules (Classes & Scheduling Recurring Tab persistence)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS recurring_class_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        class_name VARCHAR(255) NOT NULL,
        program VARCHAR(255) NOT NULL,
        tutor VARCHAR(255) NOT NULL,
        pattern VARCHAR(150) NOT NULL,
        time_range VARCHAR(100) NOT NULL,
        active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_rcr_inst (institution_id)
      ) ENGINE=InnoDB;
    `);

    // 14. smf_interventions (SMF Monitoring Intervention & Follow-up persistence)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS smf_interventions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        title VARCHAR(255) NOT NULL,
        target_group VARCHAR(255) NOT NULL,
        phase VARCHAR(150) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_smfint_inst (institution_id)
      ) ENGINE=InnoDB;
    `);

    // Security & session revocation columns
    await ensureColumn(conn, 'users', 'token_version', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'users', 'gender', 'VARCHAR(30) NULL');
    await ensureColumn(conn, 'users', 'date_of_birth', 'DATE NULL');
    await ensureColumn(conn, 'uploaded_files', 'uploaded_by_user_id', 'INT NULL');
    await ensureColumn(conn, 'uploaded_files', 'uploaded_by_email', 'VARCHAR(255) NULL');
    await ensureColumn(conn, 'support_tickets', 'created_by_email', 'VARCHAR(255) NULL');
    await ensureColumn(conn, 'support_tickets', 'description', 'TEXT NULL');
    await ensureColumn(conn, 'superadmin_collections', 'version', 'INT NOT NULL DEFAULT 1');

    // Ensure multi-tenant institution_id and file_id columns on existing tables
    await ensureColumn(conn, 'teacher_classes', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'teaching_schedules', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'student_submissions', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'teacher_materials', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'teacher_feedbacks', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'teacher_students', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'teacher_materials', 'file_id', 'VARCHAR(36) NULL');
    await ensureColumn(conn, 'student_submissions', 'file_id', 'VARCHAR(36) NULL');

    // Ensure multi-tenant institution_id columns on Admin & remaining LMS tables
    await ensureColumn(conn, 'programs', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'programs', 'price', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'programs', 'discount_price', 'DECIMAL(12,2) DEFAULT NULL');
    await ensureColumn(conn, 'programs', 'discount_percent', 'DECIMAL(5,2) DEFAULT NULL');
    await ensureColumn(conn, 'programs', 'currency', "VARCHAR(10) NOT NULL DEFAULT 'IDR'");
    await ensureColumn(conn, 'programs', 'billing_cycle', "VARCHAR(50) NOT NULL DEFAULT 'Per Program'");

    // Platform currencies managed by Superadmin (dynamic catalogue for pricing UI)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS currencies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(10) NOT NULL,
        label VARCHAR(80) NOT NULL,
        symbol VARCHAR(10) NOT NULL DEFAULT '',
        step_value DECIMAL(12,4) NOT NULL DEFAULT 1,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        sort_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_currency_code (code)
      ) ENGINE=InnoDB;
    `);
    const [currencyCount]: any = await conn.query('SELECT COUNT(*) AS cnt FROM currencies');
    if (Number(currencyCount[0]?.cnt || 0) === 0) {
      await conn.query(
        `INSERT INTO currencies (code, label, symbol, step_value, is_active, sort_order) VALUES
          ('IDR', 'IDR (Rp)', 'Rp', 1, 1, 1),
          ('USD', 'USD ($)', '$', 0.01, 1, 2),
          ('EUR', 'EUR (€)', '€', 0.01, 1, 3),
          ('SGD', 'SGD (S$)', 'S$', 0.01, 1, 4)`
      );
    }
    // Ensure table exists before adding columns in upgrade paths.
    await conn.query(`
      CREATE TABLE IF NOT EXISTS program_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        program_code VARCHAR(50) NOT NULL,
        program_name VARCHAR(255) NOT NULL,
        amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        currency VARCHAR(10) NOT NULL DEFAULT 'IDR',
        payment_method VARCHAR(100) DEFAULT 'Bank Transfer',
        payment_proof_note VARCHAR(500) DEFAULT NULL,
        status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
        reviewed_by VARCHAR(255) DEFAULT NULL,
        reviewed_at TIMESTAMP NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pp_inst_status (institution_id, status),
        INDEX idx_pp_email (student_email)
      ) ENGINE=InnoDB;
    `);
    await ensureColumn(conn, 'program_payments', 'class_name', "VARCHAR(255) NOT NULL DEFAULT ''");
    await ensureColumn(conn, 'program_payments', 'student_count', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'program_payments', 'institution_name', "VARCHAR(255) NOT NULL DEFAULT ''");
    await ensureColumn(conn, 'program_payments', 'proof_file_id', 'VARCHAR(100) DEFAULT NULL');
    await ensureColumn(conn, 'courses', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'courses', 'program_code', "VARCHAR(50) DEFAULT 'SHINE'");
    await ensureColumn(conn, 'courses', 'assigned_teacher', 'VARCHAR(255) DEFAULT NULL');
    await conn.query(
      "ALTER TABLE courses MODIFY COLUMN status ENUM('Published', 'Pending Approval', 'Draft', 'Archived') DEFAULT 'Pending Approval'"
    );
    await conn.query(
      "ALTER TABLE assessments MODIFY COLUMN type VARCHAR(60) DEFAULT 'Quiz'"
    );

    // Fase 1 PRD Tables: units, student_programs, teacher_proposals
    await conn.query(`
      CREATE TABLE IF NOT EXISTS program_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        program_code VARCHAR(50) NOT NULL,
        program_name VARCHAR(255) NOT NULL,
        amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        currency VARCHAR(10) NOT NULL DEFAULT 'IDR',
        payment_method VARCHAR(100) DEFAULT 'Bank Transfer',
        payment_proof_note VARCHAR(500) DEFAULT NULL,
        status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
        reviewed_by VARCHAR(255) DEFAULT NULL,
        reviewed_at TIMESTAMP NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pp_inst_status (institution_id, status),
        INDEX idx_pp_email (student_email)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS payment_methods (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        account_number VARCHAR(100) DEFAULT '',
        account_holder VARCHAR(150) DEFAULT '',
        instructions VARCHAR(500) DEFAULT '',
        is_active TINYINT(1) DEFAULT 1,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pm_inst (institution_id)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS institution_classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        program VARCHAR(150) DEFAULT '',
        description VARCHAR(255) DEFAULT '',
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_ic_inst_name (institution_id, name)
      ) ENGINE=InnoDB;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS units (
        id INT AUTO_INCREMENT PRIMARY KEY,
        course_id INT NOT NULL,
        unit_number INT NOT NULL DEFAULT 1,
        title VARCHAR(255) NOT NULL,
        learning_objectives TEXT,
        skill_focus VARCHAR(120) DEFAULT 'Grammar',
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 15. attendances (Teacher session check-in & Student attendance tracking)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS attendances (
        id INT AUTO_INCREMENT PRIMARY KEY,
        class_code VARCHAR(80) NOT NULL,
        class_name VARCHAR(255) NOT NULL,
        session_date VARCHAR(20) NOT NULL,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        status ENUM('Present', 'Absent', 'Late', 'Excused') DEFAULT 'Present',
        notes VARCHAR(255) NULL,
        recorded_by VARCHAR(255) NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_att_session_student (institution_id, class_code, session_date, student_email),
        INDEX idx_att_inst_class (institution_id, class_code),
        INDEX idx_att_student (institution_id, student_email)
      ) ENGINE=InnoDB;
    `);

    // 16. course_discussions (Course Discussions Forum for Student & Teacher)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS course_discussions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        program VARCHAR(255) NOT NULL DEFAULT 'General English',
        class_code VARCHAR(80) NULL,
        unit_title VARCHAR(255) NULL,
        author_name VARCHAR(255) NOT NULL,
        author_role VARCHAR(50) NOT NULL DEFAULT 'student',
        author_email VARCHAR(255) NOT NULL,
        title VARCHAR(255) NULL,
        content TEXT NOT NULL,
        parent_id INT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_cd_inst (institution_id),
        INDEX idx_cd_parent (parent_id)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_programs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255),
        program_code VARCHAR(50) NOT NULL,
        program_name VARCHAR(255) NOT NULL,
        assigned_by VARCHAR(255),
        institution_id INT NOT NULL DEFAULT 1,
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_student_program (institution_id, student_email, program_code)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS teacher_proposals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        proposal_type VARCHAR(60) NOT NULL DEFAULT 'Material',
        program_code VARCHAR(50) DEFAULT 'SHINE',
        description TEXT,
        submitted_by_email VARCHAR(255) NOT NULL,
        submitted_by_name VARCHAR(255) NOT NULL,
        status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
        review_note TEXT,
        reviewed_by VARCHAR(255),
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Fase 2 PRD Tables: learning_contents (Watch & Explore, Gamified, Smartbook per Unit) & student progress
    await conn.query(`
      CREATE TABLE IF NOT EXISTS learning_contents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        program_code VARCHAR(50) NOT NULL DEFAULT 'SHINE',
        unit_number INT NOT NULL DEFAULT 1,
        unit_title VARCHAR(255) NOT NULL,
        content_type ENUM('watch_explore', 'gamified', 'smartbook') NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        body_text TEXT,
        video_url VARCHAR(500),
        audio_url VARCHAR(500),
        ppt_url VARCHAR(500),
        embedded_quiz_json LONGTEXT,
        duration_label VARCHAR(50) DEFAULT '10 mins',
        status ENUM('Published', 'Draft') DEFAULT 'Published',
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);
    await ensureColumn(conn, 'learning_contents', 'learning_objectives', 'TEXT NULL');

    // Unified 3-Mode LearnSpace Unit Editor Tables (Watch & Explore + Gamified + SmartBook + Sequential Unlock)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS learnspace_units (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        program_code VARCHAR(50) NOT NULL DEFAULT 'SHINE',
        course_title VARCHAR(255) NOT NULL DEFAULT 'Academic English Readiness',
        unit_number INT NOT NULL DEFAULT 1,
        unit_title VARCHAR(255) NOT NULL,
        cefr_level VARCHAR(100) NOT NULL DEFAULT 'Elementary – Pre-Intermediate',
        status ENUM('Draft', 'In Review', 'Published') NOT NULL DEFAULT 'Draft',
        unlock_rule ENUM('complete_prev', 'min_score_70', 'min_2_stars', 'unlocked') NOT NULL DEFAULT 'complete_prev',
        review_note TEXT NULL,
        access_json TEXT NULL,
        objectives_json LONGTEXT,
        vocabulary_json LONGTEXT,
        watch_json LONGTEXT,
        gamified_json LONGTEXT,
        smartbook_json LONGTEXT,
        version INT NOT NULL DEFAULT 1,
        updated_by VARCHAR(150) DEFAULT 'Super Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_lsu_inst_prog (institution_id, program_code, status)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS learnspace_unit_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        institution_id INT NOT NULL DEFAULT 1,
        unit_id INT NOT NULL,
        student_email VARCHAR(255) NOT NULL,
        watch_completed TINYINT(1) NOT NULL DEFAULT 0,
        watch_videos_json TEXT,
        gamified_completed TINYINT(1) NOT NULL DEFAULT 0,
        gamified_score INT NOT NULL DEFAULT 0,
        gamified_stars INT NOT NULL DEFAULT 0,
        activity_scores_json TEXT,
        smartbook_completed TINYINT(1) NOT NULL DEFAULT 0,
        bookmarks_json TEXT,
        vocab_clicks_json TEXT,
        annotations_json LONGTEXT,
        read_chapters_json TEXT,
        reflections_json LONGTEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_lsu_prog (unit_id, student_email),
        INDEX idx_lsup_inst (institution_id, unit_id)
      ) ENGINE=InnoDB;
    `);
    await conn
      .query(
        "ALTER TABLE learnspace_units MODIFY COLUMN status ENUM('Draft', 'In Review', 'Published') NOT NULL DEFAULT 'Draft'"
      )
      .catch(() => {});
    await ensureColumn(conn, 'learnspace_units', 'review_note', 'TEXT NULL');
    await ensureColumn(conn, 'learnspace_units', 'access_json', 'TEXT NULL');
    await ensureColumn(conn, 'learnspace_unit_progress', 'annotations_json', 'LONGTEXT NULL');
    await ensureColumn(conn, 'learnspace_unit_progress', 'read_chapters_json', 'TEXT NULL');
    await ensureColumn(conn, 'learnspace_unit_progress', 'reflections_json', 'LONGTEXT NULL');
    await ensureColumn(conn, 'teacher_classes', 'skill_focus', "VARCHAR(120) DEFAULT 'Grammar'");
    await ensureColumn(conn, 'classes', 'skill_focus_set', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'teacher_classes', 'skill_focus_set', 'TINYINT(1) NOT NULL DEFAULT 0');
    await conn.query(
      `UPDATE classes SET skill_focus_set = 1
       WHERE skill_focus_set = 0 AND skill_focus IS NOT NULL AND skill_focus <> '' AND skill_focus <> 'Grammar'`
    );
    await conn.query(
      `UPDATE teacher_classes SET skill_focus_set = 1
       WHERE skill_focus_set = 0 AND skill_focus IS NOT NULL AND skill_focus <> '' AND skill_focus <> 'Grammar'`
    );

    await conn.query(`
      CREATE TABLE IF NOT EXISTS academic_calendar_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        event_type ENUM('term_start', 'term_end', 'holiday', 'academic') NOT NULL DEFAULT 'academic',
        start_date DATE NOT NULL,
        end_date DATE NULL,
        notes TEXT,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_cal_inst_date (institution_id, start_date)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS zoom_schedules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        class_code VARCHAR(80) NULL,
        host_name VARCHAR(255) NOT NULL,
        meeting_url VARCHAR(500) NOT NULL,
        start_at VARCHAR(40) NOT NULL,
        duration_minutes INT NOT NULL DEFAULT 90,
        notes TEXT,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_zoom_inst (institution_id, start_at)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS report_downloads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        format VARCHAR(10) NOT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_report_downloads_inst (institution_id, created_at)
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_unit_content_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        content_id INT NOT NULL,
        status ENUM('not-started', 'in-progress', 'completed') DEFAULT 'in-progress',
        quiz_score INT DEFAULT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_student_content (institution_id, student_email, content_id)
      ) ENGINE=InnoDB;
    `);

    // Fase 3 PRD Tables: assessment_sections, assessment_questions (6 skills + 5 types), student_exam_drafts
    await conn.query(`
      CREATE TABLE IF NOT EXISTS assessment_sections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        assessment_id INT NOT NULL DEFAULT 0,
        title VARCHAR(255) NOT NULL,
        section_order INT NOT NULL DEFAULT 1,
        navigation_mode ENUM('sequential', 'flexible') DEFAULT 'flexible',
        program_code VARCHAR(50) DEFAULT 'SHINE',
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS assessment_questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        section_id INT NOT NULL,
        question_order INT NOT NULL DEFAULT 1,
        question_type VARCHAR(60) NOT NULL DEFAULT 'Multiple Choice',
        skill_category ENUM('Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar') NOT NULL,
        difficulty ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
        weight INT NOT NULL DEFAULT 10,
        prompt TEXT NOT NULL,
        options_json TEXT,
        correct_answer TEXT,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_exam_drafts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        section_id INT NOT NULL,
        answers_json LONGTEXT,
        status ENUM('draft', 'submitted') DEFAULT 'draft',
        total_score INT DEFAULT NULL,
        skill_breakdown_json TEXT,
        institution_id INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_student_section_draft (institution_id, student_email, section_id)
      ) ENGINE=InnoDB;
    `);

    // Fase 4 PRD: student_groups + Dual Submission & Human-in-the-Loop AI Feedback columns
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_groups (
        id INT AUTO_INCREMENT PRIMARY KEY,
        class_code VARCHAR(50) NOT NULL,
        group_name VARCHAR(120) NOT NULL,
        members_json TEXT NOT NULL,
        created_by_email VARCHAR(255) NOT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);
    await conn.query(
      "ALTER TABLE student_submissions MODIFY COLUMN task_type VARCHAR(100) DEFAULT 'Individual Assignment'"
    );
    await ensureColumn(conn, 'student_submissions', 'direct_answer', 'TEXT DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'group_id', 'INT DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'group_name', 'VARCHAR(120) DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'ai_feedback_draft', 'TEXT DEFAULT NULL');
    await ensureColumn(
      conn,
      'student_submissions',
      'ai_feedback_status',
      "ENUM('none', 'ai_draft', 'approved') DEFAULT 'none'"
    );

    // Superadmin Quiz & Assessment Settings columns on assessment_sections & attempts tracking
    await ensureColumn(conn, 'assessment_sections', 'time_limit_minutes', 'INT NOT NULL DEFAULT 15');
    await ensureColumn(conn, 'assessment_sections', 'max_attempts', 'INT NOT NULL DEFAULT 3');
    await ensureColumn(conn, 'assessment_sections', 'passing_score', 'INT NOT NULL DEFAULT 70');
    await ensureColumn(conn, 'assessment_sections', 'shuffle_questions', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'assessment_sections', 'shuffle_options', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'assessment_sections', 'adaptive_mode', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'assessment_sections', 'adaptive_question_limit', 'INT NOT NULL DEFAULT 10');
    await ensureColumn(conn, 'student_exam_drafts', 'adaptive_state_json', 'LONGTEXT NULL');
    await ensureColumn(
      conn,
      'assessment_sections',
      'review_policy',
      "ENUM('full_review', 'score_only', 'after_deadline') NOT NULL DEFAULT 'full_review'"
    );
    await ensureColumn(
      conn,
      'assessment_sections',
      'status',
      "ENUM('Published', 'Draft', 'Archived') NOT NULL DEFAULT 'Published'"
    );
    await ensureColumn(conn, 'assessment_sections', 'deadline_at', 'DATETIME DEFAULT NULL');
    await ensureColumn(conn, 'student_exam_drafts', 'attempts_used', 'INT NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'student_exam_drafts', 'started_at', 'DATETIME DEFAULT NULL');
    await ensureColumn(conn, 'student_exam_drafts', 'expires_at', 'DATETIME DEFAULT NULL');
    await ensureColumn(conn, 'student_exam_drafts', 'random_seed', 'INT DEFAULT NULL');
    await conn.query(
      "ALTER TABLE student_exam_drafts MODIFY COLUMN status ENUM('draft', 'submitted', 'needs_grading', 'graded') DEFAULT 'draft'"
    );
    await ensureColumn(conn, 'feedbacks', 'submission_id', 'INT DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'rubric_id', 'INT DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'rubric_scores_json', 'TEXT DEFAULT NULL');
    await ensureColumn(conn, 'student_submissions', 'exam_section_id', 'INT DEFAULT NULL');
    await ensureColumn(conn, 'teacher_proposals', 'published_section_id', 'INT DEFAULT NULL');
    await ensureIndex(conn, 'assessment_questions', 'idx_aq_section', 'section_id');
    await ensureIndex(conn, 'assessment_sections', 'idx_as_inst_status', 'institution_id, status');
    await ensureIndex(conn, 'feedbacks', 'idx_fb_sub', 'submission_id');
    await ensureIndex(conn, 'student_submissions', 'idx_sub_exam_sec', 'exam_section_id');

    // Superadmin-configurable optional CEFR Rubrics
    await conn.query(`
      CREATE TABLE IF NOT EXISTS assessment_rubrics (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        skill_category VARCHAR(60) NOT NULL DEFAULT 'Writing',
        cefr_level VARCHAR(20) DEFAULT 'B1-B2',
        criteria_json TEXT NOT NULL,
        max_score INT NOT NULL DEFAULT 100,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_rubric_inst (institution_id)
      ) ENGINE=InnoDB;
    `);
    const [rubricCountRows]: any = await conn.query('SELECT COUNT(*) AS cnt FROM assessment_rubrics');
    if (Number(rubricCountRows[0]?.cnt || 0) === 0) {
      const writingCriteria = JSON.stringify([
        { key: 'taskAchievement', label: 'Task Achievement & Content', maxPoints: 25, description: 'Relevance, completeness, and depth of argument or task response' },
        { key: 'coherence', label: 'Coherence & Cohesion', maxPoints: 25, description: 'Logical paragraph flow, linking devices, and clear structure' },
        { key: 'lexicalResource', label: 'Lexical Resource (Vocabulary)', maxPoints: 25, description: 'Range, precision, and academic appropriateness of vocabulary' },
        { key: 'grammar', label: 'Grammatical Range & Accuracy', maxPoints: 25, description: 'Sentence variety, tense control, and error-free syntax' },
      ]);
      const speakingCriteria = JSON.stringify([
        { key: 'fluency', label: 'Fluency & Delivery', maxPoints: 25, description: 'Smoothness, natural pacing, and minimal hesitation' },
        { key: 'pronunciation', label: 'Pronunciation & Intonation', maxPoints: 25, description: 'Clarity of articulation, stress, and natural rhythm' },
        { key: 'lexicalResource', label: 'Lexical Resource', maxPoints: 25, description: 'Collocations, idioms, and topic-appropriate vocabulary' },
        { key: 'grammar', label: 'Grammatical Accuracy', maxPoints: 25, description: 'Accurate use of spoken tenses and complex clauses' },
      ]);
      await conn.query(
        `INSERT INTO assessment_rubrics (title, skill_category, cefr_level, criteria_json, max_score, is_active, is_default, institution_id)
         VALUES
         ('CEFR Academic Writing Rubric', 'Writing', 'B1-B2', ?, 100, 1, 1, 1),
         ('CEFR Speaking Fluency Rubric', 'Speaking', 'B1-B2', ?, 100, 1, 0, 1)`,
        [writingCriteria, speakingCriteria]
      );
    }
    await ensureColumn(conn, 'learners', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'tutors', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'tutors', 'availability', "VARCHAR(255) NULL DEFAULT 'Mon–Fri, 09:00–17:00'");
    await ensureColumn(conn, 'classes', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'assessments', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'feedbacks', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'announcements', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'announcements', 'publish_time', 'VARCHAR(20) NULL');
    await ensureColumn(conn, 'announcements', 'scheduled_at', 'DATETIME NULL');
    await ensureColumn(conn, 'announcements', 'target_program', 'VARCHAR(255) NULL');
    await ensureColumn(conn, 'announcements', 'target_class', 'VARCHAR(150) NULL');
    await ensureColumn(conn, 'announcements', 'is_pinned', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn(conn, 'announcements', 'author_name', 'VARCHAR(255) NULL');
    await ensureColumn(conn, 'announcements', 'author_user_id', 'INT NULL');
    await conn.query(
      "ALTER TABLE announcements MODIFY COLUMN status ENUM('Published', 'Scheduled', 'Draft', 'Archived') DEFAULT 'Published'"
    );
    await ensureColumn(conn, 'support_tickets', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'milestones', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'recent_activities', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'institution_profile', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'institution_profile', 'portal_preferences', 'TEXT NULL');
    await ensureColumn(conn, 'institution_profile', 'director_name', "VARCHAR(255) DEFAULT 'Dr. Academic Director'");
    await ensureColumn(conn, 'institution_profile', 'director_title', "VARCHAR(255) DEFAULT 'Head of Language Center'");
    await ensureColumn(conn, 'institution_profile', 'elingway_signatory_name', "VARCHAR(255) DEFAULT 'Elingway Academic Board'");
    await ensureColumn(conn, 'institution_profile', 'elingway_signatory_title', "VARCHAR(255) DEFAULT 'Director of Digital English Village'");
    await ensureColumn(conn, 'smf_metrics', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'smf_dimensions', 'institution_id', 'INT NOT NULL DEFAULT 1');

    // AI-powered SMF Live Surveys (FUSPOEL & OSEL-OSE)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS smf_survey_responses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        program_code VARCHAR(50) NOT NULL DEFAULT 'SHINE',
        instrument ENUM('FUSPOEL', 'OSEL_OSE') NOT NULL,
        scores_json TEXT NOT NULL,
        reflection_note TEXT DEFAULT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Student Logbooks (FUSPOEL discipline & reflection tracking)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_logbooks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        class_code VARCHAR(80) NOT NULL DEFAULT '',
        program VARCHAR(120) NOT NULL DEFAULT '',
        session_date VARCHAR(20) NOT NULL,
        topic VARCHAR(255) NOT NULL,
        reflection TEXT NOT NULL,
        duration_minutes INT NOT NULL DEFAULT 30,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_logbook_student (institution_id, student_email)
      ) ENGINE=InnoDB;
    `);

    // Live Class Attendance Proofs (OSEL-OSE / live session proof)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS live_class_proofs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        class_code VARCHAR(80) NOT NULL,
        class_name VARCHAR(255) NOT NULL DEFAULT '',
        session_date VARCHAR(20) NOT NULL,
        proof_type ENUM('auto_join', 'upload') NOT NULL DEFAULT 'upload',
        file_id INT NULL,
        proof_url VARCHAR(500) NULL,
        note VARCHAR(500) NULL,
        status ENUM('Pending', 'Verified', 'Rejected') NOT NULL DEFAULT 'Pending',
        verified_by VARCHAR(255) NULL,
        verified_at TIMESTAMP NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_liveproof_student (institution_id, student_email),
        INDEX idx_liveproof_status (institution_id, status)
      ) ENGINE=InnoDB;
    `);

    // E-Talks Student Activity Log (feeds OSEL-OSE engagement score)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_etalks_activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL DEFAULT '',
        session_id VARCHAR(100) NOT NULL,
        session_title VARCHAR(255) NOT NULL,
        action_type ENUM('join', 'register', 'chat', 'vote', 'attend') NOT NULL,
        note VARCHAR(500) NULL,
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_etalks_student (institution_id, student_email)
      ) ENGINE=InnoDB;
    `);

    // Official Issued Certificates & Academic Raports (Immutable Dual-Brand Snapshot)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS issued_certificates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        certificate_no VARCHAR(100) NOT NULL UNIQUE,
        verification_code VARCHAR(64) NOT NULL UNIQUE,
        document_type ENUM('certificate', 'raport') NOT NULL DEFAULT 'certificate',
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        student_code VARCHAR(80) NOT NULL DEFAULT '',
        program VARCHAR(120) NOT NULL DEFAULT '',
        class_name VARCHAR(160) NOT NULL DEFAULT '',
        institution_id INT NOT NULL DEFAULT 1,
        institution_name VARCHAR(255) NOT NULL DEFAULT '',
        institution_logo_url VARCHAR(500) NULL,
        overall_score DECIMAL(5,2) NOT NULL DEFAULT 0,
        smf_score DECIMAL(4,2) NOT NULL DEFAULT 0,
        grade_letter VARCHAR(10) NOT NULL DEFAULT 'B',
        cefr_level VARCHAR(20) NOT NULL DEFAULT 'B1',
        toefl_estimate INT NULL,
        period_label VARCHAR(120) NOT NULL DEFAULT '',
        snapshot_json LONGTEXT NOT NULL,
        status ENUM('Issued', 'Revoked') NOT NULL DEFAULT 'Issued',
        issued_by VARCHAR(255) NOT NULL DEFAULT 'System',
        revoked_reason VARCHAR(500) NULL,
        issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_cert_student (institution_id, student_email),
        INDEX idx_cert_status (institution_id, status)
      ) ENGINE=InnoDB;
    `);

    // Interactive Gamified Comprehension scores + Class Leaderboard
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_game_scores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        game_key VARCHAR(80) NOT NULL,
        unit_title VARCHAR(180) DEFAULT 'Unit 3: Campus Life',
        best_score INT NOT NULL DEFAULT 0,
        stars TINYINT NOT NULL DEFAULT 0,
        attempts INT NOT NULL DEFAULT 1,
        institution_id INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_student_game (institution_id, student_email, game_key),
        INDEX idx_sgs_inst (institution_id, best_score)
      ) ENGINE=InnoDB;
    `);

    // 1-on-1 Tutor Mentoring Bookings
    await conn.query(`
      CREATE TABLE IF NOT EXISTS tutor_booking_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_email VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        tutor_name VARCHAR(255) NOT NULL,
        tutor_email VARCHAR(255) NULL,
        preferred_date VARCHAR(40) NOT NULL,
        preferred_time VARCHAR(40) NOT NULL,
        topic VARCHAR(255) NOT NULL,
        notes TEXT NULL,
        status ENUM('Requested', 'Confirmed', 'Completed', 'Cancelled') DEFAULT 'Requested',
        institution_id INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tbr_student (institution_id, student_email)
      ) ENGINE=InnoDB;
    `);

    // Group Assignment Peer Evaluations
    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_peer_evaluations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        evaluator_email VARCHAR(255) NOT NULL,
        evaluator_name VARCHAR(255) NOT NULL,
        peer_name VARCHAR(255) NOT NULL,
        assignment_key VARCHAR(120) NOT NULL DEFAULT 'group-unit3',
        collaboration_score TINYINT NOT NULL DEFAULT 5,
        quality_score TINYINT NOT NULL DEFAULT 5,
        timeliness_score TINYINT NOT NULL DEFAULT 5,
        comment TEXT NULL,
        institution_id INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_peer_eval (institution_id, evaluator_email, peer_name, assignment_key),
        INDEX idx_spe_inst (institution_id, assignment_key)
      ) ENGINE=InnoDB;
    `);
    const allowDemoSeed = !(process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true');
    if (allowDemoSeed) {
      const [smfSurveyCount]: any = await conn.query('SELECT COUNT(*) AS cnt FROM smf_survey_responses');
      if (Number(smfSurveyCount[0]?.cnt || 0) === 0) {
        await conn.query(
          `INSERT INTO smf_survey_responses (student_email, student_name, program_code, instrument, scores_json, reflection_note, institution_id)
           VALUES
           ('rina@student.ush.ac.id', 'Rina Wijaya', 'SHINE', 'FUSPOEL', '{"feedbackQuality":4.5,"usefulness":4.4,"satisfaction":4.3,"perception":4.4}', 'MasterFeedback dari Tutor dan Eling AI sangat membantu memperbaiki grammar.', 1),
           ('bima@student.ush.ac.id', 'Bima Pratama', 'TRIUMPH', 'FUSPOEL', '{"feedbackQuality":4.3,"usefulness":4.2,"satisfaction":4.1,"perception":4.2}', 'Penjelasan kunci jawaban quiz sangat jelas.', 1),
           ('rina@student.ush.ac.id', 'Rina Wijaya', 'SHINE', 'OSEL_OSE', '{"goalSetting":4.2,"strategyReflection":4.1,"behavioralEngagement":4.3,"cognitiveEngagement":4.1,"emotionalEngagement":4.0,"socialEngagement":4.2}', 'Belajar lebih teratur dengan jadwal mingguan dan Meet Eling.', 1),
           ('citra@student.ush.ac.id', 'Citra Lestari', 'EXCLUSIVE', 'OSEL_OSE', '{"goalSetting":4.0,"strategyReflection":3.9,"behavioralEngagement":4.0,"cognitiveEngagement":4.2,"emotionalEngagement":3.8,"socialEngagement":4.1}', 'Diskusi kelompok membantu saya lebih percaya diri saat speaking.', 1)`
        );
      }

      // Seed 1 default Published Quiz section (local dev only) when assessment_sections is empty
      const [secCountRows]: any = await conn.query('SELECT COUNT(*) AS cnt FROM assessment_sections');
      if (Number(secCountRows[0]?.cnt || 0) === 0) {
        const [secIns]: any = await conn.query(
          `INSERT INTO assessment_sections
           (assessment_id, title, section_order, navigation_mode, program_code, time_limit_minutes, max_attempts, passing_score, shuffle_questions, shuffle_options, review_policy, status, institution_id)
           VALUES (0, 'Unit 3: Vocabulary & Grammar Quiz', 1, 'flexible', 'SHINE', 15, 3, 70, 1, 1, 'full_review', 'Published', 1)`
        );
        const defaultSecId = Number(secIns.insertId);
        await conn.query(
          `INSERT INTO assessment_questions
           (section_id, question_order, question_type, skill_category, difficulty, weight, prompt, options_json, correct_answer, institution_id)
           VALUES
           (?, 1, 'Multiple Choice', 'Vocabulary', 'Intermediate', 20, 'Which word best completes the academic sentence: "The research findings were _____ by three independent studies."', '["corroborated","postponed","neglected","divided"]', 'corroborated', 1),
           (?, 2, 'Multiple Choice', 'Grammar', 'Intermediate', 20, 'By the time the seminar begins tomorrow, the coordinator _____ all assessment materials.', '["will have prepared","prepares","has been preparing","had prepared"]', 'will have prepared', 1),
           (?, 3, 'Multiple Choice', 'Reading', 'Intermediate', 20, 'In academic writing, a "topic sentence" primarily serves to:', '["Introduce the main idea of a paragraph","List all bibliographic references","Summarize the entire essay conclusion","Provide statistical raw data only"]', 'Introduce the main idea of a paragraph', 1),
           (?, 4, 'Multiple Choice', 'Vocabulary', 'Beginner', 20, 'Choose the closest synonym for "ubiquitous" in digital learning contexts:', '["widespread","rare","temporary","uncertain"]', 'widespread', 1),
           (?, 5, 'Multiple Choice', 'Grammar', 'Intermediate', 20, 'Neither the students nor the tutor _____ notified about the schedule adjustment.', '["was","were","have been","are being"]', 'was', 1)`,
          [defaultSecId, defaultSecId, defaultSecId, defaultSecId, defaultSecId]
        );
      }
    }
    await ensureColumn(conn, 'smf_phases', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'top_classes', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'audit_logs', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'student_learning_progress', 'institution_id', 'INT NOT NULL DEFAULT 1');
    await ensureColumn(conn, 'student_quiz_attempts', 'institution_id', 'INT NOT NULL DEFAULT 1');

    // Replace global unique keys with composite (institution_id, col) unique keys for safe multi-tenancy
    await ensureCompositeUnique(conn, 'learners', 'learner_id', 'uq_learners_inst_lid');
    await ensureCompositeUnique(conn, 'tutors', 'tutor_id', 'uq_tutors_inst_tid');
    await ensureCompositeUnique(conn, 'teacher_classes', 'class_code', 'uq_tc_inst_code');
    await ensureCompositeUnique(conn, 'teacher_students', 'student_id_code', 'uq_ts_inst_sid');
    await ensureMultiColCompositeUnique(
      conn,
      'student_learning_progress',
      'uq_student_step',
      'uq_slp_inst_student_step',
      'institution_id, student_email, step_id'
    );
    await ensureMultiColCompositeUnique(
      conn,
      'student_quiz_attempts',
      'uq_student_quiz',
      'uq_sqa_inst_student_quiz',
      'institution_id, student_email, quiz_key'
    );

    // Add multi-tenant & tutor indexes to eliminate full table scans at scale
    const institutionIndexedTables: Array<[string, string]> = [
      ['programs', 'idx_programs_inst'],
      ['courses', 'idx_courses_inst'],
      ['learners', 'idx_learners_inst'],
      ['tutors', 'idx_tutors_inst'],
      ['classes', 'idx_classes_inst'],
      ['assessments', 'idx_assessments_inst'],
      ['feedbacks', 'idx_feedbacks_inst'],
      ['announcements', 'idx_announcements_inst'],
      ['support_tickets', 'idx_support_inst'],
      ['audit_logs', 'idx_audit_inst'],
      ['teacher_classes', 'idx_tc_inst'],
      ['teaching_schedules', 'idx_ts_inst'],
      ['student_submissions', 'idx_sub_inst'],
      ['teacher_materials', 'idx_mat_inst'],
      ['teacher_feedbacks', 'idx_tf_inst'],
      ['teacher_students', 'idx_tstud_inst'],
      ['student_learning_progress', 'idx_slp_inst'],
      ['student_quiz_attempts', 'idx_sqa_inst'],
    ];
    for (const [tbl, idx] of institutionIndexedTables) {
      await ensureIndex(conn, tbl, idx, 'institution_id');
    }
    await ensureIndex(conn, 'teacher_classes', 'idx_tc_inst_tutor', 'institution_id, tutor_email');
    await ensureIndex(conn, 'teaching_schedules', 'idx_ts_inst_tutor', 'institution_id, tutor_email');

    // Single Source of Truth consolidation: link learners.class_id -> classes.id and migrate legacy classes
    await ensureColumn(conn, 'learners', 'class_id', 'INT NULL');
    await ensureIndex(conn, 'learners', 'idx_learners_inst_class', 'institution_id, class_id');

    // 1) Migrate any legacy institution_classes rows into master `classes` table
    const [legacyInstClasses]: any = await conn.query(
      `SELECT name, program, description, COALESCE(institution_id, 1) AS inst_id
       FROM institution_classes
       WHERE name IS NOT NULL AND TRIM(name) <> ''`
    );
    for (const ic of legacyInstClasses) {
      const cleanName = String(ic.name || '').trim();
      if (!cleanName) continue;
      const instId = Number(ic.inst_id || 1);
      const [existsRows]: any = await conn.query(
        `SELECT id FROM classes
         WHERE COALESCE(institution_id, 1) = ?
           AND (LOWER(TRIM(name)) = LOWER(?) OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?)))
         LIMIT 1`,
        [instId, cleanName, cleanName]
      );
      if (existsRows.length === 0) {
        const [ins]: any = await conn.query(
          `INSERT INTO classes
             (name, program, tutor, schedule_day, schedule_time, mode, enrolled, capacity, status, notes, institution_id)
           VALUES (?, ?, 'Pending Assignment', 'TBA', 'TBA', 'Online', 0, 25, 'Scheduled', ?, ?)`,
          [cleanName, String(ic.program || '').trim() || 'General Program', String(ic.description || '').trim() || null, instId]
        );
        await conn.query('UPDATE classes SET class_code = ? WHERE id = ?', [`CLS-${ins.insertId}`, ins.insertId]);
      }
    }

    // 2) Migrate any distinct learners.class_name values not yet present in master `classes`
    const [learnerClassGroups]: any = await conn.query(
      `SELECT COALESCE(institution_id, 1) AS inst_id,
              TRIM(class_name) AS class_name,
              MAX(program) AS program,
              COUNT(*) AS student_cnt
       FROM learners
       WHERE class_name IS NOT NULL
         AND TRIM(class_name) <> ''
         AND LOWER(TRIM(class_name)) NOT IN ('unassigned', 'n/a', '-')
       GROUP BY COALESCE(institution_id, 1), TRIM(class_name)`
    );
    for (const grp of learnerClassGroups) {
      const cleanName = String(grp.class_name || '').trim();
      if (!cleanName) continue;
      const instId = Number(grp.inst_id || 1);
      const [existsRows]: any = await conn.query(
        `SELECT id FROM classes
         WHERE COALESCE(institution_id, 1) = ?
           AND (LOWER(TRIM(name)) = LOWER(?) OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?)))
         LIMIT 1`,
        [instId, cleanName, cleanName]
      );
      if (existsRows.length === 0) {
        const cnt = Number(grp.student_cnt || 0);
        const cap = Math.max(cnt, 25);
        const [ins]: any = await conn.query(
          `INSERT INTO classes
             (name, program, tutor, schedule_day, schedule_time, mode, enrolled, capacity, status, institution_id)
           VALUES (?, ?, 'Pending Assignment', 'TBA', 'TBA', 'Online', ?, ?, 'Scheduled', ?)`,
          [cleanName, String(grp.program || '').trim() || 'General Program', cnt, cap, instId]
        );
        await conn.query('UPDATE classes SET class_code = ? WHERE id = ?', [`CLS-${ins.insertId}`, ins.insertId]);
      }
    }

    // 3) Backfill missing class_code on classes, link learners.class_id -> classes.id, and sync classes.enrolled
    await conn.query(`UPDATE classes SET class_code = CONCAT('CLS-', id) WHERE class_code IS NULL OR TRIM(class_code) = ''`);
    await conn.query(
      `UPDATE learners l
       JOIN classes c
         ON COALESCE(l.institution_id, 1) = COALESCE(c.institution_id, 1)
        AND (
          LOWER(TRIM(l.class_name)) = LOWER(TRIM(c.name))
          OR (c.class_code IS NOT NULL AND LOWER(TRIM(l.class_name)) = LOWER(TRIM(c.class_code)))
        )
       SET l.class_id = c.id,
           l.class_name = c.name
       WHERE l.class_id IS NULL OR l.class_id <> c.id`
    );
    await conn.query(
      `UPDATE classes c
       SET c.enrolled = (
         SELECT COUNT(*)
         FROM learners l
         WHERE COALESCE(l.institution_id, 1) = COALESCE(c.institution_id, 1)
           AND (
             l.class_id = c.id
             OR LOWER(TRIM(l.class_name)) = LOWER(TRIM(c.name))
             OR (c.class_code IS NOT NULL AND LOWER(TRIM(l.class_name)) = LOWER(TRIM(c.class_code)))
           )
       )`
    );

    logger.success('All enterprise database tables & indexes verified.');

    // Ensure users.role ENUM includes 'student' for older local schemas
    const [roleColRows]: any = await conn.query(
      `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'`
    );
    if (roleColRows.length > 0 && !String(roleColRows[0].COLUMN_TYPE).includes("'student'")) {
      await conn.query(
        `ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'program_manager', 'tutor', 'superadmin', 'student') DEFAULT 'student'`
      );
      logger.info("Migrated users.role ENUM to include 'student'.");
    }

    // 3. Seed users & initial data
    await seedUsers(conn);
    await seedTables(conn);

  } catch (err: any) {
    logger.error(`Database schema error:`, err.message);
    throw err;
  } finally {
    conn.release();
  }
}

async function seedUsers(conn: any) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    const [userRows]: any = await conn.query('SELECT COUNT(*) as count FROM users');
    if (userRows[0].count === 0) {
      logger.info('Production mode: skipping default demo user seeding (set ALLOW_DEMO_SEED=true to seed demo accounts).');
    }
    return;
  }

  // Hash passwords
  const adminPasswordHash = await bcrypt.hash('password123', 10);
  const superadminPasswordHash = await bcrypt.hash('admin123', 10);
  const studentPasswordHash = await bcrypt.hash('student123', 10);
  const tutorPasswordHash = await bcrypt.hash('tutor123', 10);

  const demoUsers = [
    ['Karin Sari Saputra', 'karin@ush.ac.id', adminPasswordHash, 'admin', '/image/superadmin/avatar-karin.png', '+62 812-3456-7890'],
    ['Dr. Maya Lin, M.Hum.', 'maya@tutor.ush.ac.id', tutorPasswordHash, 'tutor', '/image/avatar-tutor-1.png', '+62 812-9988-7766'],
    ['Super Administrator', 'superadmin@elingway.id', superadminPasswordHash, 'superadmin', '/image/ush-logo.png', '+62 811-0000-9999'],
    ['Rina Wijaya', 'rina@student.ush.ac.id', studentPasswordHash, 'student', '/image/avatar-rina.png', '+62 813-1122-3344'],
  ];

  let inserted = 0;
  for (const [name, email, passwordHash, role, avatarUrl, phone] of demoUsers) {
    const [result]: any = await conn.query(
      `INSERT IGNORE INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1)`,
      [name, email, passwordHash, role, avatarUrl, phone]
    );
    if (result.affectedRows > 0) inserted++;
  }

  if (inserted > 0) {
    logger.success('Seeded demo users: karin@ush.ac.id, superadmin@elingway.id, rina@student.ush.ac.id, and maya@tutor.ush.ac.id');
  }
}

async function seedTables(conn: any) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    logger.info('Production mode: skipping demo table seeding (set ALLOW_DEMO_SEED=true to seed sample data).');
    return;
  }

  // Admin Stats
  const [statRows]: any = await conn.query('SELECT COUNT(*) as count FROM admin_stats');
  if (statRows[0].count === 0) {
    logger.info('Seeding admin stats...');
    for (const s of seedData.adminStats) {
      await conn.query(
        `INSERT INTO admin_stats (label, value, change_text, is_positive, type)
         VALUES (?, ?, ?, ?, ?)`,
        [s.label, s.value, s.change, s.is_positive, s.type]
      );
    }
  }

  // Programs
  // Clean up legacy non-canonical programs so only SHINE, GLORY, TRIUMPH, EXCLUSIVE exist
  await conn.query(
    "DELETE FROM programs WHERE code IN ('GE-01', 'TOEFL-01', 'AE-01', 'DEV-01', 'EFT-01', 'BE-01')"
  );
  await conn.query("DELETE FROM superadmin_collections WHERE collection_key = 'programs'");

  // Update existing courses to link to the canonical programs
  await conn.query("UPDATE courses SET program = 'SHINE Program' WHERE program IN ('General English (USH)', 'General English')");
  await conn.query("UPDATE courses SET program = 'GLORY Program' WHERE program IN ('Academic English Readiness', 'Academic English')");
  await conn.query("UPDATE courses SET program = 'TRIUMPH Program' WHERE program IN ('TOEFL ITP Prep', 'TOEFL ITP Preparation')");
  await conn.query("UPDATE courses SET program = 'EXCLUSIVE Program' WHERE program IN ('Digital English Village (DEV)', 'Digital English Village')");

  const [progRows]: any = await conn.query('SELECT COUNT(*) as count FROM programs');
  if (progRows[0].count === 0) {
    logger.info('Seeding canonical programs (SHINE, GLORY, TRIUMPH, EXCLUSIVE)...');
    for (const p of seedData.programs) {
      await conn.query(
        `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [p.code, p.name, p.period, p.learners, p.status, p.progress, p.tag, p.badge_bg, p.description]
      );
    }
  }

  // Ensure 4 canonical PRD programs exist (SHINE, GLORY, TRIUMPH, EXCLUSIVE)
  const canonicalPrograms = [
    {
      code: 'SHINE',
      name: 'SHINE Program',
      period: '2026 Academic Year',
      learners: 120,
      status: 'Active',
      progress: 72,
      tag: 'Language Program',
      badge_bg: 'emerald',
      description: 'Foundational English fluency and confidence building (SHINE track).',
    },
    {
      code: 'GLORY',
      name: 'GLORY Program',
      period: '2026 Academic Year',
      learners: 95,
      status: 'Active',
      progress: 68,
      tag: 'Language Program',
      badge_bg: 'blue',
      description: 'Intermediate academic communication and skill mastery (GLORY track).',
    },
    {
      code: 'TRIUMPH',
      name: 'TRIUMPH Program',
      period: '2026 Academic Year',
      learners: 80,
      status: 'Active',
      progress: 78,
      tag: 'Test Preparation',
      badge_bg: 'purple',
      description: 'Standardized test preparation (TOEFL ITP, TOEFL iBT, IELTS) & advanced English mastery.',
    },
    {
      code: 'EXCLUSIVE',
      name: 'EXCLUSIVE Program',
      period: '2026 Academic Year',
      learners: 45,
      status: 'Active',
      progress: 85,
      tag: 'Professional Development',
      badge_bg: 'amber',
      description: 'Intensive personalized coaching and executive fluency track (EXCLUSIVE).',
    },
  ];
  for (const cp of canonicalPrograms) {
    const [exists]: any = await conn.query(
      'SELECT id FROM programs WHERE code = ? AND institution_id = 1 LIMIT 1',
      [cp.code]
    );
    if (!Array.isArray(exists) || exists.length === 0) {
      await conn.query(
        `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [cp.code, cp.name, cp.period, cp.learners, cp.status, cp.progress, cp.tag, cp.badge_bg, cp.description]
      );
    }
  }

  // Milestones
  const [milestoneRows]: any = await conn.query('SELECT COUNT(*) as count FROM milestones');
  if (milestoneRows[0].count === 0) {
    for (const m of seedData.milestones) {
      await conn.query(
        `INSERT INTO milestones (month, day, title, program, time, color, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [m.month, m.day, m.title, m.program, m.time, m.color, m.status]
      );
    }
  }

  // Recent Activities
  const [actRows]: any = await conn.query('SELECT COUNT(*) as count FROM recent_activities');
  if (actRows[0].count === 0) {
    for (const a of seedData.recentActivities) {
      await conn.query(
        `INSERT INTO recent_activities (title, subtitle, time, type)
         VALUES (?, ?, ?, ?)`,
        [a.title, a.subtitle, a.time, a.type]
      );
    }
  }

  // Courses auto-seeding disabled so admin course testing starts clean
  // (Previously seeded seedData.courses when courses table was empty)

  // Learners auto-seeding disabled so admin testing starts clean

  // Tutors & Classes auto-seeding disabled so admin testing starts clean

  // Assessments & Feedbacks auto-seeding disabled so admin testing starts clean

  // SMF Dimensions
  const [dimRows]: any = await conn.query('SELECT COUNT(*) as count FROM smf_dimensions');
  if (dimRows[0].count === 0) {
    for (const d of seedData.smfDimensions) {
      await conn.query(
        `INSERT INTO smf_dimensions (code, name, score, max_score, change_text, is_positive, item_clarity, item_consistency, item_usefulness, item_fairness)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.code, d.name, d.score, d.max_score, d.change, d.is_positive, d.item_clarity, d.item_consistency, d.item_usefulness, d.item_fairness]
      );
    }
  }

  // SMF Phases
  const [phaseRows]: any = await conn.query('SELECT COUNT(*) as count FROM smf_phases');
  if (phaseRows[0].count === 0) {
    for (const ph of seedData.smfPhases) {
      await conn.query(
        `INSERT INTO smf_phases (phase_name, completion_rate, avg_score)
         VALUES (?, ?, ?)`,
        [ph.phase_name, ph.completion_rate, ph.avg_score]
      );
    }
  }

  // Top Classes
  const [topRows]: any = await conn.query('SELECT COUNT(*) as count FROM top_classes');
  if (topRows[0].count === 0) {
    for (const tc of seedData.topClasses) {
      await conn.query(
        `INSERT INTO top_classes (rank_no, class_name, program, learners_count, completion_rate, avg_score, engagement)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tc.rank_no, tc.class_name, tc.program, tc.learners_count, tc.completion_rate, tc.avg_score, tc.engagement]
      );
    }
  }

  // Announcements
  const [annRows]: any = await conn.query('SELECT COUNT(*) as count FROM announcements');
  if (annRows[0].count === 0) {
    for (const an of seedData.announcements) {
      await conn.query(
        `INSERT INTO announcements (title, content, audience, type, status, publish_date, views_count)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [an.title, an.content, an.audience, an.type, an.status, an.publish_date, an.views_count]
      );
    }
  }

  // Institution Profile
  const [profRows]: any = await conn.query('SELECT COUNT(*) as count FROM institution_profile');
  if (profRows[0].count === 0) {
    const ip = seedData.institutionProfile;
    await conn.query(
      `INSERT INTO institution_profile (
        institution_name, institution_type, address, website, contact_email, contact_phone,
        description, logo_url, platform_name, primary_color, secondary_color, accent_color,
        contact_person_name, contact_person_email, contact_person_position, contact_person_phone,
        language, timezone, date_format, time_format
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ip.institution_name, ip.institution_type, ip.address, ip.website, ip.contact_email, ip.contact_phone,
        ip.description, ip.logo_url, ip.platform_name, ip.primary_color, ip.secondary_color, ip.accent_color,
        ip.contact_person_name, ip.contact_person_email, ip.contact_person_position, ip.contact_person_phone,
        ip.language, ip.timezone, ip.date_format, ip.time_format
      ]
    );
  }

  // Support Tickets
  const [ticketRows]: any = await conn.query('SELECT COUNT(*) as count FROM support_tickets');
  if (ticketRows[0].count === 0) {
    for (const st of seedData.supportTickets) {
      await conn.query(
        `INSERT INTO support_tickets (ticket_id, subject, status, last_updated, category, priority)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [st.ticket_id, st.subject, st.status, st.last_updated, st.category, st.priority]
      );
    }
  }

  // Articles
  const [artRows]: any = await conn.query('SELECT COUNT(*) as count FROM articles');
  if (artRows[0].count === 0) {
    for (const ar of seedData.articles) {
      await conn.query(
        `INSERT INTO articles (title, category, reads_count)
         VALUES (?, ?, ?)`,
        [ar.title, ar.category, ar.reads_count]
      );
    }
  }

  // LMS operational tables (classes, schedules, submissions, materials, feedbacks, roster)
  // are intentionally NOT auto-seeded so admin first login starts with empty data.
  logger.info('Skipping LMS operational demo seeds (admin workspace starts empty).');
}
