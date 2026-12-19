'use client';

import { useEffect, useState } from 'react';
import { ClipboardList, Sparkles, Download, Loader2 } from 'lucide-react';
import { PageContainer, Section, PageHeader, Card, ActionButton } from '@/components/layout/PageShell';

export default function ExamGeneratorPage() {
  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('');
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [topicOptions, setTopicOptions] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [topicsError, setTopicsError] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState('10');
  const [, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<{ url?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Load the classes and subjects that exist in the question bank. Subjects are
  // narrowed to the selected class (when one is chosen).
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) setOptionsLoading(true);
    });

    const qs = className.trim()
      ? `?classLevel=${encodeURIComponent(className.trim())}`
      : '';

    fetch(`/api/premium/exam-generator/options${qs}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || 'Failed to load classes');
        return data as { classes?: string[]; subjects?: string[] };
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const classes = Array.isArray(data.classes) ? data.classes : [];
        const subjects = Array.isArray(data.subjects) ? data.subjects : [];
        setClassOptions(classes);
        setSubjectOptions(subjects);
        setSubject((prev) => (prev && !subjects.includes(prev) ? '' : prev));
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setClassOptions([]);
          setSubjectOptions([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionsLoading(false);
      });

    return () => controller.abort();
  }, [className]);

  // Load the topics available in the question bank for the chosen class + subject.
  useEffect(() => {
    const trimmedClass = className.trim();
    const trimmed = subject.trim();
    if (!trimmedClass || !trimmed) {
      queueMicrotask(() => {
        setTopicOptions([]);
        setSelectedTopics([]);
        setTopicsError(null);
        setTopicsLoading(false);
      });
      return;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setTopicsLoading(true);
        setTopicsError(null);
      }
    });

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/premium/exam-generator/topics?classLevel=${encodeURIComponent(trimmedClass)}&subject=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || 'Failed to load topics');
        const options: string[] = Array.isArray(data?.topics) ? data.topics : [];
        setTopicOptions(options);
        // Drop any selected topics that are no longer available.
        setSelectedTopics((prev) => prev.filter((t) => options.includes(t)));
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setTopicOptions([]);
        setSelectedTopics([]);
        setTopicsError(err instanceof Error ? err.message : 'Failed to load topics');
      } finally {
        if (!controller.signal.aborted) setTopicsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [className, subject]);

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const handleGenerate = async () => {
    if (!className.trim() || !subject.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/premium/exam-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          className,
          subject,
          topics: selectedTopics,
          questionCount: Number(questionCount),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');

      setJobId(data.jobId);
      setStatus('queued');
      pollJob(data.jobId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate exam');
      setLoading(false);
    }
  };

  const pollJob = async (id: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/premium/jobs/${id}/status`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Job status failed');

        setStatus(data.state);
        if (data.state === 'completed') {
          clearInterval(interval);
          setResult({ url: `/api/premium/files/${data.result?.objectName || ''}` });
          setLoading(false);
        } else if (data.state === 'failed') {
          clearInterval(interval);
          setError(data.failedReason || 'Job failed');
          setLoading(false);
        }
      } catch (err: unknown) {
        clearInterval(interval);
        setError(err instanceof Error ? err.message : 'Job polling failed');
        setLoading(false);
      }
    }, 2000);
  };

  return (
    <PageContainer>
      <Section>
        <PageHeader title="Exam Generator" description="Generate exams from your question bank." icon={ClipboardList} />

        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h3 className="font-display font-semibold text-brand-dark">How it works</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-gray-50 rounded-xl">
              <h4 className="font-display font-semibold text-brand-dark mb-1">Select Class & Subject</h4>
              <p className="text-sm text-gray-600">Choose grade level and subject for the exam.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <h4 className="font-display font-semibold text-brand-dark mb-1">Pick Topics</h4>
              <p className="text-sm text-gray-600">Select specific topics or generate from all topics.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <h4 className="font-display font-semibold text-brand-dark mb-1">Generate PDF</h4>
              <p className="text-sm text-gray-600">Create a formatted downloadable exam paper.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
              <select
                value={className}
                onChange={(e) => {
                  setClassName(e.target.value);
                  setSubject('');
                }}
                disabled={optionsLoading && classOptions.length === 0}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400"
              >
                <option value="">
                  {optionsLoading && classOptions.length === 0 ? 'Loading classes…' : 'Select class'}
                </option>
                {classOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={!className || optionsLoading}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400"
              >
                <option value="">
                  {!className
                    ? 'Select class first'
                    : optionsLoading
                      ? 'Loading subjects…'
                      : 'Select subject'}
                </option>
                {subjectOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1 gap-2">
                <label className="block text-sm font-medium text-gray-700">
                  Topics
                  {selectedTopics.length > 0 && (
                    <span className="ml-2 text-xs font-normal text-brand-red">
                      {selectedTopics.length} selected
                    </span>
                  )}
                </label>
                {topicOptions.length > 0 && (
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedTopics(topicOptions)}
                      className="font-medium text-brand-red hover:text-red-700"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTopics([])}
                      className="font-medium text-gray-500 hover:text-gray-700"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {!className.trim() || !subject.trim() ? (
                <p className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
                  Select a class and subject above to load its available topics.
                </p>
              ) : topicsLoading ? (
                <div className="flex items-center gap-2 px-4 py-3 text-sm text-gray-500 border border-gray-200 rounded-xl">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading topics…
                </div>
              ) : topicsError ? (
                <p className="px-4 py-3 text-sm text-red-600 border border-red-200 bg-red-50 rounded-xl">
                  {topicsError}
                </p>
              ) : topicOptions.length === 0 ? (
                <p className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
                  No topics found in your question bank for “{subject.trim()}”. Add questions with
                  topics first, or leave topics empty to use all questions for this subject.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto rounded-xl border border-gray-200 p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {topicOptions.map((topic) => {
                    const checked = selectedTopics.includes(topic);
                    return (
                      <label
                        key={topic}
                        className={`flex items-start gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-colors ${
                          checked ? 'bg-brand-red/5' : 'hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopic(topic)}
                          className="mt-0.5 h-4 w-4 accent-brand-red"
                        />
                        <span className="text-gray-700 break-words">{topic}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <p className="text-xs text-gray-500 mt-1">
                Select specific topics, or leave all unchecked to generate from every topic in the
                subject.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Questions</label>
              <input
                type="number"
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                min="1"
                max="50"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
              />
            </div>
          </div>

          <ActionButton
            onClick={handleGenerate}
            disabled={!className.trim() || !subject.trim() || loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Exam
              </>
            )}
          </ActionButton>

          {status && (
            <p className="text-xs text-gray-500 mt-2 text-center">Status: {status}</p>
          )}

          {error && (
            <p className="text-sm text-red-600 mt-2 text-center">{error}</p>
          )}

          {result?.url && (
            <a
              href={result.url}
              download="exam.pdf"
              className="mt-4 flex items-center justify-center gap-2 text-brand-red hover:text-red-700 font-medium"
            >
              <Download className="w-4 h-4" />
              Download Exam PDF
            </a>
          )}
        </Card>
      </Section>
    </PageContainer>
  );
}
