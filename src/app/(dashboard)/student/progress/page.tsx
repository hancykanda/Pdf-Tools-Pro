'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { AlertTriangle, BarChart3, BookOpen, CheckCircle2, LineChart, Loader2, PlayCircle, Trophy } from 'lucide-react';
import { PageContainer, PageHeader, Card, Alert } from '@/components/layout/PageShell';

type Progress = {
  summary: {
    totalAttempts: number;
    totalQuestions: number;
    totalCorrect: number;
    averageScore: number;
    completedPlan: number;
    openPlanItems: number;
    overdue: number;
    upcoming: number;
    pastPapers: number;
    notes: number;
    videos: number;
  };
  subjectStats: { subject: string; attempts: number; questions: number; correct: number; score: number }[];
  weakTopics: { topic: string; subject: string; questions: number; correct: number; score: number }[];
  strongTopics: { topic: string; subject: string; questions: number; correct: number; score: number }[];
  recentAttempts: { id: string; subject: string; topic: string | null; score: number; correct: number; total: number; createdAt: string }[];
  activity: { day: string; attempts: number }[];
};

function scoreTone(score: number) {
  if (score >= 80) return 'bg-green-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-red-500';
}

export default function ProgressPage() {
  const [data, setData] = useState<Progress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/student/progress');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load progress');
        setData(json);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load progress');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const maxActivity = Math.max(1, ...(data?.activity.map((a) => a.attempts) ?? [1]));

  return (
    <PageContainer>
      <PageHeader
        title="Progress Dashboard"
        description="Your quiz scores, strong topics and the ones that need revision."
        icon={LineChart}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 p-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading your progress…
        </div>
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Quizzes taken" value={data.summary.totalAttempts} icon={BarChart3} />
            <StatCard label="Average score" value={`${data.summary.averageScore}%`} icon={Trophy} accent />
            <StatCard
              label="Questions answered"
              value={`${data.summary.totalCorrect}/${data.summary.totalQuestions}`}
              icon={CheckCircle2}
            />
            <StatCard label="Open study tasks" value={data.summary.openPlanItems} icon={BookOpen} />
          </div>

          <Card className="p-5">
            <h3 className="font-display font-semibold text-brand-dark mb-3">Study activity (last 7 days)</h3>
            <div className="flex items-end gap-2 h-32">
              {data.activity.map((day) => (
                <div key={day.day} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex items-end justify-center h-24">
                    <div
                      className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-brand-red/60 to-brand-red"
                      style={{ height: `${Math.max(6, (day.attempts / maxActivity) * 100)}%` }}
                      title={`${day.attempts} quiz attempt(s)`}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500">
                    {new Date(`${day.day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <span className="text-[10px] font-semibold text-gray-700">{day.attempts}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h3 className="font-display font-semibold text-brand-dark mb-3">Performance by subject</h3>
              {data.subjectStats.length === 0 ? (
                <p className="text-sm text-gray-500">Take a quiz to see subject scores here.</p>
              ) : (
                <div className="space-y-3">
                  {data.subjectStats.map((row) => (
                    <div key={row.subject}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="font-medium text-gray-800">{row.subject}</span>
                        <span className="text-gray-500">
                          {row.score}% · {row.correct}/{row.questions}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className={`h-full ${scoreTone(row.score)}`} style={{ width: `${row.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-display font-semibold text-brand-dark mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" /> Strong topics
              </h3>
              {data.strongTopics.length === 0 ? (
                <p className="text-sm text-gray-500">Answer at least two questions per topic to build this list.</p>
              ) : (
                <ul className="space-y-2">
                  {data.strongTopics.map((t) => (
                    <li key={`${t.subject}-${t.topic}`} className="flex items-center justify-between text-sm">
                      <span className="text-gray-800 truncate">
                        {t.topic}
                        <span className="text-gray-400"> · {t.subject}</span>
                      </span>
                      <span className="text-green-700 font-semibold shrink-0">{t.score}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="p-5">
            <h3 className="font-display font-semibold text-brand-dark mb-1 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" /> Topics to revise
            </h3>
            <p className="text-xs text-gray-500 mb-3">Topics where your score is below 60%.</p>
            {data.weakTopics.length === 0 ? (
              <p className="text-sm text-gray-500">No weak topics yet — keep practising to see insights.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.weakTopics.map((t) => (
                  <div
                    key={`${t.subject}-${t.topic}`}
                    className="rounded-xl border border-red-100 bg-red-50/60 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-800 truncate">{t.topic}</span>
                      <span className="text-xs font-bold text-red-700 shrink-0">{t.score}%</span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {t.subject} · {t.correct}/{t.questions} correct
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h3 className="font-display font-semibold text-brand-dark mb-3">Recent quiz attempts</h3>
              {data.recentAttempts.length === 0 ? (
                <p className="text-sm text-gray-500">No attempts yet.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {data.recentAttempts.map((a) => (
                    <li key={a.id} className="py-2 flex items-center justify-between text-sm">
                      <div className="min-w-0">
                        <p className="text-gray-800 truncate">
                          {a.topic || a.subject}
                          <span className="text-gray-400"> · {a.subject}</span>
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(a.createdAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          a.score >= 80
                            ? 'bg-green-50 text-green-700'
                            : a.score >= 50
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {a.score}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-display font-semibold text-brand-dark mb-3">Library</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <LibraryStat icon={BookOpen} label="Past papers" value={data.summary.pastPapers} />
                <LibraryStat icon={PlayCircle} label="Videos" value={data.summary.videos} />
                <LibraryStat icon={CheckCircle2} label="Notes" value={data.summary.notes} />
              </div>
              <p className="mt-4 text-xs text-gray-500">
                Study planner: {data.summary.completedPlan} completed · {data.summary.upcoming} upcoming ·{' '}
                {data.summary.overdue} overdue
              </p>
            </Card>
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: string | number;
  icon: ComponentType<{ className?: string }>;
  accent?: boolean;
}) {
  return (
    <Card className={`p-4 ${accent ? 'border-brand-red/20 bg-red-50/40' : ''}`}>
      <div className="flex items-center gap-2 text-gray-500 text-xs font-semibold uppercase tracking-wide">
        <Icon className={`w-4 h-4 ${accent ? 'text-brand-red' : ''}`} />
        {label}
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent ? 'text-brand-red' : 'text-brand-dark'}`}>{value}</p>
    </Card>
  );
}

function LibraryStat({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 px-2 py-3">
      <Icon className="w-5 h-5 mx-auto text-gray-500" />
      <p className="mt-1 text-lg font-bold text-brand-dark">{value}</p>
      <p className="text-[10px] uppercase tracking-wide text-gray-500">{label}</p>
    </div>
  );
}
