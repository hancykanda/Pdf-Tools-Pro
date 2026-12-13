'use client';

import { useEffect, useState } from 'react';
import { Star, StarHalf } from 'lucide-react';

type Rating = { average: number; count: number };

const STORAGE_PREFIX = 'zevpdf-school-rating:';

function loadRating(slug: string): Rating {
  if (typeof window === 'undefined') return { average: 0, count: 0 };
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slug}`);
    if (!raw) return { average: 0, count: 0 };
    const values: number[] = JSON.parse(raw);
    if (!Array.isArray(values) || values.length === 0) return { average: 0, count: 0 };
    return { average: values.reduce((a, b) => a + b, 0) / values.length, count: values.length };
  } catch {
    return { average: 0, count: 0 };
  }
}

export function StarRating({ slug, name }: { slug: string; name: string }) {
  const [rating, setRating] = useState<Rating>({ average: 0, count: 0 });
  const [hover, setHover] = useState<number | null>(null);
  const [myVote, setMyVote] = useState<number | null>(null);

  useEffect(() => {
    setRating(loadRating(slug));
  }, [slug]);

  function vote(value: number) {
    const key = `${STORAGE_PREFIX}${slug}`;
    let values: number[] = [];
    try {
      const raw = localStorage.getItem(key);
      values = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(values)) values = [];
    } catch { values = []; }
    // One vote per browser: replace the previous value.
    if (myVote !== null) values = values.filter((_, i) => i !== 0);
    else values.push(value);
    if (myVote !== null) values[0] = value;
    localStorage.setItem(key, JSON.stringify(values));
    setMyVote(value);
    setRating({ average: values.reduce((a, b) => a + b, 0) / values.length, count: values.length });
  }

  const display = hover ?? (rating.average > 0 ? Math.round(rating.average * 2) / 2 : 0);
  const full = Math.floor(display);
  const half = display % 1 >= 0.5;

  return (
    <div className="rating-widget" aria-label={`Rating for ${name}`}>
      <div className="rating-summary">
        <div className="rating-score">{rating.average > 0 ? rating.average.toFixed(1) : '0.0'}</div>
        <div>
          <div className="rating-stars" onMouseLeave={() => setHover(null)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                className="rating-star-btn"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => vote(i)}
                aria-label={`Rate ${i} star${i > 1 ? 's' : ''}`}
              >
                {half && i === full + 1
                  ? <StarHalf className="rating-star half" />
                  : <Star className={`rating-star ${i <= full ? 'filled' : ''}`} />}
              </button>
            ))}
          </div>
          <p className="rating-meta">
            {rating.count === 0
              ? 'Not yet rated — be the first to rate this school.'
              : `${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'} from visitors on this device.${myVote ? ` Your rating: ${myVote} stars.` : ''}`}
          </p>
        </div>
      </div>
      <div className="rating-note">Ratings are saved in your browser only. No public score is published by the source directory.</div>
    </div>
  );
}
