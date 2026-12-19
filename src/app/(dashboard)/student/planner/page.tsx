'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PageContainer, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';

type PlanItem = {
  id: string;
  title: string;
  subject: string | null;
  topic: string | null;
  notes: string | null;
  dueAt: string;
  remindAt: string | null;
  completed: boolean;
};

function toLocalInput(value: Date | string) {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const emptyForm = { title: '', subject: '', topic: '', notes: '', dueAt: '', remindAt: '' };

export default function PlannerPage() {
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [notifyState, setNotifyState] = useState<NotificationPermission>('default');
  const [now, setNow] = useState(() => Date.now());
  const notifiedRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/study-plan');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load planner');
      setItems(Array.isArray(data.items) ? data.items : []);
      setNow(Date.now());
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load planner');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      queueMicrotask(() => setNotifyState(Notification.permission));
    }
  }, []);

  // Simple reminder loop: notify once per item when its remindAt passes.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;
      const now = Date.now();
      for (const item of items) {
        if (item.completed || !item.remindAt) continue;
        const remindAt = new Date(item.remindAt).getTime();
        if (remindAt <= now && !notifiedRef.current.has(item.id)) {
          notifiedRef.current.add(item.id);
          try {
            new Notification('Study reminder', {
              body: `${item.title} — due ${formatWhen(item.dueAt)}`,
              tag: `study-${item.id}`,
            });
          } catch {
            /* notifications can fail in some browsers; ignore */
          }
        }
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [items]);

  const requestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setError('This browser does not support desktop notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    setNotifyState(permission);
  };

  const startCreate = () => {
    setEditingId(null);
    const soon = new Date(Date.now() + 60 * 60 * 1000);
    setForm({ ...emptyForm, dueAt: toLocalInput(soon) });
    setShowForm(true);
  };

  const startEdit = (item: PlanItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      subject: item.subject ?? '',
      topic: item.topic ?? '',
      notes: item.notes ?? '',
      dueAt: toLocalInput(item.dueAt),
      remindAt: item.remindAt ? toLocalInput(item.remindAt) : '',
    });
    setShowForm(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.dueAt) {
      setError('Title and due date are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(
        editingId ? `/api/student/study-plan?id=${encodeURIComponent(editingId)}` : '/api/student/study-plan',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: form.title,
            subject: form.subject,
            topic: form.topic,
            notes: form.notes,
            dueAt: form.dueAt,
            remindAt: form.remindAt || undefined,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save item');
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item: PlanItem) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, completed: !i.completed } : i)));
    try {
      const res = await fetch(`/api/student/study-plan?id=${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !item.completed }),
      });
      if (!res.ok) throw new Error('Failed to update');
    } catch {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, completed: item.completed } : i)));
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this study item?')) return;
    try {
      const res = await fetch(`/api/student/study-plan?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete item');
    }
  };

  const groups = useMemo(() => {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const open = items.filter((i) => !i.completed);
    const overdue = open.filter((i) => new Date(i.dueAt).getTime() < now);
    const today = open.filter((i) => {
      const t = new Date(i.dueAt).getTime();
      return t >= now && t <= endOfToday.getTime();
    });
    const upcoming = open.filter((i) => new Date(i.dueAt).getTime() > endOfToday.getTime());
    const done = items.filter((i) => i.completed);

    return [
      { key: 'overdue', label: 'Overdue', tone: 'text-red-600', items: overdue },
      { key: 'today', label: 'Today', tone: 'text-amber-600', items: today },
      { key: 'upcoming', label: 'Upcoming', tone: 'text-blue-600', items: upcoming },
      { key: 'done', label: 'Completed', tone: 'text-green-600', items: done },
    ].filter((group) => group.items.length > 0);
  }, [items, now]);

  const openCount = items.filter((i) => !i.completed).length;

  return (
    <PageContainer>
      <PageHeader
        title="Study Planner"
        description="Plan study sessions and get reminders before they are due."
        icon={CalendarClock}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      <Card className="p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-sm text-gray-600">
          <strong className="text-brand-dark">{openCount}</strong> open task{openCount === 1 ? '' : 's'}
          {items.length - openCount > 0 ? ` · ${items.length - openCount} completed` : ''}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={requestNotifications}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border ${
              notifyState === 'granted'
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {notifyState === 'granted' ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            {notifyState === 'granted' ? 'Reminders on' : 'Enable reminders'}
          </button>
          <ActionButton onClick={showForm ? () => setShowForm(false) : startCreate} className="!w-auto">
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? 'Cancel' : 'Add study item'}
          </ActionButton>
        </div>
      </Card>

      {showForm && (
        <Card className="p-5 mb-5">
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="What will you study?"
              className="sm:col-span-2 px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Subject (optional)"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <input
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="Topic (optional)"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <label className="text-sm text-gray-600">
              Due
              <input
                type="datetime-local"
                value={form.dueAt}
                onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm"
                required
              />
            </label>
            <label className="text-sm text-gray-600">
              Remind me
              <input
                type="datetime-local"
                value={form.remindAt}
                onChange={(e) => setForm({ ...form, remindAt: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm"
              />
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Notes (optional)"
              rows={3}
              className="sm:col-span-2 px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <div className="sm:col-span-2 flex justify-end">
              <ActionButton type="submit" disabled={saving} className="!w-auto">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingId ? 'Save changes' : 'Add to planner'}
              </ActionButton>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 p-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading planner…
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <AlarmClock className="w-8 h-8 mx-auto text-gray-300" />
          <p className="mt-2 text-sm text-gray-600">Your planner is empty. Add your first study session.</p>
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.key}>
              <h3 className={`mb-2 text-xs font-semibold uppercase tracking-wide ${group.tone}`}>
                {group.label} ({group.items.length})
              </h3>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <Card key={item.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => toggle(item)}
                        className={`mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 ${
                          item.completed
                            ? 'bg-green-500 border-green-500 text-white'
                            : 'border-gray-300 text-transparent hover:border-brand-red'
                        }`}
                        title={item.completed ? 'Mark as not done' : 'Mark as done'}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`font-medium ${
                            item.completed ? 'text-gray-400 line-through' : 'text-brand-dark'
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-gray-600">
                          {item.subject && (
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                              {item.subject}
                            </span>
                          )}
                          {item.topic && (
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                              {item.topic}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-gray-50 border border-gray-200">
                            Due {formatWhen(item.dueAt)}
                          </span>
                          {item.remindAt && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 inline-flex items-center gap-1">
                              <Bell className="w-3 h-3" /> {formatWhen(item.remindAt)}
                            </span>
                          )}
                        </div>
                        {item.notes && <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{item.notes}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEdit(item)}
                          className="px-2 py-1 text-xs font-semibold text-gray-500 hover:text-brand-red rounded-lg hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(item.id)}
                          title="Delete"
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
