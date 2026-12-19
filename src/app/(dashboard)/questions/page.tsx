'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FileQuestion, FileUp, Plus, Trash2, Edit3, Eye, Loader2, Sparkles, Search, X, Layers, CheckCircle2 } from 'lucide-react';
import { PageContainer, Section, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';

type Question = {
  id: string;
  text: string;
  subject: string;
  topic: string;
  classLevel: string;
  questionType: string;
  points: number;
  visibility: 'PUBLIC' | 'PRIVATE';
  options?: string | null;
  answer?: string | null;
};

type GroupBy = 'subject' | 'class' | 'topic' | 'type' | 'none';
type SortBy = 'newest' | 'oldest' | 'topic' | 'points';

type ExtractedQuestion = {
  text: string;
  questionType: string;
  options: string[] | null;
  answer: string;
  points: number;
  topic: string;
};

type ImportMeta = {
  provider: string | null;
  model: string | null;
  usedOcr: boolean;
  textLength: number;
  truncated: boolean;
};

type ExamMeta = {
  subject: string;
  classLevel: string;
  title: string;
};

const emptyForm = {
  text: '',
  subject: '',
  topic: '',
  classLevel: '',
  questionType: 'Multiple Choice',
  points: '5',
  visibility: 'PRIVATE' as 'PUBLIC' | 'PRIVATE',
};

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  // PDF import state
  const [showImport, setShowImport] = useState(false);
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedQuestion[]>([]);
  const [selected, setSelected] = useState<boolean[]>([]);
  const [importMeta, setImportMeta] = useState<ImportMeta | null>(null);
  const [examMeta, setExamMeta] = useState<ExamMeta>({ subject: '', classLevel: '', title: '' });
  const [savingImport, setSavingImport] = useState(false);

  // Organization: search, filters, grouping and sorting (all client-side).
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterTopic, setFilterTopic] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterVisibility, setFilterVisibility] = useState('');
  const [groupBy, setGroupBy] = useState<GroupBy>('subject');
  const [sortBy, setSortBy] = useState<SortBy>('newest');

  const loadQuestions = useCallback(async () => {
    try {
      const res = await fetch('/api/premium/questions');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load questions');
      setQuestions(Array.isArray(data.items) ? data.items : []);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await loadQuestions();
    };
    run();
  }, [loadQuestions]);

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
  };

  const resetImport = () => {
    setExtracted([]);
    setSelected([]);
    setImportMeta(null);
    setExamMeta({ subject: '', classLevel: '', title: '' });
    setImportError('');
  };

  const handleAdd = async () => {
    if (!formData.text.trim() || !formData.subject.trim() || !formData.topic.trim() || !formData.classLevel.trim()) {
      setError('Question text, subject, topic and class level are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...formData,
        points: Number(formData.points) || 5,
      };

      const url = editingId
        ? `/api/premium/questions?id=${encodeURIComponent(editingId)}`
        : '/api/premium/questions';

      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save question');

      const saved = data.question as Question;
      setQuestions((prev) => (editingId ? prev.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...prev]));
      resetForm();
      setShowForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (question: Question) => {
    setEditingId(question.id);
    setFormData({
      text: question.text,
      subject: question.subject,
      topic: question.topic,
      classLevel: question.classLevel,
      questionType: question.questionType,
      points: String(question.points),
      visibility: question.visibility,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      const res = await fetch(`/api/premium/questions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete question');
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      if (editingId === id) {
        resetForm();
        setShowForm(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete question');
    }
  };

  const toggleVisibility = async (question: Question) => {
    const visibility: 'PUBLIC' | 'PRIVATE' = question.visibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC';
    setError('');
    try {
      const res = await fetch(`/api/premium/questions?id=${encodeURIComponent(question.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibility }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update visibility');

      const updated = (data.question as Question) ?? { ...question, visibility };
      setQuestions((prev) => prev.map((q) => (q.id === question.id ? updated : q)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update visibility');
    }
  };

  const handleExtract = async (file: File) => {
    setImportError('');
    setImporting(true);
    setExtracted([]);
    setSelected([]);
    setImportMeta(null);
    setExamMeta({ subject: '', classLevel: '', title: '' });
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/premium/questions/extract', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract questions from this PDF');

      const items = Array.isArray(data.questions)
        ? (data.questions as ExtractedQuestion[]).filter((q) => q.text?.trim())
        : [];
      if (items.length === 0) throw new Error('No questions were found in this PDF.');

      setExtracted(items);
      setSelected(items.map(() => true));
      setImportMeta({
        provider: data.provider ?? null,
        model: data.model ?? null,
        usedOcr: Boolean(data.usedOcr),
        textLength: Number(data.textLength) || 0,
        truncated: Boolean(data.truncated),
      });
      setExamMeta({
        subject: typeof data.exam?.subject === 'string' ? data.exam.subject : '',
        classLevel: typeof data.exam?.classLevel === 'string' ? data.exam.classLevel : '',
        title: typeof data.exam?.title === 'string' ? data.exam.title : '',
      });
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : 'Failed to extract questions');
    } finally {
      setImporting(false);
    }
  };

  const toggleSelected = (index: number) => {
    setSelected((prev) => prev.map((value, i) => (i === index ? !value : value)));
  };

  const handleSaveImport = async () => {
    const items = extracted
      .filter((_, i) => selected[i])
      .map((q) => ({
        text: q.text,
        subject: examMeta.subject.trim(),
        topic: q.topic?.trim() || 'General',
        classLevel: examMeta.classLevel.trim(),
        questionType: q.questionType,
        points: q.points > 0 ? q.points : 5,
        visibility: 'PRIVATE' as const,
        options: q.options,
        answer: q.answer || '',
      }));

    if (items.length === 0) {
      setImportError('Select at least one question to import.');
      return;
    }

    setImportError('');
    setSavingImport(true);
    try {
      const res = await fetch('/api/premium/questions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save imported questions');

      const created = Array.isArray(data.items) ? (data.items as Question[]) : [];
      setQuestions((prev) => [...created, ...prev]);
      resetImport();
      setShowImport(false);
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : 'Failed to save imported questions');
    } finally {
      setSavingImport(false);
    }
  };

  const selectedCount = selected.filter(Boolean).length;

  const filterOptions = useMemo(() => {
    const unique = (values: string[]) =>
      Array.from(new Set(values.map((v) => v?.trim()).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b),
      );
    return {
      subjects: unique(questions.map((q) => q.subject)),
      classes: unique(questions.map((q) => q.classLevel)),
      topics: unique(
        questions
          .filter((q) => (!filterSubject || q.subject === filterSubject) && (!filterClass || q.classLevel === filterClass))
          .map((q) => q.topic),
      ),
      types: unique(questions.map((q) => q.questionType)),
    };
  }, [questions, filterSubject, filterClass]);

  const visibleQuestions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = questions.filter((q) => {
      if (filterClass && q.classLevel !== filterClass) return false;
      if (filterSubject && q.subject !== filterSubject) return false;
      if (filterTopic && q.topic !== filterTopic) return false;
      if (filterType && q.questionType !== filterType) return false;
      if (filterVisibility && q.visibility !== filterVisibility) return false;
      if (needle) {
        const haystack = `${q.text} ${q.subject} ${q.topic} ${q.classLevel} ${q.questionType}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'oldest') sorted.reverse();
    else if (sortBy === 'topic') sorted.sort((a, b) => a.topic.localeCompare(b.topic));
    else if (sortBy === 'points') sorted.sort((a, b) => b.points - a.points);
    return sorted;
  }, [questions, search, filterClass, filterSubject, filterTopic, filterType, filterVisibility, sortBy]);

  const groupedQuestions = useMemo(() => {
    if (groupBy === 'none') {
      return visibleQuestions.length > 0
        ? [{ key: 'all', label: 'All questions', items: visibleQuestions }]
        : [];
    }
    const map = new Map<string, Question[]>();
    for (const q of visibleQuestions) {
      const raw =
        groupBy === 'subject'
          ? q.subject
          : groupBy === 'class'
            ? q.classLevel
            : groupBy === 'topic'
              ? q.topic
              : q.questionType;
      const key = raw?.trim() || 'Uncategorized';
      const bucket = map.get(key);
      if (bucket) bucket.push(q);
      else map.set(key, [q]);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, items]) => ({ key: label, label, items }));
  }, [visibleQuestions, groupBy]);

  const metrics = useMemo(
    () => ({
      total: questions.length,
      visible: visibleQuestions.length,
      publicCount: questions.filter((q) => q.visibility === 'PUBLIC').length,
      privateCount: questions.filter((q) => q.visibility === 'PRIVATE').length,
    }),
    [questions, visibleQuestions.length],
  );

  const filtersActive =
    Boolean(search.trim()) ||
    Boolean(filterClass) ||
    Boolean(filterSubject) ||
    Boolean(filterTopic) ||
    Boolean(filterType) ||
    Boolean(filterVisibility);

  const clearFilters = () => {
    setSearch('');
    setFilterClass('');
    setFilterSubject('');
    setFilterTopic('');
    setFilterType('');
    setFilterVisibility('');
  };

  // If a subject/class change removes the selected topic from the options,
  // reset the topic filter so the list does not silently go empty.
  useEffect(() => {
    if (filterTopic && !filterOptions.topics.includes(filterTopic)) {
      queueMicrotask(() => setFilterTopic(''));
    }
  }, [filterOptions.topics, filterTopic]);

  return (
    <PageContainer>
      <Section>
        <PageHeader title="Question Bank" description="Create and organize exam questions." icon={FileQuestion} />

        <Card className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display font-semibold text-brand-dark">Questions ({questions.length})</h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  if (showImport) resetImport();
                  setShowImport(!showImport);
                  setShowForm(false);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-white text-brand-dark border border-brand-red/30 rounded-xl hover:bg-brand-red/5 transition-colors"
              >
                <FileUp className="w-4 h-4" />
                Import from Exam PDF
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-brand-red text-white rounded">
                  Pro
                </span>
              </button>
              <button
                onClick={() => {
                  if (showForm) resetForm();
                  setShowForm(!showForm);
                  setShowImport(false);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-brand-red text-white rounded-xl hover:bg-red-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Question
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4">
              <Alert>{error}</Alert>
            </div>
          )}

          {showImport && (
            <div className="bg-brand-red/5 border border-brand-red/15 rounded-2xl p-6 mb-6">
              <div className="flex items-start gap-3 mb-4">
                <Sparkles className="w-5 h-5 text-brand-red mt-0.5" />
                <div>
                  <h4 className="font-semibold text-brand-dark">Extract questions from an exam PDF</h4>
                  <p className="text-sm text-gray-600">
                    Upload a past paper and we will pull out the questions for you. Subject, class level,
                    topics, question types and marks are detected automatically, so there is nothing to fill in.
                    Scanned papers are OCR&apos;d automatically.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                    importing ? 'bg-gray-200 text-gray-500' : 'bg-brand-red text-white hover:bg-red-700'
                  }`}
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
                  {importing ? 'Extracting…' : 'Choose PDF & Extract'}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={importing}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleExtract(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    resetImport();
                    setShowImport(false);
                  }}
                  className="px-6 py-2.5 bg-white text-gray-700 font-semibold rounded-xl border border-gray-200 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>

              {importError && (
                <div className="mt-4">
                  <Alert>{importError}</Alert>
                </div>
              )}

              {extracted.length > 0 && (
                <div className="mt-5">
                  <div className="mb-3 rounded-xl bg-white border border-gray-200 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
                      Detected from exam
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-xs text-gray-700">
                      <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">
                        Subject: {examMeta.subject || 'Not detected'}
                      </span>
                      <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">
                        Class: {examMeta.classLevel || 'Not detected'}
                      </span>
                      {examMeta.title && (
                        <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">
                          {examMeta.title}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="text-sm font-semibold text-brand-dark">
                        Found {extracted.length} question{extracted.length === 1 ? '' : 's'} · {selectedCount} selected
                      </p>
                      {importMeta && (
                        <p className="text-xs text-gray-500">
                          {importMeta.usedOcr ? 'Scanned PDF (OCR applied)' : 'Text-based PDF'}
                          {importMeta.model ? ` · extracted with ${importMeta.provider}/${importMeta.model}` : ' · heuristic extraction'}
                          {importMeta.truncated ? ' · only the first part of the document was processed' : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelected(extracted.map(() => true))}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        Select all
                      </button>
                      <button
                        onClick={() => setSelected(extracted.map(() => false))}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                    {extracted.map((q, index) => (
                      <label
                        key={`${index}-${q.text.slice(0, 24)}`}
                        className="flex items-start gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selected[index] ?? false}
                          onChange={() => toggleSelected(index)}
                          className="mt-1 h-4 w-4 accent-brand-red"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 whitespace-pre-line break-words">{q.text}</p>
                          {q.options && q.options.length > 0 && (
                            <ul className="mt-1 text-xs text-gray-600 space-y-0.5">
                              {q.options.map((option, optionIndex) => (
                                <li key={optionIndex}>{option}</li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-gray-500">
                            <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">{q.questionType}</span>
                            {q.topic && (
                              <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">{q.topic}</span>
                            )}
                            {q.points > 0 && (
                              <span className="px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">{q.points} pts</span>
                            )}
                            {q.answer && (
                              <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-200">
                                Answer: {q.answer}
                              </span>
                            )}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <ActionButton onClick={handleSaveImport} disabled={savingImport || selectedCount === 0}>
                      {savingImport ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Saving {selectedCount}…
                        </>
                      ) : (
                        <>
                          <Plus className="w-5 h-5" />
                          Save {selectedCount} question{selectedCount === 1 ? '' : 's'}
                        </>
                      )}
                    </ActionButton>
                    <button
                      onClick={resetImport}
                      className="px-6 py-3 bg-white text-gray-700 font-semibold rounded-2xl border border-gray-200 hover:bg-gray-50"
                    >
                      Discard preview
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {showForm && (
            <div className="bg-gray-50 rounded-2xl p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
                  <textarea
                    value={formData.text}
                    onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Topic</label>
                  <input
                    type="text"
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Class Level</label>
                  <input
                    type="text"
                    value={formData.classLevel}
                    onChange={(e) => setFormData({ ...formData, classLevel: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Question Type</label>
                  <select
                    value={formData.questionType}
                    onChange={(e) => setFormData({ ...formData, questionType: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                  >
                    <option value="Multiple Choice">Multiple Choice</option>
                    <option value="Essay">Essay</option>
                    <option value="True/False">True/False</option>
                    <option value="Short Answer">Short Answer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Points</label>
                  <input
                    type="number"
                    value={formData.points}
                    onChange={(e) => setFormData({ ...formData, points: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <ActionButton onClick={handleAdd} disabled={saving} className="flex-1">
                  {saving ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      {editingId ? 'Update Question' : 'Save Question'}
                    </>
                  )}
                </ActionButton>
                <button
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  className="px-6 py-3 bg-white text-gray-700 font-semibold rounded-2xl border border-gray-200 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="Total" value={metrics.total} />
            <Stat label="Showing" value={metrics.visible} accent />
            <Stat label="Public" value={metrics.publicCount} />
            <Stat label="Private" value={metrics.privateCount} />
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-dark">
                <Layers className="w-4 h-4 text-brand-red" /> Organize
              </div>
              {filtersActive && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-xs font-semibold text-brand-red hover:text-red-700"
                >
                  <X className="w-3.5 h-3.5" /> Clear filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search questions, topics, types…"
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                />
              </div>
              <FilterSelect label="Group by" value={groupBy} onChange={(v) => setGroupBy(v as GroupBy)}>
                <option value="subject">Subject</option>
                <option value="class">Class</option>
                <option value="topic">Topic</option>
                <option value="type">Question type</option>
                <option value="none">No grouping</option>
              </FilterSelect>
              <FilterSelect label="Sort by" value={sortBy} onChange={(v) => setSortBy(v as SortBy)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="topic">Topic A–Z</option>
                <option value="points">Most points</option>
              </FilterSelect>
              <FilterSelect label="Subject" value={filterSubject} onChange={setFilterSubject} allLabel="All subjects">
                {filterOptions.subjects.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect label="Class" value={filterClass} onChange={setFilterClass} allLabel="All classes">
                {filterOptions.classes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect label="Topic" value={filterTopic} onChange={setFilterTopic} allLabel="All topics">
                {filterOptions.topics.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect label="Question type" value={filterType} onChange={setFilterType} allLabel="All types">
                {filterOptions.types.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect
                label="Visibility"
                value={filterVisibility}
                onChange={setFilterVisibility}
                allLabel="All visibility"
              >
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private</option>
              </FilterSelect>
            </div>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="flex items-center gap-2 p-4 text-sm text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading questions...
              </div>
            ) : questions.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">No questions yet. Add your first question.</p>
            ) : visibleQuestions.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-gray-200 rounded-2xl">
                <p className="text-sm text-gray-600">No questions match your filters.</p>
                <button
                  onClick={clearFilters}
                  className="mt-2 text-xs font-semibold text-brand-red hover:text-red-700"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedQuestions.map((group) => (
                  <section key={group.key}>
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-display font-semibold text-sm text-brand-dark">{group.label}</h4>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200 text-gray-600">
                        {group.items.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {group.items.map((question) => (
                        <QuestionRow
                          key={question.id}
                          question={question}
                          onToggleVisibility={toggleVisibility}
                          onEdit={handleEdit}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </Card>
      </Section>
    </PageContainer>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2 ${accent ? 'border-brand-red/25 bg-brand-red/5' : 'border-gray-200 bg-gray-50'}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`text-lg font-bold ${accent ? 'text-brand-red' : 'text-brand-dark'}`}>{value}</p>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
      >
        {allLabel && <option value="">{allLabel}</option>}
        {children}
      </select>
    </div>
  );
}

function parseOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((value) => String(value).trim()).filter(Boolean);
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((value) => String(value).trim()).filter(Boolean);
    if (typeof parsed === 'string' && parsed.trim()) return [parsed.trim()];
  } catch {
    /* not JSON — fall through to line splitting */
  }
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Removes options that were duplicated inline at the end of the question text. */
function stripInlineOptions(text: string, options: string[]): string {
  if (options.length === 0) return text;
  const match = options[0].match(/^\s*([A-Za-z])[.)]?\s+(.+)$/);
  if (!match) return text;
  const [, letter, firstText] = match;
  const regex = new RegExp(
    `(?:^|\\s)\\(?${escapeRegExp(letter)}[.):]?\\s+${escapeRegExp(firstText.trim())}`,
    'i',
  );
  const index = text.search(regex);
  if (index > 0) {
    return text.slice(0, index).replace(/[\s,;:–-]+$/, '').trim();
  }
  return text;
}

function optionLetter(option: string): string {
  const match = option.match(/^\s*([A-Za-z])[.)]\s*/);
  return match ? match[1].toUpperCase() : '';
}

function optionBody(option: string): string {
  return option.replace(/^\s*[A-Za-z][.)]\s*/, '').trim();
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isCorrectOption(option: string, answer: string | null | undefined): boolean {
  const raw = (answer ?? '').trim();
  if (!raw) return false;
  const normalized = normalize(raw);
  const letter = optionLetter(option);
  const body = normalize(optionBody(option));
  if (normalized === normalize(option) || normalized === body) return true;

  if (letter) {
    const letterLower = letter.toLowerCase();
    if (normalized === letterLower || normalized === `${letterLower}.` || normalized === `${letterLower})`) {
      return true;
    }
    if (normalized.startsWith(`${letterLower}.`) || normalized.startsWith(`${letterLower})`)) {
      const rest = normalized.replace(/^[a-z][.)]?\s*/, '');
      if (rest && (body.startsWith(rest) || rest.startsWith(body))) return true;
    }
  }
  return false;
}

function QuestionRow({
  question,
  onToggleVisibility,
  onEdit,
  onDelete,
}: {
  question: Question;
  onToggleVisibility: (question: Question) => void;
  onEdit: (question: Question) => void;
  onDelete: (id: string) => void;
}) {
  const options = parseOptions(question.options);
  const questionText = stripInlineOptions(question.text, options);
  const answer = question.answer?.trim() ?? '';
  const answerMatched = options.some((option) => isCorrectOption(option, answer));
  const badge = 'px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200';

  return (
    <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[15px] leading-relaxed font-medium text-gray-900 whitespace-pre-line break-words">
            {questionText}
          </p>

          {options.length > 0 && (
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {options.map((option, index) => {
                const correct = isCorrectOption(option, answer);
                return (
                  <li
                    key={`${index}-${option}`}
                    className={`flex items-start gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                      correct
                        ? 'border-green-300 bg-green-50 text-green-800 font-medium'
                        : 'border-gray-100 bg-gray-50/70 text-gray-700'
                    }`}
                  >
                    {correct ? (
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-green-600" />
                    ) : (
                      <span className="w-4 shrink-0 text-center text-xs font-semibold text-gray-400 mt-0.5">
                        {optionLetter(option) || String.fromCharCode(65 + index)}
                      </span>
                    )}
                    <span className="break-words">{optionBody(option) || option}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {answer && !answerMatched && (
            <p className="mt-3 text-sm">
              <span className="font-semibold text-green-700">Answer:</span>{' '}
              <span className="text-gray-700">{answer}</span>
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-gray-500">
            <span className={badge}>{question.subject}</span>
            <span className={badge}>{question.topic}</span>
            <span className={badge}>{question.classLevel}</span>
            <span className={badge}>{question.questionType}</span>
            <span className={badge}>{question.points} pts</span>
            <span
              className={`px-2 py-0.5 rounded-full border ${
                question.visibility === 'PUBLIC'
                  ? 'bg-green-50 text-green-700 border-green-200'
                  : 'bg-gray-100 text-gray-700 border-gray-200'
              }`}
            >
              {question.visibility}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onToggleVisibility(question)}
            className="p-2 text-gray-500 hover:text-brand-red hover:bg-gray-50 rounded-lg border border-transparent hover:border-gray-200"
            title="Toggle visibility"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => onEdit(question)}
            title="Edit question"
            className="p-2 text-gray-500 hover:text-brand-red hover:bg-gray-50 rounded-lg border border-transparent hover:border-gray-200"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(question.id)}
            title="Delete question"
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-gray-50 rounded-lg border border-transparent hover:border-gray-200"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
