-- =====================================================================
-- SANGHARSH BATTALION — Complete MySQL 8+ Relational Database Schema
-- Import via phpMyAdmin or: mysql -u root -p < database/sangharsh_battalion.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `sangharsh_battalion`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sangharsh_battalion`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Core Users & Role-Based Authentication
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL UNIQUE,
  `phone` VARCHAR(24) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('student', 'executive', 'admin') NOT NULL DEFAULT 'student',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `selected_track_slug` VARCHAR(80) NOT NULL DEFAULT 'agniveer-gd',
  `last_login_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_status` (`status`)
) ENGINE=InnoDB;

-- 2. Student Profiles
CREATE TABLE IF NOT EXISTS `student_profiles` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL UNIQUE,
  `dob` DATE NULL,
  `state_name` VARCHAR(80) NOT NULL DEFAULT '',
  `education_level` VARCHAR(80) NOT NULL DEFAULT '',
  `height_cm` DECIMAL(5,1) NULL,
  `target_exam` VARCHAR(120) NOT NULL DEFAULT 'Agniveer General Duty (GD)',
  `bio` TEXT NULL,
  `avatar_path` VARCHAR(255) NOT NULL DEFAULT '',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_student_profile_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Executive (Guidance Officer) Profiles
CREATE TABLE IF NOT EXISTS `executive_profiles` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL UNIQUE,
  `designation` VARCHAR(120) NOT NULL DEFAULT 'Student Guidance Officer',
  `specialization` VARCHAR(160) NOT NULL DEFAULT 'Agniveer GD & Tradesman',
  `phone` VARCHAR(24) NOT NULL DEFAULT '+91 99749 96684',
  `whatsapp` VARCHAR(24) NOT NULL DEFAULT '919974996684',
  `availability_hours` VARCHAR(100) NOT NULL DEFAULT 'Mon - Sat',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_exec_profile_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Executive <-> Student Assignments
CREATE TABLE IF NOT EXISTS `executive_assignments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `executive_id` INT UNSIGNED NOT NULL,
  `student_id` INT UNSIGNED NOT NULL UNIQUE,
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  `assigned_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_assign_exec` (`executive_id`),
  CONSTRAINT `fk_assign_exec` FOREIGN KEY (`executive_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assign_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Student Progress (Study Planner & Physical Fitness Tracker)
CREATE TABLE IF NOT EXISTS `student_progress` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `entry_type` ENUM('study', 'fitness', 'planner') NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `subject_or_metric` VARCHAR(100) NOT NULL DEFAULT '',
  `value_numeric` DECIMAL(8,2) NULL,
  `unit` VARCHAR(32) NOT NULL DEFAULT '',
  `is_completed` TINYINT(1) NOT NULL DEFAULT 0,
  `recorded_date` DATE NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_progress_user_type` (`user_id`, `entry_type`),
  CONSTRAINT `fk_progress_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Study Materials (LMS Resources)
CREATE TABLE IF NOT EXISTS `study_materials` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `track_slug` VARCHAR(80) NOT NULL DEFAULT 'agniveer-gd',
  `subject` VARCHAR(80) NOT NULL,
  `chapter` VARCHAR(120) NOT NULL DEFAULT '',
  `title` VARCHAR(180) NOT NULL,
  `resource_type` ENUM('pdf', 'video', 'notes') NOT NULL DEFAULT 'notes',
  `resource_url` VARCHAR(500) NOT NULL DEFAULT '',
  `description` TEXT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_materials_track` (`track_slug`, `subject`),
  CONSTRAINT `fk_materials_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Mock Exams
CREATE TABLE IF NOT EXISTS `mock_exams` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `track_slug` VARCHAR(80) NOT NULL DEFAULT 'agniveer-gd',
  `title` VARCHAR(180) NOT NULL,
  `duration_minutes` INT UNSIGNED NOT NULL DEFAULT 60,
  `total_marks` INT UNSIGNED NOT NULL DEFAULT 100,
  `difficulty` ENUM('Foundation', 'Standard', 'Advanced') NOT NULL DEFAULT 'Standard',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_mock_track` (`track_slug`)
) ENGINE=InnoDB;

