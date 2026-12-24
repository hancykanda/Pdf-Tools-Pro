'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Loader2, FileText, BookOpen } from 'lucide-react';
import { PageContainer, Section, Card } from '@/components/layout/PageShell';

type Item = {
  id: string; title: string; level: string; subject: string; kind: 'resource'|'paper';
  category?: string; year?: number; hasText?: boolean;
};

export function SearchBox() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const urlQ = new URLSearchParams(window.location.search).get('q') || '';
    if (urlQ) { setQ(urlQ); void run(urlQ); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(term: string) {
    if (term.trim().length < 2) { setItems([]); setSearched(false); return; }
    setLoading(true); setSearched(true);
    try {
      const res = await fetch(`/api/public/search?q=${encodeURIComponent(term)}`);
      const data = await res.json();
      setItems(data.items || []);
    } catch { setItems([]); }
    finally { setLoading(false); }
  }

  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-gray-900 mb-6 sm:text-4xl">Search</h1>
        <form onSubmit={(e) => { e.preventDefault(); void run(q); }} className="mb-8">
          <div className="flex flex-col sm:flex-row gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Search notes, books, past papers…"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-3 text-sm focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red min-h-11" />
            <button type="submit" className="px-4 sm:px-5 py-3 min-h-11 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 flex items-center justify-center gap-2">
              <Search className="w-4 h-4" /> Search
            </button>
          </div>
        </form>
        {loading ? (
          <div className="flex items-center justify-center py-12 text-gray-500"><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Searching…</div>
        ) : searched ? (
          items.length === 0 ? (
            <Card className="p-8 text-center text-gray-500">No results found for “{q}”.</Card>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-gray-500 mb-3">{items.length} result{items.length === 1 ? '' : 's'}</p>
              {items.map((it) => (
                <Card key={`${it.kind}-${it.id}`} className="p-4 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-brand-red/10 text-brand-red shrink-0">
                    {it.kind === 'paper' ? <FileText className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <Link href={it.kind === 'paper' ? '/past-papers' : (it.hasText ? `/notes/${it.id}` : '/notes')}
                      className="inline-flex min-h-10 items-center font-semibold text-gray-900 hover:text-brand-red">{it.title}</Link>
                    <p className="text-xs text-gray-500 mt-0.5">{it.level} · {it.subject}{it.year ? ` · ${it.year}` : ''} · {it.kind === 'paper' ? 'Past paper' : it.category}</p>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : (
          <Card className="p-8 text-center text-gray-500">Type at least 2 characters to search.</Card>
        )}
      </Section>
    </PageContainer>
  );
}
