import { useEffect, useState } from 'react';
import { DashboardSkeleton } from './LoadingSystem.tsx';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  Download,
  Dumbbell,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { ProgressReport, SubjectItem } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { downloadProgressReportPdf } from '../lib/client-pdf-report.ts';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler);

interface ProgressReportViewProps {
  subjects: SubjectItem[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onDataChanged: () => void;
}

export function ProgressReportView({ subjects, isSignedIn, onSignIn, onDataChanged }: ProgressReportViewProps) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<ProgressReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Forms
  const [studySubject, setStudySubject] = useState('mathematics');
  const [studyChapter, setStudyChapter] = useState('');
  const [studyMins, setStudyMins] = useState(60);
  const [studyType, setStudyType] = useState<'study' | 'revision' | 'mock_test'>('study');
  const [mockScore, setMockScore] = useState('');

  const [runKm, setRunKm] = useState(3.2);
  const [runTime, setRunTime] = useState(16);
  const [pushups, setPushups] = useState(30);
  const [pullups, setPullups] = useState(8);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('mathematics');
  const [newTaskMins, setNewTaskMins] = useState(60);

  async function loadReport() {
    if (!isSignedIn) return;
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(`/api/progress/report?date=${encodeURIComponent(selectedDate)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load progress report.');
      setReport(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load report.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReport();
  }, [isSignedIn, selectedDate]);

  async function handleAddStudyLog(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await authFetch('/api/progress/study-logs', {
        method: 'POST',
        body: JSON.stringify({
          logDate: selectedDate,
          subjectSlug: studySubject,
          chapterTitle: studyChapter.trim(),
          minutesStudied: Number(studyMins),
          activityType: studyType,
          mockScorePercent: studyType === 'mock_test' && mockScore !== '' ? Number(mockScore) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log study session.');
      setStudyChapter('');
      setMockScore('');
      setNotice('Study session saved and report recalculated.');
      await loadReport();
      onDataChanged();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Error saving study log.');
    }
  }

  async function handleAddFitnessLog(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await authFetch('/api/progress/fitness-logs', {
        method: 'POST',
        body: JSON.stringify({
          logDate: selectedDate,
          runDistanceKm: Number(runKm),
          runTimeMinutes: Number(runTime),
          pushups: Number(pushups),
          pullups: Number(pullups),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log fitness session.');
      setNotice('Fitness session saved and report updated.');
      await loadReport();
      onDataChanged();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Error saving fitness log.');
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await authFetch('/api/progress/tasks', {
      method: 'POST',
      body: JSON.stringify({
        taskDate: selectedDate,
        subjectSlug: newTaskSubject,
        title: newTaskTitle.trim(),
        plannedMinutes: Number(newTaskMins),
      }),
    });
    if (res.ok) {
      setNewTaskTitle('');
      await loadReport();
    }
  }

  async function handleToggleTask(id: number, currentStatus: string) {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    const res = await authFetch(`/api/progress/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadReport();
  }

  async function handleDeleteTask(id: number) {
    const res = await authFetch(`/api/progress/tasks/${id}`, { method: 'DELETE' });
    if (res.ok) await loadReport();
  }

  async function handleAdoptTomorrow(item: { subjectSlug: string; title: string; plannedMinutes: number }) {
    if (!report) return;
    const res = await authFetch('/api/progress/tasks', {
      method: 'POST',
      body: JSON.stringify({
        taskDate: report.tomorrowDate,
        subjectSlug: item.subjectSlug,
        title: item.title,
        plannedMinutes: item.plannedMinutes,
        isSuggested: true,
      }),
    });
    if (res.ok) {
      setNotice(`Added "${item.title}" to tomorrow's plan (${report.tomorrowDate}).`);
    }
  }

  async function handleUpdateChapter(chapterId: number, status: string) {
    const res = await authFetch(`/api/progress/chapters/${chapterId}`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadReport();
      onDataChanged();
    }
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Personal Preparation Analytics</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-[#1A1C16]">MY DAILY PROGRESS REPORT</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#54574D]">
          Sign in to track your real study hours, running sessions, syllabus chapters, weekly and monthly charts, remaining workload, and downloadable branded PDF reports.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 bg-[#2A3B24] px-6 py-3 text-sm font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Header & controls */}
      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-[#DDD8CB] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-mono tracking-wider text-[#6B6D61]">
            Computed From Your Recorded Activity
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#1A1C16] md:text-4xl">
            MY DAILY PROGRESS REPORT
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1C16]"
          />
          <div className="flex bg-[#EAE6DC] p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  period === p ? 'bg-[#FFFFFF] text-[#1A1C16] shadow-sm' : 'text-[#5C5E53]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          {report && (
            <button
              type="button"
              onClick={() => downloadProgressReportPdf(report, period)}
              className="inline-flex items-center gap-1.5 bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0"
            >
              <Download className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Export {period.charAt(0).toUpperCase() + period.slice(1)} PDF
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="mb-6 border border-[#A63A3A] bg-[#FBF2F2] px-4 py-3 text-sm text-[#7A2323]">{error}</div>
      )}
      {notice && (
        <div className="mb-6 border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-3 text-sm text-[#2A3B24]">{notice}</div>
      )}

      {loading && !report && (
        <DashboardSkeleton kpiCount={5} label="Calculating your personal analytics..." />
      )}

      {report && (
        <div className="space-y-10">
          {/* A. Top KPI Strip — Strictly from actual student records */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <p className="text-xs text-[#6B6D61]">Study Today vs Target</p>
              <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1A1C16]">
                {(report.dailySummary.actualMinutes / 60).toFixed(1)}
                <span className="text-sm text-[#6B6D61]"> / {(report.dailySummary.plannedMinutes / 60).toFixed(1)} hrs</span>
              </p>
              <p className="mt-1 text-xs text-[#54574D]">
                {(report.dailySummary.remainingMinutes / 60).toFixed(1)} hrs remaining today
              </p>
            </div>
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <p className="text-xs text-[#6B6D61]">Syllabus Completion</p>
              <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1A1C16]">
                {report.workload.syllabusCompletionPercent}%
              </p>
              <p className="mt-1 text-xs text-[#54574D]">
                {report.workload.completedChapters} of {report.workload.totalChapters} chapters
              </p>
            </div>
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <p className="text-xs text-[#6B6D61]">Remaining Workload</p>
              <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1A1C16]">
                {report.workload.remainingHours} hrs
              </p>
              <p className="mt-1 text-xs text-[#54574D]">
                Pace: {report.workload.recommendedDailyHours} hrs/day
              </p>
            </div>
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <p className="text-xs text-[#6B6D61]">Resources Today</p>
              <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1A1C16]">
                {report.dailySummary.pdfsExploredCount + report.dailySummary.videosWatchedCount}
              </p>
              <p className="mt-1 text-xs text-[#54574D]">
                {report.dailySummary.pdfsExploredCount} PDFs · {report.dailySummary.videosWatchedCount} videos
              </p>
            </div>
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <p className="text-xs text-[#6B6D61]">Fitness Today</p>
              <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1A1C16]">
                {report.dailySummary.runKmToday} km
              </p>
              <p className="mt-1 text-xs text-[#54574D]">
                {report.dailySummary.pushupsToday} push-ups logged
              </p>
            </div>
          </div>

