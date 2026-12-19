'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PageContainer, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';

type Note = {
  id: string;
  level: string;
  subject: string;
  topic: string;
  title: string;
  summary: string | null;
  content: string;
  published: boolean;
  canManage?: boolean;
};

const LEVELS = ['Std 7', 'Form 2', 'Form 4', 'Form 6'];

const emptyForm = {
  level: '',
  subject: '',
  topic: '',
  title: '',
  summary: '',
  content: '',
  published: true,
};

export default function NotesPage() {
  const [items, setItems] = useState<Note[]>([]);
  const [canUpload, setCanUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/notes');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load notes');
      setItems(Array.isArray(data.items) ? data.items : []);
      setCanUpload(Boolean(data.canUpload));
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const subjects = useMemo(
    () => Array.from(new Set(items.map((i) => i.subject).filter(Boolean))).sort(),
    [items],
  );
  const topics = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .filter((i) => (!level || i.level === level) && (!subject || i.subject === subject))
            .map((i) => i.topic)
            .filter(Boolean),
        ),
      ).sort(),
    [items, level, subject],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((note) => {
      if (level && note.level !== level) return false;
      if (subject && note.subject !== subject) return false;
      if (topic && note.topic !== topic) return false;
      if (needle) {
        const hay = `${note.title} ${note.topic} ${note.subject} ${note.summary ?? ''} ${note.content}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, level, subject, topic, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, Note[]>();
    for (const note of visible) {
      const key = `${note.subject} · ${note.topic}`;
      const bucket = map.get(key) ?? [];
      bucket.push(note);
      map.set(key, bucket);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [visible]);

  useEffect(() => {
    if (topic && !topics.includes(topic)) queueMicrotask(() => setTopic(''));
  }, [topics, topic]);

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, level, subject: subject || '', topic: topic || '' });
    setShowForm(true);
  };

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setForm({
      level: note.level,
      subject: note.subject,
      topic: note.topic,
      title: note.title,
      summary: note.summary ?? '',
      content: note.content,
      published: note.published,
    });
    setShowForm(true);
    setOpenId(note.id);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch(
        editingId ? `/api/student/notes?id=${encodeURIComponent(editingId)}` : '/api/student/notes',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save note');
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this note?')) return;
    try {
      const res = await fetch(`/api/student/notes?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Topic Notes"
        description="Syllabus notes organised by level, subject and topic."
        icon={GraduationCap}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      <Card className="p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
          </div>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
          >
            <option value="">All levels</option>
            {LEVELS.map((l) => (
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
            {subjects.map((s) => (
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
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        {canUpload && (
          <div className="mt-3 flex justify-end">
            <ActionButton onClick={showForm ? () => setShowForm(false) : startCreate}>
              {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showForm ? 'Cancel' : 'New note'}
            </ActionButton>
          </div>
        )}
      </Card>

      {showForm && canUpload && (
        <Card className="p-5 mb-5">
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
              required
            >
              <option value="">Select level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Subject"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <input
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="Topic"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Note title"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <input
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Short summary (optional)"
              className="sm:col-span-2 px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write the note content…"
              rows={8}
              className="sm:col-span-2 px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Published (visible to students)
            </label>
            <div className="flex items-center justify-end">
              <ActionButton type="submit" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingId ? 'Save changes' : 'Create note'}
              </ActionButton>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 p-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading notes…
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen className="w-8 h-8 mx-auto text-gray-300" />
          <p className="mt-2 text-sm text-gray-600">No notes match your filters yet.</p>
        </Card>
      ) : (
        <div className="space-y-5">
          {grouped.map(([key, notes]) => (
            <section key={key}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{key}</h3>
              <div className="space-y-2">
                {notes.map((note) => {
                  const open = openId === note.id;
                  return (
                    <Card key={note.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          onClick={() => setOpenId(open ? null : note.id)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-brand-dark">{note.title}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200 text-gray-600">
                              {note.level}
                            </span>
                            {!note.published && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">
                                Draft
                              </span>
                            )}
                          </div>
                          {note.summary && <p className="mt-1 text-sm text-gray-600">{note.summary}</p>}
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          {note.canManage && (
                            <>
                              <button
                                onClick={() => startEdit(note)}
                                title="Edit"
                                className="p-2 text-gray-400 hover:text-brand-red rounded-lg hover:bg-gray-50"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => remove(note.id)}
                                title="Delete"
                                className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setOpenId(open ? null : note.id)}
                            className="p-2 text-gray-400 rounded-lg hover:bg-gray-50"
                            title={open ? 'Collapse' : 'Read'}
                          >
                            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      {open && (
                        <div className="mt-3 border-t border-gray-100 pt-3 text-sm leading-relaxed text-gray-800 whitespace-pre-line">
                          {note.content}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
