'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PageContainer, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';
import { isAnswerCorrect } from '@/lib/studentQuiz';

type Question = {
  id: string;
  text: string;
  subject: string;
  topic: string;
  classLevel: string;
  questionType: string;
  points: number;
  options: string[] | null;
};

type ResultRow = {
  questionId: string;
  text: string;
  topic: string;
  subject: string;
  correct: boolean;
  selected: string;
  answer: string;
};

type Summary = { total: number; correct: number; score: number };

const LEVELS = ['Std 7', 'Form 2', 'Form 4', 'Form 6'];

export default function QuizzesPage() {
  const [facets, setFacets] = useState<{ subjects: string[]; levels: string[]; topics: string[] }>({
    subjects: [],
    levels: [],
    topics: [],
  });
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState('10');

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<ResultRow[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadFacets = useCallback(async () => {
    try {
      const res = await fetch('/api/student/quizzes?facets=1');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load quiz options');
      setFacets({
        subjects: Array.isArray(data.subjects) ? data.subjects : [],
        levels: Array.isArray(data.levels) ? data.levels : [],
        topics: Array.isArray(data.topics) ? data.topics : [],
      });
    } catch {
      /* filters remain empty; the quiz can still run on all questions */
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadFacets());
  }, [loadFacets]);

  const levelOptions = useMemo(() => {
    const merged = new Set<string>([...LEVELS, ...facets.levels]);
    return Array.from(merged);
  }, [facets.levels]);

  const start = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    setResults(null);
    setSummary(null);
    setAnswers({});
    try {
      const qs = new URLSearchParams();
      if (level) qs.set('level', level);
      if (subject) qs.set('subject', subject);
      if (topic) qs.set('topic', topic);
      qs.set('count', count);
      const res = await fetch(`/api/student/quizzes?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to build quiz');
      const list: Question[] = Array.isArray(data.questions) ? data.questions : [];
      setQuestions(list);
      if (list.length === 0) {
        setMessage(data.message || 'No questions available for this selection. Try another topic.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to build quiz');
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (!questions) return;
    if (Object.keys(answers).length === 0) {
      setError('Answer at least one question before submitting.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/student/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level, subject, topic, answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit quiz');
      setResults(Array.isArray(data.results) ? data.results : []);
      setSummary({
        total: Number(data.total ?? 0),
        correct: Number(data.correct ?? 0),
        score: Number(data.score ?? 0),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setQuestions(null);
    setResults(null);
    setSummary(null);
    setAnswers({});
    setError('');
    setMessage('');
  };

  const resultById = useMemo(() => {
    const map = new Map<string, ResultRow>();
    for (const row of results ?? []) map.set(row.questionId, row);
    return map;
  }, [results]);

  const answeredCount = Object.keys(answers).length;

  return (
    <PageContainer>
      <PageHeader
        title="Practice Quizzes"
        description="Choose a topic, answer the questions and get instant marking."
        icon={ClipboardCheck}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}
      {message && (
        <div className="mb-4">
          <Alert type="success">{message}</Alert>
        </div>
      )}

      {summary && results && (
        <Card className="p-5 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-red to-orange-500 flex items-center justify-center text-white">
                <span className="text-lg font-bold">{summary.score}%</span>
              </div>
              <div>
                <p className="text-lg font-semibold text-brand-dark">
                  {summary.score >= 80 ? 'Excellent work!' : summary.score >= 50 ? 'Good effort!' : 'Keep practising'}
                </p>
                <p className="text-sm text-gray-600">
                  {summary.correct} correct out of {summary.total} questions
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <ActionButton variant="secondary" onClick={reset} className="!w-auto">
                <RotateCcw className="w-4 h-4" /> New quiz
              </ActionButton>
            </div>
          </div>
        </Card>
      )}

      {!results && (
        <Card className="p-4 mb-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
            >
              <option value="">All levels</option>
              {levelOptions.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
            >
              <option value="">All subjects</option>
              {facets.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
            >
              <option value="">All topics</option>
              {facets.topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
            >
              {['5', '10', '15', '20', '30'].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
            <ActionButton onClick={start} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
              {questions ? 'Restart quiz' : 'Start quiz'}
            </ActionButton>
          </div>
        </Card>
      )}

      {questions && questions.length > 0 && (
        <div className="space-y-4">
          {!results && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Answered <strong>{answeredCount}</strong> of {questions.length}
              </span>
              <span className="text-xs">{level || 'All levels'} · {subject || 'All subjects'}</span>
            </div>
          )}

          {questions.map((question, index) => {
            const result = resultById.get(question.id);
            return (
              <Card key={question.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-xs font-bold text-gray-600 shrink-0">
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] leading-relaxed font-medium text-gray-900 whitespace-pre-line">
                      {question.text}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-gray-500">
                      <span className="px-2 py-0.5 rounded-full bg-gray-50 border border-gray-200">{question.topic}</span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-50 border border-gray-200">{question.classLevel}</span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-50 border border-gray-200">{question.points} pts</span>
                    </div>

                    {question.options ? (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {question.options.map((option, optIndex) => {
                          const selected = answers[question.id] === option;
                          let tone = 'border-gray-200 bg-white hover:bg-gray-50';
                          if (result) {
                            const isAnswer = Boolean(result.answer) && isAnswerCorrect(option, result.answer, [option]);
                            if (isAnswer) tone = 'border-green-300 bg-green-50';
                            else if (selected && !result.correct) tone = 'border-red-300 bg-red-50';
                          } else if (selected) {
                            tone = 'border-brand-red bg-red-50';
                          }
                          return (
                            <label
                              key={`${optIndex}-${option}`}
                              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm cursor-pointer transition-colors ${tone}`}
                            >
                              <input
                                type="radio"
                                name={`q-${question.id}`}
                                value={option}
                                checked={selected}
                                disabled={Boolean(results)}
                                onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                                className="mt-0.5"
                              />
                              <span className="break-words">{option}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        value={answers[question.id] ?? ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                        disabled={Boolean(results)}
                        placeholder="Type your answer…"
                        className="mt-3 w-full px-3 py-2 border border-gray-200 rounded-xl text-sm"
                      />
                    )}

                    {result && (
                      <div
                        className={`mt-3 flex items-start gap-2 text-sm rounded-xl px-3 py-2 ${
                          result.correct ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                        }`}
                      >
                        {result.correct ? (
                          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        )}
                        <span>
                          {result.correct ? 'Correct' : 'Incorrect'}
                          {!result.correct && result.answer ? ` — correct answer: ${result.answer}` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {!results && (
            <div className="flex justify-end">
              <ActionButton onClick={submit} disabled={submitting} className="!w-auto">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />}
                {submitting ? 'Marking…' : 'Submit answers'}
              </ActionButton>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
