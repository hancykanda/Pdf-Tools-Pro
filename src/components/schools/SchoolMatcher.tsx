'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { MapPin, School, Search, Sparkles, Star } from 'lucide-react';

export type MatchResult = {
  rank: number;
  slug: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  verified: boolean;
  ratingAvg: number;
  ratingCount: number;
  fee: string | null;
  feeValue: number | null;
  boarding: boolean | null;
  nectaGpa: number | null;
  nectaLabel: string | null;
  score: number;
  explanation: string;
};

type MatchResponse = {
  ok: boolean;
  mode: 'form' | 'natural';
  ai: boolean;
  count: number;
  candidatesEvaluated: number;
  results: MatchResult[];
  error?: string;
};

const LEVELS = ['Any', 'Nursery & Primary', 'Secondary'] as const;

const BUDGETS = [
  { value: 'any', label: 'Any budget' },
  { value: 'under-500k', label: 'Under 500,000 TZS' },
  { value: '500k-1m', label: '500,000 – 1,000,000 TZS' },
  { value: '1m-2m', label: '1,000,000 – 2,000,000 TZS' },
  { value: '2m-plus', label: 'Over 2,000,000 TZS' },
  { value: 'not-sure', label: 'Not sure yet' },
] as const;

const BOARDING = [
  { value: 'any', label: 'Any' },
  { value: 'day', label: 'Day only' },
  { value: 'boarding', label: 'Boarding' },
] as const;

const VALUES = [
  'Academic excellence',
  'Strong science',
  'Religious values',
  'Sports',
  'Arts & music',
  'Small class sizes',
  'Close to home',
  'Affordable fees',
  'English medium',
] as const;

type Props = {
  regions: string[];
};

