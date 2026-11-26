export const seedData = {
  adminStats: [
    { label: 'Active Programs', value: '6', change: '+2 from last semester', is_positive: 1, type: 'programs' },
    { label: 'Total Learners', value: '428', change: '+12% from last month', is_positive: 1, type: 'learners' },
    { label: 'Ongoing Classes', value: '24', change: '+4 from last week', is_positive: 1, type: 'classes' },
    { label: 'Average Completion Rate', value: '78%', change: '+6% from last semester', is_positive: 1, type: 'completion' },
  ],

  programs: [
    {
      code: 'GE-01',
      name: 'General English (USH)',
      period: 'Semester Genap 2024/2025',
      learners: 142,
      status: 'Active',
      progress: 82,
      tag: 'Undergraduate',
      badge_bg: 'emerald',
      description: 'Foundational communicative English focusing on speaking fluency and real-world conversation.'
    },
    {
      code: 'TOEFL-01',
      name: 'TOEFL ITP Preparation',
      period: 'Intensive Batch 3',
      learners: 86,
      status: 'Active',
      progress: 68,
      tag: 'Certification',
      badge_bg: 'purple',
      description: 'Structured drills in Listening, Structure & Written Expression, and Reading.'
    },
    {
      code: 'AE-01',
      name: 'Academic English Readiness',
      period: 'Semester Genap 2024/2025',
      learners: 95,
      status: 'Active',
      progress: 74,
      tag: 'Academic',
      badge_bg: 'blue',
      description: 'Academic writing, literature review structuring, and conference presentation strategies.'
    },
    {
      code: 'DEV-01',
      name: 'Digital English Village (DEV)',
      period: 'Community Cohort 2',
      learners: 55,
      status: 'Active',
      progress: 58,
      tag: 'Community',
      badge_bg: 'pink',
      description: 'Community-driven digital village program empowering young learners and educators.'
    },
    {
      code: 'EFT-01',
      name: 'English for Teachers & Lecturers',
      period: 'Cohort Spring 2025',
      learners: 32,
      status: 'Planning',
      progress: 25,
      tag: 'Professional',
      badge_bg: 'amber',
      description: 'Classroom instructional English and pedagogical delivery for university lecturers.'
    },
    {
      code: 'BE-01',
      name: 'Business English & Workplace Comm',
      period: 'Batch Winter 2024',
      learners: 18,
      status: 'Completed',
      progress: 100,
      tag: 'Corporate',
      badge_bg: 'violet',
      description: 'Professional email etiquette, boardroom negotiation, and corporate pitch mastering.'
    }
  ],

  milestones: [
    { month: 'MAR', day: '18', title: 'Midterm Assessment Week', program: 'General English (USH)', time: '08:00 WIB', color: 'purple', status: 'Upcoming' },
    { month: 'MAR', day: '22', title: 'Speaking Fluency Showcase', program: 'Digital English Village', time: '13:30 WIB', color: 'emerald', status: 'Upcoming' },
    { month: 'MAR', day: '28', title: 'TOEFL Diagnostic Simulation', program: 'TOEFL ITP Prep', time: '09:00 WIB', color: 'amber', status: 'Upcoming' },
    { month: 'APR', day: '05', title: 'Academic Essay Submission Due', program: 'Academic English Readiness', time: '23:59 WIB', color: 'blue', status: 'Upcoming' },
  ],

  recentActivities: [
    { title: 'New Cohort Registered', subtitle: '42 students joined Digital English Village', time: '10 mins ago', type: 'cohort' },
    { title: 'Class Schedule Updated', subtitle: 'General English GE-A1 moved to Room B-204', time: '35 mins ago', type: 'schedule' },
    { title: 'Assessment Grading Published', subtitle: 'Tutor Bima published grades for Unit 3 Quiz', time: '2 hours ago', type: 'assessment' },
    { title: 'Tutor Evaluation Completed', subtitle: 'Feedback report generated for Citra Lestari', time: '5 hours ago', type: 'tutor' },
  ],

  courses: [
    {
      title: 'General English for Higher Education',
      category: 'General English',
      category_key: 'general',
      category_color: 'blue',
      program: 'General English (USH)',
      description: 'Comprehensive curriculum spanning Listening, Conversational Fluency, Vocabulary, and Syntax.',
      units_count: 12,
      materials_count: 48,
      progress: 82,
      status: 'Published',
      thumbnail: '/image/hero_laptop.webp',
      updated_order: 1
    },
    {
      title: 'TOEFL ITP Mastery & Strategy',
      category: 'Test Preparation',
      category_key: 'toefl',
      category_color: 'indigo',
      program: 'TOEFL ITP Prep',
      description: 'Intensive diagnostic strategy sessions for Listening Comprehension and Structure & Written Expression.',
      units_count: 10,
      materials_count: 42,
      progress: 68,
      status: 'Published',
      thumbnail: '/image/hero_laptop.webp',
      updated_order: 2
    },
    {
      title: 'Academic Writing & Research Presentation',
      category: 'Academic English',
      category_key: 'academic',
      category_color: 'purple',
      program: 'Academic English Readiness',
      description: 'Peer-reviewed research paper formulation, citation formats (APA/MLA), and symposium oratory.',
      units_count: 8,
      materials_count: 35,
      progress: 74,
      status: 'Published',
      thumbnail: '/image/hero_laptop.webp',
      updated_order: 3
    },
    {
      title: 'Digital English Village Communicator',
      category: 'Community',
      category_key: 'community',
      category_color: 'pink',
      program: 'Digital English Village (DEV)',
      description: 'Interactive gamified language immersion designed for rapid conversational adoption.',
      units_count: 14,
      materials_count: 56,
      progress: 58,
      status: 'Published',
      thumbnail: '/image/hero_laptop.webp',
      updated_order: 4
    }
  ],

  learners: [
    { learner_id: 'USH24-001', name: 'Alya Santosa', email: 'alya.santosa@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', program: 'General English (USH)', class_name: 'GE-A1', progress: 88, attendance: 95, avg_score: 86, status: 'Active', join_date: '2024-09-01' },
    { learner_id: 'USH24-002', name: 'Bima Pratama', email: 'bima.pratama@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', program: 'TOEFL ITP Prep', class_name: 'TOEFL-B1', progress: 74, attendance: 90, avg_score: 82, status: 'Active', join_date: '2024-09-01' },
    { learner_id: 'USH24-003', name: 'Citra Lestari', email: 'citra.lestari@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', program: 'Academic English', class_name: 'AE-A2', progress: 62, attendance: 80, avg_score: 75, status: 'Active', join_date: '2024-09-05' },
    { learner_id: 'USH24-004', name: 'Dewi Rahayu', email: 'dewi.rahayu@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', program: 'Business English', class_name: 'BE-01', progress: 92, attendance: 98, avg_score: 91, status: 'Active', join_date: '2024-09-02' },
    { learner_id: 'USH24-005', name: 'Eko Wijaya', email: 'eko.wijaya@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', program: 'General English (USH)', class_name: 'GE-B1', progress: 45, attendance: 65, avg_score: 62, status: 'At Risk', join_date: '2024-09-10' },
    { learner_id: 'USH24-006', name: 'Fani Azzahra', email: 'fani.azzahra@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', program: 'Digital English Village', class_name: 'DEV-01', progress: 80, attendance: 92, avg_score: 85, status: 'Active', join_date: '2024-09-12' },
    { learner_id: 'USH24-007', name: 'Galang Tirtana', email: 'galang.tirtana@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150', program: 'English for Teachers', class_name: 'EFT-01', progress: 79, attendance: 88, avg_score: 83, status: 'Active', join_date: '2024-09-15' },
    { learner_id: 'USH24-008', name: 'Hana Putri', email: 'hana.putri@ush.ac.id', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150', program: 'Academic English', class_name: 'AE-B1', progress: 70, attendance: 85, avg_score: 78, status: 'Active', join_date: '2024-09-18' },
  ],

  tutors: [
    { tutor_id: 'TUT-001', name: 'Bima Santoso, M.Pd.', email: 'bima.santoso@elingway.id', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', phone: '+62 812-3456-7801', specialization: 'General English & Phonetics', assigned_classes: 3, active_learners: 58, rating: 4.9, hours_taught: 142, status: 'Active' },
    { tutor_id: 'TUT-002', name: 'Alya Rahma, M.Hum.', email: 'alya.rahma@elingway.id', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', phone: '+62 812-3456-7802', specialization: 'TOEFL ITP & Test Strategies', assigned_classes: 4, active_learners: 72, rating: 4.8, hours_taught: 185, status: 'Active' },
    { tutor_id: 'TUT-003', name: 'Citra Lestari, Ph.D.', email: 'citra.lestari@elingway.id', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', phone: '+62 812-3456-7803', specialization: 'Academic Writing & Research', assigned_classes: 2, active_learners: 45, rating: 4.9, hours_taught: 96, status: 'Active' },
    { tutor_id: 'TUT-004', name: 'Fajar Nugroho, M.A.', email: 'fajar.nugroho@elingway.id', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', phone: '+62 812-3456-7804', specialization: 'Business English & Public Speaking', assigned_classes: 3, active_learners: 50, rating: 4.7, hours_taught: 120, status: 'Active' },
    { tutor_id: 'TUT-005', name: 'Gracia Putri, S.Pd.', email: 'gracia.putri@elingway.id', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', phone: '+62 812-3456-7805', specialization: 'Digital English Immersion', assigned_classes: 2, active_learners: 40, rating: 4.8, hours_taught: 84, status: 'Active' },
  ],

  classes: [
    { name: 'General English A1', program: 'General English', tutor: 'Bima Santoso', tutor_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', schedule_day: 'Mon, Wed', schedule_time: '08:00 - 09:30 WIB', mode: 'Online', enrolled: 18, capacity: 20, status: 'Ongoing', room: 'Zoom Room A1' },
    { name: 'Conversation Club', program: 'General English', tutor: 'Gracia Putri', tutor_avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', schedule_day: 'Mon, Thu', schedule_time: '10:00 - 11:30 WIB', mode: 'Online', enrolled: 15, capacity: 20, status: 'Ongoing', room: 'Meet Eling Hub' },
    { name: 'Presentation Skills', program: 'Business English', tutor: 'Fajar Nugroho', tutor_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', schedule_day: 'Mon, Fri', schedule_time: '15:00 - 16:30 WIB', mode: 'Hybrid', enrolled: 12, capacity: 20, status: 'Scheduled', room: 'Lab Bahasa USH' },
    { name: 'TOEFL ITP Preparation', program: 'TOEFL ITP', tutor: 'Alya Rahma', tutor_avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', schedule_day: 'Tue, Thu', schedule_time: '08:00 - 09:30 WIB', mode: 'Online', enrolled: 20, capacity: 20, status: 'Scheduled', room: 'Zoom Room B1' },
    { name: 'Digital English Village', program: 'Academic English', tutor: 'Hendra Wijaya', tutor_avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', schedule_day: 'Tue, Fri', schedule_time: '11:00 - 12:30 WIB', mode: 'Online', enrolled: 16, capacity: 20, status: 'Scheduled', room: 'Village Portal 1' },
  ],

  assessments: [
    { title: 'Unit 3 Quiz: Listening Comprehension', type: 'Quiz', program: 'General English', class_name: 'GE-A1', due_date: 'Mar 18, 2025 23:59', submissions: 18, total_submissions: 20, avg_score: 82, status: 'Active' },
    { title: 'Speaking Practice 1: Self Introduction', type: 'Speaking', program: 'General English', class_name: 'GE-B1', due_date: 'Mar 20, 2025 23:59', submissions: 15, total_submissions: 18, avg_score: 78, status: 'Active' },
    { title: 'Writing Assignment: My Learning Journey', type: 'Assignment', program: 'Academic English', class_name: 'AE-A2', due_date: 'Mar 22, 2025 23:59', submissions: 14, total_submissions: 18, avg_score: 80, status: 'Active' },
    { title: 'Grammar Test 1', type: 'Test', program: 'General English', class_name: 'GE-A1', due_date: 'Mar 25, 2025 23:59', submissions: 20, total_submissions: 20, avg_score: 85, status: 'Closed' },
    { title: 'TOEFL ITP Practice Test', type: 'Test', program: 'TOEFL ITP Prep', class_name: 'TOEFL-B1', due_date: 'Mar 27, 2025 23:59', submissions: 18, total_submissions: 20, avg_score: 72, status: 'Active' },
    { title: 'Unit 4 Quiz: Vocabulary in Context', type: 'Quiz', program: 'General English', class_name: 'GE-A1', due_date: 'Apr 1, 2025 23:59', submissions: 0, total_submissions: 20, avg_score: null, status: 'Scheduled' },
  ],

  feedbacks: [
    { learner_name: 'Alya Santosa', learner_id: 'USH24-001', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', activity_title: 'Writing Essay 1', activity_type: 'Writing', program_class: 'General English GE-A1', submitted_at: 'Mar 17, 2025 10:24', status: 'Feedback Given', score: 85, max_score: 100, feedback_text: 'Excellent sentence flow and vocabulary variety. Keep practicing transition words.' },
    { learner_name: 'Bima Pratama', learner_id: 'USH24-002', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', activity_title: 'Speaking Self Introduction', activity_type: 'Speaking', program_class: 'TOEFL ITP Prep TOEFL-B1', submitted_at: 'Mar 17, 2025 09:18', status: 'Feedback Given', score: 78, max_score: 100, feedback_text: 'Clear pronunciation, minor hesitation on past tense forms.' },
    { learner_name: 'Citra Lestari', learner_id: 'USH24-003', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', activity_title: 'Quiz Unit 3', activity_type: 'Quiz', program_class: 'Academic English AE-A2', submitted_at: 'Mar 16, 2025 21:45', status: 'Needs Follow Up', score: null, max_score: 100, feedback_text: 'Review conditional clauses before retaking.' },
    { learner_name: 'Dewi Rahayu', learner_id: 'USH24-004', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', activity_title: 'Grammar Test 1', activity_type: 'Grammar', program_class: 'Business English BE-01', submitted_at: 'Mar 15, 2025 14:32', status: 'Feedback Given', score: 90, max_score: 100, feedback_text: 'Outstanding mastery of business syntax.' },
    { learner_name: 'Eko Wijaya', learner_id: 'USH24-005', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', activity_title: 'Listening Unit 4', activity_type: 'Listening', program_class: 'General English GE-B1', submitted_at: 'Mar 15, 2025 11:20', status: 'Pending', score: null, max_score: 100, feedback_text: null },
  ],

  smfMetrics: [
    { metric_name: 'Total Learners', value: '428', unit: '', change: '+12% from last month', is_positive: 1 },
    { metric_name: 'Completion Rate', value: '78', unit: '%', change: '+8% from last month', is_positive: 1 },
    { metric_name: 'Average Assessment Score', value: '82', unit: '/100', change: '+6% from last month', is_positive: 1 },
    { metric_name: 'Average Learning Time', value: '6.2', unit: 'hours', change: '+15% from last month', is_positive: 1 },
  ],

  smfDimensions: [
    { code: 'MOELAS', name: 'Monitoring for Online English Language Assessment Scale', score: 4.2, max_score: 5.0, change: '+0.3', is_positive: 1, item_clarity: 4.3, item_consistency: 4.1, item_usefulness: 4.2, item_fairness: 4.0 },
    { code: 'FUSPOEL', name: 'Feedback, Usefulness, Satisfaction, and Perception for Online English Learning', score: 4.3, max_score: 5.0, change: '+0.4', is_positive: 1, item_clarity: 4.4, item_consistency: 4.3, item_usefulness: 4.2, item_fairness: 4.3 },
    { code: 'OSEL-OSE', name: 'Online Self-Regulated English Learning - Online Student Engagement', score: 4.0, max_score: 5.0, change: '+0.2', is_positive: 1, item_clarity: 4.1, item_consistency: 3.9, item_usefulness: 4.0, item_fairness: 4.1 },
  ],

  smfPhases: [
    { phase_name: 'Preparation', completion_rate: 92, avg_score: 78 },
    { phase_name: 'Exploration', completion_rate: 78, avg_score: 82 },
    { phase_name: 'Adjustment', completion_rate: 70, avg_score: 85 },
    { phase_name: 'Mastery', completion_rate: 85, avg_score: 88 },
  ],

  topClasses: [
    { rank_no: 1, class_name: 'GE-A1 (Morning)', program: 'General English', learners_count: 24, completion_rate: 92, avg_score: 86, engagement: 'High' },
    { rank_no: 2, class_name: 'TOEFL-B1 (Batch 2)', program: 'TOEFL ITP Prep', learners_count: 20, completion_rate: 90, avg_score: 84, engagement: 'High' },
    { rank_no: 3, class_name: 'AE-A2 (Evening)', program: 'Academic English', learners_count: 18, completion_rate: 88, avg_score: 81, engagement: 'Medium' },
    { rank_no: 4, class_name: 'DEV-01 (Cirebon)', program: 'Digital English Village', learners_count: 16, completion_rate: 85, avg_score: 79, engagement: 'Medium' },
    { rank_no: 5, class_name: 'EFT-01 (Teachers)', program: 'English for Teachers', learners_count: 15, completion_rate: 83, avg_score: 78, engagement: 'Medium' },
  ],

  announcements: [
    { title: 'Midterm Exam Schedule', content: 'Please find the schedule for the midterm exam for all classes...', audience: 'All Learners, All Tutors', type: 'Academic', status: 'Published', publish_date: 'Mar 15, 2025 09:00', views_count: 342 },
    { title: 'Platform Maintenance', content: 'The Elingway platform will be under maintenance on March 20, 2025...', audience: 'All Users', type: 'System', status: 'Published', publish_date: 'Mar 14, 2025 14:30', views_count: 420 },
    { title: 'New Material Available: Unit 4', content: 'Unit 4 is now available in your LearnSpace. Start exploring...', audience: 'All Learners', type: 'Learning Content', status: 'Published', publish_date: 'Mar 12, 2025 10:00', views_count: 280 },
    { title: 'Reminder: Assignment 2 Due', content: 'Do not forget to submit Assignment 2 before the deadline...', audience: 'All Learners', type: 'Reminder', status: 'Published', publish_date: 'Mar 10, 2025 08:00', views_count: 310 },
  ],

  institutionProfile: {
    institution_name: 'Universitas Sugeng Hartono (USH)',
    institution_type: 'Higher Education Institution',
    address: 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia',
    website: 'https://ush.ac.id',
    contact_email: 'info@ush.ac.id',
    contact_phone: '+62 271 123 4567',
    description: 'Universitas Sugeng Hartono (USH) is a higher education institution committed to excellence in education, research, and community development.',
    logo_url: '/image/hero_laptop.webp',
    platform_name: 'Elingway USH',
    primary_color: '#1E40AF',
    secondary_color: '#10B981',
    accent_color: '#F59E0B',
    contact_person_name: 'Karin Sari Saputra',
    contact_person_email: 'karin@ush.ac.id',
    contact_person_position: 'Program Manager',
    contact_person_phone: '+62 812 3456 7890',
    language: 'English',
    timezone: '(GMT+7) Jakarta',
    date_format: 'Mar 15, 2025',
    time_format: '24-hour (15:30)',
  },

  supportTickets: [
    { ticket_id: '#ELW-0421', subject: 'Issue with report download', status: 'Open', last_updated: 'Mar 15, 2025 10:24', category: 'Reports', priority: 'High' },
    { ticket_id: '#ELW-0387', subject: 'Request feature enhancement', status: 'In Progress', last_updated: 'Mar 12, 2025 14:10', category: 'Feature', priority: 'Medium' },
    { ticket_id: '#ELW-0310', subject: 'Login access for tutor', status: 'Resolved', last_updated: 'Mar 5, 2025 09:30', category: 'Account', priority: 'High' },
    { ticket_id: '#ELW-0298', subject: 'Assessment rubric setup', status: 'Resolved', last_updated: 'Feb 28, 2025 16:45', category: 'Assessment', priority: 'Low' },
  ],

  articles: [
    { title: 'How to Create a New Program', category: 'Program Management', reads_count: 1420 },
    { title: 'Adding Learners to a Program', category: 'Learners', reads_count: 980 },
    { title: 'Setting Up Classes and Schedule', category: 'Scheduling', reads_count: 1250 },
    { title: 'Creating and Managing Assessments', category: 'Assessments', reads_count: 1100 },
    { title: 'Using MasterFeedback Effectively', category: 'Feedback', reads_count: 850 },
  ]
};

