'use client';

import { useEffect, useState } from 'react';
import { Star, StarHalf, Loader2 } from 'lucide-react';

type Dist = [number, number, number, number, number];
type Rating = { average: number; count: number; distribution: Dist };
type Review = { id?: string; score: number; comment: string | null; ownerReply?: string | null; createdAt: string; author: string };

const EMPTY: Rating = { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] };

export function StarRating({
  slug,
  name,
  initialAverage = 0,
  initialCount = 0,
}: {
  slug: string;
  name: string;
  initialAverage?: number;
  initialCount?: number;
}) {
  const [rating, setRating] = useState<Rating>({
    ...EMPTY,
    average: initialAverage,
    count: initialCount,
  });
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/schools/${slug}/rating`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!live || !d) return;
        setRating({ average: d.average ?? 0, count: d.count ?? 0, distribution: d.distribution ?? [0, 0, 0, 0, 0] });
        setReviews(Array.isArray(d.reviews) ? d.reviews : []);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [slug]);

  async function submit(value: number) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/schools/${slug}/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: value, comment: comment.trim() || undefined }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not save rating');
      setScore(value);
      setRating({ average: d.average ?? value, count: d.count ?? 1, distribution: d.distribution ?? [0, 0, 0, 0, 0] });
      setMessage('Thanks! Your rating was saved.');
      const fresh = await fetch(`/api/schools/${slug}/rating`).then((r) => (r.ok ? r.json() : null));
      if (fresh) setReviews(Array.isArray(fresh.reviews) ? fresh.reviews : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save rating');
    } finally {
      setSaving(false);
    }
  }

  // Read-only summary stars reflect the published average.
  const avgHalfStep = rating.average > 0 ? Math.round(rating.average * 2) / 2 : 0;
  const avgFull = Math.floor(avgHalfStep);
  const avgHasHalf = avgHalfStep % 1 >= 0.5;

  // Input stars reflect the visitor's hover/selection.
  const inputDisplay = hover ?? score;
  const inputFull = Math.floor(inputDisplay);
  const inputHasHalf = inputDisplay % 1 >= 0.5;

  const maxDist = Math.max(1, ...rating.distribution);
  const verdict =
    rating.count === 0
      ? 'Not rated yet'
      : rating.average >= 4.5
        ? 'Excellent'
        : rating.average >= 3.5
          ? 'Very good'
          : rating.average >= 2.5
            ? 'Good'
            : rating.average >= 1.5
              ? 'Fair'
              : 'Poor';
  const positive =
    rating.count > 0 ? Math.round(((rating.distribution[3] + rating.distribution[4]) / rating.count) * 100) : 0;

  return (
    <div className="rating-widget" aria-label={`Rating for ${name}`}>
      {/* ── Read-only summary ── */}
      <div className="rating-card">
        <div className="rating-headline">
          <span className="rating-big">{rating.count > 0 ? rating.average.toFixed(1) : '—'}</span>
          <span className="rating-outof">out of 5</span>
        </div>

        <div
          className="rating-stars rating-stars--display"
          role="img"
          aria-label={`${rating.count > 0 ? rating.average.toFixed(1) : 'No'} out of 5 from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`}
        >
          {[1, 2, 3, 4, 5].map((i) =>
            avgHasHalf && i === avgFull + 1 ? (
              <StarHalf key={i} className="rating-star half" />
            ) : (
              <Star key={i} className={`rating-star ${i <= avgFull ? 'filled' : ''}`} />
            ),
          )}
        </div>

        <p className="rating-verdict">
          <strong>{verdict}</strong>
          {rating.count > 0 ? ` · ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}` : ''}
        </p>

        {rating.count > 0 && (
          <div className="rating-dist">
            {[5, 4, 3, 2, 1].map((s) => (
              <div className="rating-dist-row" key={s}>
                <span className="rating-dist-label">{s} star{s === 1 ? '' : 's'}</span>
                <span className="rating-dist-bar">
                  <span style={{ width: `${(rating.distribution[s - 1] / maxDist) * 100}%` }} />
                </span>
                <span className="rating-dist-count">{rating.distribution[s - 1]}</span>
              </div>
            ))}
          </div>
        )}

        {rating.count > 0 && (
          <p className="rating-pct">
            <strong>{positive}%</strong> of reviewers gave 4 or 5 stars.
          </p>
        )}
      </div>

      {/* ── Rate this school (clearly an input) ── */}
      <div className="rating-form">
        <h3 className="rating-form-title">
          <Star className="rating-title-star" aria-hidden="true" /> Rate this school
        </h3>
        <p className="rating-form-hint">
          {score
            ? `Your rating: ${score} out of 5. Tap another star to change it.`
            : `Tap a star to rate ${name}. It takes a second and helps other parents choose.`}
        </p>

        <div
          className={`rating-input-stars rating-stars${score ? '' : ' rating-stars--twinkle'}`}
          onMouseLeave={() => setHover(null)}
          role="radiogroup"
          aria-label={`Rate ${name}`}
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              className={`rating-star-btn${score === i ? ' is-selected' : ''}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => {
                setScore(i);
                setMessage(null);
                setError(null);
              }}
              disabled={saving}
              role="radio"
              aria-checked={score === i}
              aria-label={`${i} star${i > 1 ? 's' : ''}`}
            >
              {inputHasHalf && i === inputFull + 1 ? (
                <StarHalf className="rating-star half" />
              ) : (
                <Star className={`rating-star ${i <= inputFull ? 'filled' : ''}`} />
              )}
            </button>
          ))}
          {saving && <Loader2 className="h-4 w-4 animate-spin" style={{ marginLeft: 6 }} />}
        </div>

        <p className={`rating-pick${score ? ' is-set' : ''}`}>
          {hover
            ? `${hover} star${hover > 1 ? 's' : ''}`
            : score
              ? `${score} out of 5 selected`
              : 'Select a star above to start'}
        </p>

        <label htmlFor={`review-${slug}`} className="rating-form-label">
          Add a short review (optional)
        </label>
        <textarea
          id={`review-${slug}`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Share your experience with this school…"
          className="rating-textarea"
        />
        <div className="rating-form-actions">
          <button
            type="button"
            className="rating-submit"
            onClick={() => score && submit(score)}
            disabled={!score || saving}
          >
            {saving ? 'Saving…' : score ? (message ? 'Update my rating' : 'Submit rating') : 'Pick a star to rate'}
          </button>
          {message && <span className="rating-ok">{message}</span>}
          {error && <span className="rating-err">{error}</span>}
        </div>
      </div>

      {reviews.length > 0 && (
        <ul className="rating-reviews">
          {reviews.map((r, i) => (
            <li key={i} className="rating-review">
              <div className="rating-review-head">
                <span className="rating-review-author">{r.author}</span>
                <span className="rating-review-stars">{'★'.repeat(r.score)}{'☆'.repeat(5 - r.score)}</span>
              </div>
              {r.comment && <p className="rating-review-text">{r.comment}</p>}
              {r.ownerReply && (
                <p className="rating-review-reply">
                  <strong>School reply:</strong> {r.ownerReply}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="rating-note">Ratings and reviews are stored on ZevPdf and shown to all visitors.</div>
    </div>
  );
}
