-- Migration 001: Initial Sangharsh Battalion MySQL 8+ Schema
-- Canonical full import (with safe seed data): ../sangharsh_battalion.sql
-- Run this only if applying incremental migrations manually against an existing database.

SELECT 'See database/sangharsh_battalion.sql for full 18-module schema & idempotent seed data.' AS migration_note;

-- Ensure core role enum supports student, executive, and admin
ALTER TABLE `users`
  MODIFY COLUMN `role` ENUM('student', 'executive', 'admin') NOT NULL DEFAULT 'student';