-- 8. Smart Question Bank
CREATE TABLE IF NOT EXISTS `questions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `exam_id` INT UNSIGNED NULL,
  `track_slug` VARCHAR(80) NOT NULL DEFAULT 'agniveer-gd',
  `subject` VARCHAR(80) NOT NULL DEFAULT 'General Knowledge',
  `question_text` TEXT NOT NULL,
  `option_a` VARCHAR(255) NOT NULL,
  `option_b` VARCHAR(255) NOT NULL,
  `option_c` VARCHAR(255) NOT NULL,
  `option_d` VARCHAR(255) NOT NULL,
  `correct_option` ENUM('A', 'B', 'C', 'D') NOT NULL,
  `marks` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_questions_exam` (`exam_id`),
  CONSTRAINT `fk_questions_exam` FOREIGN KEY (`exam_id`) REFERENCES `mock_exams` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 9. Mock Exam Results
CREATE TABLE IF NOT EXISTS `exam_results` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `exam_id` INT UNSIGNED NOT NULL,
  `score` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `total_marks` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `correct_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `wrong_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_questions` INT UNSIGNED NOT NULL DEFAULT 0,
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_results_user` (`user_id`),
  CONSTRAINT `fk_results_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_results_exam` FOREIGN KEY (`exam_id`) REFERENCES `mock_exams` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Support Tickets
CREATE TABLE IF NOT EXISTS `support_tickets` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `assigned_executive_id` INT UNSIGNED NULL,
  `subject` VARCHAR(180) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'General',
  `message` TEXT NOT NULL,
  `reply` TEXT NULL,
  `status` ENUM('open', 'in_progress', 'resolved') NOT NULL DEFAULT 'open',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_tickets_user` (`user_id`),
  CONSTRAINT `fk_tickets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tickets_exec` FOREIGN KEY (`assigned_executive_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Recruitment Applications
CREATE TABLE IF NOT EXISTS `recruitment_applications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `assigned_executive_id` INT UNSIGNED NULL,
  `category_name` VARCHAR(120) NOT NULL,
  `trade_preference` VARCHAR(120) NOT NULL DEFAULT '',
  `cycle_label` VARCHAR(60) NOT NULL DEFAULT '2026-2027',
  `document_path` VARCHAR(255) NOT NULL DEFAULT '',
  `status` ENUM('pending', 'under_review', 'corrections_needed', 'submitted', 'completed') NOT NULL DEFAULT 'pending',
  `executive_notes` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_apps_student` (`student_id`),
  INDEX `idx_apps_exec` (`assigned_executive_id`),
  CONSTRAINT `fk_apps_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_apps_exec` FOREIGN KEY (`assigned_executive_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. Call Letters (Subscription-Gated)
CREATE TABLE IF NOT EXISTS `call_letters` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `application_id` INT UNSIGNED NULL,
  `title` VARCHAR(180) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  `uploaded_by` INT UNSIGNED NULL,
  `uploaded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_call_student` (`student_id`),
  CONSTRAINT `fk_call_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_call_app` FOREIGN KEY (`application_id`) REFERENCES `recruitment_applications` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_call_uploader` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 13. Subscriptions
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `plan_name` VARCHAR(100) NOT NULL DEFAULT 'Premium Assistance Plan',
  `status` ENUM('active', 'expired', 'cancelled') NOT NULL DEFAULT 'active',
  `includes_assistance` TINYINT(1) NOT NULL DEFAULT 1,
  `starts_at` DATE NULL,
  `ends_at` DATE NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_subs_user` (`user_id`, `status`),
  CONSTRAINT `fk_subs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. Payments
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `subscription_id` INT UNSIGNED NULL,
  `amount_inr` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `reference_id` VARCHAR(120) NOT NULL UNIQUE,
  `status` ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  `paid_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_sub` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 15. Recruitment Notifications
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(180) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'General',
  `track_slug` VARCHAR(80) NOT NULL DEFAULT 'all',
  `body` TEXT NOT NULL,
  `priority` ENUM('normal', 'important') NOT NULL DEFAULT 'normal',
  `published_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 16. Media Library
CREATE TABLE IF NOT EXISTS `media` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `category` VARCHAR(60) NOT NULL DEFAULT 'general',
  `file_path` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(80) NOT NULL DEFAULT 'image/jpeg',
  `uploaded_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_media_uploader` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 17. Audit Logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `actor_user_id` INT UNSIGNED NULL,
  `actor_email` VARCHAR(160) NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `target` VARCHAR(120) NOT NULL,
  `detail` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 18. Founder Profile & Direct Questions
CREATE TABLE IF NOT EXISTS `founder_profile` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(120) NOT NULL,
  `designation` VARCHAR(140) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile` VARCHAR(20) NOT NULL,
  `country_code` VARCHAR(8) NOT NULL DEFAULT '+91',
  `photo_path` VARCHAR(255) NOT NULL DEFAULT '',
  `story_text` TEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `founder_questions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `reference_number` VARCHAR(40) NOT NULL UNIQUE,
  `student_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile` VARCHAR(24) NULL,
  `category` VARCHAR(80) NOT NULL,
  `question` TEXT NOT NULL,
  `response` TEXT NULL,
  `status` ENUM('pending', 'in_progress', 'answered', 'closed') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- Initial Seed Data (No weak hardcoded passwords in production!)
-- =====================================================================

INSERT INTO `founder_profile` (`full_name`, `designation`, `email`, `mobile`, `country_code`, `story_text`)
SELECT
  'MISHRA KARAN VICKYBHAI',
  'Founder — SANGHARSH BATTALION',
  'mishrakaran2006@gmail.com',
  '9974996684',
  '+91',
  'My name is Mishra Karan Vickybhai, founder of SANGHARSH BATTALION. I appeared for Indian Army Agniveer GD and Agniveer Tradesman, passing the written examinations and completing physical and medical stages in both categories. My name was not included in the final merit list, which inspired me to build structured preparation guidance for fellow aspirants.'
WHERE NOT EXISTS (SELECT 1 FROM `founder_profile`);

INSERT INTO `study_materials` (`track_slug`, `subject`, `chapter`, `title`, `resource_type`, `resource_url`, `description`)
SELECT 'agniveer-gd', 'General Knowledge', 'Indian History', 'Indian Defence & Army Commands Overview', 'notes', 'https://joinindianarmy.nic.in', 'Key Indian Army commands, regiments, ranks, and historical milestones for Agniveer CEE.'
WHERE NOT EXISTS (SELECT 1 FROM `study_materials`);

INSERT INTO `study_materials` (`track_slug`, `subject`, `chapter`, `title`, `resource_type`, `resource_url`, `description`)
SELECT 'agniveer-gd', 'Mathematics', 'Arithmetic', 'Percentage, Ratio & Average Formula Sheet', 'notes', '', 'Essential shortcuts and solved examples for Agniveer GD and Tradesman written exams.'
WHERE (SELECT COUNT(*) FROM `study_materials`) < 2;

INSERT INTO `mock_exams` (`track_slug`, `title`, `duration_minutes`, `total_marks`, `difficulty`)
SELECT 'agniveer-gd', 'Agniveer GD Foundation Mock 01', 30, 10, 'Foundation'
WHERE NOT EXISTS (SELECT 1 FROM `mock_exams`);

INSERT INTO `questions` (`exam_id`, `track_slug`, `subject`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`)
SELECT 1, 'agniveer-gd', 'General Knowledge', 'Where is the Indian Military Academy (IMA) located?', 'Pune', 'Dehradun', 'Khadakwasla', 'Mhow', 'B', 2.00
WHERE NOT EXISTS (SELECT 1 FROM `questions`);

