<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$currentUser = sb_current_user();
$founder = [
    'full_name'   => SB_FOUNDER_NAME,
    'designation' => 'Founder — SANGHARSH BATTALION',
    'email'       => SB_FOUNDER_EMAIL,
    'mobile'      => '9974996684',
    'photo_path'  => '',
    'story_text'  => 'My name is Mishra Karan Vickybhai, founder of SANGHARSH BATTALION. I appeared for Indian Army Agniveer GD and Agniveer Tradesman, passing the written examinations and completing physical and medical stages in both categories. My name was not included in the final merit list, which inspired me to build structured preparation guidance for fellow aspirants.',
];
$notices = [];

try {
    $pdo = sb_db();
    $fRow = $pdo->query('SELECT full_name, designation, email, mobile, photo_path, story_text FROM founder_profile ORDER BY id ASC LIMIT 1')->fetch();
    if ($fRow) {
        $founder = array_merge($founder, $fRow);
    }
    $notices = $pdo->query('SELECT title, category, body, priority FROM notifications ORDER BY published_at DESC LIMIT 3')->fetchAll();
} catch (Throwable) {
    // Gracefully show verified static defaults when DB is not yet imported
}

$trackCards = [
    [
        'code'  => 'Track 01',
        'name'  => 'Agniveer GD',
        'meta'  => 'General Duty · Enlisted',
        'desc'  => 'Core foundation across General Knowledge, General Science, Arithmetic, and Reasoning aligned with the CEE pattern.',
        'image' => 'assets/images/track_gd_training_1798021178727.jpg',
        'alt'   => 'Agniveer General Duty physical endurance training at dawn',
    ],
    [
        'code'  => 'Track 02',
        'name'  => 'Agniveer Technical',
        'meta'  => 'Science Stream · Technical',
        'desc'  => 'Focused preparation in Physics, Chemistry, Mathematics, and electronics fundamentals for technical cadre aspirants.',
        'image' => 'assets/images/track_technical_lab_1798021165803.jpg',
        'alt'   => 'Agniveer Technical systems and electronics laboratory preparation',
    ],
    [
        'code'  => 'Track 03',
        'name'  => 'Agniveer Clerk/SKT',
        'meta'  => 'Store Keeper · Administrative',
        'desc'  => 'Structured study plan covering English comprehension, Computer Basics, GK, and office administration aptitude.',
        'image' => 'assets/images/track_clerk_study_1798021164025.jpg',
        'alt'   => 'Agniveer Clerk and Store Keeper academic study desk preparation',
    ],
    [
        'code'  => 'Track 04',
        'name'  => 'Agniveer Tradesman',
        'meta'  => 'Trade Skills · Operational',
        'desc'  => 'Essential aptitude, GK, GS, and document readiness checklists built for 8th and 10th pass Tradesman aspirants.',
        'image' => 'assets/images/track_tradesman_workshop_1798021166116.jpg',
        'alt'   => 'Agniveer Tradesman practical field workshop preparation',
    ],
    [
        'code'  => 'Track 05',
        'name'  => 'Technical Entry',
        'meta'  => 'Engineering · Officer Cadre',
        'desc'  => 'Long-term roadmap and study discipline for engineering candidates targeting officer entry pathways.',
        'image' => 'assets/images/track_technical_entry_1798294977046.jpg',
        'alt'   => 'Indian engineering officer candidates examining blueprints overlooking misty hills',
    ],
    [
        'code'  => 'Track 06',
        'name'  => 'Territorial Army',
        'meta'  => 'Reserve Force · Dual Career',
        'desc'  => 'Preparation guide for working professionals balancing civilian careers alongside Territorial Army readiness.',
        'image' => 'assets/images/track_territorial_army_1798294973643.jpg',
        'alt'   => 'Territorial Army reserve column marching along a misty Himalayan cedar road',
    ],
];

