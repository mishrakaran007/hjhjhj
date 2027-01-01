# SANGHARSH BATTALION — Standalone PHP / MySQL Edition

Independent, production-organized **HTML5 + CSS3 + Vanilla JavaScript + Three.js + PHP 8+ (PDO) + MySQL** export of the **Sangharsh Battalion** Indian Army recruitment preparation & role-based student management platform.

No React, Node.js, Laravel, or TypeScript is required inside this folder.

---

## Folder Structure

```text
sangharsh-battalion-php/
├── index.php                     # Public landing page (real hero & 6 track images, Three.js, Founder, Ask Karan)
├── login.php                     # Unified Fetch-based login (auto-redirects by role)
├── register.php                  # Student registration (always creates 'student' role server-side)
├── logout.php                    # Server-side session logout handler
├── index.html / login.html / register.html  # Redirect shims to .php entry points
├── assets/
│   ├── css/
│   │   ├── style.css             # Original military-editorial design system & track card styles
│   │   ├── dashboard.css         # Dedicated Student / Executive / Admin dashboard styles
│   │   └── responsive.css        # Desktop, tablet & mobile drawer breakpoints
│   ├── js/
│   │   ├── main.js               # Public site nav, advisories & Ask Karan AJAX form
│   │   ├── auth.js               # Fetch login/registration handlers & session check
│   │   ├── dashboard.js          # Sidebar drawer, CSRF Fetch wrapper, logout & Chart.js helper
│   │   └── three-scenes.js       # Optional Three.js wireframe tactical backdrop
│   ├── images/                   # All 9 original project images copied from src/assets/images/
│   ├── icons/
│   └── models/
├── config/
│   └── database.php              # PDO MySQL connection (env-configurable, XAMPP defaults)
├── includes/
│   ├── functions.php             # Session timeout, security headers, CSRF, JSON helpers, uploads, audit
│   ├── auth-check.php            # Server-side live MySQL session & role verification
│   ├── role-check.php            # Dedicated role authorization & assignment ownership helpers
│   ├── header.php                # Shared dashboard chrome, tactical emblem & role-specific sidebar
│   └── footer.php                # Shared scripts (Lucide, Chart.js, dashboard.js)
├── student/                      # Independent Student Portal (role: student)
│   ├── _nav.php
│   ├── dashboard.php
│   ├── profile.php
│   ├── learning.php
│   ├── mock-exams.php
│   ├── progress.php
│   ├── support.php
│   └── call-letters.php          # Subscription-gated premium assistance & call letter vault
├── executive/                    # Independent Executive Officer Desk (role: executive)
│   ├── _nav.php
│   ├── dashboard.php
│   ├── assigned-students.php     # Scoped strictly to assigned students
│   ├── applications.php          # Review applications, documents & support tickets
│   └── student-details.php
├── admin/                        # Independent Admin Command Console (role: admin)
│   ├── _nav.php
│   ├── dashboard.php
│   ├── users.php                 # Change roles, suspend/activate, assign executives
│   ├── students.php
│   ├── executives.php
│   ├── founder.php               # Founder DP upload, profile edit & Ask Karan inbox
│   ├── lms.php                   # Study materials & advisories
│   ├── mock-exams.php            # Mock exams & MCQ question bank
│   ├── call-letters.php          # Upload call letters & grant/cancel subscriptions
│   ├── media.php                 # Media uploads & library
│   └── audit-logs.php            # Latest 150 audit entries
├── api/
│   ├── public/                   # Public read + Ask Karan submission
│   ├── auth/                     # login, register, logout, session
│   ├── student/                  # Student-only JSON endpoints
│   ├── executive/                # Executive-only scoped JSON endpoints
│   └── admin/                    # Admin-only JSON endpoints
├── database/
│   ├── sangharsh_battalion.sql   # Complete 18-module MySQL 8+ schema & safe seed data
│   └── migrations/
│       └── 001_initial_schema.sql
└── uploads/
    ├── .htaccess                 # Disables directory listing & script execution
    ├── documents/
    ├── profiles/
    └── resources/
```

---

## Local Setup (XAMPP / WAMP / Laragon)

1. Copy the entire `sangharsh-battalion-php/` folder into your web root:
   - XAMPP: `C:\xampp\htdocs\sangharsh-battalion-php\`
2. Start **Apache** and **MySQL** in the XAMPP Control Panel.
3. Open **phpMyAdmin** (`http://localhost/phpmyadmin`), go to **Import**, and import:
   - `database/sangharsh_battalion.sql`
4. Verify database settings in `config/database.php` (defaults: host `127.0.0.1`, port `3306`, db `sangharsh_battalion`, user `root`, password `""`). You can also override these with environment variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`.
5. Open `http://localhost/sangharsh-battalion-php/index.php` in your browser.

---

## Creating Admin & Executive Accounts (No Hardcoded Passwords)

For security, no weak default password is included in the SQL file:

1. Register your own account via `register.html` (it starts as `student` with a strong `password_hash()`).
2. Open **phpMyAdmin → `sangharsh_battalion` → SQL** and promote your account:
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
3. Sign out and sign back in via `login.html` — you will be routed straight to `admin/dashboard.php`.
4. From **Admin → Users & Roles**, you can promote any registered user to `executive`, assign students to executives, activate premium subscriptions, upload call letters, and update the Founder DP.

---

## Role-Based Security Model

- Every protected PHP page calls `sb_require_page_role(['student' | 'executive' | 'admin'])`.
- Every protected API endpoint calls `sb_require_api_role([...])` and re-queries the user's live `role` and `status` from MySQL on each request.
- Authenticated POST endpoints verify CSRF tokens via the `X-CSRF-Token` header.
- All database access uses PHP PDO prepared statements (`PDO::ATTR_EMULATE_PREPARES => false`).
- Session cookies use `HttpOnly`, `SameSite=Lax`, session ID regeneration on login/register, and a 60-minute inactivity timeout.
- File uploads check both max size and actual server-side MIME type via `finfo`, and `uploads/.htaccess` blocks script execution.
- Executives can **only** view and update students, applications, and tickets assigned to their own `executive_id`.

---

## Pushing This Folder to GitHub

To push this project to `https://github.com/mishrakaran007/kunj-sir-collabration-new` from your local VS Code terminal:

```bash
cd path/to/sangharsh-battalion-php
git init
git branch -M main
git add .
git commit -m "Organize Sangharsh Battalion PHP/MySQL 3-role platform"
git remote add origin https://github.com/mishrakaran007/kunj-sir-collabration-new.git
git push -u origin main
```

If the remote repository already has commits, pull first with `git pull origin main --allow-unrelated-histories` before pushing.