          {/* Charts Section (Chart.js) */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                  <TrendingUp className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  {period === 'monthly' ? '30-Day Study Trend (Hours)' : 'Planned vs Actual Study (Last 7 Days)'}
                </h2>
                <span className="font-mono text-xs text-[#6B6D61]">
                  {period === 'monthly'
                    ? `${(report.monthly.totalMinutes / 60).toFixed(1)} hrs total`
                    : `${(report.weekly.totalMinutes / 60).toFixed(1)} hrs week`}
                </span>
              </div>
              <div className="h-64">
                {period === 'monthly' ? (
                  <Line
                    data={{
                      labels: report.monthly.series.map((d) => d.label),
                      datasets: [
                        {
                          label: 'Study Hours',
                          data: report.monthly.series.map((d) => Number((d.actualMinutes / 60).toFixed(2))),
                          borderColor: '#2A3B24',
                          backgroundColor: 'rgba(42, 59, 36, 0.14)',
                          fill: true,
                          tension: 0.25,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                ) : (
                  <Bar
                    data={{
                      labels: report.weekly.series.map((d) => d.label),
                      datasets: [
                        {
                          label: 'Planned (hrs)',
                          data: report.weekly.series.map((d) => Number((d.plannedMinutes / 60).toFixed(1))),
                          backgroundColor: '#DDD8CB',
                        },
                        {
                          label: 'Actual (hrs)',
                          data: report.weekly.series.map((d) => Number((d.actualMinutes / 60).toFixed(1))),
                          backgroundColor: '#2A3B24',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                )}
              </div>
            </div>

            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                  <BarChart3 className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  {period === 'monthly' ? 'Running Distance Trend (km)' : 'Subject-Wise Syllabus Completion (%)'}
                </h2>
                <span className="font-mono text-xs text-[#6B6D61]">
                  {period === 'monthly' ? `${report.monthly.totalRunKm} km total` : `${report.workload.remainingChapters} left`}
                </span>
              </div>
              <div className="h-64">
                {period === 'monthly' ? (
                  <Bar
                    data={{
                      labels: report.monthly.series.map((d) => d.label),
                      datasets: [
                        {
                          label: 'Run (km)',
                          data: report.monthly.series.map((d) => d.runKm),
                          backgroundColor: '#B88E34',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                ) : (
                  <Bar
                    data={{
                      labels: report.subjectBreakdown.map((s) => s.subjectName),
                      datasets: [
                        {
                          label: 'Completed %',
                          data: report.subjectBreakdown.map((s) => s.completionPercent),
                          backgroundColor: '#2A3B24',
                        },
                      ],
                    }}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { x: { beginAtZero: true, max: 100 } },
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Weekly & Monthly Highlights */}
          {(period === 'weekly' || period === 'monthly') && (
            <section className="grid gap-4 border border-[#DDD8CB] bg-[#FFFFFF] p-6 sm:grid-cols-2 lg:grid-cols-4">
              {period === 'weekly' ? (
                <>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Daily Average</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {(report.weekly.avgDailyMinutes / 60).toFixed(1)} hrs
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Best Day</p>
                    <p className="mt-1 text-sm font-medium text-[#1A1C16]">
                      {report.weekly.bestDay?.label || '—'} ({((report.weekly.bestDay?.actualMinutes ?? 0) / 60).toFixed(1)} hrs)
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Lowest Day</p>
                    <p className="mt-1 text-sm font-medium text-[#1A1C16]">
                      {report.weekly.weakestDay?.label || '—'} ({((report.weekly.weakestDay?.actualMinutes ?? 0) / 60).toFixed(1)} hrs)
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Revision Logged</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {(report.weekly.revisionMinutesLogged / 60).toFixed(1)} hrs
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Total This Month</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {(report.monthly.totalMinutes / 60).toFixed(1)} hrs
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Previous 30 Days</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {(report.monthly.prevMonthMinutes / 60).toFixed(1)} hrs
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Active Study Days</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {report.monthly.activeStudyDays} / 30
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B6D61]">Running Consistency</p>
                    <p className="mt-1 font-mono text-xl tabular-nums text-[#1A1C16]">
                      {report.monthly.totalRunKm} km
                    </p>
                  </div>
                </>
              )}
            </section>
          )}

          {/* Subject-Wise Table */}
          <section className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
            <div className="border-b border-[#DDD8CB] px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                <BookOpen className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Subject-Wise Performance &amp; Remaining Chapters
              </h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDD8CB] bg-[#F2EFE7] text-xs font-mono text-[#5C5E53]">
                <tr>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium text-right">Today</th>
                  <th className="px-4 py-3 font-medium text-right">30 Days</th>
                  <th className="px-4 py-3 font-medium text-right">Chapters Done</th>
                  <th className="px-4 py-3 font-medium text-right">Remaining</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DE]">
                {report.subjectBreakdown.map((s) => (
                  <tr key={s.subjectSlug}>
                    <td className="px-5 py-3.5 font-medium text-[#1A1C16]">{s.subjectName}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#45483F]">{s.actualMinutesToday} min</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#45483F]">{(s.actualMinutesMonth / 60).toFixed(1)} hrs</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1A1C16]">
                      {s.completedChapters} / {s.totalChapters} ({s.completionPercent}%)
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#45483F]">{s.remainingChapters}</td>
                    <td className="px-5 py-3.5 text-xs text-[#54574D]">
                      {s.isWeak ? 'Priority revision suggested' : s.completionPercent === 100 ? 'Complete' : 'Steady progress'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Completed Today vs Pending + Tomorrow's Suggested Plan */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                <CheckSquare className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Completed Today
              </h2>
              {report.completedTodayTimeline.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B6D61]">
                  No completed activities recorded yet for {report.date}. Log a study or running session below to build your daily record.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#ECE8DE]">
                  {report.completedTodayTimeline.map((item, i) => (
                    <li key={i} className="py-3">
                      <p className="text-[11px] font-mono text-[#7C6A34]">
                        {item.kind} {item.timeLabel ? `· ${item.timeLabel}` : ''}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[#1A1C16]">{item.title}</p>
                      <p className="text-xs text-[#5C5E53]">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h2 className="font-display text-lg font-medium text-[#1A1C16]">Still Pending</h2>
              <div className="mt-4 space-y-4 text-sm">
                <div className="border-b border-[#ECE8DE] pb-3">
                  <p className="text-xs font-mono text-[#6B6D61]">Fitness Remaining Today</p>
                  <p className="mt-1 text-[#1A1C16] font-mono tabular-nums">
                    {report.pendingToday.fitnessPending.runKmRemaining} km run · {report.pendingToday.fitnessPending.pushupsRemaining} push-ups
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#6B6D61]">Daily Tasks ({report.recentTasks.length})</p>
                  <ul className="mt-2 space-y-2">
                    {report.recentTasks.map((task) => (
                      <li key={task.id} className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => void handleToggleTask(task.id, task.status)}
                          className="flex items-center gap-2 text-left"
                        >
                          <span className={`flex h-4 w-4 shrink-0 items-center justify-center border ${task.status === 'completed' ? 'border-[#2A3B24] bg-[#2A3B24] text-white' : 'border-[#A7A89E]'}`}>
                            {task.status === 'completed' && <Check className="sb-icon h-3 w-3 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />}
                          </span>
                          <span className={task.status === 'completed' ? 'line-through text-[#8C8E82]' : 'text-[#1A1C16]'}>{task.title}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTask(task.id)}
                          aria-label="Delete task"
                          className="text-[#74836A] hover:text-[#7A2323]"
                        >
                          <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={handleAddTask} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Add daily task..."
                      className="min-w-0 flex-1 border border-[#D3CDBD] px-2.5 py-1.5 text-xs focus:border-[#2A3B24] focus:outline-none"
                    />
                    <select
                      value={newTaskSubject}
                      onChange={(e) => setNewTaskSubject(e.target.value)}
                      className="border border-[#D3CDBD] px-2 py-1.5 text-xs"
                    >
                      {subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name.split(' ')[0]}</option>)}
                    </select>
                    <button
                      type="submit"
                      aria-label="Add task"
                      className="bg-[#2A3B24] px-2.5 py-1.5 text-white hover:bg-[#1E2B1A]"
                    >
                      <Plus className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>
            </section>

            <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                <CalendarDays className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Tomorrow’s Suggested Plan
              </h2>
              <p className="mt-1 text-xs text-[#6B6D61]">
                Balanced realistically around your daily study budget for {report.tomorrowDate}.
              </p>
              <ul className="mt-4 divide-y divide-[#ECE8DE]">
                {report.tomorrowPlan.map((item, i) => (
                  <li key={i} className="py-3">
                    <p className="text-sm font-medium text-[#1A1C16]">{item.title}</p>
                    <p className="mt-0.5 text-xs text-[#54574D]">{item.plannedMinutes} min · {item.reason}</p>
                    <button
                      type="button"
                      onClick={() => void handleAdoptTomorrow(item)}
                      className="mt-1.5 text-xs font-medium text-[#2A3B24] hover:underline"
                    >
                      + Add to {report.tomorrowDate} plan
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Record Actual Study & Fitness Sessions */}
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleAddStudyLog} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                <BookOpen className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Record Study Session
              </h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Subject</span>
                  <select value={studySubject} onChange={(e) => setStudySubject(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm">
                    {subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Activity Type</span>
                  <select value={studyType} onChange={(e) => setStudyType(e.target.value as typeof studyType)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm">
                    <option value="study">Chapter Study</option>
                    <option value="revision">Revision</option>
                    <option value="mock_test">Mock Test</option>
                  </select>
                </label>
                <label className="block text-xs sm:col-span-2">
                  <span className="text-[#5C5E53]">Topic / Chapter Name</span>
                  <input type="text" value={studyChapter} onChange={(e) => setStudyChapter(e.target.value)} placeholder="e.g. Ratio & Proportion Practice" className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                </label>
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Minutes Studied</span>
                  <input type="number" min={5} max={720} value={studyMins} onChange={(e) => setStudyMins(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                </label>
                {studyType === 'mock_test' && (
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Score (%)</span>
                    <input type="number" min={0} max={100} value={mockScore} onChange={(e) => setMockScore(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                  </label>
                )}
              </div>
              <button type="submit" className="mt-4 bg-[#2A3B24] px-5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]">
                Save Study Session
              </button>
            </form>

            <form onSubmit={handleAddFitnessLog} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-medium text-[#1A1C16]">
                <Dumbbell className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Record Fitness Session
              </h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Run Distance (km)</span>
                  <input type="number" min={0} max={42} step={0.1} value={runKm} onChange={(e) => setRunKm(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                </label>
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Run Duration (min)</span>
                  <input type="number" min={0} max={240} step={0.5} value={runTime} onChange={(e) => setRunTime(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                </label>
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Push-Ups</span>
                  <input type="number" min={0} max={500} value={pushups} onChange={(e) => setPushups(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                </label>
                <label className="block text-xs">
                  <span className="text-[#5C5E53]">Pull-Ups (Beam)</span>
                  <input type="number" min={0} max={100} value={pullups} onChange={(e) => setPullups(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
                </label>
              </div>
              <button type="submit" className="mt-4 bg-[#2A3B24] px-5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]">
                Save Fitness Session
              </button>
            </form>
          </div>

          {/* Interactive Track Syllabus Tracker */}
          <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Track Syllabus Chapter Checklist</h2>
            <p className="mt-1 text-xs text-[#6B6D61]">
              Updating a chapter immediately updates your completion %, remaining study hours, and PDF reports.
            </p>
            <div className="mt-4 max-h-[360px] divide-y divide-[#ECE8DE] overflow-y-auto border-t border-[#ECE8DE]">
              {report.chaptersWithProgress.map((ch) => (
                <div key={ch.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1A1C16]">{ch.title}</p>
                    <p className="text-xs font-mono text-[#6B6D61]">
                      {ch.subjectSlug.replace(/-/g, ' ')} · ~{ch.estimatedHours} hrs · {ch.difficulty}
                    </p>
                  </div>
                  <select
                    value={ch.status}
                    onChange={(e) => void handleUpdateChapter(ch.id, e.target.value)}
                    className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
