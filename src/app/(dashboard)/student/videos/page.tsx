'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Loader2,
  PlayCircle,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PageContainer, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';

type Video = {
  id: string;
  title: string;
  subject: string;
  level: string;
  topic: string | null;
  description: string | null;
  videoSrc: string;
  fileName: string;
  views: number;
  createdAt: string;
  canManage?: boolean;
};

const LEVELS = ['Std 7', 'Form 2', 'Form 4', 'Form 6'];

export default function VideosPage() {
  const [items, setItems] = useState<Video[]>([]);
  const [canUpload, setCanUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<Video | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [meta, setMeta] = useState({ title: '', subject: '', level: '', topic: '', description: '' });
  const [file, setFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/student/videos');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load videos');
      const list: Video[] = Array.isArray(data.items) ? data.items : [];
      setItems(list);
      setCanUpload(list.some((v) => v.canManage));
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load videos');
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

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((v) => {
      if (level && v.level !== level) return false;
      if (subject && v.subject !== subject) return false;
      if (needle) {
        const hay = `${v.title} ${v.subject} ${v.topic ?? ''} ${v.description ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, level, subject, search]);

  const openVideo = (video: Video) => {
    setActive(video);
    void fetch(`/api/student/videos?id=${encodeURIComponent(video.id)}`, { method: 'PATCH' }).catch(
      () => undefined,
    );
  };

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!file || !meta.title || !meta.subject || !meta.level) {
      setError('Video file, title, subject and level are required.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('video', file);
      form.append('title', meta.title);
      form.append('subject', meta.subject);
      form.append('level', meta.level);
      form.append('topic', meta.topic);
      form.append('description', meta.description);

      const res = await fetch('/api/student/videos', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMeta({ title: '', subject: '', level: '', topic: '', description: '' });
      setFile(null);
      setShowForm(false);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this video?')) return;
    try {
      const res = await fetch(`/api/student/videos?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setItems((prev) => prev.filter((v) => v.id !== id));
      if (active?.id === id) setActive(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Digital Learning"
        description="Teaching videos uploaded by your teachers."
        icon={PlayCircle}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      <Card className="p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos…"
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
        </div>
        {canUpload && (
          <div className="mt-3 flex justify-end">
            <ActionButton onClick={() => setShowForm((v) => !v)}>
              {showForm ? <X className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              {showForm ? 'Cancel' : 'Upload video'}
            </ActionButton>
          </div>
        )}
      </Card>

      {showForm && canUpload && (
        <Card className="p-5 mb-5">
          <form onSubmit={upload} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={meta.title}
              onChange={(e) => setMeta({ ...meta, title: e.target.value })}
              placeholder="Video title"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <input
              value={meta.subject}
              onChange={(e) => setMeta({ ...meta, subject: e.target.value })}
              placeholder="Subject"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
              required
            />
            <select
              value={meta.level}
              onChange={(e) => setMeta({ ...meta, level: e.target.value })}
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
              value={meta.topic}
              onChange={(e) => setMeta({ ...meta, topic: e.target.value })}
              placeholder="Topic (optional)"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <textarea
              value={meta.description}
              onChange={(e) => setMeta({ ...meta, description: e.target.value })}
              placeholder="Short description (optional)"
              rows={2}
              className="sm:col-span-2 px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <label className="sm:col-span-2 text-sm text-gray-600">
              Video file
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm"
              />
            </label>
            <div className="sm:col-span-2 flex justify-end">
              <ActionButton type="submit" disabled={uploading}>
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'Uploading…' : 'Publish video'}
              </ActionButton>
            </div>
          </form>
        </Card>
      )}

      {active && (
        <Card className="p-4 mb-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="font-semibold text-brand-dark">{active.title}</h3>
              <p className="text-xs text-gray-500">
                {active.level} · {active.subject}
                {active.topic ? ` · ${active.topic}` : ''}
              </p>
            </div>
            <button onClick={() => setActive(null)} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
          <video key={active.id} src={active.videoSrc} controls className="w-full rounded-xl bg-black max-h-[70vh]" />
          {active.description && <p className="mt-3 text-sm text-gray-700">{active.description}</p>}
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 p-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading videos…
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-8 text-center">
          <PlayCircle className="w-8 h-8 mx-auto text-gray-300" />
          <p className="mt-2 text-sm text-gray-600">No videos yet.</p>
          {canUpload && <p className="text-xs text-gray-500 mt-1">Upload the first lesson above.</p>}
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((video) => (
            <Card key={video.id} className="p-4 flex flex-col">
              <button onClick={() => openVideo(video)} className="text-left group">
                <div className="flex items-center justify-center aspect-video rounded-xl bg-gray-900/90 mb-3">
                  <PlayCircle className="w-12 h-12 text-white/80 group-hover:text-white transition-colors" />
                </div>
                <h3 className="font-semibold text-brand-dark line-clamp-2">{video.title}</h3>
              </button>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-gray-600">
                <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">{video.level}</span>
                <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">{video.subject}</span>
                {video.topic && (
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">{video.topic}</span>
                )}
              </div>
              {video.description && (
                <p className="mt-2 text-sm text-gray-600 line-clamp-2">{video.description}</p>
              )}
              <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {video.views} views
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openVideo(video)}
                    className="px-2 py-1 font-semibold text-brand-red hover:bg-red-50 rounded-lg"
                  >
                    Watch
                  </button>
                  {video.canManage && (
                    <button
                      onClick={() => remove(video.id)}
                      title="Delete"
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
