import { jsPDF } from 'jspdf';
import type { ProgressReport } from '../types.ts';

export function downloadProgressReportPdf(report: ProgressReport, period: 'daily' | 'weekly' | 'monthly') {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;

  // Branded Header
  doc.setFillColor(26, 35, 22);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFillColor(196, 155, 67);
  doc.rect(0, 86, pageWidth, 3.5, 'F');

  doc.setTextColor(222, 192, 117);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`SANGHARSH BATTALION  ·  ${period.toUpperCase()} PROGRESS REPORT`, margin, 34);

  doc.setTextColor(250, 248, 242);
  doc.setFontSize(19);
  doc.text(`Preparation Report: ${report.student.fullName}`, margin, 60);

  let y = 118;
  doc.setTextColor(70, 72, 62);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Track: ${report.student.selectedTrackSlug.toUpperCase()}  |  Period Reference: ${report.date}  |  Level: ${report.student.preparationLevel}`,
    margin,
    y
  );
  y += 22;

  const sectionTitle = (text: string) => {
    if (y > 720) {
      doc.addPage();
      y = 54;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(42, 59, 36);
    doc.text(text, margin, y);
    y += 6;
    doc.setDrawColor(214, 208, 194);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(32, 34, 28);
  };

  const addLine = (text: string) => {
    const lines = doc.splitTextToSize(text, maxWidth);
    if (y + lines.length * 14 > 780) {
      doc.addPage();
      y = 54;
    }
    doc.text(lines, margin, y);
    y += lines.length * 14 + 4;
  };

  if (period === 'daily') {
    sectionTitle('Daily Performance Summary');
    addLine(`Planned Study Target: ${(report.dailySummary.plannedMinutes / 60).toFixed(1)} hrs (${report.dailySummary.plannedMinutes} min)`);
    addLine(`Actual Study Logged: ${(report.dailySummary.actualMinutes / 60).toFixed(1)} hrs (${report.dailySummary.actualMinutes} min)`);
    addLine(`Remaining Today: ${(report.dailySummary.remainingMinutes / 60).toFixed(1)} hrs`);
    addLine(`Chapters Completed Today: ${report.dailySummary.lessonsCompletedCount}  |  PDFs Explored: ${report.dailySummary.pdfsExploredCount}  |  Videos Completed: ${report.dailySummary.videosWatchedCount}`);
    addLine(`Fitness Today: ${report.dailySummary.runKmToday} km run, ${report.dailySummary.pushupsToday} push-ups`);
  } else if (period === 'weekly') {
    sectionTitle('Weekly Performance Summary (Last 7 Days)');
    addLine(`Total Weekly Study: ${(report.weekly.totalMinutes / 60).toFixed(1)} hrs`);
    addLine(`Daily Average: ${(report.weekly.avgDailyMinutes / 60).toFixed(1)} hrs / day`);
    if (report.weekly.bestDay) {
      addLine(`Best Day: ${report.weekly.bestDay.label} (${(report.weekly.bestDay.actualMinutes / 60).toFixed(1)} hrs)`);
    }
    if (report.weekly.weakestDay) {
      addLine(`Lowest Study Day: ${report.weekly.weakestDay.label} (${(report.weekly.weakestDay.actualMinutes / 60).toFixed(1)} hrs)`);
    }
    addLine(`Revision Logged This Week: ${(report.weekly.revisionMinutesLogged / 60).toFixed(1)} hrs`);
  } else {
    sectionTitle('Monthly Performance Summary (Last 30 Days)');
    addLine(`Total Monthly Study: ${(report.monthly.totalMinutes / 60).toFixed(1)} hrs`);
    addLine(`Previous 30 Days: ${(report.monthly.prevMonthMinutes / 60).toFixed(1)} hrs (Delta: ${report.monthly.deltaMinutes >= 0 ? '+' : ''}${(report.monthly.deltaMinutes / 60).toFixed(1)} hrs)`);
    addLine(`Active Study Days: ${report.monthly.activeStudyDays} / 30`);
    addLine(`Total Running Logged: ${report.monthly.totalRunKm} km`);
  }

  y += 10;
  sectionTitle('Subject-Wise Syllabus Progress');
  for (const s of report.subjectBreakdown) {
    addLine(
      `${s.subjectName}: ${s.completedChapters}/${s.totalChapters} chapters (${s.completionPercent}%)  ·  Month: ${(s.actualMinutesMonth / 60).toFixed(1)} hrs${s.avgScorePercent !== null ? `  ·  Avg Score: ${s.avgScorePercent}%` : ''}${s.isWeak ? '  [Focus Recommended]' : ''}`
    );
  }

  y += 10;
  sectionTitle('Remaining Workload & Realistic Effort');
  addLine(`Total Syllabus Completion: ${report.workload.syllabusCompletionPercent}% (${report.workload.completedChapters} of ${report.workload.totalChapters} chapters complete)`);
  addLine(`Remaining Estimated Study Effort: ${report.workload.remainingHours} hrs`);
  if (report.workload.daysUntilExam !== null) {
    addLine(`Days Remaining Until Target Exam: ${report.workload.daysUntilExam} days`);
  }
  addLine(`Recommended Daily Study Pace: ${report.workload.recommendedDailyHours} hrs / day`);

  y += 10;
  sectionTitle("Tomorrow's Suggested Plan");
  if (report.tomorrowPlan.length === 0) {
    addLine('No pending items identified — continue steady syllabus progression.');
  } else {
    for (const p of report.tomorrowPlan) {
      addLine(`• ${p.title} (${p.plannedMinutes} min) — ${p.reason}`);
    }
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(125, 127, 117);
    doc.text(
      `Generated strictly from your personal Sangharsh Battalion records. No selection probability claims are made.  Page ${i} of ${pageCount}`,
      margin,
      812
    );
  }

  doc.save(`sangharsh-battalion-${period}-report-${report.date}.pdf`);
}
