import bcrypt from 'bcryptjs';
import { getRootConnection, pool, dbConfig } from '../config/db.ts';
import { seedData } from './seedData.ts';
import { logger } from '../utils/logger.ts';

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
        status ENUM('Published', 'Draft', 'Archived') DEFAULT 'Published',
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // assessments
    await conn.query(`
      CREATE TABLE IF NOT EXISTS assessments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        type ENUM('Quiz', 'Speaking', 'Assignment', 'Test', 'Other') DEFAULT 'Quiz',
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
        status ENUM('Published', 'Scheduled', 'Draft') DEFAULT 'Published',
        publish_date VARCHAR(100),
        views_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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

    logger.success('All enterprise database tables & indexes verified.');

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
  const [userRows]: any = await conn.query('SELECT COUNT(*) as count FROM users');
  if (userRows[0].count === 0) {
    logger.info('Seeding default administrator accounts...');
    
    // Hash passwords
    const adminPasswordHash = await bcrypt.hash('password123', 10);
    const superadminPasswordHash = await bcrypt.hash('admin123', 10);
    const studentPasswordHash = await bcrypt.hash('student123', 10);

    // Karin Sari Saputra (Program Manager / Admin)
    await conn.query(
      `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
       VALUES (?, ?, ?, 'admin', ?, ?, 1, 1)`,
      [
        'Karin Sari Saputra',
        'karin@ush.ac.id',
        adminPasswordHash,
        '/image/superadmin/avatar-karin.png',
        '+62 812-3456-7890',
      ]
    );

    // Superadmin user
    await conn.query(
      `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
       VALUES (?, ?, ?, 'superadmin', ?, ?, 1, 1)`,
      [
        'Super Administrator',
        'superadmin@elingway.id',
        superadminPasswordHash,
        '/image/ush-logo.png',
        '+62 811-0000-9999',
      ]
    );

    // Student user (Rina Wijaya)
    await conn.query(
      `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
       VALUES (?, ?, ?, 'student', ?, ?, 1, 1)`,
      [
        'Rina Wijaya',
        'rina@student.ush.ac.id',
        studentPasswordHash,
        '/image/avatar-rina.png',
        '+62 813-1122-3344',
      ]
    );

    logger.success('Seeded users: karin@ush.ac.id, superadmin@elingway.id, and rina@student.ush.ac.id');
  }
}

async function seedTables(conn: any) {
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
  const [progRows]: any = await conn.query('SELECT COUNT(*) as count FROM programs');
  if (progRows[0].count === 0) {
    logger.info('Seeding programs...');
    for (const p of seedData.programs) {
      await conn.query(
        `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.code, p.name, p.period, p.learners, p.status, p.progress, p.tag, p.badge_bg, p.description]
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

  // Courses
  const [courseRows]: any = await conn.query('SELECT COUNT(*) as count FROM courses');
  if (courseRows[0].count === 0) {
    for (const c of seedData.courses) {
      await conn.query(
        `INSERT INTO courses (title, category, category_key, category_color, program, description, units_count, materials_count, progress, status, thumbnail, updated_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.title, c.category, c.category_key, c.category_color, c.program, c.description, c.units_count, c.materials_count, c.progress, c.status, c.thumbnail, c.updated_order]
      );
    }
  }

  // Learners
  const [learnerRows]: any = await conn.query('SELECT COUNT(*) as count FROM learners');
  if (learnerRows[0].count === 0) {
    for (const l of seedData.learners) {
      await conn.query(
        `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [l.learner_id, l.name, l.email, l.avatar, l.program, l.class_name, l.progress, l.attendance, l.avg_score, l.status, l.join_date]
      );
    }
  }

  // Tutors
  const [tutorRows]: any = await conn.query('SELECT COUNT(*) as count FROM tutors');
  if (tutorRows[0].count === 0) {
    for (const t of seedData.tutors) {
      await conn.query(
        `INSERT INTO tutors (tutor_id, name, email, avatar, phone, specialization, assigned_classes, active_learners, rating, hours_taught, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.tutor_id, t.name, t.email, t.avatar, t.phone, t.specialization, t.assigned_classes, t.active_learners, t.rating, t.hours_taught, t.status]
      );
    }
  }

  // Classes
  const [classRows]: any = await conn.query('SELECT COUNT(*) as count FROM classes');
  if (classRows[0].count === 0) {
    for (const cl of seedData.classes) {
      await conn.query(
        `INSERT INTO classes (name, program, tutor, tutor_avatar, schedule_day, schedule_time, mode, enrolled, capacity, status, room)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [cl.name, cl.program, cl.tutor, cl.tutor_avatar, cl.schedule_day, cl.schedule_time, cl.mode, cl.enrolled, cl.capacity, cl.status, cl.room]
      );
    }
  }

  // Assessments
  const [assessmentRows]: any = await conn.query('SELECT COUNT(*) as count FROM assessments');
  if (assessmentRows[0].count === 0) {
    for (const as of seedData.assessments) {
      await conn.query(
        `INSERT INTO assessments (title, type, program, class_name, due_date, submissions, total_submissions, avg_score, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [as.title, as.type, as.program, as.class_name, as.due_date, as.submissions, as.total_submissions, as.avg_score, as.status]
      );
    }
  }

  // Feedbacks
  const [feedbackRows]: any = await conn.query('SELECT COUNT(*) as count FROM feedbacks');
  if (feedbackRows[0].count === 0) {
    for (const fb of seedData.feedbacks) {
      await conn.query(
        `INSERT INTO feedbacks (learner_name, learner_id, avatar, activity_title, activity_type, program_class, submitted_at, status, score, max_score, feedback_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [fb.learner_name, fb.learner_id, fb.avatar, fb.activity_title, fb.activity_type, fb.program_class, fb.submitted_at, fb.status, fb.score, fb.max_score, fb.feedback_text]
      );
    }
  }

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
}