export function SchoolMatcher({ regions }: Props) {
  const [level, setLevel] = useState<string>('Any');
  const [region, setRegion] = useState<string>('');
  const [district, setDistrict] = useState('');
  const [budget, setBudget] = useState<string>('any');
  const [boarding, setBoarding] = useState<string>('any');
  const [values, setValues] = useState<string[]>([]);
  const [needs, setNeeds] = useState('');
  const [query, setQuery] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<MatchResponse | null>(null);
  const [searched, setSearched] = useState(false);

  function toggleValue(value: string) {
    setValues((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
  }

  async function runMatch(payload: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const res = await fetch('/api/schools/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as MatchResponse | null;
      if (!res.ok || !data || !data.ok) {
        setResponse(null);
        setError(
          data?.error ||
            (res.status === 429
              ? 'Too many requests. Please wait a few minutes and try again.'
              : 'We could not complete the match right now. Please try again.'),
        );
        return;
      }
      setResponse(data);
    } catch {
      setResponse(null);
      setError('Network problem. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    void runMatch({
      level,
      region: region || undefined,
      district: district.trim() || undefined,
      budget,
      boarding,
      values,
      needs: needs.trim() || undefined,
    });
  }

  function onNaturalSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = query.trim();
    if (!text || loading) return;
    void runMatch({ query: text });
  }

  const results = response?.results ?? [];

  return (
    <>
      <div className="match-inner match-panel">
        <div className="match-card">
          {/* Natural-language mode: one box, clearly marked as an alternative. */}
          <form onSubmit={onNaturalSubmit} role="search" aria-label="Describe what you need">
            <label className="match-nl-label" htmlFor="match-nl">
              Describe what you need
            </label>
            <div className="match-nl-row">
              <input
                id="match-nl"
                className="match-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. affordable co-ed boarding school near Arusha with strong science"
                maxLength={400}
                autoComplete="off"
              />
              <button type="submit" className="match-submit" disabled={loading || !query.trim()}>
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Match
              </button>
            </div>
          </form>

          <p className="match-or" aria-hidden="true">
            or use the detailed form
          </p>

          <form onSubmit={onSubmit} aria-label="School match form">
            <div className="match-grid">
              <label className="match-field">
                <span>Level</span>
                <select
                  className="match-select"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="match-field">
                <span>Region</span>
                <select
                  className="match-select"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                >
                  <option value="">All regions</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="match-field">
                <span>
                  District or town{' '}
                  <span className="match-field-hint">(optional)</span>
                </span>
                <input
                  className="match-input"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Arusha City or Moshi"
                  maxLength={80}
                  autoComplete="off"
                />
              </label>

              <label className="match-field">
                <span>Annual budget</span>
                <select
                  className="match-select"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                >
                  {BUDGETS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="match-field">
                <span>Boarding</span>
                <select
                  className="match-select"
                  value={boarding}
                  onChange={(e) => setBoarding(e.target.value)}
                >
                  {BOARDING.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </label>

              <fieldset className="match-fieldset">
                <legend>What matters to you (choose any)</legend>
                <div className="match-chips">
                  {VALUES.map((v) => {
                    const active = values.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        className="match-chip"
                        aria-pressed={active}
                        onClick={() => toggleValue(v)}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <label className="match-field match-field-wide">
                <span>
                  Your child&rsquo;s needs{' '}
                  <span className="match-field-hint">(optional)</span>
                </span>
                <textarea
                  className="match-textarea"
                  value={needs}
                  onChange={(e) => setNeeds(e.target.value)}
                  placeholder="e.g. needs extra support in maths, shy, loves football"
                  maxLength={600}
                />
              </label>
            </div>

            <div className="match-actions">
              <button type="submit" className="match-submit" disabled={loading}>
                <Search className="h-4 w-4" aria-hidden="true" /> Find matches
              </button>
              <p className="match-status">
                We only search when you press a button — nothing is sent on page load.
              </p>
            </div>
          </form>
        </div>
      </div>

      <section className="match-inner match-results" aria-live="polite" aria-busy={loading}>
        {error && <p className="match-error" role="alert">{error}</p>}

        {loading && (
          <div className="match-thinking" role="status">
            <span className="match-spinner" aria-hidden="true" />
            <span>Matching schools and writing explanations…</span>
          </div>
        )}

        {!loading && searched && response && results.length === 0 && (
          <div className="match-empty">
            <h2>No schools matched those requirements</h2>
            <p>
              Nothing in the directory fits all of those filters right now. Try widening
              the region, raising the budget, or choosing &ldquo;Any&rdquo; for boarding.
            </p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <div className="match-results-head">
              <h2 className="match-results-title">
                {results.length} {results.length === 1 ? 'match' : 'matches'}
              </h2>
              <p className="match-results-note">
                {response?.ai
                  ? 'Ranked with AI explanations over directory data.'
                  : 'Ranked from directory data with rule-based explanations.'}
                {response && response.candidatesEvaluated > 0
                  ? ` Considered ${response.candidatesEvaluated} schools.`
                  : ''}
              </p>
            </div>

            <ul className="match-list">
              {results.map((r) => (
                <li key={r.slug} className="match-item">
                  <span className="match-rank" aria-hidden="true">
                    {r.rank}
                  </span>

                  <div className="match-item-main">
                    <span className="match-media">
                      {r.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.logoUrl} alt={`${r.name} logo`} loading="lazy" />
                      ) : (
                        <School className="h-6 w-6" aria-hidden="true" />
                      )}
                    </span>
                    <div className="match-item-info">
                      <h3 className="match-name">{r.name}</h3>
                      <p className="match-meta">
                        <span>{r.type}</span>
                        <span>
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {r.region}
                          {r.district ? `, ${r.district}` : ''}
                        </span>
                      </p>
                      <div className="match-badges">
                        {r.verified && <span className="match-badge match-badge-verified">Verified</span>}
                        {r.boarding === true && <span className="match-badge">Boarding</span>}
                        {r.boarding === false && <span className="match-badge">Day</span>}
                        {r.ratingCount > 0 && (
                          <span className="match-badge">
                            <Star className="h-3 w-3" aria-hidden="true" /> {r.ratingAvg.toFixed(1)} ({r.ratingCount})
                          </span>
                        )}
                        {r.fee && <span className="match-badge">Fees: {r.fee}</span>}
                        {r.nectaLabel && <span className="match-badge">NECTA: {r.nectaLabel}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="match-score">
                    <div className="match-score-top">
                      <span>Match score</span>
                      <span>{r.score}%</span>
                    </div>
                    <div
                      className="match-bar"
                      role="img"
                      aria-label={`Match score ${r.score} out of 100`}
                    >
                      <div className="match-bar-fill" style={{ width: `${r.score}%` }} />
                    </div>
                  </div>

                  <p className="match-expl">{r.explanation}</p>

                  <div className="match-links">
                    <a className="match-link match-link-primary" href={`/schools/school/${r.slug}`}>
                      View school
                    </a>
                    <a
                      className="match-link match-link-secondary"
                      href={`/schools/school/${r.slug}?intent=callback`}
                    >
                      Request a callback
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

export default SchoolMatcher;
