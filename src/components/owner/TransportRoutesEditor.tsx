'use client';

import { useState } from 'react';
import { Loader2, Plus, Trash2, Bus } from 'lucide-react';

export type TransportRoute = {
  name: string;
  stops: string[];
  fare: string;
  pickup: string;
  dropoff: string;
  notes: string;
};

const empty: TransportRoute = { name: '', stops: [], fare: '', pickup: '', dropoff: '', notes: '' };

const input =
  'mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15';
const label = 'block text-xs font-semibold text-[#5c2a45]';

export function TransportRoutesEditor({ initial }: { initial: TransportRoute[] }) {
  const [routes, setRoutes] = useState<TransportRoute[]>(initial.length ? initial : []);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function update(i: number, patch: Partial<TransportRoute>) {
    setRoutes((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  async function save() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/owner/transport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routes }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not save routes');
      setMessage(`Saved ${d.count} ${d.count === 1 ? 'route' : 'routes'}.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save routes');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#2a0a1a]">
            <Bus className="h-4 w-4 text-[#c8a45c]" /> School transport
          </h2>
          <p className="mt-1 text-sm text-[#5c2a45]">
            Add the bus routes you offer. Parents see them on your profile under Facilities → Transport.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoutes((prev) => [...prev, { ...empty }])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#ecd8e1] px-3 py-2 text-xs font-bold text-[#5c0632] hover:border-[#c8a45c]"
        >
          <Plus className="h-3.5 w-3.5" /> Add route
        </button>
      </div>

      {routes.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[#dcc3cf] bg-[#fdf9fb] p-5 text-center text-sm text-[#8a6b7b]">
          No routes published yet. Add one if the school runs a bus service.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {routes.map((r, i) => (
            <div key={i} className="rounded-xl border border-[#ecd8e1] bg-[#fdf9fb] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#2a0a1a]">Route {i + 1}</p>
                <button
                  type="button"
                  onClick={() => setRoutes((prev) => prev.filter((_, idx) => idx !== i))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#b0243f] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className={label}>Route name
                  <input value={r.name} maxLength={120} onChange={(e) => update(i, { name: e.target.value })} placeholder="e.g. Njiro – Town route" className={input} />
                </label>
                <label className={label}>Fare
                  <input value={r.fare} maxLength={80} onChange={(e) => update(i, { fare: e.target.value })} placeholder="e.g. 40,000 TZS per term" className={input} />
                </label>
                <label className={label}>Pick-up time
                  <input value={r.pickup} maxLength={80} onChange={(e) => update(i, { pickup: e.target.value })} placeholder="e.g. 6:15 am" className={input} />
                </label>
                <label className={label}>Drop-off time
                  <input value={r.dropoff} maxLength={80} onChange={(e) => update(i, { dropoff: e.target.value })} placeholder="e.g. 4:30 pm" className={input} />
                </label>
                <label className={`${label} sm:col-span-2`}>Stops (one per line)
                  <textarea
                    rows={3}
                    value={r.stops.join('\n')}
                    onChange={(e) => update(i, { stops: e.target.value.split('\n') })}
                    placeholder={'Njiro\nThemi\nTown centre'}
                    className={input}
                  />
                </label>
                <label className={`${label} sm:col-span-2`}>Notes
                  <input value={r.notes} maxLength={400} onChange={(e) => update(i, { notes: e.target.value })} placeholder="Optional: who can use the bus, payment terms…" className={input} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#5c0632] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />} Save transport routes
        </button>
        {message && <p className="text-sm font-semibold text-[#5c2a45]">{message}</p>}
      </div>
    </section>
  );
}