INSERT INTO `questions` (`exam_id`, `track_slug`, `subject`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`)
SELECT 1, 'agniveer-gd', 'General Knowledge', 'Which river is known as the Dakshin Ganga?', 'Narmada', 'Krishna', 'Godavari', 'Kaveri', 'C', 2.00
WHERE (SELECT COUNT(*) FROM `questions`) < 2;

INSERT INTO `questions` (`exam_id`, `track_slug`, `subject`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`)
SELECT 1, 'agniveer-gd', 'General Science', 'What is the SI unit of Force?', 'Joule', 'Watt', 'Newton', 'Pascal', 'C', 2.00
WHERE (SELECT COUNT(*) FROM `questions`) < 3;

INSERT INTO `questions` (`exam_id`, `track_slug`, `subject`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`)
SELECT 1, 'agniveer-gd', 'Mathematics', 'What is 15% of 200?', '25', '30', '35', '40', 'B', 2.00
WHERE (SELECT COUNT(*) FROM `questions`) < 4;

INSERT INTO `questions` (`exam_id`, `track_slug`, `subject`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`)
SELECT 1, 'agniveer-gd', 'Reasoning', 'Complete the series: 2, 6, 12, 20, ?', '28', '30', '32', '34', 'B', 2.00
WHERE (SELECT COUNT(*) FROM `questions`) < 5;

INSERT INTO `notifications` (`title`, `category`, `track_slug`, `body`, `priority`)
SELECT 'Verify Rally & CEE Dates on Official Portal', 'Advisory', 'all', 'Always cross-check recruitment rally schedules, admit cards, and medical instructions on joinindianarmy.nic.in.', 'important'
WHERE NOT EXISTS (SELECT 1 FROM `notifications`);