$tenQuestions = [
    'Where should I start?',
    'Which recruitment track should I choose?',
    'Why does this role exist?',
    'What is its history?',
    'What should I study?',
    'Which videos and PDFs should I use?',
    'How much have I completed?',
    'What remains?',
    'How much more should I study?',
    'What should I do tomorrow?',
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sangharsh Battalion — Indian Army Recruitment Preparation</title>
  <meta name="description" content="Structured Indian Army Agniveer preparation platform for study resources, mock exams, physical readiness tracking, and recruitment guidance." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Oswald:wght@500;600;700&family=Roboto+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/css/style.css" />
</head>
<body>
  <!-- Fixed Header -->
  <header class="sb-header">
    <div class="sb-container sb-nav-inner">
      <a href="index.php" class="sb-eyebrow-row">
        <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="sb-brand-text">Sangharsh Battalion</span>
      </a>
      <nav class="sb-nav" aria-label="Primary navigation">
        <a href="#tracks" class="sb-nav-link">Tracks</a>
        <a href="#legacy" class="sb-nav-link">Legacy</a>
        <a href="#roles" class="sb-nav-link">Portals</a>
        <a href="#advisories" class="sb-nav-link">Advisories</a>
        <a href="#founder" class="sb-nav-link">Founder</a>
        <a href="#ask" class="sb-nav-link">Ask Karan</a>
      </nav>
      <div class="sb-nav-actions">
        <?php if ($currentUser): ?>
          <a href="<?= sb_e(sb_role_api_redirect((string)$currentUser['role'])) ?>" class="sb-btn sb-btn-gold sb-btn-sm">My Dashboard</a>
          <a href="logout.php" class="sb-btn sb-btn-outline sb-btn-sm">Sign Out</a>
        <?php else: ?>
          <a href="login.php" class="sb-btn sb-btn-outline sb-btn-sm">Sign In</a>
          <a href="register.php" class="sb-btn sb-btn-gold sb-btn-sm">Join Free</a>
        <?php endif; ?>
        <button type="button" class="sb-mobile-toggle" id="sbMobileToggle" aria-label="Open menu" aria-expanded="false">
          <i data-lucide="menu" aria-hidden="true"></i>
        </button>
      </div>
    </div>
    <div class="sb-mobile-drawer" id="sbMobileDrawer" hidden>
      <a href="#tracks">Tracks</a>
      <a href="#legacy">Legacy</a>
      <a href="#roles">Role Portals</a>
      <a href="#advisories">Advisories</a>
      <a href="#founder">Founder</a>
      <a href="#ask">Ask Karan</a>
      <?php if ($currentUser): ?>
        <a href="<?= sb_e(sb_role_api_redirect((string)$currentUser['role'])) ?>" class="sb-drawer-cta">Open My Dashboard</a>
        <a href="logout.php">Sign Out</a>
      <?php else: ?>
        <a href="login.php">Sign In</a>
        <a href="register.php" class="sb-drawer-cta">Create Student Account</a>
      <?php endif; ?>
    </div>
  </header>

  <main class="sb-main">
    <!-- Hero Section using Real Original Call of Duty Image + Three.js Backdrop -->
    <section class="sb-hero sb-hero-photo">
      <img class="sb-hero-bg-img" src="assets/images/hero_call_of_duty_1798294974485.jpg" alt="" aria-hidden="true" />
      <div class="sb-hero-scrim" aria-hidden="true"></div>
      <div id="sbThreeHero" class="sb-three-layer" aria-hidden="true"></div>
      <div class="sb-container">
        <div class="sb-hero-grid">
          <div class="sb-hero-rail">
            <div class="sb-eyebrow-row">
              <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
              <span class="sb-mono sb-eyebrow">Indian Army Agniveer Preparation</span>
            </div>
            <h1 class="sb-hero-title">
              Prepare with <br />
              <span class="sb-gold-text">Discipline &amp;</span><br />
              Purpose
            </h1>
            <span class="sb-gold-rule" aria-hidden="true"></span>
            <p class="sb-hero-copy">
              Structured written exam preparation, mock tests, physical fitness tracking, and guided recruitment assistance built for Indian Army aspirants across GD, Technical, Clerk/SKT, Tradesman, Officer Technical Entry, and Territorial Army tracks.
            </p>
            <div class="sb-hero-actions">
              <?php if ($currentUser): ?>
                <a href="<?= sb_e(sb_role_api_redirect((string)$currentUser['role'])) ?>" class="sb-btn sb-btn-gold">
                  <i data-lucide="layout-dashboard" aria-hidden="true"></i>
                  <span>Open <?= sb_e(ucfirst((string)$currentUser['role'])) ?> Dashboard</span>
                </a>
              <?php else: ?>
                <a href="register.php" class="sb-btn sb-btn-gold">
                  <i data-lucide="shield-check" aria-hidden="true"></i>
                  <span>Start Free Student Portal</span>
                </a>
                <a href="login.php" class="sb-btn sb-btn-outline">
                  <i data-lucide="log-in" aria-hidden="true"></i>
                  <span>Member / Staff Sign In</span>
                </a>
              <?php endif; ?>
            </div>
            <div class="sb-hero-links">
              <a href="#tracks">01 / Recruitment Tracks</a>
              <a href="#roles">02 / 3-Role Portals</a>
              <a href="#founder">03 / Founder Story</a>
            </div>
          </div>
          <aside class="sb-ethos-column" aria-label="Core Preparation Ethos">
            <p class="sb-ethos-heading">Call of Duty Ethos</p>
            <ul class="sb-ethos-list">
              <li><span>01</span> Discipline</li>
              <li><span>02</span> Consistency</li>
              <li><span>03</span> Written Rigor</li>
              <li><span>04</span> Ground Fitness</li>
              <li><span>05</span> Nation First</li>
            </ul>
          </aside>
        </div>
      </div>
    </section>

    <!-- All 6 Recruitment Tracks with Real Original Images -->
    <section id="tracks" class="sb-section">
      <div class="sb-container">
        <div class="sb-section-head">
          <div>
            <p class="sb-mono sb-card-code">Indian Army Pathways</p>
            <h2>Focused Preparation Tracks</h2>
          </div>
          <a href="register.php" class="sb-btn sb-btn-dark sb-btn-sm">Enroll as Student</a>
        </div>
        <div class="sb-grid-3">
          <?php foreach ($trackCards as $track): ?>
            <article class="sb-card sb-track-card group">
              <div class="sb-track-img-wrap">
                <img src="<?= sb_e($track['image']) ?>" alt="<?= sb_e($track['alt']) ?>" class="sb-track-img" loading="lazy" />
              </div>
              <div class="sb-track-body">
                <span class="sb-card-code"><?= sb_e($track['code']) ?> &middot; <?= sb_e($track['meta']) ?></span>
                <h3><?= sb_e($track['name']) ?></h3>
                <p><?= sb_e($track['desc']) ?></p>
              </div>
            </article>
          <?php endforeach; ?>
        </div>
      </div>
    </section>

    <!-- Legacy & Ten Questions Framework -->
    <section id="legacy" class="sb-section sb-section-paper">
      <div class="sb-container">
        <div class="sb-grid-2" style="align-items:center;gap:2.75rem;">
          <div>
            <p class="sb-mono sb-card-code">Ten Questions Every Aspirant Faces</p>
            <h2 style="font-family:var(--font-display);font-size:clamp(1.8rem,3vw,2.6rem);margin:0.35rem 0 1rem;">Clarity Before Daily Effort</h2>
            <ol class="sb-ten-list">
              <?php foreach ($tenQuestions as $i => $q): ?>
                <li><span class="sb-mono"><?= str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT) ?></span><?= sb_e($q) ?></li>
              <?php endforeach; ?>
            </ol>
          </div>
          <div>
            <div class="sb-legacy-frame">
              <img src="assets/images/history_legacy_archive_1798021164632.jpg" alt="Indian Army heritage and disciplined preparation archive" loading="lazy" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 Independent Role Portals -->
    <section id="roles" class="sb-section sb-section-dark">
      <div class="sb-container">
        <div class="sb-section-head">
          <div>
            <p class="sb-mono sb-card-code">Server-Side Role Authorization</p>
            <h2>Three Independent Portals</h2>
          </div>
          <a href="login.php" class="sb-btn sb-btn-gold sb-btn-sm">Open Role Sign In</a>
        </div>
        <div class="sb-role-grid">
          <article class="sb-card-dark sb-role-card">
            <div>
              <div class="sb-role-head">
                <span class="sb-role-icon-box"><i data-lucide="graduation-cap" aria-hidden="true"></i></span>
                <span class="sb-role-tag">Student</span>
              </div>
              <h3>Student Dashboard</h3>
              <p>Default role for all new registrations with full self-preparation workspace.</p>
              <ul class="sb-role-perms">
                <li><i data-lucide="check" aria-hidden="true"></i> Learning Centre &amp; Study Materials</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Mock Exams &amp; Smart Question Bank</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Study Planner, Fitness &amp; Progress Chart</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Support Tickets &amp; Premium Call Letters</li>
              </ul>
            </div>
            <div class="sb-role-foot">
              <a href="register.php" class="sb-btn sb-btn-gold sb-btn-sm">Register as Student</a>
            </div>
          </article>

          <article class="sb-card-dark sb-role-card is-executive">
            <div>
              <div class="sb-role-head">
                <span class="sb-role-icon-box"><i data-lucide="briefcase" aria-hidden="true"></i></span>
                <span class="sb-role-tag">Executive</span>
              </div>
              <h3>Executive Officer Desk</h3>
              <p>Dedicated workspace strictly scoped to students assigned to that officer.</p>
              <ul class="sb-role-perms">
                <li><i data-lucide="check" aria-hidden="true"></i> Assigned Students Directory Only</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Recruitment Application Status Review</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Document Verification &amp; Officer Notes</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Assigned Student Support Requests</li>
              </ul>
            </div>
            <div class="sb-role-foot">
              <a href="login.php" class="sb-btn sb-btn-outline sb-btn-sm">Executive Sign In</a>
            </div>
          </article>

          <article class="sb-card-dark sb-role-card is-admin">
            <div>
              <div class="sb-role-head">
                <span class="sb-role-icon-box"><i data-lucide="shield" aria-hidden="true"></i></span>
                <span class="sb-role-tag">Admin</span>
              </div>
              <h3>Admin Command Console</h3>
              <p>Complete system control secured by live MySQL role verification on every request.</p>
              <ul class="sb-role-perms">
                <li><i data-lucide="check" aria-hidden="true"></i> Users, Students &amp; Executive Assignments</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Founder DP, Profile &amp; Questions</li>
                <li><i data-lucide="check" aria-hidden="true"></i> LMS, Mock Exams, Media &amp; Advisories</li>
                <li><i data-lucide="check" aria-hidden="true"></i> Call Letters, Subscriptions &amp; Audit Logs</li>
              </ul>
            </div>
            <div class="sb-role-foot">
              <a href="login.php" class="sb-btn sb-btn-outline sb-btn-sm">Admin Sign In</a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Recruitment Advisories -->
    <section id="advisories" class="sb-section">
      <div class="sb-container">
        <div class="sb-section-head">
          <div>
            <p class="sb-mono sb-card-code">Official Guidance Notes</p>
            <h2>Latest Advisories</h2>
          </div>
        </div>
        <div class="sb-grid-3" id="sbPublicNotices">
          <?php if ($notices): foreach ($notices as $n): ?>
            <article class="sb-card">
              <span class="sb-card-code"><?= sb_e($n['category']) ?><?= $n['priority'] === 'important' ? ' · IMPORTANT' : '' ?></span>
              <h3><?= sb_e($n['title']) ?></h3>
              <p><?= sb_e($n['body']) ?></p>
            </article>
          <?php endforeach; else: ?>
            <article class="sb-card">
              <span class="sb-card-code">Advisory</span>
              <h3>Verify Rally &amp; CEE Dates on Official Portal</h3>
              <p>Always cross-check recruitment rally schedules, admit cards, and medical instructions on joinindianarmy.nic.in.</p>
            </article>
            <article class="sb-card">
              <span class="sb-card-code">Documents</span>
              <h3>Prepare Originals Before Rally Reporting</h3>
              <p>Keep domicile, caste, education marksheets, affidavit, and recent photographs neatly organized in a waterproof folder.</p>
            </article>
            <article class="sb-card">
              <span class="sb-card-code">Fitness</span>
              <h3>Build 1600m Endurance Gradually</h3>
              <p>Log weekly running timings, pull-ups, and recovery days inside your Student Progress Tracker.</p>
            </article>
          <?php endif; ?>
        </div>
      </div>
    </section>

    <!-- Founder Story -->
    <section id="founder" class="sb-section sb-section-dark">
      <div class="sb-container">
        <div class="sb-grid-2" style="align-items:center;">
          <div style="display:flex;justify-content:center;">
            <div class="sb-founder-frame">
              <?php if (!empty($founder['photo_path'])): ?>
                <img id="sbPublicFounderPhoto" src="<?= sb_e($founder['photo_path']) ?>" alt="Mishra Karan Vickybhai — Founder of Sangharsh Battalion" />
                <div id="sbPublicFounderFallback" class="sb-founder-fallback" hidden>
                  <strong>MK</strong>
                  <span class="sb-mono" style="font-size:0.7rem;letter-spacing:0.14em;">FOUNDER PORTRAIT</span>
                </div>
              <?php else: ?>
                <img id="sbPublicFounderPhoto" src="" alt="Mishra Karan Vickybhai — Founder of Sangharsh Battalion" hidden />
                <div id="sbPublicFounderFallback" class="sb-founder-fallback">
                  <strong>MK</strong>
                  <span class="sb-mono" style="font-size:0.7rem;letter-spacing:0.14em;">FOUNDER PORTRAIT</span>
                </div>
              <?php endif; ?>
            </div>
          </div>
          <div>
            <p class="sb-mono sb-card-code"><?= sb_e($founder['designation']) ?></p>
            <h2 id="sbPublicFounderName" style="font-family:var(--font-display);font-size:clamp(2rem,3.5vw,3rem);margin:0.4rem 0 0;"><?= sb_e($founder['full_name']) ?></h2>
            <p id="sbPublicFounderStory" style="color:#d6d3c9;margin-top:1rem;"><?= sb_e($founder['story_text']) ?></p>
            <ul class="sb-stage-list">
              <li><span>Agniveer GD &amp; Tradesman — Written Exam</span><span class="sb-stage-ok">PASSED</span></li>
              <li><span>Physical / Ground Test</span><span class="sb-stage-ok">COMPLETED</span></li>
              <li><span>Medical Examination</span><span class="sb-stage-ok">COMPLETED</span></li>
              <li><span>Final Merit List</span><span class="sb-stage-muted">NAME NOT INCLUDED</span></li>
            </ul>
            <p class="sb-mono" style="font-size:0.75rem;color:#d6c7a5;margin-top:1.25rem;">
              Email: <?= sb_e($founder['email']) ?> &middot; Mobile: +91 <?= sb_e($founder['mobile']) ?> &middot; Hours: <?= sb_e(SB_HOURS) ?>
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Ask Karan Public Form -->
    <section id="ask" class="sb-section">
      <div class="sb-container">
        <div class="sb-section-head">
          <div>
            <p class="sb-mono sb-card-code">Direct Aspirant Desk</p>
            <h2>Ask a Question</h2>
          </div>
        </div>
        <div class="sb-panel" style="max-width:760px;">
          <div id="sbAskNotice" class="sb-notice" hidden></div>
          <form id="sbAskFounderForm">
            <div class="sb-form-grid">
              <div class="sb-field">
                <label for="askName">Full Name</label>
                <input id="askName" name="student_name" type="text" required placeholder="Your full name" />
              </div>
              <div class="sb-field">
                <label for="askEmail">Email Address</label>
                <input id="askEmail" name="email" type="email" required placeholder="you@example.com" />
              </div>
              <div class="sb-field">
                <label for="askMobile">Mobile (Optional)</label>
                <input id="askMobile" name="mobile" type="tel" placeholder="+91 XXXXX XXXXX" />
              </div>
              <div class="sb-field">
                <label for="askCategory">Category</label>
                <select id="askCategory" name="category">
                  <option value="Written Preparation">Written Preparation</option>
                  <option value="Physical & Ground">Physical &amp; Ground</option>
                  <option value="Documents & Form">Documents &amp; Form</option>
                  <option value="General Guidance">General Guidance</option>
                </select>
              </div>
            </div>
            <div class="sb-field" style="margin-top:1rem;">
              <label for="askQuestion">Your Question</label>
              <textarea id="askQuestion" name="question" rows="4" required placeholder="Describe your preparation or recruitment doubt clearly…"></textarea>
            </div>
            <div style="margin-top:1.25rem;">
              <button type="submit" class="sb-btn sb-btn-dark">
                <i data-lucide="send" aria-hidden="true"></i>
                <span>Submit Question</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer class="sb-footer">
    <div class="sb-container">
      <div class="sb-footer-grid">
        <div>
          <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
          <h3 class="sb-footer-title">SANGHARSH BATTALION</h3>
          <p class="sb-footer-copy">Independent Indian Army Agniveer preparation &amp; aspirant guidance platform founded by Mishra Karan Vickybhai.</p>
        </div>
        <div>
          <h4 class="sb-mono sb-footer-heading">Portals</h4>
          <ul class="sb-footer-links">
            <li><a href="register.php">Student Registration</a></li>
            <li><a href="login.php">Student / Executive / Admin Sign In</a></li>
            <li><a href="#tracks">Preparation Tracks</a></li>
            <li><a href="#advisories">Advisories</a></li>
          </ul>
        </div>
        <div>
          <h4 class="sb-mono sb-footer-heading">Contact</h4>
          <ul class="sb-footer-contact">
            <li><i data-lucide="mail" aria-hidden="true"></i><a href="mailto:mishrakaran2006@gmail.com">mishrakaran2006@gmail.com</a></li>
            <li><i data-lucide="phone" aria-hidden="true"></i><a href="tel:+919974996684">+91 99749 96684</a></li>
            <li><i data-lucide="clock" aria-hidden="true"></i><span>Mon - Sat</span></li>
          </ul>
        </div>
      </div>
      <div class="sb-footer-bottom sb-mono">
        <span>&copy; 2026 SANGHARSH BATTALION</span>
        <a href="login.php" class="sb-footer-admin">Staff Portal</a>
      </div>
    </div>
  </footer>

  <script src="https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js" defer></script>
  <script src="https://unpkg.com/three@0.170.0/build/three.min.js" defer></script>
  <script src="assets/js/three-scenes.js" defer></script>
  <script src="assets/js/main.js" defer></script>
</body>
</html>
