-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 24, 2026 at 01:14 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_elingwaynew`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin_stats`
--

CREATE TABLE `admin_stats` (
  `id` int(11) NOT NULL,
  `label` varchar(255) NOT NULL,
  `value` varchar(50) NOT NULL,
  `change_text` varchar(100) DEFAULT NULL,
  `is_positive` tinyint(1) DEFAULT 1,
  `type` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admin_stats`
--

INSERT INTO `admin_stats` (`id`, `label`, `value`, `change_text`, `is_positive`, `type`) VALUES
(1, 'Active Programs', '6', '+2 from last semester', 1, 'programs'),
(2, 'Total Learners', '428', '+12% from last month', 1, 'learners'),
(3, 'Ongoing Classes', '24', '+4 from last week', 1, 'classes'),
(4, 'Average Completion Rate', '78%', '+6% from last semester', 1, 'completion');

-- --------------------------------------------------------

--
-- Table structure for table `announcements`
--

CREATE TABLE `announcements` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text DEFAULT NULL,
  `audience` varchar(255) DEFAULT NULL,
  `type` varchar(100) DEFAULT 'General',
  `status` enum('Published','Scheduled','Draft') DEFAULT 'Published',
  `publish_date` varchar(100) DEFAULT NULL,
  `views_count` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `announcements`
--

INSERT INTO `announcements` (`id`, `title`, `content`, `audience`, `type`, `status`, `publish_date`, `views_count`, `created_at`) VALUES
(1, 'Midterm Exam Schedule', 'Please find the schedule for the midterm exam for all classes...', 'All Learners, All Tutors', 'Academic', 'Published', 'Mar 15, 2025 09:00', 342, '2026-11-15 14:07:56'),
(2, 'Platform Maintenance', 'The Elingway platform will be under maintenance on March 20, 2025...', 'All Users', 'System', 'Published', 'Mar 14, 2025 14:30', 420, '2026-11-15 14:07:56'),
(3, 'New Material Available: Unit 4', 'Unit 4 is now available in your LearnSpace. Start exploring...', 'All Learners', 'Learning Content', 'Published', 'Mar 12, 2025 10:00', 280, '2026-11-15 14:07:56'),
(4, 'Reminder: Assignment 2 Due', 'Do not forget to submit Assignment 2 before the deadline...', 'All Learners', 'Reminder', 'Published', 'Mar 10, 2025 08:00', 310, '2026-11-15 14:07:56');

-- --------------------------------------------------------

--
-- Table structure for table `articles`
--

CREATE TABLE `articles` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `category` varchar(100) NOT NULL,
  `reads_count` int(11) DEFAULT 0,
  `content` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `articles`
--

INSERT INTO `articles` (`id`, `title`, `category`, `reads_count`, `content`) VALUES
(1, 'How to Create a New Program', 'Program Management', 1420, NULL),
(2, 'Adding Learners to a Program', 'Learners', 980, NULL),
(3, 'Setting Up Classes and Schedule', 'Scheduling', 1250, NULL),
(4, 'Creating and Managing Assessments', 'Assessments', 1100, NULL),
(5, 'Using MasterFeedback Effectively', 'Feedback', 850, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `assessments`
--

CREATE TABLE `assessments` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `type` enum('Quiz','Speaking','Assignment','Test','Other') DEFAULT 'Quiz',
  `program` varchar(255) NOT NULL,
  `class_name` varchar(100) NOT NULL,
  `due_date` varchar(100) DEFAULT NULL,
  `submissions` int(11) DEFAULT 0,
  `total_submissions` int(11) DEFAULT 20,
  `avg_score` int(11) DEFAULT NULL,
  `status` enum('Active','Closed','Scheduled','Draft') DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `assessments`
--

INSERT INTO `assessments` (`id`, `title`, `type`, `program`, `class_name`, `due_date`, `submissions`, `total_submissions`, `avg_score`, `status`, `created_at`) VALUES
(1, 'Unit 3 Quiz: Listening Comprehension', 'Quiz', 'General English', 'GE-A1', 'Mar 18, 2025 23:59', 18, 20, 82, 'Active', '2026-11-15 14:07:53'),
(2, 'Speaking Practice 1: Self Introduction', 'Speaking', 'General English', 'GE-B1', 'Mar 20, 2025 23:59', 15, 18, 78, 'Active', '2026-11-15 14:07:53'),
(3, 'Writing Assignment: My Learning Journey', 'Assignment', 'Academic English', 'AE-A2', 'Mar 22, 2025 23:59', 14, 18, 80, 'Active', '2026-11-15 14:07:53'),
(4, 'Grammar Test 1', 'Test', 'General English', 'GE-A1', 'Mar 25, 2025 23:59', 20, 20, 85, 'Closed', '2026-11-15 14:07:54'),
(5, 'TOEFL ITP Practice Test', 'Test', 'TOEFL ITP Prep', 'TOEFL-B1', 'Mar 27, 2025 23:59', 18, 20, 72, 'Active', '2026-11-15 14:07:54'),
(6, 'Unit 4 Quiz: Vocabulary in Context', 'Quiz', 'General English', 'GE-A1', 'Apr 1, 2025 23:59', 0, 20, NULL, 'Scheduled', '2026-11-15 14:07:54');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `user_name` varchar(255) DEFAULT 'System',
  `user_role` varchar(50) DEFAULT 'admin',
  `action` varchar(50) NOT NULL,
  `resource` varchar(100) NOT NULL,
  `details` text DEFAULT NULL,
  `ip_address` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `user_name`, `user_role`, `action`, `resource`, `details`, `ip_address`, `created_at`) VALUES
(1, 1, 'Karin Sari Saputra', 'admin', 'LOGIN', 'AUTH', 'User logged in from ::1', '::1', '2026-11-24 11:48:27');

-- --------------------------------------------------------

--
-- Table structure for table `classes`
--

CREATE TABLE `classes` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `program` varchar(255) NOT NULL,
  `tutor` varchar(255) NOT NULL,
  `tutor_avatar` varchar(500) DEFAULT NULL,
  `schedule_day` varchar(100) DEFAULT NULL,
  `schedule_time` varchar(100) DEFAULT NULL,
  `mode` enum('Online','Hybrid','Offline') DEFAULT 'Online',
  `enrolled` int(11) DEFAULT 0,
  `capacity` int(11) DEFAULT 20,
  `status` enum('Ongoing','Scheduled','Completed') DEFAULT 'Ongoing',
  `room` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `classes`
--

INSERT INTO `classes` (`id`, `name`, `program`, `tutor`, `tutor_avatar`, `schedule_day`, `schedule_time`, `mode`, `enrolled`, `capacity`, `status`, `room`, `created_at`) VALUES
(1, 'General English A1', 'General English', 'Bima Santoso', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Mon, Wed', '08:00 - 09:30 WIB', 'Online', 18, 20, 'Ongoing', 'Zoom Room A1', '2026-11-15 14:07:53'),
(2, 'Conversation Club', 'General English', 'Gracia Putri', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', 'Mon, Thu', '10:00 - 11:30 WIB', 'Online', 15, 20, 'Ongoing', 'Meet Eling Hub', '2026-11-15 14:07:53'),
(3, 'Presentation Skills', 'Business English', 'Fajar Nugroho', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Mon, Fri', '15:00 - 16:30 WIB', 'Hybrid', 12, 20, 'Scheduled', 'Lab Bahasa USH', '2026-11-15 14:07:53'),
(4, 'TOEFL ITP Preparation', 'TOEFL ITP', 'Alya Rahma', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'Tue, Thu', '08:00 - 09:30 WIB', 'Online', 20, 20, 'Scheduled', 'Zoom Room B1', '2026-11-15 14:07:53'),
(5, 'Digital English Village', 'Academic English', 'Hendra Wijaya', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 'Tue, Fri', '11:00 - 12:30 WIB', 'Online', 16, 20, 'Scheduled', 'Village Portal 1', '2026-11-15 14:07:53');

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `category` varchar(100) NOT NULL,
  `category_key` varchar(50) NOT NULL,
  `category_color` varchar(50) DEFAULT 'blue',
  `program` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `units_count` int(11) DEFAULT 0,
  `materials_count` int(11) DEFAULT 0,
  `progress` int(11) DEFAULT 0,
  `status` enum('Published','Draft','Archived') DEFAULT 'Published',
  `thumbnail` varchar(500) DEFAULT NULL,
  `updated_order` int(11) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `title`, `category`, `category_key`, `category_color`, `program`, `description`, `units_count`, `materials_count`, `progress`, `status`, `thumbnail`, `updated_order`, `created_at`) VALUES
(1, 'General English for Higher Education', 'General English', 'general', 'blue', 'General English (USH)', 'Comprehensive curriculum spanning Listening, Conversational Fluency, Vocabulary, and Syntax.', 12, 48, 82, 'Published', '/image/hero_laptop.jpg', 1, '2026-11-15 14:07:51'),
(2, 'TOEFL ITP Mastery & Strategy', 'Test Preparation', 'toefl', 'indigo', 'TOEFL ITP Prep', 'Intensive diagnostic strategy sessions for Listening Comprehension and Structure & Written Expression.', 10, 42, 68, 'Published', '/image/hero_laptop.jpg', 2, '2026-11-15 14:07:51'),
(3, 'Academic Writing & Research Presentation', 'Academic English', 'academic', 'purple', 'Academic English Readiness', 'Peer-reviewed research paper formulation, citation formats (APA/MLA), and symposium oratory.', 8, 35, 74, 'Published', '/image/hero_laptop.jpg', 3, '2026-11-15 14:07:51'),
(4, 'Digital English Village Communicator', 'Community', 'community', 'pink', 'Digital English Village (DEV)', 'Interactive gamified language immersion designed for rapid conversational adoption.', 14, 56, 58, 'Published', '/image/hero_laptop.jpg', 4, '2026-11-15 14:07:51');

-- --------------------------------------------------------

--
-- Table structure for table `feedbacks`
--

CREATE TABLE `feedbacks` (
  `id` int(11) NOT NULL,
  `learner_name` varchar(255) NOT NULL,
  `learner_id` varchar(50) NOT NULL,
  `avatar` varchar(500) DEFAULT NULL,
  `activity_title` varchar(255) NOT NULL,
  `activity_type` varchar(50) DEFAULT NULL,
  `program_class` varchar(100) DEFAULT NULL,
  `submitted_at` varchar(100) DEFAULT NULL,
  `status` enum('Feedback Given','Pending','Needs Follow Up') DEFAULT 'Pending',
  `score` int(11) DEFAULT NULL,
  `max_score` int(11) DEFAULT 100,
  `feedback_text` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `feedbacks`
--

INSERT INTO `feedbacks` (`id`, `learner_name`, `learner_id`, `avatar`, `activity_title`, `activity_type`, `program_class`, `submitted_at`, `status`, `score`, `max_score`, `feedback_text`, `created_at`) VALUES
(1, 'Alya Santosa', 'USH24-001', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'Writing Essay 1', 'Writing', 'General English GE-A1', 'Mar 17, 2025 10:24', 'Feedback Given', 85, 100, 'Excellent sentence flow and vocabulary variety. Keep practicing transition words.', '2026-11-15 14:07:54'),
(2, 'Bima Pratama', 'USH24-002', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Speaking Self Introduction', 'Speaking', 'TOEFL ITP Prep TOEFL-B1', 'Mar 17, 2025 09:18', 'Feedback Given', 78, 100, 'Clear pronunciation, minor hesitation on past tense forms.', '2026-11-15 14:07:54'),
(3, 'Citra Lestari', 'USH24-003', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', 'Quiz Unit 3', 'Quiz', 'Academic English AE-A2', 'Mar 16, 2025 21:45', 'Needs Follow Up', NULL, 100, 'Review conditional clauses before retaking.', '2026-11-15 14:07:54'),
(4, 'Dewi Rahayu', 'USH24-004', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Grammar Test 1', 'Grammar', 'Business English BE-01', 'Mar 15, 2025 14:32', 'Feedback Given', 90, 100, 'Outstanding mastery of business syntax.', '2026-11-15 14:07:54'),
(5, 'Eko Wijaya', 'USH24-005', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 'Listening Unit 4', 'Listening', 'General English GE-B1', 'Mar 15, 2025 11:20', 'Pending', NULL, 100, NULL, '2026-11-15 14:07:54');

-- --------------------------------------------------------

--
-- Table structure for table `institution_profile`
--

CREATE TABLE `institution_profile` (
  `id` int(11) NOT NULL,
  `institution_name` varchar(255) NOT NULL,
  `institution_type` varchar(100) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `contact_email` varchar(255) DEFAULT NULL,
  `contact_phone` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `logo_url` varchar(500) DEFAULT NULL,
  `platform_name` varchar(255) DEFAULT NULL,
  `primary_color` varchar(50) DEFAULT NULL,
  `secondary_color` varchar(50) DEFAULT NULL,
  `accent_color` varchar(50) DEFAULT NULL,
  `contact_person_name` varchar(255) DEFAULT NULL,
  `contact_person_email` varchar(255) DEFAULT NULL,
  `contact_person_position` varchar(255) DEFAULT NULL,
  `contact_person_phone` varchar(50) DEFAULT NULL,
  `language` varchar(50) DEFAULT 'English',
  `timezone` varchar(100) DEFAULT '(GMT+7) Jakarta',
  `date_format` varchar(50) DEFAULT 'Mar 15, 2025',
  `time_format` varchar(50) DEFAULT '24-hour (15:30)',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `institution_profile`
--

INSERT INTO `institution_profile` (`id`, `institution_name`, `institution_type`, `address`, `website`, `contact_email`, `contact_phone`, `description`, `logo_url`, `platform_name`, `primary_color`, `secondary_color`, `accent_color`, `contact_person_name`, `contact_person_email`, `contact_person_position`, `contact_person_phone`, `language`, `timezone`, `date_format`, `time_format`, `updated_at`) VALUES
(1, 'Universitas Sugeng Hartono (USH)', 'Higher Education Institution', 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia', 'https://ush.ac.id', 'info@ush.ac.id', '+62 271 123 4567', 'Universitas Sugeng Hartono (USH) is a higher education institution committed to excellence in education, research, and community development.', '/image/hero_laptop.jpg', 'Elingway USH', '#1E40AF', '#10B981', '#F59E0B', 'Karin Sari Saputra', 'karin@ush.ac.id', 'Program Manager', '+62 812 3456 7890', 'English', '(GMT+7) Jakarta', 'Mar 15, 2025', '24-hour (15:30)', '2026-11-15 14:07:56');

-- --------------------------------------------------------

--
-- Table structure for table `learners`
--

CREATE TABLE `learners` (
  `id` int(11) NOT NULL,
  `learner_id` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `avatar` varchar(500) DEFAULT NULL,
  `program` varchar(255) NOT NULL,
  `class_name` varchar(100) NOT NULL,
  `progress` int(11) DEFAULT 0,
  `attendance` int(11) DEFAULT 0,
  `avg_score` int(11) DEFAULT 0,
  `status` enum('Active','At Risk','Inactive') DEFAULT 'Active',
  `join_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `learners`
--

INSERT INTO `learners` (`id`, `learner_id`, `name`, `email`, `avatar`, `program`, `class_name`, `progress`, `attendance`, `avg_score`, `status`, `join_date`, `created_at`) VALUES
(1, 'USH24-001', 'Alya Santosa', 'alya.santosa@ush.ac.id', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'General English (USH)', 'GE-A1', 88, 95, 86, 'Active', '2024-09-01', '2026-11-15 14:07:51'),
(2, 'USH24-002', 'Bima Pratama', 'bima.pratama@ush.ac.id', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'TOEFL ITP Prep', 'TOEFL-B1', 74, 90, 82, 'Active', '2024-09-01', '2026-11-15 14:07:51'),
(3, 'USH24-003', 'Citra Lestari', 'citra.lestari@ush.ac.id', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', 'Academic English', 'AE-A2', 62, 80, 75, 'Active', '2024-09-05', '2026-11-15 14:07:51'),
(4, 'USH24-004', 'Dewi Rahayu', 'dewi.rahayu@ush.ac.id', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Business English', 'BE-01', 92, 98, 91, 'Active', '2024-09-02', '2026-11-15 14:07:52'),
(5, 'USH24-005', 'Eko Wijaya', 'eko.wijaya@ush.ac.id', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 'General English (USH)', 'GE-B1', 45, 65, 62, 'At Risk', '2024-09-10', '2026-11-15 14:07:52'),
(6, 'USH24-006', 'Fani Azzahra', 'fani.azzahra@ush.ac.id', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', 'Digital English Village', 'DEV-01', 80, 92, 85, 'Active', '2024-09-12', '2026-11-15 14:07:52'),
(7, 'USH24-007', 'Galang Tirtana', 'galang.tirtana@ush.ac.id', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150', 'English for Teachers', 'EFT-01', 79, 88, 83, 'Active', '2024-09-15', '2026-11-15 14:07:52'),
(8, 'USH24-008', 'Hana Putri', 'hana.putri@ush.ac.id', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150', 'Academic English', 'AE-B1', 70, 85, 78, 'Active', '2024-09-18', '2026-11-15 14:07:52');

-- --------------------------------------------------------

--
-- Table structure for table `milestones`
--

CREATE TABLE `milestones` (
  `id` int(11) NOT NULL,
  `month` varchar(10) DEFAULT NULL,
  `day` varchar(10) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `program` varchar(255) NOT NULL,
  `time` varchar(50) DEFAULT NULL,
  `color` varchar(50) DEFAULT 'purple',
  `status` varchar(50) DEFAULT 'Upcoming'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `milestones`
--

INSERT INTO `milestones` (`id`, `month`, `day`, `title`, `program`, `time`, `color`, `status`) VALUES
(1, 'MAR', '18', 'Midterm Assessment Week', 'General English (USH)', '08:00 WIB', 'purple', 'Upcoming'),
(2, 'MAR', '22', 'Speaking Fluency Showcase', 'Digital English Village', '13:30 WIB', 'emerald', 'Upcoming'),
(3, 'MAR', '28', 'TOEFL Diagnostic Simulation', 'TOEFL ITP Prep', '09:00 WIB', 'amber', 'Upcoming'),
(4, 'APR', '05', 'Academic Essay Submission Due', 'Academic English Readiness', '23:59 WIB', 'blue', 'Upcoming');

-- --------------------------------------------------------

--
-- Table structure for table `programs`
--

CREATE TABLE `programs` (
  `id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `period` varchar(100) DEFAULT NULL,
  `learners` int(11) DEFAULT 0,
  `status` enum('Active','Planning','Completed') DEFAULT 'Active',
  `progress` int(11) DEFAULT 0,
  `tag` varchar(100) DEFAULT NULL,
  `badge_bg` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `programs`
--

INSERT INTO `programs` (`id`, `code`, `name`, `period`, `learners`, `status`, `progress`, `tag`, `badge_bg`, `description`, `created_at`, `updated_at`) VALUES
(1, 'GE-01', 'General English (USH)', 'Semester Genap 2024/2025', 142, 'Active', 82, 'Undergraduate', 'emerald', 'Foundational communicative English focusing on speaking fluency and real-world conversation.', '2026-11-15 14:07:50', '2026-11-15 14:07:50'),
(2, 'TOEFL-01', 'TOEFL ITP Preparation', 'Intensive Batch 3', 86, 'Active', 68, 'Certification', 'purple', 'Structured drills in Listening, Structure & Written Expression, and Reading.', '2026-11-15 14:07:50', '2026-11-15 14:07:50'),
(3, 'AE-01', 'Academic English Readiness', 'Semester Genap 2024/2025', 95, 'Active', 74, 'Academic', 'blue', 'Academic writing, literature review structuring, and conference presentation strategies.', '2026-11-15 14:07:50', '2026-11-15 14:07:50'),
(4, 'DEV-01', 'Digital English Village (DEV)', 'Community Cohort 2', 55, 'Active', 58, 'Community', 'pink', 'Community-driven digital village program empowering young learners and educators.', '2026-11-15 14:07:50', '2026-11-15 14:07:50'),
(5, 'EFT-01', 'English for Teachers & Lecturers', 'Cohort Spring 2025', 32, 'Planning', 25, 'Professional', 'amber', 'Classroom instructional English and pedagogical delivery for university lecturers.', '2026-11-15 14:07:50', '2026-11-15 14:07:50'),
(6, 'BE-01', 'Business English & Workplace Comm', 'Batch Winter 2024', 18, 'Completed', 100, 'Corporate', 'violet', 'Professional email etiquette, boardroom negotiation, and corporate pitch mastering.', '2026-11-15 14:07:50', '2026-11-15 14:07:50');

-- --------------------------------------------------------

--
-- Table structure for table `recent_activities`
--

CREATE TABLE `recent_activities` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `time` varchar(50) DEFAULT NULL,
  `type` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `recent_activities`
--

INSERT INTO `recent_activities` (`id`, `title`, `subtitle`, `time`, `type`, `created_at`) VALUES
(1, 'New Cohort Registered', '42 students joined Digital English Village', '10 mins ago', 'cohort', '2026-11-15 14:07:51'),
(2, 'Class Schedule Updated', 'General English GE-A1 moved to Room B-204', '35 mins ago', 'schedule', '2026-11-15 14:07:51'),
(3, 'Assessment Grading Published', 'Tutor Bima published grades for Unit 3 Quiz', '2 hours ago', 'assessment', '2026-11-15 14:07:51'),
(4, 'Tutor Evaluation Completed', 'Feedback report generated for Citra Lestari', '5 hours ago', 'tutor', '2026-11-15 14:07:51');

-- --------------------------------------------------------

--
-- Table structure for table `smf_dimensions`
--

CREATE TABLE `smf_dimensions` (
  `id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `score` decimal(3,2) NOT NULL,
  `max_score` decimal(3,2) DEFAULT 5.00,
  `change_text` varchar(50) DEFAULT NULL,
  `is_positive` tinyint(1) DEFAULT 1,
  `item_clarity` decimal(3,2) DEFAULT NULL,
  `item_consistency` decimal(3,2) DEFAULT NULL,
  `item_usefulness` decimal(3,2) DEFAULT NULL,
  `item_fairness` decimal(3,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `smf_dimensions`
--

INSERT INTO `smf_dimensions` (`id`, `code`, `name`, `score`, `max_score`, `change_text`, `is_positive`, `item_clarity`, `item_consistency`, `item_usefulness`, `item_fairness`) VALUES
(1, 'MOELAS', 'Monitoring for Online English Language Assessment Scale', 4.20, 5.00, '+0.3', 1, 4.30, 4.10, 4.20, 4.00),
(2, 'FUSPOEL', 'Feedback, Usefulness, Satisfaction, and Perception for Online English Learning', 4.30, 5.00, '+0.4', 1, 4.40, 4.30, 4.20, 4.30),
(3, 'OSEL-OSE', 'Online Self-Regulated English Learning - Online Student Engagement', 4.00, 5.00, '+0.2', 1, 4.10, 3.90, 4.00, 4.10);

-- --------------------------------------------------------

--
-- Table structure for table `smf_metrics`
--

CREATE TABLE `smf_metrics` (
  `id` int(11) NOT NULL,
  `metric_name` varchar(255) NOT NULL,
  `value` varchar(50) NOT NULL,
  `unit` varchar(20) DEFAULT NULL,
  `change_text` varchar(100) DEFAULT NULL,
  `is_positive` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `smf_phases`
--

CREATE TABLE `smf_phases` (
  `id` int(11) NOT NULL,
  `phase_name` varchar(100) NOT NULL,
  `completion_rate` int(11) NOT NULL,
  `avg_score` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `smf_phases`
--

INSERT INTO `smf_phases` (`id`, `phase_name`, `completion_rate`, `avg_score`) VALUES
(1, 'Preparation', 92, 78),
(2, 'Exploration', 78, 82),
(3, 'Adjustment', 70, 85),
(4, 'Mastery', 85, 88);

-- --------------------------------------------------------

--
-- Table structure for table `support_tickets`
--

CREATE TABLE `support_tickets` (
  `id` int(11) NOT NULL,
  `ticket_id` varchar(50) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `status` enum('Open','In Progress','Resolved','Closed') DEFAULT 'Open',
  `last_updated` varchar(100) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `priority` enum('High','Medium','Low') DEFAULT 'Medium',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `support_tickets`
--

INSERT INTO `support_tickets` (`id`, `ticket_id`, `subject`, `status`, `last_updated`, `category`, `priority`, `created_at`) VALUES
(1, '#ELW-0421', 'Issue with report download', 'Open', 'Mar 15, 2025 10:24', 'Reports', 'High', '2026-11-15 14:07:56'),
(2, '#ELW-0387', 'Request feature enhancement', 'In Progress', 'Mar 12, 2025 14:10', 'Feature', 'Medium', '2026-11-15 14:07:56'),
(3, '#ELW-0310', 'Login access for tutor', 'Resolved', 'Mar 5, 2025 09:30', 'Account', 'High', '2026-11-15 14:07:56'),
(4, '#ELW-0298', 'Assessment rubric setup', 'Resolved', 'Feb 28, 2025 16:45', 'Assessment', 'Low', '2026-11-15 14:07:57');

-- --------------------------------------------------------

--
-- Table structure for table `top_classes`
--

CREATE TABLE `top_classes` (
  `id` int(11) NOT NULL,
  `rank_no` int(11) NOT NULL,
  `class_name` varchar(255) NOT NULL,
  `program` varchar(255) NOT NULL,
  `learners_count` int(11) NOT NULL,
  `completion_rate` int(11) NOT NULL,
  `avg_score` int(11) NOT NULL,
  `engagement` enum('High','Medium','Low') DEFAULT 'Medium'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `top_classes`
--

INSERT INTO `top_classes` (`id`, `rank_no`, `class_name`, `program`, `learners_count`, `completion_rate`, `avg_score`, `engagement`) VALUES
(1, 1, 'GE-A1 (Morning)', 'General English', 24, 92, 86, 'High'),
(2, 2, 'TOEFL-B1 (Batch 2)', 'TOEFL ITP Prep', 20, 90, 84, 'High'),
(3, 3, 'AE-A2 (Evening)', 'Academic English', 18, 88, 81, 'Medium'),
(4, 4, 'DEV-01 (Cirebon)', 'Digital English Village', 16, 85, 79, 'Medium'),
(5, 5, 'EFT-01 (Teachers)', 'English for Teachers', 15, 83, 78, 'Medium');

-- --------------------------------------------------------

--
-- Table structure for table `tutors`
--

CREATE TABLE `tutors` (
  `id` int(11) NOT NULL,
  `tutor_id` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `avatar` varchar(500) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `specialization` varchar(255) DEFAULT NULL,
  `assigned_classes` int(11) DEFAULT 0,
  `active_learners` int(11) DEFAULT 0,
  `rating` decimal(3,2) DEFAULT 5.00,
  `hours_taught` int(11) DEFAULT 0,
  `status` enum('Active','On Leave','Inactive') DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tutors`
--

INSERT INTO `tutors` (`id`, `tutor_id`, `name`, `email`, `avatar`, `phone`, `specialization`, `assigned_classes`, `active_learners`, `rating`, `hours_taught`, `status`, `created_at`) VALUES
(1, 'TUT-001', 'Bima Santoso, M.Pd.', 'bima.santoso@elingway.id', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', '+62 812-3456-7801', 'General English & Phonetics', 3, 58, 4.90, 142, 'Active', '2026-11-15 14:07:52'),
(2, 'TUT-002', 'Alya Rahma, M.Hum.', 'alya.rahma@elingway.id', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', '+62 812-3456-7802', 'TOEFL ITP & Test Strategies', 4, 72, 4.80, 185, 'Active', '2026-11-15 14:07:52'),
(3, 'TUT-003', 'Citra Lestari, Ph.D.', 'citra.lestari@elingway.id', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', '+62 812-3456-7803', 'Academic Writing & Research', 2, 45, 4.90, 96, 'Active', '2026-11-15 14:07:52'),
(4, 'TUT-004', 'Fajar Nugroho, M.A.', 'fajar.nugroho@elingway.id', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', '+62 812-3456-7804', 'Business English & Public Speaking', 3, 50, 4.70, 120, 'Active', '2026-11-15 14:07:52'),
(5, 'TUT-005', 'Gracia Putri, S.Pd.', 'gracia.putri@elingway.id', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', '+62 812-3456-7805', 'Digital English Immersion', 2, 40, 4.80, 84, 'Active', '2026-11-15 14:07:53');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','program_manager','tutor','superadmin') DEFAULT 'admin',
  `avatar_url` varchar(500) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `institution_id` int(11) DEFAULT 1,
  `is_active` tinyint(1) DEFAULT 1,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `avatar_url`, `phone`, `institution_id`, `is_active`, `last_login_at`, `created_at`) VALUES
(1, 'Karin Sari Saputra', 'karin@ush.ac.id', '$2b$10$HzdOGUF2MnKPclW5Jv8JN.84.Z1.oA8CdzGpUgaQ3v/m8cKt87U6q', 'admin', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', '+62 812-3456-7890', 1, 1, '2026-11-24 11:48:27', '2026-11-24 11:44:29'),
(2, 'Super Administrator', 'superadmin@elingway.id', '$2b$10$ojOXudo0sZbFoRbLG8G29ukNYSXzzwWl88OuAHTlu1bUZ6MeiiSFa', 'superadmin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', '+62 811-0000-9999', 1, 1, NULL, '2026-11-24 11:44:29');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin_stats`
--
ALTER TABLE `admin_stats`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `announcements`
--
ALTER TABLE `announcements`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `articles`
--
ALTER TABLE `articles`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `assessments`
--
ALTER TABLE `assessments`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_created` (`created_at`),
  ADD KEY `idx_audit_resource` (`resource`);

--
-- Indexes for table `classes`
--
ALTER TABLE `classes`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `feedbacks`
--
ALTER TABLE `feedbacks`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `institution_profile`
--
ALTER TABLE `institution_profile`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `learners`
--
ALTER TABLE `learners`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `learner_id` (`learner_id`);

--
-- Indexes for table `milestones`
--
ALTER TABLE `milestones`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `programs`
--
ALTER TABLE `programs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `recent_activities`
--
ALTER TABLE `recent_activities`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `smf_dimensions`
--
ALTER TABLE `smf_dimensions`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `smf_metrics`
--
ALTER TABLE `smf_metrics`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `smf_phases`
--
ALTER TABLE `smf_phases`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `top_classes`
--
ALTER TABLE `top_classes`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tutors`
--
ALTER TABLE `tutors`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tutor_id` (`tutor_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_email` (`email`),
  ADD KEY `idx_users_role` (`role`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admin_stats`
--
ALTER TABLE `admin_stats`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `announcements`
--
ALTER TABLE `announcements`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `articles`
--
ALTER TABLE `articles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `assessments`
--
ALTER TABLE `assessments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `classes`
--
ALTER TABLE `classes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `feedbacks`
--
ALTER TABLE `feedbacks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `institution_profile`
--
ALTER TABLE `institution_profile`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `learners`
--
ALTER TABLE `learners`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `milestones`
--
ALTER TABLE `milestones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `programs`
--
ALTER TABLE `programs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `recent_activities`
--
ALTER TABLE `recent_activities`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `smf_dimensions`
--
ALTER TABLE `smf_dimensions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `smf_metrics`
--
ALTER TABLE `smf_metrics`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `smf_phases`
--
ALTER TABLE `smf_phases`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `support_tickets`
--
ALTER TABLE `support_tickets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `top_classes`
--
ALTER TABLE `top_classes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `tutors`
--
ALTER TABLE `tutors`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
